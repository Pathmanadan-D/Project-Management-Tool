-- Sprint 3 / Phase 2 — Additive File 31 stale_project SQLSTATE correction
--
-- Status: PREPARED for review. Not applied.
-- Depends on applied Files 28 and 29.
-- Replaces public.update_project, change_project_status, archive_project,
-- restore_project and delete_project without changing signatures, authorization,
-- locking, validation, atomicity, ownership, search_path or EXECUTE grants.
-- Only explicit stale_project business errors change from SQLSTATE 40001 to PT409.
-- The stale_project message and hint = 'opero' are preserved.
-- Genuine serialization and lock-conflict handling remains:
--   if sqlstate in ('40P01', '40001', '55P03') then
--     raise exception 'transaction_conflict' using errcode = sqlstate, hint = 'opero';
-- Do not modify applied Files 27-30. Do not change the shared updated_at trigger.
-- Apply manually in the Supabase SQL Editor only after review and approval.

begin;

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
    raise exception 'stale_project' using errcode = 'PT409', hint = 'opero';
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
    raise exception 'stale_project' using errcode = 'PT409', hint = 'opero';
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
    raise exception 'stale_project' using errcode = 'PT409', hint = 'opero';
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
    raise exception 'stale_project' using errcode = 'PT409', hint = 'opero';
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
    raise exception 'stale_project' using errcode = 'PT409', hint = 'opero';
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
    raise exception 'stale_project' using errcode = 'PT409', hint = 'opero';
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

alter function public.update_project(uuid, uuid, timestamptz, text, jsonb, text, date, date, text, text) owner to postgres;
alter function public.change_project_status(uuid, uuid, text) owner to postgres;
alter function public.archive_project(uuid, uuid) owner to postgres;
alter function public.restore_project(uuid, uuid) owner to postgres;
alter function public.delete_project(uuid, uuid, text) owner to postgres;

revoke all on function public.update_project(uuid, uuid, timestamptz, text, jsonb, text, date, date, text, text)
  from public, anon, authenticated, service_role;
revoke all on function public.change_project_status(uuid, uuid, text)
  from public, anon, authenticated, service_role;
revoke all on function public.archive_project(uuid, uuid)
  from public, anon, authenticated, service_role;
revoke all on function public.restore_project(uuid, uuid)
  from public, anon, authenticated, service_role;
revoke all on function public.delete_project(uuid, uuid, text)
  from public, anon, authenticated, service_role;

grant execute on function public.update_project(uuid, uuid, timestamptz, text, jsonb, text, date, date, text, text) to authenticated;
grant execute on function public.change_project_status(uuid, uuid, text) to authenticated;
grant execute on function public.archive_project(uuid, uuid) to authenticated;
grant execute on function public.restore_project(uuid, uuid) to authenticated;
grant execute on function public.delete_project(uuid, uuid, text) to authenticated;

comment on function public.update_project(uuid, uuid, timestamptz, text, jsonb, text, date, date, text, text) is
  'Updates permitted project fields for a Workspace Admin or assigned PM. Requires the exact expected updated_at token. Archived projects are rejected.';
comment on function public.change_project_status(uuid, uuid, text) is
  'Changes project lifecycle status for a Workspace Admin or assigned PM. Archived projects are rejected. Same-status requests are a no-op.';
comment on function public.archive_project(uuid, uuid) is
  'Archives a project for a Workspace Admin or assigned PM. Preserves status, completion data and memberships. Repeated archive is a no-op.';
comment on function public.restore_project(uuid, uuid) is
  'Restores an archived project for a Workspace Admin or assigned PM. Does not reopen a completed project. Repeated restore is a no-op.';
comment on function public.delete_project(uuid, uuid, text) is
  'Permanently deletes an archived project and its memberships. Workspace Admin only. Requires the exact current stored project name.';

commit;