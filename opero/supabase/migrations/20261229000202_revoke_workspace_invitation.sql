-- Sprint 2 / Task 9.3 — Admin-only invitation revocation
--
-- Status: PROPOSED. Not applied. Awaiting review and approval.
-- Depends on: 20261229000201_create_workspace_invitation.sql.
-- Lock order: workspace, invitation, membership (matches accept_invitation).
-- Apply manually in the Supabase SQL Editor only after review and approval.

begin;

create function public.revoke_workspace_invitation(p_invitation_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_workspace_id uuid;
  v_invitation public.invitations%rowtype;
  v_hint text;
begin
  if v_actor is null then
    raise exception 'authentication_required' using errcode = '42501', hint = 'opero';
  end if;

  -- Discover the workspace without locking or revealing foreign invitations.
  select i.workspace_id into v_workspace_id
  from public.invitations as i
  where i.id = p_invitation_id
    and public.is_workspace_admin(i.workspace_id);

  if not found then
    raise exception 'invitation_unavailable' using errcode = '42501', hint = 'opero';
  end if;

  perform 1
  from public.workspaces as w
  where w.id = v_workspace_id
  for no key update;

  if not found then
    raise exception 'invitation_unavailable' using errcode = '42501', hint = 'opero';
  end if;

  select i.* into v_invitation
  from public.invitations as i
  where i.id = p_invitation_id
  for update;

  if not found or v_invitation.workspace_id is distinct from v_workspace_id then
    raise exception 'invitation_unavailable' using errcode = '42501', hint = 'opero';
  end if;

  perform 1
  from public.workspace_members as m
  where m.workspace_id = v_workspace_id
    and m.user_id = v_actor
  for no key update;

  if auth.uid() is distinct from v_actor
     or not coalesce(public.is_workspace_admin(v_workspace_id), false) then
    raise exception 'invitation_unavailable' using errcode = '42501', hint = 'opero';
  end if;

  if v_invitation.status is distinct from 'pending' then
    raise exception 'invitation_not_pending' using errcode = '22023', hint = 'opero';
  end if;

  if v_invitation.expires_at <= clock_timestamp() then
    raise exception 'invitation_expired' using errcode = '22023', hint = 'opero';
  end if;

  update public.invitations as i
  set status = 'revoked'
  where i.id = v_invitation.id
    and i.status = 'pending';

  if not found then
    raise exception 'invitation_unavailable' using errcode = '42501', hint = 'opero';
  end if;

  return jsonb_build_object('id', v_invitation.id, 'status', 'revoked');
exception
  when others then
    get stacked diagnostics v_hint = pg_exception_hint;
    if v_hint = 'opero' then
      raise;
    end if;
    if sqlstate in ('40P01', '40001', '55P03') then
      raise exception 'transaction_conflict' using errcode = sqlstate, hint = 'opero';
    end if;
    raise exception 'revoke_workspace_invitation_failed' using errcode = 'P0001', hint = 'opero';
end;
$$;

alter function public.revoke_workspace_invitation(uuid) owner to postgres;
revoke all on function public.revoke_workspace_invitation(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.revoke_workspace_invitation(uuid) to authenticated;

comment on function public.revoke_workspace_invitation(uuid) is
  'Allows a current workspace Admin to revoke a live pending invitation while keeping its history.';

commit;
