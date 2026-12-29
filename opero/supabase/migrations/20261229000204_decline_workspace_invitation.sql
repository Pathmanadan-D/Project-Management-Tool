-- Sprint 2 / Task 9.10 — Verified invitee decline
--
-- Status: PROPOSED. Not applied. Awaiting review and approval.
-- Depends on: 20261229000203_get_my_pending_invitations.sql.
-- Lock order: workspace, invitation (matches accept_invitation).
-- Changes only invitations.status. No membership, preference or notification writes.
-- Apply manually in the Supabase SQL Editor only after review and approval.

begin;

create function public.decline_workspace_invitation(p_invitation_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_email text;
  v_workspace_id uuid;
  v_invitation public.invitations%rowtype;
  v_hint text;
begin
  if v_actor is null then
    raise exception 'authentication_required' using errcode = '42501', hint = 'opero';
  end if;

  v_email := public.current_verified_email();
  if v_email is null or v_email = '' then
    raise exception 'verified_email_required' using errcode = '42501', hint = 'opero';
  end if;

  -- Discover the workspace without locking or revealing foreign invitations.
  select i.workspace_id into v_workspace_id
  from public.invitations as i
  where i.id = p_invitation_id
    and i.email = lower(btrim(v_email));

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

  if auth.uid() is distinct from v_actor then
    raise exception 'authentication_required' using errcode = '42501', hint = 'opero';
  end if;

  v_email := public.current_verified_email();
  if v_email is null or v_email = '' then
    raise exception 'verified_email_required' using errcode = '42501', hint = 'opero';
  end if;

  if v_invitation.email is distinct from lower(btrim(v_email)) then
    raise exception 'invitation_unavailable' using errcode = '42501', hint = 'opero';
  end if;

  if v_invitation.status is distinct from 'pending' then
    raise exception 'invitation_not_pending' using errcode = '22023', hint = 'opero';
  end if;

  if v_invitation.expires_at <= clock_timestamp() then
    raise exception 'invitation_expired' using errcode = '22023', hint = 'opero';
  end if;

  update public.invitations as i
  set status = 'declined'
  where i.id = v_invitation.id
    and i.status = 'pending';

  if not found then
    raise exception 'invitation_unavailable' using errcode = '42501', hint = 'opero';
  end if;

  return jsonb_build_object('id', v_invitation.id, 'status', 'declined');
exception
  when others then
    get stacked diagnostics v_hint = pg_exception_hint;
    if v_hint = 'opero' then
      raise;
    end if;
    if sqlstate in ('40P01', '40001', '55P03') then
      raise exception 'transaction_conflict' using errcode = sqlstate, hint = 'opero';
    end if;
    raise exception 'decline_workspace_invitation_failed' using errcode = 'P0001', hint = 'opero';
end;
$$;

alter function public.decline_workspace_invitation(uuid) owner to postgres;
revoke all on function public.decline_workspace_invitation(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.decline_workspace_invitation(uuid) to authenticated;

comment on function public.decline_workspace_invitation(uuid) is
  'Allows the verified invitee to decline a live pending invitation without changing membership.';

commit;
