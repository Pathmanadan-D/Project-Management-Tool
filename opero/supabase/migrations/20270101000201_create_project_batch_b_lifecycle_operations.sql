-- Sprint 3 / Phase 2 Batch B — Lifecycle operations for Tasks 2.5–2.7
--
-- Status: PREPARED for review. Not applied.
-- Depends on: 20270101000102_create_project_batch_a_operations.sql
-- Reuses Batch A private authorization, locking and exactly-one-PM helpers.
-- Lock order: workspace -> project -> workspace memberships -> project memberships.
-- Actor identity comes only from auth.uid(). Direct table writes remain blocked.
-- Archive and restore preserve lifecycle status, completion data and memberships.
-- Permanent deletion is Admin-only, archived-only and requires an exact stored-name match.
-- Apply manually in the Supabase SQL Editor only after review and approval.

begin;

create or replace function private.allowed_project_status_transition(
  p_current_status text,
  p_next_status text
)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select
    p_current_status is not null
    and p_next_status is not null
    and (
      (p_current_status = 'planned' and p_next_status in ('active', 'on_hold'))
      or (p_current_status = 'active' and p_next_status in ('on_hold', 'completed'))
      or (p_current_status = 'on_hold' and p_next_status in ('planned', 'active'))
      or (p_current_status = 'completed' and p_next_status = 'active')
    );
$$;

create or replace function private.lock_projects(p_project_ids uuid[])
returns void
language plpgsql
volatile
set search_path = ''
as $$
begin
  if p_project_ids is null or cardinality(p_project_ids) = 0 then
    return;
  end if;

  perform 1
  from public.projects as p
  where p.id = any (p_project_ids)
  order by p.id
  for no key update;
end;
$$;

alter function private.allowed_project_status_transition(text, text) owner to postgres;
alter function private.lock_projects(uuid[]) owner to postgres;

revoke all on function private.allowed_project_status_transition(text, text)
  from public, anon, authenticated, service_role;
revoke all on function private.lock_projects(uuid[])
  from public, anon, authenticated, service_role;

create or replace function public.change_project_status(
  p_project_id uuid,
  p_workspace_id uuid,
  p_status text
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
  v_completed_at timestamptz;
  v_hint text;
begin
  v_actor := private.require_authenticated_actor();

  if p_project_id is null or p_workspace_id is null then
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
    raise exception 'project_status_forbidden' using errcode = '42501', hint = 'opero';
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
    raise exception 'project_status_forbidden' using errcode = '42501', hint = 'opero';
  end if;

  if v_project.archived_at is not null then
    raise exception 'project_archived' using errcode = '42501', hint = 'opero';
  end if;

  if p_status is null or p_status not in ('planned', 'active', 'on_hold', 'completed') then
    raise exception 'invalid_project_status' using errcode = '22023', hint = 'opero';
  end if;

  if v_project.status is not distinct from p_status then
    return jsonb_build_object(
      'project_id', v_project.id,
      'workspace_id', v_project.workspace_id,
      'status', v_project.status,
      'completed_at', v_project.completed_at,
      'updated_at', v_project.updated_at,
      'changed', false
    );
  end if;

  if private.allowed_project_status_transition(v_project.status, p_status) is not true then
    raise exception 'invalid_project_status_transition' using errcode = '22023', hint = 'opero';
  end if;

  if p_status = 'completed' then
    v_completed_at := clock_timestamp();
  else
    v_completed_at := null;
  end if;

  update public.projects as p
  set
    status = p_status,
    completed_at = v_completed_at
  where p.id = p_project_id
    and p.workspace_id = p_workspace_id
    and p.archived_at is null
    and p.status = v_project.status
  returning * into v_project;

  if not found then
    raise exception 'stale_project' using errcode = '40001', hint = 'opero';
  end if;

  return jsonb_build_object(
    'project_id', v_project.id,
    'workspace_id', v_project.workspace_id,
    'status', v_project.status,
    'completed_at', v_project.completed_at,
    'updated_at', v_project.updated_at,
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
    raise exception 'change_project_status_failed' using errcode = 'P0001', hint = 'opero';
end;
$$;

create or replace function public.archive_project(
  p_project_id uuid,
  p_workspace_id uuid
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
  v_hint text;
begin
  v_actor := private.require_authenticated_actor();

  if p_project_id is null or p_workspace_id is null then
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
    raise exception 'project_archive_forbidden' using errcode = '42501', hint = 'opero';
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
    raise exception 'project_archive_forbidden' using errcode = '42501', hint = 'opero';
  end if;

  if v_project.archived_at is not null then
    return jsonb_build_object(
      'project_id', v_project.id,
      'workspace_id', v_project.workspace_id,
      'status', v_project.status,
      'completed_at', v_project.completed_at,
      'archived_at', v_project.archived_at,
      'updated_at', v_project.updated_at,
      'changed', false
    );
  end if;

  update public.projects as p
  set archived_at = clock_timestamp()
  where p.id = p_project_id
    and p.workspace_id = p_workspace_id
    and p.archived_at is null
  returning * into v_project;

  if not found then
    raise exception 'stale_project' using errcode = '40001', hint = 'opero';
  end if;

  return jsonb_build_object(
    'project_id', v_project.id,
    'workspace_id', v_project.workspace_id,
    'status', v_project.status,
    'completed_at', v_project.completed_at,
    'archived_at', v_project.archived_at,
    'updated_at', v_project.updated_at,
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
    raise exception 'archive_project_failed' using errcode = 'P0001', hint = 'opero';
end;
$$;

create or replace function public.restore_project(
  p_project_id uuid,
  p_workspace_id uuid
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
  v_hint text;
begin
  v_actor := private.require_authenticated_actor();

  if p_project_id is null or p_workspace_id is null then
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
    raise exception 'project_restore_forbidden' using errcode = '42501', hint = 'opero';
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
    raise exception 'project_restore_forbidden' using errcode = '42501', hint = 'opero';
  end if;

  if v_project.archived_at is null then
    return jsonb_build_object(
      'project_id', v_project.id,
      'workspace_id', v_project.workspace_id,
      'status', v_project.status,
      'completed_at', v_project.completed_at,
      'archived_at', v_project.archived_at,
      'updated_at', v_project.updated_at,
      'changed', false
    );
  end if;

  update public.projects as p
  set archived_at = null
  where p.id = p_project_id
    and p.workspace_id = p_workspace_id
    and p.archived_at is not null
  returning * into v_project;

  if not found then
    raise exception 'stale_project' using errcode = '40001', hint = 'opero';
  end if;

  return jsonb_build_object(
    'project_id', v_project.id,
    'workspace_id', v_project.workspace_id,
    'status', v_project.status,
    'completed_at', v_project.completed_at,
    'archived_at', v_project.archived_at,
    'updated_at', v_project.updated_at,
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
    raise exception 'restore_project_failed' using errcode = 'P0001', hint = 'opero';
end;
$$;

create or replace function public.delete_project(
  p_project_id uuid,
  p_workspace_id uuid,
  p_confirm_name text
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
  v_hint text;
begin
  v_actor := private.require_authenticated_actor();

  if p_project_id is null or p_workspace_id is null then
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

  if public.is_workspace_admin(v_project.workspace_id) is not true then
    raise exception 'project_delete_forbidden' using errcode = '42501', hint = 'opero';
  end if;

  perform private.lock_workspace(p_workspace_id);
  v_project := private.lock_project(p_project_id);
  perform private.lock_workspace_members(p_workspace_id, array[v_actor]);
  perform private.lock_project_members(p_project_id);
  perform private.require_workspace_admin(p_workspace_id, v_actor);

  if v_project.workspace_id is distinct from p_workspace_id
     or private.can_read_project(v_project, v_actor) is not true then
    raise exception 'project_unavailable' using errcode = 'P0002', hint = 'opero';
  end if;

  if v_project.archived_at is null then
    raise exception 'project_not_archived' using errcode = '42501', hint = 'opero';
  end if;

  if p_confirm_name is null or p_confirm_name is distinct from v_project.name then
    raise exception 'project_name_confirmation_mismatch' using errcode = '22023', hint = 'opero';
  end if;

  delete from public.projects as p
  where p.id = p_project_id
    and p.workspace_id = p_workspace_id
    and p.archived_at is not null
    and p.name = p_confirm_name;

  if not found then
    raise exception 'stale_project' using errcode = '40001', hint = 'opero';
  end if;

  return jsonb_build_object(
    'project_id', p_project_id,
    'workspace_id', p_workspace_id,
    'deleted', true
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
    raise exception 'delete_project_failed' using errcode = 'P0001', hint = 'opero';
end;
$$;

alter function public.change_project_status(uuid, uuid, text) owner to postgres;
alter function public.archive_project(uuid, uuid) owner to postgres;
alter function public.restore_project(uuid, uuid) owner to postgres;
alter function public.delete_project(uuid, uuid, text) owner to postgres;

revoke all on function public.change_project_status(uuid, uuid, text)
  from public, anon, authenticated, service_role;
revoke all on function public.archive_project(uuid, uuid)
  from public, anon, authenticated, service_role;
revoke all on function public.restore_project(uuid, uuid)
  from public, anon, authenticated, service_role;
revoke all on function public.delete_project(uuid, uuid, text)
  from public, anon, authenticated, service_role;

grant execute on function public.change_project_status(uuid, uuid, text) to authenticated;
grant execute on function public.archive_project(uuid, uuid) to authenticated;
grant execute on function public.restore_project(uuid, uuid) to authenticated;
grant execute on function public.delete_project(uuid, uuid, text) to authenticated;

comment on function public.change_project_status(uuid, uuid, text) is
  'Changes project lifecycle status for a Workspace Admin or assigned PM. Archived projects are rejected. Same-status requests are a no-op.';
comment on function public.archive_project(uuid, uuid) is
  'Archives a project for a Workspace Admin or assigned PM. Preserves status, completion data and memberships. Repeated archive is a no-op.';
comment on function public.restore_project(uuid, uuid) is
  'Restores an archived project for a Workspace Admin or assigned PM. Does not reopen a completed project. Repeated restore is a no-op.';
comment on function public.delete_project(uuid, uuid, text) is
  'Permanently deletes an archived project and its memberships. Workspace Admin only. Requires the exact current stored project name.';

commit;
