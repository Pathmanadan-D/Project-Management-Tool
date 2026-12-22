-- Task 7.4 (prep) — Single-use password recovery grants
--
-- Purpose:
--   Server-side, single-use authorization records that back the Opero recovery
--   cookie (jti). Grants are established only after trusted recovery verification
--   (verifyOtp type=recovery) and consumed atomically before updateUser.
--
-- Trust model:
--   - Browser roles (anon, authenticated) have NO table privileges and NO RLS
--     policies → cannot create, read, modify, or consume grants via PostgREST.
--   - Application access is RPC-only via SECURITY DEFINER helpers, executed with
--     SUPABASE_SERVICE_ROLE_KEY from Next.js server code. service_role has
--     EXECUTE on helpers and NO direct table DML privileges.
--   - Helpers are owned by postgres (SQL Editor role) so DEFINER body can touch
--     the table; anon/authenticated must never receive EXECUTE.
--
-- This migration does NOT modify public.profiles, existing triggers, or
-- existing RLS policies on other tables.
--
-- Apply manually in the Supabase SQL Editor after review.
-- Do not auto-run from the app or CI.

begin;

-- ---------------------------------------------------------------------------
-- 1) Table
-- ---------------------------------------------------------------------------

create table if not exists public.password_recovery_grants (
  jti uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  session_id uuid not null,
  expires_at timestamptz not null,
  consumed_at timestamptz null,
  created_at timestamptz not null default now(),

  constraint password_recovery_grants_expires_after_created
    check (expires_at > created_at),

  -- Hard cap: grant lifetime cannot exceed 15 minutes from creation.
  constraint password_recovery_grants_max_lifetime_15_minutes
    check (expires_at <= created_at + interval '15 minutes'),

  constraint password_recovery_grants_consumed_after_created
    check (consumed_at is null or consumed_at >= created_at)
);

comment on table public.password_recovery_grants is
  'Single-use password-recovery authorizations. App access is RPC-only (service_role EXECUTE on helpers). Not accessible to anon/authenticated.';

comment on column public.password_recovery_grants.jti is
  'Unique grant id mirrored in the signed Opero recovery cookie.';

comment on column public.password_recovery_grants.user_id is
  'Auth user the grant belongs to (auth.users.id).';

comment on column public.password_recovery_grants.session_id is
  'Stable Supabase JWT session_id claim for the recovery session.';

comment on column public.password_recovery_grants.expires_at is
  'Grant expiry; must be > created_at and <= created_at + 15 minutes.';

comment on column public.password_recovery_grants.consumed_at is
  'Set once when the grant is claimed for a password update. NULL = unused.';

comment on column public.password_recovery_grants.created_at is
  'Insert timestamp for audit, max-lifetime check, and cleanup.';

-- ---------------------------------------------------------------------------
-- 2) Indexes
-- ---------------------------------------------------------------------------

-- At most one unconsumed grant per session_id (expired-but-unconsumed rows
-- still occupy this slot until create_password_recovery_grant clears them).
create unique index if not exists password_recovery_grants_one_active_per_session
  on public.password_recovery_grants (session_id)
  where consumed_at is null;

create index if not exists password_recovery_grants_user_id_idx
  on public.password_recovery_grants (user_id);

create index if not exists password_recovery_grants_cleanup_idx
  on public.password_recovery_grants (expires_at, consumed_at);

-- ---------------------------------------------------------------------------
-- 3) RLS — deny-by-default for non-bypass roles
-- ---------------------------------------------------------------------------

alter table public.password_recovery_grants enable row level security;
alter table public.password_recovery_grants force row level security;

-- Intentionally no CREATE POLICY statements.
-- anon / authenticated cannot access rows even if table grants were restored.
-- service_role must not rely on RLS bypass for app access; use RPCs only.

-- ---------------------------------------------------------------------------
-- 4) Least-privilege table grants (RPC-only for the application role)
-- ---------------------------------------------------------------------------

revoke all on table public.password_recovery_grants from public;
revoke all on table public.password_recovery_grants from anon;
revoke all on table public.password_recovery_grants from authenticated;
revoke all on table public.password_recovery_grants from service_role;

-- Table owner (postgres in SQL Editor) retains full access for DEFINER helpers
-- and dashboard administration. No direct DML grant to service_role.

-- ---------------------------------------------------------------------------
-- 5) Consume result type (unambiguous success / failure for Server Actions)
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1
    from pg_catalog.pg_type t
    join pg_catalog.pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'recovery_grant_consume_result'
  ) then
    create type public.recovery_grant_consume_result as (
      ok boolean,
      code text,
      jti uuid,
      user_id uuid,
      session_id uuid,
      expires_at timestamptz,
      consumed_at timestamptz,
      created_at timestamptz
    );
  end if;
end;
$$;

comment on type public.recovery_grant_consume_result is
  'Result of consume_password_recovery_grant. ok=true/code=CONSUMED on success; ok=false with failure code otherwise.';

-- ---------------------------------------------------------------------------
-- 6) Trusted helpers (SECURITY DEFINER, EXECUTE only for service_role)
-- ---------------------------------------------------------------------------

create or replace function public.create_password_recovery_grant(
  p_jti uuid,
  p_user_id uuid,
  p_session_id uuid,
  p_expires_at timestamptz
)
returns public.password_recovery_grants
language plpgsql
security definer
set search_path = ''
as $$
declare
  created public.password_recovery_grants;
  max_expires_at timestamptz;
begin
  if p_jti is null or p_user_id is null or p_session_id is null then
    raise exception 'password recovery grant requires jti, user_id, and session_id'
      using errcode = '22023';
  end if;

  if p_expires_at is null or p_expires_at <= now() then
    raise exception 'password recovery grant expires_at must be in the future'
      using errcode = '22023';
  end if;

  max_expires_at := now() + interval '15 minutes';
  if p_expires_at > max_expires_at then
    raise exception 'password recovery grant lifetime cannot exceed 15 minutes'
      using errcode = '22023';
  end if;

  -- Free the partial unique index slot for this session:
  -- remove any unconsumed grant (expired or still live). Expired-unconsumed
  -- rows would otherwise block insert. Live unconsumed rows are superseded so
  -- re-verification can mint a new jti. Consumed rows are left intact.
  -- Concurrent consumers racing a delete fail closed (NOT_FOUND / lost row).
  delete from public.password_recovery_grants as g
  where g.session_id = p_session_id
    and g.consumed_at is null;

  begin
    insert into public.password_recovery_grants (
      jti,
      user_id,
      session_id,
      expires_at
    )
    values (
      p_jti,
      p_user_id,
      p_session_id,
      p_expires_at
    )
    returning * into created;
  exception
    when unique_violation then
      raise exception 'password recovery grant conflict for session_id (concurrent create)'
        using errcode = '23505';
  end;

  return created;
end;
$$;

comment on function public.create_password_recovery_grant(uuid, uuid, uuid, timestamptz) is
  'Trusted server-only insert. Clears unconsumed grants for session_id first (expired blockers + supersede). Max lifetime 15 minutes. EXECUTE: service_role only.';

create or replace function public.consume_password_recovery_grant(
  p_jti uuid,
  p_user_id uuid,
  p_session_id uuid
)
returns public.recovery_grant_consume_result
language plpgsql
security definer
set search_path = ''
as $$
declare
  claimed public.password_recovery_grants;
  existing public.password_recovery_grants;
  result public.recovery_grant_consume_result;
begin
  result.ok := false;
  result.code := null;
  result.jti := null;
  result.user_id := null;
  result.session_id := null;
  result.expires_at := null;
  result.consumed_at := null;
  result.created_at := null;

  if p_jti is null or p_user_id is null or p_session_id is null then
    result.code := 'INVALID_INPUT';
    return result;
  end if;

  -- Atomic single-use claim: exactly one concurrent caller can win.
  update public.password_recovery_grants as g
  set consumed_at = now()
  where g.jti = p_jti
    and g.user_id = p_user_id
    and g.session_id = p_session_id
    and g.consumed_at is null
    and g.expires_at > now()
  returning g.* into claimed;

  if claimed.jti is not null then
    result.ok := true;
    result.code := 'CONSUMED';
    result.jti := claimed.jti;
    result.user_id := claimed.user_id;
    result.session_id := claimed.session_id;
    result.expires_at := claimed.expires_at;
    result.consumed_at := claimed.consumed_at;
    result.created_at := claimed.created_at;
    return result;
  end if;

  -- Unambiguous failure diagnosis (read-only after lost claim / mismatch).
  select g.*
  into existing
  from public.password_recovery_grants as g
  where g.jti = p_jti;

  if existing.jti is null then
    result.code := 'NOT_FOUND';
    return result;
  end if;

  result.jti := existing.jti;
  result.user_id := existing.user_id;
  result.session_id := existing.session_id;
  result.expires_at := existing.expires_at;
  result.consumed_at := existing.consumed_at;
  result.created_at := existing.created_at;

  if existing.user_id is distinct from p_user_id then
    result.code := 'USER_MISMATCH';
    return result;
  end if;

  if existing.session_id is distinct from p_session_id then
    result.code := 'SESSION_MISMATCH';
    return result;
  end if;

  if existing.consumed_at is not null then
    result.code := 'ALREADY_CONSUMED';
    return result;
  end if;

  if existing.expires_at <= now() then
    result.code := 'EXPIRED';
    return result;
  end if;

  -- Row matched keys and looked consumable but UPDATE affected 0 rows
  -- (lost race to a concurrent consumer). Treat as already consumed.
  result.code := 'ALREADY_CONSUMED';
  return result;
end;
$$;

comment on function public.consume_password_recovery_grant(uuid, uuid, uuid) is
  'Atomically consumes an unexpired unused grant. Returns recovery_grant_consume_result: ok/code CONSUMED, or ok=false with INVALID_INPUT|NOT_FOUND|USER_MISMATCH|SESSION_MISMATCH|ALREADY_CONSUMED|EXPIRED.';

create or replace function public.cleanup_password_recovery_grants(
  p_retention interval default interval '1 day'
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  deleted_count integer;
begin
  if p_retention is null then
    raise exception 'cleanup retention must not be null'
      using errcode = '22023';
  end if;

  if p_retention < interval '0' then
    raise exception 'cleanup retention must not be negative'
      using errcode = '22023';
  end if;

  -- Never delete active (unconsumed + unexpired) grants.
  -- Unconsumed rows are removed only after they have expired and aged past retention.
  -- Consumed rows are removed only after consumed_at ages past retention.
  delete from public.password_recovery_grants as g
  where (
      g.consumed_at is null
      and g.expires_at <= now()
      and g.expires_at < now() - p_retention
    )
    or (
      g.consumed_at is not null
      and g.consumed_at < now() - p_retention
    );

  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$;

comment on function public.cleanup_password_recovery_grants(interval) is
  'Deletes expired-unconsumed or consumed grants older than retention. Rejects null/negative retention. Never deletes active unexpired grants.';

-- Ownership: DEFINER rights follow the owner. SQL Editor applies as postgres.
alter function public.create_password_recovery_grant(uuid, uuid, uuid, timestamptz)
  owner to postgres;
alter function public.consume_password_recovery_grant(uuid, uuid, uuid)
  owner to postgres;
alter function public.cleanup_password_recovery_grants(interval)
  owner to postgres;

revoke all on function public.create_password_recovery_grant(uuid, uuid, uuid, timestamptz)
  from public;
revoke all on function public.create_password_recovery_grant(uuid, uuid, uuid, timestamptz)
  from anon;
revoke all on function public.create_password_recovery_grant(uuid, uuid, uuid, timestamptz)
  from authenticated;
revoke all on function public.create_password_recovery_grant(uuid, uuid, uuid, timestamptz)
  from service_role;

revoke all on function public.consume_password_recovery_grant(uuid, uuid, uuid)
  from public;
revoke all on function public.consume_password_recovery_grant(uuid, uuid, uuid)
  from anon;
revoke all on function public.consume_password_recovery_grant(uuid, uuid, uuid)
  from authenticated;
revoke all on function public.consume_password_recovery_grant(uuid, uuid, uuid)
  from service_role;

revoke all on function public.cleanup_password_recovery_grants(interval)
  from public;
revoke all on function public.cleanup_password_recovery_grants(interval)
  from anon;
revoke all on function public.cleanup_password_recovery_grants(interval)
  from authenticated;
revoke all on function public.cleanup_password_recovery_grants(interval)
  from service_role;

grant execute on function public.create_password_recovery_grant(uuid, uuid, uuid, timestamptz)
  to service_role;
grant execute on function public.consume_password_recovery_grant(uuid, uuid, uuid)
  to service_role;
grant execute on function public.cleanup_password_recovery_grants(interval)
  to service_role;

commit;
