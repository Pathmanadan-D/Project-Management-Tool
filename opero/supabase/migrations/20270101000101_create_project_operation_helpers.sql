-- Sprint 3 / Phase 2 Batch A — Shared project operation helpers and exactly-one-PM invariant
--
-- Status: PREPARED for review. Not applied.
-- Depends on: 20261231000103_secure_project_rls.sql
-- Internal helpers live in schema private. They are not executable by client roles.
-- Lock order for project operations:
--   workspace -> project -> workspace memberships (user_id) -> project memberships (user_id)
-- This matches Sprint 2 workspace -> memberships locking and leaves Task 2.8 able to
-- lock the same workspace first, then affected projects, then memberships.
--
-- Exactly one PM:
--   Phase 1 already enforces at most one PM with a partial unique index.
--   This file adds a deferred constraint so a committed project cannot have zero PMs.
--   The check is deferred because create_project and replace_project_manager
--   temporarily have zero PMs inside a valid transaction.
--
-- Supported persisted TipTap description schema for Phase 4:
--   doc -> paragraph | heading | bulletList | orderedList
--   paragraph | heading -> text
--   heading.attrs.level in 1..3
--   bulletList | orderedList -> listItem
--   listItem -> paragraph | bulletList | orderedList
--   text marks: bold, or link with http/https href
--   optional empty description is stored as null
--   plain-text length is the concatenated text-node content, maximum 5000
--   Phase 4 must emit this schema only. Do not enable italic, strike, code,
--   blockquote, codeBlock, hardBreak, horizontalRule, images, tables, or
--   headings inside list items. Recursion depth is capped at 16 and the
--   JSON payload is capped at 65536 bytes.
--
-- Apply manually in the Supabase SQL Editor only after review and approval.

begin;

do $$
begin
  if exists (
    select 1
    from public.projects as p
    where (
      select count(*)
      from public.project_members as m
      where m.project_id = p.id
        and m.role = 'pm'
    ) <> 1
  ) then
    raise exception 'Existing projects must have exactly one PM before enabling the invariant';
  end if;
end;
$$;

create or replace function private.jsonb_has_only_keys(p_object jsonb, p_allowed text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select
    p_object is not null
    and jsonb_typeof(p_object) = 'object'
    and (
      (
        coalesce(cardinality(p_allowed), 0) = 0
        and p_object = '{}'::jsonb
      )
      or (
        coalesce(cardinality(p_allowed), 0) > 0
        and not exists (
          select 1
          from jsonb_object_keys(p_object) as object_key(key_name)
          where object_key.key_name <> all (p_allowed)
        )
      )
    );
$$;

create or replace function private.tiptap_plain_text(p_node jsonb)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_text text := '';
  v_child jsonb;
begin
  if p_node is null or p_node = 'null'::jsonb then
    return '';
  end if;

  if jsonb_typeof(p_node) = 'array' then
    for v_child in select child.value from jsonb_array_elements(p_node) as child(value)
    loop
      v_text := v_text || private.tiptap_plain_text(v_child);
    end loop;
    return v_text;
  end if;

  if jsonb_typeof(p_node) <> 'object' then
    return '';
  end if;

  if jsonb_typeof(p_node -> 'text') = 'string' then
    v_text := p_node ->> 'text';
  end if;

  if p_node ? 'content' then
    v_text := v_text || private.tiptap_plain_text(p_node -> 'content');
  end if;

  return v_text;
end;
$$;

create or replace function private.validate_tiptap_node(
  p_node jsonb,
  p_parent_type text,
  p_depth integer
)
returns void
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_type text;
  v_child jsonb;
  v_mark jsonb;
  v_href text;
  v_level integer;
  v_attr_name text;
begin
  if p_depth is null or p_depth > 16 then
    raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
  end if;

  if p_node is null or jsonb_typeof(p_node) is distinct from 'object' then
    raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
  end if;

  if jsonb_typeof(p_node -> 'type') is distinct from 'string' then
    raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
  end if;

  v_type := p_node ->> 'type';

  if v_type = 'text' then
    if p_parent_type is null
       or p_parent_type not in ('paragraph', 'heading')
       or private.jsonb_has_only_keys(p_node, array['type', 'text', 'marks']) is not true
       or jsonb_typeof(p_node -> 'text') is distinct from 'string'
       or p_node ? 'content'
       or p_node ? 'attrs' then
      raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
    end if;

    if p_node ? 'marks' then
      if jsonb_typeof(p_node -> 'marks') is distinct from 'array' then
        raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
      end if;

      for v_mark in select mark.value from jsonb_array_elements(p_node -> 'marks') as mark(value)
      loop
        if jsonb_typeof(v_mark) is distinct from 'object'
           or jsonb_typeof(v_mark -> 'type') is distinct from 'string'
           or (v_mark ->> 'type') not in ('bold', 'link') then
          raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
        end if;

        if (v_mark ->> 'type') = 'bold' then
          if private.jsonb_has_only_keys(v_mark, array['type', 'attrs']) is not true then
            raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
          end if;
          if v_mark ? 'attrs'
             and (
               jsonb_typeof(v_mark -> 'attrs') is distinct from 'object'
               or private.jsonb_has_only_keys(v_mark -> 'attrs', array[]::text[]) is not true
             ) then
            raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
          end if;
        else
          if private.jsonb_has_only_keys(v_mark, array['type', 'attrs']) is not true
             or jsonb_typeof(v_mark -> 'attrs') is distinct from 'object'
             or private.jsonb_has_only_keys(v_mark -> 'attrs', array['href', 'target', 'rel', 'class']) is not true
             or jsonb_typeof(v_mark -> 'attrs' -> 'href') is distinct from 'string' then
            raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
          end if;

          v_href := v_mark -> 'attrs' ->> 'href';
          if v_href is null
             or v_href !~* '^https?://[^[:space:]<>"]+$'
             or v_href ~* '^(javascript|data|vbscript):' then
            raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
          end if;

          if (v_mark -> 'attrs') ? 'target'
             and jsonb_typeof(v_mark -> 'attrs' -> 'target') is distinct from 'null'
             and (v_mark -> 'attrs' ->> 'target') not in ('_blank', '_self') then
            raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
          end if;

          foreach v_attr_name in array array['rel', 'class']
          loop
            if (v_mark -> 'attrs') ? v_attr_name
               and jsonb_typeof(v_mark -> 'attrs' -> v_attr_name) not in ('string', 'null') then
              raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
            end if;
          end loop;
        end if;
      end loop;
    end if;
    return;
  end if;

  if v_type = 'doc' then
    if p_parent_type is not null
       or private.jsonb_has_only_keys(p_node, array['type', 'content']) is not true then
      raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
    end if;
  elsif v_type = 'paragraph' then
    if p_parent_type is null
       or p_parent_type not in ('doc', 'listItem')
       or private.jsonb_has_only_keys(p_node, array['type', 'content', 'attrs']) is not true then
      raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
    end if;

    if p_node ? 'attrs'
       and (
         jsonb_typeof(p_node -> 'attrs') is distinct from 'object'
         or private.jsonb_has_only_keys(p_node -> 'attrs', array[]::text[]) is not true
       ) then
      raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
    end if;
  elsif v_type = 'heading' then
    if p_parent_type is distinct from 'doc'
       or private.jsonb_has_only_keys(p_node, array['type', 'content', 'attrs']) is not true
       or jsonb_typeof(p_node -> 'attrs') is distinct from 'object'
       or private.jsonb_has_only_keys(p_node -> 'attrs', array['level']) is not true
       or jsonb_typeof(p_node -> 'attrs' -> 'level') is distinct from 'number' then
      raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
    end if;
    begin
      v_level := (p_node -> 'attrs' ->> 'level')::integer;
      if (p_node -> 'attrs' ->> 'level')::numeric is distinct from v_level::numeric then
        raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
      end if;
    exception when others then
      raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
    end;
    if v_level is null or v_level < 1 or v_level > 3 then
      raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
    end if;
  elsif v_type in ('bulletList', 'orderedList') then
    if p_parent_type is null
       or p_parent_type not in ('doc', 'listItem')
       or private.jsonb_has_only_keys(p_node, array['type', 'content', 'attrs']) is not true then
      raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
    end if;
    if p_node ? 'attrs'
       and (
         jsonb_typeof(p_node -> 'attrs') is distinct from 'object'
         or (
           v_type = 'bulletList'
           and private.jsonb_has_only_keys(p_node -> 'attrs', array[]::text[]) is not true
         )
         or (
           v_type = 'orderedList'
           and private.jsonb_has_only_keys(p_node -> 'attrs', array['start', 'type']) is not true
         )
       ) then
      raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
    end if;
    if v_type = 'orderedList' and p_node ? 'attrs' then
      if (p_node -> 'attrs') ? 'start' then
        if jsonb_typeof(p_node -> 'attrs' -> 'start') is distinct from 'number' then
          raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
        end if;
        begin
          if (p_node -> 'attrs' ->> 'start')::integer < 1
             or (p_node -> 'attrs' ->> 'start')::numeric
                is distinct from ((p_node -> 'attrs' ->> 'start')::integer)::numeric then
            raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
          end if;
        exception when others then
          raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
        end;
      end if;
      if (p_node -> 'attrs') ? 'type'
         and jsonb_typeof(p_node -> 'attrs' -> 'type') not in ('string', 'null') then
        raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
      end if;
    end if;
  elsif v_type = 'listItem' then
    if p_parent_type is null
       or p_parent_type not in ('bulletList', 'orderedList')
       or private.jsonb_has_only_keys(p_node, array['type', 'content', 'attrs']) is not true then
      raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
    end if;
    if p_node ? 'attrs'
       and (
         jsonb_typeof(p_node -> 'attrs') is distinct from 'object'
         or private.jsonb_has_only_keys(p_node -> 'attrs', array[]::text[]) is not true
       ) then
      raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
    end if;
  else
    raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
  end if;

  if p_node ? 'content' then
    if jsonb_typeof(p_node -> 'content') is distinct from 'array' then
      raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
    end if;
    if v_type in ('bulletList', 'orderedList', 'listItem')
       and jsonb_array_length(p_node -> 'content') = 0 then
      raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
    end if;

    for v_child in select child.value from jsonb_array_elements(p_node -> 'content') as child(value)
    loop
      if v_type in ('paragraph', 'heading')
         and (v_child ->> 'type') is distinct from 'text' then
        raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
      end if;
      if v_type in ('bulletList', 'orderedList')
         and (v_child ->> 'type') is distinct from 'listItem' then
        raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
      end if;
      if v_type = 'listItem'
         and (
           v_child ->> 'type' is null
           or (v_child ->> 'type') not in ('paragraph', 'bulletList', 'orderedList')
         ) then
        raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
      end if;
      if v_type = 'doc'
         and (
           v_child ->> 'type' is null
           or (v_child ->> 'type') not in ('paragraph', 'heading', 'bulletList', 'orderedList')
         ) then
        raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
      end if;

      perform private.validate_tiptap_node(v_child, v_type, p_depth + 1);
    end loop;
  elsif v_type in ('bulletList', 'orderedList', 'listItem', 'doc') then
    raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
  end if;
end;
$$;

create or replace function private.normalize_project_description(p_description jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
begin
  if p_description is null or p_description = 'null'::jsonb then
    return null;
  end if;

  if octet_length(p_description::text) > 65536 then
    raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
  end if;

  if jsonb_typeof(p_description) is distinct from 'object' or (p_description ->> 'type') is distinct from 'doc' then
    raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
  end if;

  perform private.validate_tiptap_node(p_description, null, 1);

  if char_length(private.tiptap_plain_text(p_description)) = 0 then
    return null;
  end if;

  if char_length(private.tiptap_plain_text(p_description)) > 5000 then
    raise exception 'invalid_project_description' using errcode = '22023', hint = 'opero';
  end if;

  return p_description;
end;
$$;

create or replace function private.normalize_project_name(p_name text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_name text;
begin
  v_name := btrim(coalesce(p_name, ''), E' \t\n\r\f\x0B');
  if char_length(v_name) = 0 or char_length(v_name) > 100 then
    raise exception 'invalid_project_name' using errcode = '22023', hint = 'opero';
  end if;
  return v_name;
end;
$$;

create or replace function private.normalize_project_goals(p_goals text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_goals text;
begin
  if p_goals is null then
    return null;
  end if;
  v_goals := btrim(p_goals, E' \t\n\r\f\x0B');
  if v_goals = '' then
    return null;
  end if;
  if char_length(v_goals) > 1000 then
    raise exception 'invalid_project_goals' using errcode = '22023', hint = 'opero';
  end if;
  return v_goals;
end;
$$;

create or replace function private.normalize_project_key(p_key text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
begin
  if p_key is null or p_key !~ '^[A-Z][A-Z0-9]{1,9}$' then
    raise exception 'invalid_project_key' using errcode = '22023', hint = 'opero';
  end if;
  return p_key;
end;
$$;

create or replace function private.normalize_project_color(p_color text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
begin
  if p_color is null or p_color not in (
    'blue', 'indigo', 'purple', 'pink', 'red', 'orange',
    'amber', 'green', 'teal', 'cyan', 'slate', 'gray'
  ) then
    raise exception 'invalid_project_color' using errcode = '22023', hint = 'opero';
  end if;
  return p_color;
end;
$$;

create or replace function private.normalize_project_icon(p_icon text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
begin
  if p_icon is null or p_icon not in (
    'folder', 'briefcase', 'rocket', 'code', 'globe', 'layers', 'target', 'zap',
    'palette', 'book-open', 'shopping-cart', 'settings', 'users', 'chart-bar',
    'lightbulb', 'box'
  ) then
    raise exception 'invalid_project_icon' using errcode = '22023', hint = 'opero';
  end if;
  return p_icon;
end;
$$;

create or replace function private.assert_project_dates(p_start_date date, p_end_date date)
returns void
language plpgsql
immutable
set search_path = ''
as $$
begin
  if p_start_date is null then
    raise exception 'invalid_project_dates' using errcode = '22023', hint = 'opero';
  end if;
  if p_end_date is not null and p_end_date < p_start_date then
    raise exception 'invalid_project_dates' using errcode = '22023', hint = 'opero';
  end if;
end;
$$;

create or replace function private.lock_workspace(p_workspace_id uuid)
returns void
language plpgsql
volatile
set search_path = ''
as $$
begin
  perform 1
  from public.workspaces as w
  where w.id = p_workspace_id
  for no key update;

  if not found then
    raise exception 'workspace_admin_required' using errcode = '42501', hint = 'opero';
  end if;
end;
$$;

create or replace function private.lock_workspace_members(p_workspace_id uuid, p_user_ids uuid[])
returns void
language plpgsql
volatile
set search_path = ''
as $$
begin
  perform 1
  from public.workspace_members as m
  where m.workspace_id = p_workspace_id
    and m.user_id = any (p_user_ids)
  order by m.user_id
  for no key update;
end;
$$;

create or replace function private.lock_project(p_project_id uuid)
returns public.projects
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_project public.projects%rowtype;
begin
  select p.* into v_project
  from public.projects as p
  where p.id = p_project_id
  for no key update;

  if not found then
    raise exception 'project_unavailable' using errcode = 'P0002', hint = 'opero';
  end if;

  return v_project;
end;
$$;

create or replace function private.lock_project_members(p_project_id uuid)
returns void
language plpgsql
volatile
set search_path = ''
as $$
begin
  perform 1
  from public.project_members as m
  where m.project_id = p_project_id
  order by m.user_id
  for update;
end;
$$;

create or replace function private.require_authenticated_actor()
returns uuid
language plpgsql
stable
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
begin
  if v_actor is null then
    raise exception 'authentication_required' using errcode = '42501', hint = 'opero';
  end if;
  return v_actor;
end;
$$;

create or replace function private.require_workspace_admin(p_workspace_id uuid, p_actor uuid)
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if auth.uid() is distinct from p_actor
     or public.is_workspace_member(p_workspace_id) is not true
     or public.is_workspace_admin(p_workspace_id) is not true then
    raise exception 'workspace_admin_required' using errcode = '42501', hint = 'opero';
  end if;
end;
$$;

create or replace function private.can_read_project(p_project public.projects, p_actor uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select
    p_actor is not null
    and p_project.id is not null
    and auth.uid() is not distinct from p_actor
    and coalesce(public.is_workspace_member(p_project.workspace_id), false)
    and (
      coalesce(public.is_workspace_admin(p_project.workspace_id), false)
      or coalesce(public.is_project_member(p_project.id), false)
    );
$$;

create or replace function private.can_manage_project(p_project public.projects, p_actor uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select
    coalesce(private.can_read_project(p_project, p_actor), false)
    and (
      coalesce(public.is_workspace_admin(p_project.workspace_id), false)
      or coalesce(public.is_project_pm(p_project.id), false)
    );
$$;

create or replace function private.require_workspace_member_ids(p_workspace_id uuid, p_user_ids uuid[])
returns void
language plpgsql
stable
set search_path = ''
as $$
declare
  v_user_id uuid;
begin
  if p_user_ids is null then
    return;
  end if;

  foreach v_user_id in array p_user_ids
  loop
    if v_user_id is null
       or not exists (
         select 1
         from public.workspace_members as m
         where m.workspace_id = p_workspace_id
           and m.user_id = v_user_id
       ) then
      raise exception 'invalid_project_member' using errcode = '22023', hint = 'opero';
    end if;
  end loop;
end;
$$;

create or replace function private.project_pm_count(p_project_id uuid)
returns integer
language sql
stable
set search_path = ''
as $$
  select count(*)::integer
  from public.project_members as m
  where m.project_id = p_project_id
    and m.role = 'pm';
$$;

create or replace function private.assert_exactly_one_pm(p_project_id uuid)
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if coalesce(private.project_pm_count(p_project_id), 0) <> 1 then
    raise exception 'project_pm_invariant_failed' using errcode = 'P0001', hint = 'opero';
  end if;
end;
$$;

create or replace function private.enforce_project_has_exactly_one_pm()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_project_id uuid;
begin
  if tg_table_name = 'projects' then
    v_project_id := coalesce(new.id, old.id);
  else
    v_project_id := coalesce(new.project_id, old.project_id);
  end if;

  if v_project_id is null then
    return null;
  end if;

  if not exists (select 1 from public.projects as p where p.id = v_project_id) then
    return null;
  end if;

  if coalesce(private.project_pm_count(v_project_id), 0) <> 1 then
    raise exception 'project_pm_invariant_failed' using errcode = 'P0001', hint = 'opero';
  end if;

  return null;
end;
$$;

alter function private.jsonb_has_only_keys(jsonb, text[]) owner to postgres;
alter function private.tiptap_plain_text(jsonb) owner to postgres;
alter function private.validate_tiptap_node(jsonb, text, integer) owner to postgres;
alter function private.normalize_project_description(jsonb) owner to postgres;
alter function private.normalize_project_name(text) owner to postgres;
alter function private.normalize_project_goals(text) owner to postgres;
alter function private.normalize_project_key(text) owner to postgres;
alter function private.normalize_project_color(text) owner to postgres;
alter function private.normalize_project_icon(text) owner to postgres;
alter function private.assert_project_dates(date, date) owner to postgres;
alter function private.lock_workspace(uuid) owner to postgres;
alter function private.lock_workspace_members(uuid, uuid[]) owner to postgres;
alter function private.lock_project(uuid) owner to postgres;
alter function private.lock_project_members(uuid) owner to postgres;
alter function private.require_authenticated_actor() owner to postgres;
alter function private.require_workspace_admin(uuid, uuid) owner to postgres;
alter function private.can_read_project(public.projects, uuid) owner to postgres;
alter function private.can_manage_project(public.projects, uuid) owner to postgres;
alter function private.require_workspace_member_ids(uuid, uuid[]) owner to postgres;
alter function private.project_pm_count(uuid) owner to postgres;
alter function private.assert_exactly_one_pm(uuid) owner to postgres;
alter function private.enforce_project_has_exactly_one_pm() owner to postgres;

revoke all on function private.jsonb_has_only_keys(jsonb, text[]) from public, anon, authenticated, service_role;
revoke all on function private.tiptap_plain_text(jsonb) from public, anon, authenticated, service_role;
revoke all on function private.validate_tiptap_node(jsonb, text, integer) from public, anon, authenticated, service_role;
revoke all on function private.normalize_project_description(jsonb) from public, anon, authenticated, service_role;
revoke all on function private.normalize_project_name(text) from public, anon, authenticated, service_role;
revoke all on function private.normalize_project_goals(text) from public, anon, authenticated, service_role;
revoke all on function private.normalize_project_key(text) from public, anon, authenticated, service_role;
revoke all on function private.normalize_project_color(text) from public, anon, authenticated, service_role;
revoke all on function private.normalize_project_icon(text) from public, anon, authenticated, service_role;
revoke all on function private.assert_project_dates(date, date) from public, anon, authenticated, service_role;
revoke all on function private.lock_workspace(uuid) from public, anon, authenticated, service_role;
revoke all on function private.lock_workspace_members(uuid, uuid[]) from public, anon, authenticated, service_role;
revoke all on function private.lock_project(uuid) from public, anon, authenticated, service_role;
revoke all on function private.lock_project_members(uuid) from public, anon, authenticated, service_role;
revoke all on function private.require_authenticated_actor() from public, anon, authenticated, service_role;
revoke all on function private.require_workspace_admin(uuid, uuid) from public, anon, authenticated, service_role;
revoke all on function private.can_read_project(public.projects, uuid) from public, anon, authenticated, service_role;
revoke all on function private.can_manage_project(public.projects, uuid) from public, anon, authenticated, service_role;
revoke all on function private.require_workspace_member_ids(uuid, uuid[]) from public, anon, authenticated, service_role;
revoke all on function private.project_pm_count(uuid) from public, anon, authenticated, service_role;
revoke all on function private.assert_exactly_one_pm(uuid) from public, anon, authenticated, service_role;
revoke all on function private.enforce_project_has_exactly_one_pm() from public, anon, authenticated, service_role;

create constraint trigger projects_exactly_one_pm
after insert on public.projects
deferrable initially deferred
for each row
execute function private.enforce_project_has_exactly_one_pm();

create constraint trigger project_members_exactly_one_pm
after insert or update or delete on public.project_members
deferrable initially deferred
for each row
execute function private.enforce_project_has_exactly_one_pm();

comment on function private.enforce_project_has_exactly_one_pm() is
  'Deferred invariant: a remaining project must have exactly one PM at commit. Deleted projects are ignored so authorized project deletion can cascade memberships.';

commit;
