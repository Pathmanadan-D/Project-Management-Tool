-- Sprint 2 / Task 9.7 — Secure invitee invitation retrieval
--
-- Status: PROPOSED. Not applied. Awaiting review and approval.
-- Depends on: 20261229000202_revoke_workspace_invitation.sql.
-- Takes no arguments. Identity comes only from the caller's verified email.
-- Does not widen workspace or profile SELECT policies.
-- Apply manually in the Supabase SQL Editor only after review and approval.

begin;

create function public.get_my_pending_invitations()
returns table (
  invitation_id uuid,
  workspace_name text,
  inviter_name text,
  invited_role text,
  expires_at timestamptz
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_email text;
  v_now timestamptz;
  v_hint text;
begin
  if v_actor is null then
    raise exception 'authentication_required' using errcode = '42501', hint = 'opero';
  end if;

  -- An error keeps the unverified state distinct from a genuinely empty list.
  v_email := lower(btrim(public.current_verified_email()));
  if v_email is null or v_email = '' then
    raise exception 'verified_email_required' using errcode = '42501', hint = 'opero';
  end if;

  v_now := clock_timestamp();

  return query
  select
    i.id,
    w.name::text,
    -- Same order as accountDisplayName() in the application.
    coalesce(
      nullif(btrim(p.display_name::text, E' \t\n\r\f\x0B'), ''),
      nullif(btrim(p.full_name::text, E' \t\n\r\f\x0B'), ''),
      'Opero user'
    ),
    i.role::text,
    i.expires_at
  from public.invitations as i
  join public.workspaces as w on w.id = i.workspace_id
  join public.profiles as p on p.id = i.invited_by
  where i.email = v_email
    and i.status = 'pending'
    and i.role = 'member'
    and i.expires_at > v_now
  order by i.created_at desc, i.id desc;
exception
  when others then
    get stacked diagnostics v_hint = pg_exception_hint;
    if v_hint = 'opero' then
      raise;
    end if;
    raise exception 'get_my_pending_invitations_failed' using errcode = 'P0001', hint = 'opero';
end;
$$;

alter function public.get_my_pending_invitations() owner to postgres;
revoke all on function public.get_my_pending_invitations()
  from public, anon, authenticated, service_role;
grant execute on function public.get_my_pending_invitations() to authenticated;

comment on function public.get_my_pending_invitations() is
  'Returns minimal details of live pending invitations addressed to the caller''s verified email.';

commit;
