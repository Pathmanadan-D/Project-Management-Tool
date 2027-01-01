-- Sprint 3 / Phase 2 Batch B — Task 2.8 workspace member removal integration
--
-- Status: PREPARED for review. Not applied.
-- Depends on: 20270101000201_create_project_batch_b_lifecycle_operations.sql
-- Replaces public.remove_workspace_member(uuid, uuid) without changing its
-- signature or success contract. Preserves Sprint 2 Admin authorization,
-- owner protection, self-removal protection, profile handling,
-- last_workspace_id cleanup and onboarding cleanup.
-- Lock order: workspace -> affected projects -> workspace memberships ->
-- project memberships -> profile -> onboarding.
-- If the target is PM of any project in the workspace, including archived
-- projects, removal is blocked and ordinary memberships are left unchanged.
-- Apply manually in the Supabase SQL Editor only after review and approval.

begin;

create or replace function public.remove_workspace_member(
  p_workspace_id uuid,
  p_target_user_id uuid
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_owner uuid;
  v_target public.workspace_members%rowtype;
  v_project_ids uuid[];
  v_blocking jsonb;
  v_hint text;
begin
  if v_actor is null then
    raise exception 'authentication_required' using errcode = '42501', hint = 'opero';
  end if;

  if p_workspace_id is null
     or public.is_workspace_member(p_workspace_id) is not true
     or public.is_workspace_admin(p_workspace_id) is not true then
    raise exception 'workspace_admin_required' using errcode = '42501', hint = 'opero';
  end if;

  perform private.lock_workspace(p_workspace_id);

  select w.owner_id into v_owner
  from public.workspaces as w
  where w.id = p_workspace_id;

  if not found then
    raise exception 'workspace_admin_required' using errcode = '42501', hint = 'opero';
  end if;

  select coalesce(array_agg(distinct affected.project_id order by affected.project_id), '{}'::uuid[])
    into v_project_ids
  from public.project_members as affected
  where affected.workspace_id = p_workspace_id
    and affected.user_id = p_target_user_id;

  perform private.lock_projects(v_project_ids);

  perform 1
  from public.workspace_members as m
  where m.workspace_id = p_workspace_id
    and m.user_id in (v_actor, p_target_user_id)
  order by m.user_id
  for no key update;

  perform 1
  from public.project_members as m
  where m.workspace_id = p_workspace_id
    and m.project_id = any (v_project_ids)
  order by m.project_id, m.user_id
  for update;

  if auth.uid() is distinct from v_actor
     or public.is_workspace_member(p_workspace_id) is not true
     or public.is_workspace_admin(p_workspace_id) is not true then
    raise exception 'workspace_admin_required' using errcode = '42501', hint = 'opero';
  end if;

  select m.* into v_target
  from public.workspace_members as m
  where m.workspace_id = p_workspace_id
    and m.user_id = p_target_user_id;

  if not found then
    raise exception 'workspace_member_not_found' using errcode = 'P0002', hint = 'opero';
  end if;

  if v_target.user_id = v_owner then
    raise exception 'workspace_owner_protected' using errcode = '42501', hint = 'opero';
  end if;

  if v_target.user_id = v_actor then
    raise exception 'self_removal_forbidden' using errcode = '42501', hint = 'opero';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'project_id', p.id,
        'name', p.name,
        'key', p.key,
        'archived', p.archived_at is not null
      )
      order by p.id
    ),
    '[]'::jsonb
  )
    into v_blocking
  from public.project_members as m
  join public.projects as p
    on p.id = m.project_id
   and p.workspace_id = m.workspace_id
  where m.workspace_id = p_workspace_id
    and m.user_id = v_target.user_id
    and m.role = 'pm';

  if v_blocking is not null and v_blocking <> '[]'::jsonb then
    raise exception 'pm_replacement_required'
      using errcode = 'P0001', hint = 'opero', detail = v_blocking::text;
  end if;

  perform 1
  from public.profiles as p
  where p.id = v_target.user_id
  for no key update;

  if not found then
    raise exception 'profile_required' using errcode = '42501', hint = 'opero';
  end if;

  perform 1
  from public.workspace_onboarding as o
  where o.workspace_id = p_workspace_id
    and o.user_id = v_target.user_id
  for update;

  delete from public.project_members as m
  where m.workspace_id = p_workspace_id
    and m.user_id = v_target.user_id
    and m.role = 'member';

  delete from public.workspace_members as m
  where m.id = v_target.id
    and m.workspace_id = p_workspace_id;

  if not found then
    raise exception 'workspace_member_not_found' using errcode = 'P0002', hint = 'opero';
  end if;

  update public.profiles as p
  set last_workspace_id = null
  where p.id = v_target.user_id
    and p.last_workspace_id = p_workspace_id;

  delete from public.workspace_onboarding as o
  where o.workspace_id = p_workspace_id
    and o.user_id = v_target.user_id;

  return jsonb_build_object(
    'workspace_id', p_workspace_id,
    'user_id', v_target.user_id,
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
    raise exception 'remove_workspace_member_failed' using errcode = 'P0001', hint = 'opero';
end;
$$;

alter function public.remove_workspace_member(uuid, uuid) owner to postgres;
revoke all on function public.remove_workspace_member(uuid, uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.remove_workspace_member(uuid, uuid) to authenticated;

comment on function public.remove_workspace_member(uuid, uuid) is
  'Allows a workspace Admin to remove another non-owner member. Blocks removal when the target is PM of any project in the workspace, including archived projects. Otherwise removes ordinary project memberships atomically with the workspace membership and clears that workspace preference and onboarding state.';

commit;
