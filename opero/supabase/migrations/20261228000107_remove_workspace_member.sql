-- Sprint 2 / Task 2.7 — Atomic workspace member removal
--
-- Status: PROPOSED. Not applied. Awaiting review and approval.
-- Depends on: 20261228000106_add_role_changed_notification.sql.
-- Apply manually in the Supabase SQL Editor only after review and approval.

begin;

create function public.remove_workspace_member(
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
  v_hint text;
begin
  if v_actor is null then
    raise exception 'authentication_required' using errcode = '42501', hint = 'opero';
  end if;

  if not coalesce(public.is_workspace_member(p_workspace_id), false)
     or not coalesce(public.is_workspace_admin(p_workspace_id), false) then
    raise exception 'workspace_admin_required' using errcode = '42501', hint = 'opero';
  end if;

  select w.owner_id into v_owner
  from public.workspaces as w
  where w.id = p_workspace_id
  for no key update;

  if not found then
    raise exception 'workspace_admin_required' using errcode = '42501', hint = 'opero';
  end if;

  perform 1
  from public.workspace_members as m
  where m.workspace_id = p_workspace_id
    and m.user_id in (v_actor, p_target_user_id)
  order by m.user_id
  for no key update;

  if auth.uid() is distinct from v_actor
     or not coalesce(public.is_workspace_member(p_workspace_id), false)
     or not coalesce(public.is_workspace_admin(p_workspace_id), false) then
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
  'Allows a workspace Admin to remove another non-owner member and clear that workspace preference and onboarding state.';

commit;
