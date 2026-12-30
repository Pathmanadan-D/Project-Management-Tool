-- Sprint 2 / Task 2.4 — Add invitation-accepted notification
--
-- Status: PROPOSED. Not applied. Awaiting review and approval.
-- Depends on: 20261228000103_accept_invitation.sql.
-- Preserves Task 2.3 authentication, validation and locking.
-- Apply manually in the Supabase SQL Editor only after review and approval.

begin;

create or replace function public.accept_invitation(p_invitation_id uuid)
returns uuid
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
  v_constraint text;
  v_hint text;
begin
  if v_actor is null then
    raise exception 'authentication_required' using errcode = '42501', hint = 'opero';
  end if;

  if not exists (select 1 from public.profiles as p where p.id = v_actor) then
    raise exception 'profile_required' using errcode = '42501', hint = 'opero';
  end if;

  v_email := public.current_verified_email();
  if v_email is null or v_email = '' then
    raise exception 'verified_email_required' using errcode = '42501', hint = 'opero';
  end if;

  -- Discover the workspace without locking. Do not reveal invitations addressed
  -- to another user.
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

  perform 1
  from public.workspace_members as m
  where m.workspace_id = v_workspace_id
    and m.user_id in (v_actor, v_invitation.invited_by)
  order by m.user_id
  for no key update;

  perform 1
  from public.profiles as p
  where p.id = v_actor
  for no key update;

  if not found then
    raise exception 'profile_required' using errcode = '42501', hint = 'opero';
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

  if v_invitation.expires_at is null or v_invitation.expires_at <= clock_timestamp() then
    raise exception 'invitation_expired' using errcode = '22023', hint = 'opero';
  end if;

  if v_invitation.role is distinct from 'member' then
    raise exception 'invalid_invitation_role' using errcode = '22023', hint = 'opero';
  end if;

  if public.is_workspace_member(v_workspace_id) then
    raise exception 'already_workspace_member' using errcode = '23505', hint = 'opero';
  end if;

  begin
    insert into public.workspace_members (workspace_id, user_id, role, invited_by)
    values (v_workspace_id, v_actor, 'member', v_invitation.invited_by);
  exception
    when unique_violation then
      get stacked diagnostics v_constraint = constraint_name;
      if v_constraint = 'workspace_members_workspace_user_key' then
        raise exception 'already_workspace_member' using errcode = '23505', hint = 'opero';
      end if;
      raise;
  end;

  update public.invitations as i
  set status = 'accepted',
      accepted_by = v_actor,
      accepted_at = clock_timestamp()
  where i.id = v_invitation.id;

  if not found then
    raise exception 'invitation_unavailable' using errcode = '42501', hint = 'opero';
  end if;

  update public.profiles as p
  set last_workspace_id = v_workspace_id
  where p.id = v_actor;

  if not found then
    raise exception 'profile_required' using errcode = '42501', hint = 'opero';
  end if;

  if exists (
    select 1
    from public.workspace_members as m
    where m.workspace_id = v_workspace_id
      and m.user_id = v_invitation.invited_by
  ) then
    perform private.create_notification(
      v_invitation.invited_by,
      v_workspace_id,
      'invitation_accepted',
      'invitation',
      v_invitation.id
    );
  end if;

  return v_workspace_id;
exception
  when others then
    get stacked diagnostics v_hint = pg_exception_hint;
    if v_hint = 'opero' then
      raise;
    end if;
    if sqlstate in ('40P01', '40001', '55P03') then
      raise exception 'transaction_conflict' using errcode = sqlstate, hint = 'opero';
    end if;
    raise exception 'accept_invitation_failed' using errcode = 'P0001', hint = 'opero';
end;
$$;

alter function public.accept_invitation(uuid) owner to postgres;
revoke all on function public.accept_invitation(uuid) from public, anon, authenticated, service_role;
grant execute on function public.accept_invitation(uuid) to authenticated;

comment on function public.accept_invitation(uuid) is
  'Atomically accepts a pending invitation for the authenticated verified email.';

commit;
