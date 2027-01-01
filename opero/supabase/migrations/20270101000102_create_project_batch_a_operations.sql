-- Sprint 3 / Phase 2 Batch A — Atomic project operations for Tasks 2.1–2.4
--
-- Status: PREPARED for review. Not applied.
-- Depends on: 20270101000101_create_project_operation_helpers.sql
-- Actor identity comes only from auth.uid(). Direct table writes remain blocked.
-- update_project compares the exact projects.updated_at timestamptz value.
-- The existing BEFORE UPDATE trigger public.update_updated_at_column() advances
-- that token after a meaningful row update. Later TypeScript callers must keep
-- the original timestamp string and must not convert it through JavaScript Date.
-- Apply manually in the Supabase SQL Editor only after review and approval.

begin;

create or replace function public.create_project(
  p_workspace_id uuid,
  p_name text,
  p_pm_user_id uuid,
  p_start_date date,
  p_status text,
  p_color text,
  p_icon text,
  p_key text,
  p_description jsonb default null,
  p_goals text default null,
  p_end_date date default null,
  p_member_ids uuid[] default '{}'::uuid[]
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_actor uuid;
  v_name text;
  v_key text;
  v_color text;
  v_icon text;
  v_description jsonb;
  v_goals text;
  v_member_ids uuid[];
  v_project public.projects%rowtype;
  v_hint text;
  v_constraint text;
begin
  v_actor := private.require_authenticated_actor();

  if p_workspace_id is null
     or public.is_workspace_member(p_workspace_id) is not true
     or public.is_workspace_admin(p_workspace_id) is not true then
    raise exception 'workspace_admin_required' using errcode = '42501', hint = 'opero';
  end if;

  perform private.lock_workspace(p_workspace_id);

  v_member_ids := coalesce(p_member_ids, '{}'::uuid[]);
  perform private.lock_workspace_members(
    p_workspace_id,
    array[v_actor, p_pm_user_id] || v_member_ids
  );
  perform private.require_workspace_admin(p_workspace_id, v_actor);

  if p_status is null or p_status not in ('planned', 'active') then
    raise exception 'invalid_project_status' using errcode = '22023', hint = 'opero';
  end if;

  v_name := private.normalize_project_name(p_name);
  v_key := private.normalize_project_key(p_key);
  v_color := private.normalize_project_color(p_color);
  v_icon := private.normalize_project_icon(p_icon);
  v_description := private.normalize_project_description(p_description);
  v_goals := private.normalize_project_goals(p_goals);
  perform private.assert_project_dates(p_start_date, p_end_date);

  if p_pm_user_id is null then
    raise exception 'invalid_project_member' using errcode = '22023', hint = 'opero';
  end if;

  perform private.require_workspace_member_ids(
    p_workspace_id,
    array[p_pm_user_id] || v_member_ids
  );

  select coalesce(array_agg(distinct candidate.member_id), '{}'::uuid[])
    into v_member_ids
  from unnest(v_member_ids) as candidate(member_id)
  where candidate.member_id is distinct from p_pm_user_id;

  insert into public.projects (
    workspace_id, name, description, goals, status, start_date, end_date,
    color, icon, key, created_by
  )
  values (
    p_workspace_id, v_name, v_description, v_goals, p_status, p_start_date, p_end_date,
    v_color, v_icon, v_key, v_actor
  )
  returning * into v_project;

  insert into public.project_members (project_id, workspace_id, user_id, role, added_by)
  values (v_project.id, p_workspace_id, p_pm_user_id, 'pm', v_actor);

  insert into public.project_members (project_id, workspace_id, user_id, role, added_by)
  select v_project.id, p_workspace_id, candidate.member_id, 'member', v_actor
  from unnest(v_member_ids) as candidate(member_id);

  perform private.assert_exactly_one_pm(v_project.id);

  return jsonb_build_object(
    'project_id', v_project.id,
    'workspace_id', v_project.workspace_id,
    'key', v_project.key,
    'name', v_project.name,
    'status', v_project.status,
    'created', true
  );
exception
  when unique_violation then
    get stacked diagnostics v_constraint = constraint_name;
    if v_constraint = 'projects_workspace_key_key' then
      raise exception 'duplicate_project_key' using errcode = '23505', hint = 'opero';
    end if;
    raise exception 'create_project_failed' using errcode = 'P0001', hint = 'opero';
  when others then
    get stacked diagnostics v_hint = pg_exception_hint;
    if v_hint = 'opero' then
      raise;
    end if;
    if sqlstate in ('40P01', '40001', '55P03') then
      raise exception 'transaction_conflict' using errcode = sqlstate, hint = 'opero';
    end if;
    raise exception 'create_project_failed' using errcode = 'P0001', hint = 'opero';
end;
$$;

create or replace function public.update_project(
  p_project_id uuid,
  p_workspace_id uuid,
  p_expected_updated_at timestamptz,
  p_name text,
  p_description jsonb,
  p_goals text,
  p_start_date date,
  p_end_date date,
  p_color text,
  p_icon text
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_actor uuid;
  v_project public.projects%rowtype;
  v_name text;
  v_description jsonb;
  v_goals text;
  v_color text;
  v_icon text;
  v_hint text;
begin
  v_actor := private.require_authenticated_actor();

  if p_project_id is null or p_workspace_id is null or p_expected_updated_at is null then
    raise exception 'project_unavailable' using errcode = 'P0002', hint = 'opero';
  end if;

  select p.* into v_project
  from public.projects as p
  where p.id = p_project_id;

  if not found or v_project.workspace_id is distinct from p_workspace_id then
    raise exception 'project_unavailable' using errcode = 'P0002', hint = 'opero';
  end if;

  if private.can_read_project(v_project, v_actor) is not true then
    raise exception 'project_unavailable' using errcode = 'P0002', hint = 'opero';
  end if;

  if private.can_manage_project(v_project, v_actor) is not true then
    raise exception 'project_update_forbidden' using errcode = '42501', hint = 'opero';
  end if;

  perform private.lock_workspace(p_workspace_id);
  v_project := private.lock_project(p_project_id);
  perform private.lock_workspace_members(p_workspace_id, array[v_actor]);
  perform private.lock_project_members(p_project_id);

  if v_project.workspace_id is distinct from p_workspace_id
     or private.can_read_project(v_project, v_actor) is not true then
    raise exception 'project_unavailable' using errcode = 'P0002', hint = 'opero';
  end if;

  if private.can_manage_project(v_project, v_actor) is not true then
    raise exception 'project_update_forbidden' using errcode = '42501', hint = 'opero';
  end if;

  if v_project.archived_at is not null then
    raise exception 'project_archived' using errcode = '42501', hint = 'opero';
  end if;

  if v_project.updated_at is distinct from p_expected_updated_at then
    raise exception 'stale_project' using errcode = '40001', hint = 'opero';
  end if;

  v_name := private.normalize_project_name(p_name);
  v_description := private.normalize_project_description(p_description);
  v_goals := private.normalize_project_goals(p_goals);
  v_color := private.normalize_project_color(p_color);
  v_icon := private.normalize_project_icon(p_icon);
  perform private.assert_project_dates(p_start_date, p_end_date);

  if v_project.name is not distinct from v_name
     and v_project.description is not distinct from v_description
     and v_project.goals is not distinct from v_goals
     and v_project.start_date is not distinct from p_start_date
     and v_project.end_date is not distinct from p_end_date
     and v_project.color is not distinct from v_color
     and v_project.icon is not distinct from v_icon then
    return jsonb_build_object(
      'project_id', v_project.id,
      'workspace_id', v_project.workspace_id,
      'name', v_project.name,
      'updated_at', v_project.updated_at,
      'updated', false
    );
  end if;

  update public.projects as p
  set
    name = v_name,
    description = v_description,
    goals = v_goals,
    start_date = p_start_date,
    end_date = p_end_date,
    color = v_color,
    icon = v_icon
  where p.id = p_project_id
    and p.workspace_id = p_workspace_id
    and p.archived_at is null
    and p.updated_at = p_expected_updated_at
  returning * into v_project;

  if not found then
    raise exception 'stale_project' using errcode = '40001', hint = 'opero';
  end if;

  return jsonb_build_object(
    'project_id', v_project.id,
    'workspace_id', v_project.workspace_id,
    'name', v_project.name,
    'updated_at', v_project.updated_at,
    'updated', true
  );
exception
  when others then
    get stacked diagnostics v_hint = pg_exception_hint;
    if v_hint = 'opero' then
      raise;
    end if;
    if sqlstate in ('40P01', '40001', '55P03') then
      raise exception 'transaction_conflict' using errcode = sqlstate, hint = 'opero';
    end if;
    raise exception 'update_project_failed' using errcode = 'P0001', hint = 'opero';
end;
$$;

create or replace function public.add_project_members(
  p_project_id uuid,
  p_user_ids uuid[]
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_actor uuid;
  v_project public.projects%rowtype;
  v_user_ids uuid[];
  v_added integer := 0;
  v_hint text;
begin
  v_actor := private.require_authenticated_actor();

  if p_project_id is null then
    raise exception 'project_unavailable' using errcode = 'P0002', hint = 'opero';
  end if;

  select p.* into v_project from public.projects as p where p.id = p_project_id;
  if not found or private.can_read_project(v_project, v_actor) is not true then
    raise exception 'project_unavailable' using errcode = 'P0002', hint = 'opero';
  end if;
  if private.can_manage_project(v_project, v_actor) is not true then
    raise exception 'project_member_forbidden' using errcode = '42501', hint = 'opero';
  end if;

  perform private.lock_workspace(v_project.workspace_id);
  v_project := private.lock_project(p_project_id);
  v_user_ids := coalesce(p_user_ids, '{}'::uuid[]);
  perform private.lock_workspace_members(v_project.workspace_id, array[v_actor] || v_user_ids);
  perform private.lock_project_members(p_project_id);

  if private.can_read_project(v_project, v_actor) is not true then
    raise exception 'project_unavailable' using errcode = 'P0002', hint = 'opero';
  end if;
  if private.can_manage_project(v_project, v_actor) is not true then
    raise exception 'project_member_forbidden' using errcode = '42501', hint = 'opero';
  end if;
  if v_project.archived_at is not null then
    raise exception 'project_archived' using errcode = '42501', hint = 'opero';
  end if;

  perform private.require_workspace_member_ids(v_project.workspace_id, v_user_ids);

  select coalesce(array_agg(distinct candidate.user_id), '{}'::uuid[])
    into v_user_ids
  from unnest(v_user_ids) as candidate(user_id);

  insert into public.project_members (project_id, workspace_id, user_id, role, added_by)
  select p_project_id, v_project.workspace_id, candidate.user_id, 'member', v_actor
  from unnest(v_user_ids) as candidate(user_id)
  where not exists (
    select 1
    from public.project_members as m
    where m.project_id = p_project_id
      and m.user_id = candidate.user_id
  );

  get diagnostics v_added = row_count;
  perform private.assert_exactly_one_pm(p_project_id);

  return jsonb_build_object(
    'project_id', p_project_id,
    'added_count', v_added,
    'success', true
  );
exception
  when others then
    get stacked diagnostics v_hint = pg_exception_hint;
    if v_hint = 'opero' then
      raise;
    end if;
    if sqlstate in ('40P01', '40001', '55P03') then
      raise exception 'transaction_conflict' using errcode = sqlstate, hint = 'opero';
    end if;
    raise exception 'add_project_members_failed' using errcode = 'P0001', hint = 'opero';
end;
$$;

create or replace function public.remove_project_member(
  p_project_id uuid,
  p_target_user_id uuid
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_actor uuid;
  v_project public.projects%rowtype;
  v_role text;
  v_hint text;
begin
  v_actor := private.require_authenticated_actor();

  if p_project_id is null or p_target_user_id is null then
    raise exception 'project_unavailable' using errcode = 'P0002', hint = 'opero';
  end if;

  select p.* into v_project from public.projects as p where p.id = p_project_id;
  if not found or private.can_read_project(v_project, v_actor) is not true then
    raise exception 'project_unavailable' using errcode = 'P0002', hint = 'opero';
  end if;

  perform private.lock_workspace(v_project.workspace_id);
  v_project := private.lock_project(p_project_id);
  perform private.lock_workspace_members(
    v_project.workspace_id,
    array[v_actor, p_target_user_id]
  );
  perform private.lock_project_members(p_project_id);

  if private.can_read_project(v_project, v_actor) is not true then
    raise exception 'project_unavailable' using errcode = 'P0002', hint = 'opero';
  end if;

  if v_project.archived_at is null then
    if private.can_manage_project(v_project, v_actor) is not true then
      raise exception 'project_member_forbidden' using errcode = '42501', hint = 'opero';
    end if;
  elsif coalesce(public.is_workspace_admin(v_project.workspace_id), false) is not true then
    raise exception 'project_member_forbidden' using errcode = '42501', hint = 'opero';
  end if;

  select m.role into v_role
  from public.project_members as m
  where m.project_id = p_project_id
    and m.user_id = p_target_user_id;

  if not found then
    raise exception 'project_member_not_found' using errcode = 'P0002', hint = 'opero';
  end if;

  if v_role = 'pm' then
    raise exception 'pm_removal_forbidden' using errcode = '42501', hint = 'opero';
  end if;

  delete from public.project_members as m
  where m.project_id = p_project_id
    and m.user_id = p_target_user_id
    and m.role = 'member';

  if not found then
    raise exception 'project_member_not_found' using errcode = 'P0002', hint = 'opero';
  end if;

  perform private.assert_exactly_one_pm(p_project_id);

  return jsonb_build_object(
    'project_id', p_project_id,
    'user_id', p_target_user_id,
    'removed', true
  );
exception
  when others then
    get stacked diagnostics v_hint = pg_exception_hint;
    if v_hint = 'opero' then
      raise;
    end if;
    if sqlstate in ('40P01', '40001', '55P03') then
      raise exception 'transaction_conflict' using errcode = sqlstate, hint = 'opero';
    end if;
    raise exception 'remove_project_member_failed' using errcode = 'P0001', hint = 'opero';
end;
$$;

create or replace function public.replace_project_manager(
  p_project_id uuid,
  p_new_pm_user_id uuid
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_actor uuid;
  v_project public.projects%rowtype;
  v_current_pm uuid;
  v_hint text;
begin
  v_actor := private.require_authenticated_actor();

  if p_project_id is null or p_new_pm_user_id is null then
    raise exception 'project_unavailable' using errcode = 'P0002', hint = 'opero';
  end if;

  select p.* into v_project from public.projects as p where p.id = p_project_id;
  if not found
     or public.is_workspace_member(v_project.workspace_id) is not true
     or public.is_workspace_admin(v_project.workspace_id) is not true then
    raise exception 'project_unavailable' using errcode = 'P0002', hint = 'opero';
  end if;

  perform private.lock_workspace(v_project.workspace_id);
  v_project := private.lock_project(p_project_id);
  perform private.lock_workspace_members(
    v_project.workspace_id,
    array[v_actor, p_new_pm_user_id]
  );
  perform private.lock_project_members(p_project_id);
  perform private.require_workspace_admin(v_project.workspace_id, v_actor);

  if coalesce(private.project_pm_count(p_project_id), 0) <> 1 then
    raise exception 'project_pm_invariant_failed' using errcode = 'P0001', hint = 'opero';
  end if;

  perform private.require_workspace_member_ids(v_project.workspace_id, array[p_new_pm_user_id]);

  select m.user_id into v_current_pm
  from public.project_members as m
  where m.project_id = p_project_id
    and m.role = 'pm';

  if v_current_pm is null then
    raise exception 'project_pm_invariant_failed' using errcode = 'P0001', hint = 'opero';
  end if;

  if v_current_pm is not distinct from p_new_pm_user_id then
    return jsonb_build_object(
      'project_id', p_project_id,
      'pm_user_id', v_current_pm,
      'changed', false
    );
  end if;

  if not exists (
    select 1
    from public.project_members as m
    where m.project_id = p_project_id
      and m.user_id = p_new_pm_user_id
  ) then
    insert into public.project_members (project_id, workspace_id, user_id, role, added_by)
    values (p_project_id, v_project.workspace_id, p_new_pm_user_id, 'member', v_actor);
  end if;

  update public.project_members as m
  set role = 'member'
  where m.project_id = p_project_id
    and m.user_id = v_current_pm
    and m.role = 'pm';

  update public.project_members as m
  set role = 'pm'
  where m.project_id = p_project_id
    and m.user_id = p_new_pm_user_id
    and m.role = 'member';

  perform private.assert_exactly_one_pm(p_project_id);

  return jsonb_build_object(
    'project_id', p_project_id,
    'pm_user_id', p_new_pm_user_id,
    'previous_pm_user_id', v_current_pm,
    'changed', true
  );
exception
  when others then
    get stacked diagnostics v_hint = pg_exception_hint;
    if v_hint = 'opero' then
      raise;
    end if;
    if sqlstate in ('40P01', '40001', '55P03') then
      raise exception 'transaction_conflict' using errcode = sqlstate, hint = 'opero';
    end if;
    raise exception 'replace_project_manager_failed' using errcode = 'P0001', hint = 'opero';
end;
$$;

alter function public.create_project(uuid, text, uuid, date, text, text, text, text, jsonb, text, date, uuid[]) owner to postgres;
alter function public.update_project(uuid, uuid, timestamptz, text, jsonb, text, date, date, text, text) owner to postgres;
alter function public.add_project_members(uuid, uuid[]) owner to postgres;
alter function public.remove_project_member(uuid, uuid) owner to postgres;
alter function public.replace_project_manager(uuid, uuid) owner to postgres;

revoke all on function public.create_project(uuid, text, uuid, date, text, text, text, text, jsonb, text, date, uuid[])
  from public, anon, authenticated, service_role;
revoke all on function public.update_project(uuid, uuid, timestamptz, text, jsonb, text, date, date, text, text)
  from public, anon, authenticated, service_role;
revoke all on function public.add_project_members(uuid, uuid[])
  from public, anon, authenticated, service_role;
revoke all on function public.remove_project_member(uuid, uuid)
  from public, anon, authenticated, service_role;
revoke all on function public.replace_project_manager(uuid, uuid)
  from public, anon, authenticated, service_role;

grant execute on function public.create_project(uuid, text, uuid, date, text, text, text, text, jsonb, text, date, uuid[]) to authenticated;
grant execute on function public.update_project(uuid, uuid, timestamptz, text, jsonb, text, date, date, text, text) to authenticated;
grant execute on function public.add_project_members(uuid, uuid[]) to authenticated;
grant execute on function public.remove_project_member(uuid, uuid) to authenticated;
grant execute on function public.replace_project_manager(uuid, uuid) to authenticated;

comment on function public.create_project(uuid, text, uuid, date, text, text, text, text, jsonb, text, date, uuid[]) is
  'Creates a project, its PM and optional ordinary members in one transaction. Actor is auth.uid(). Workspace Admin only.';
comment on function public.update_project(uuid, uuid, timestamptz, text, jsonb, text, date, date, text, text) is
  'Updates permitted project fields for a Workspace Admin or assigned PM. Requires the exact expected updated_at token. Archived projects are rejected.';
comment on function public.add_project_members(uuid, uuid[]) is
  'Adds ordinary project members atomically. Existing assignments, including the PM, remain unchanged.';
comment on function public.remove_project_member(uuid, uuid) is
  'Removes an ordinary project member. The current PM cannot be removed. Archived removal is Admin-only.';
comment on function public.replace_project_manager(uuid, uuid) is
  'Admin-only atomic PM replacement. The previous PM remains a member. Selecting the current PM is a no-op. Archived projects are allowed.';

commit;
