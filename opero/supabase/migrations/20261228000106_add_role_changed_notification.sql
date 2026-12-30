-- Sprint 2 / Task 2.6 — Add role-changed notification
--
-- Status: PROPOSED. Not applied. Awaiting review and approval.
-- Depends on: 20261228000105_change_workspace_member_role.sql.
-- Preserves Task 2.5 authorization, owner protection and locking.
-- Apply manually in the Supabase SQL Editor only after review and approval.

begin;

create or replace function public.change_workspace_member_role(
  p_workspace_id uuid,
  p_target_user_id uuid,
  p_role text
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

  -- Avoid letting unauthorized callers take workspace locks.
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

  if p_role is null or p_role not in ('admin', 'member') then
    raise exception 'invalid_workspace_role' using errcode = '22023', hint = 'opero';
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
    raise exception 'self_role_change_forbidden' using errcode = '42501', hint = 'opero';
  end if;

  if v_target.role = p_role then
    return jsonb_build_object(
      'workspace_id', p_workspace_id,
      'user_id', v_target.user_id,
      'role', v_target.role,
      'changed', false
    );
  end if;

  update public.workspace_members as m
  set role = p_role
  where m.id = v_target.id
    and m.workspace_id = p_workspace_id;

  if not found then
    raise exception 'workspace_member_not_found' using errcode = 'P0002', hint = 'opero';
  end if;

  perform private.create_notification(
    v_target.user_id,
    p_workspace_id,
    'role_changed',
    'workspace_member',
    v_target.id
  );

  return jsonb_build_object(
    'workspace_id', p_workspace_id,
    'user_id', v_target.user_id,
    'role', p_role,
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
    raise exception 'change_workspace_member_role_failed' using errcode = 'P0001', hint = 'opero';
end;
$$;

alter function public.change_workspace_member_role(uuid, uuid, text) owner to postgres;
revoke all on function public.change_workspace_member_role(uuid, uuid, text)
  from public, anon, authenticated, service_role;
grant execute on function public.change_workspace_member_role(uuid, uuid, text) to authenticated;

comment on function public.change_workspace_member_role(uuid, uuid, text) is
  'Allows a workspace Admin to change another non-owner member role, identified by user ID.';

commit;
