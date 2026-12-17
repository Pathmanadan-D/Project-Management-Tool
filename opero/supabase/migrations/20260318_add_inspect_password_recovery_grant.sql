-- Task 7.4E follow-up — Read-only password recovery grant inspection
--
-- Purpose:
--   Allow trusted server code to check whether a recovery grant is still
--   active (exists, bound to user + session, unconsumed, unexpired) without
--   consuming or modifying the row. Used by the Reset Password page gate.
--
-- Trust model (matches 20260317 helpers):
--   - SECURITY DEFINER, owner postgres, search_path = ''
--   - Fully qualified public.password_recovery_grants references
--   - EXECUTE granted only to service_role (revoked from public/anon/authenticated)
--   - No table DML grants added; existing RLS and consume logic unchanged
--
-- Returns a status code only (no grant row payload):
--   ACTIVE | INVALID_INPUT | NOT_FOUND | USER_MISMATCH | SESSION_MISMATCH
--   | ALREADY_CONSUMED | EXPIRED
--
-- Apply manually in the Supabase SQL Editor after review.
-- Do not auto-run from the app or CI.

begin;

create or replace function public.inspect_password_recovery_grant(
  p_jti uuid,
  p_user_id uuid,
  p_session_id uuid
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  existing public.password_recovery_grants;
begin
  if p_jti is null or p_user_id is null or p_session_id is null then
    return 'INVALID_INPUT';
  end if;

  select g.*
  into existing
  from public.password_recovery_grants as g
  where g.jti = p_jti;

  if existing.jti is null then
    return 'NOT_FOUND';
  end if;

  if existing.user_id is distinct from p_user_id then
    return 'USER_MISMATCH';
  end if;

  if existing.session_id is distinct from p_session_id then
    return 'SESSION_MISMATCH';
  end if;

  if existing.consumed_at is not null then
    return 'ALREADY_CONSUMED';
  end if;

  if existing.expires_at <= now() then
    return 'EXPIRED';
  end if;

  return 'ACTIVE';
end;
$$;

comment on function public.inspect_password_recovery_grant(uuid, uuid, uuid) is
  'Read-only recovery grant status. Does not consume or modify rows. Returns ACTIVE|INVALID_INPUT|NOT_FOUND|USER_MISMATCH|SESSION_MISMATCH|ALREADY_CONSUMED|EXPIRED. EXECUTE: service_role only.';

alter function public.inspect_password_recovery_grant(uuid, uuid, uuid)
  owner to postgres;

revoke all on function public.inspect_password_recovery_grant(uuid, uuid, uuid)
  from public;
revoke all on function public.inspect_password_recovery_grant(uuid, uuid, uuid)
  from anon;
revoke all on function public.inspect_password_recovery_grant(uuid, uuid, uuid)
  from authenticated;
revoke all on function public.inspect_password_recovery_grant(uuid, uuid, uuid)
  from service_role;

grant execute on function public.inspect_password_recovery_grant(uuid, uuid, uuid)
  to service_role;

commit;
