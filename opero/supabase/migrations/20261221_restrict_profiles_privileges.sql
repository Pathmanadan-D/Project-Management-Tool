-- Task 10.6 Stage A — Least-privilege grants for public.profiles
--
-- Apply manually in the Supabase SQL Editor after review.
-- Do not auto-run from the app or CI.
--
-- Confirmed live state before this migration:
--   anon and authenticated have all table privileges, including TRUNCATE and MAINTAIN.
--   All seven profiles columns have broad effective privileges.
--   Own-profile RLS policies are correctly configured.
--   Profile creation is performed by SECURITY DEFINER public.handle_new_user().
--   Recovery grants tables and RPCs are already restricted and are not modified here.
--
-- This migration:
--   - Revokes PUBLIC, anon, and authenticated table and column privileges.
--   - Denies all direct profiles access to anon.
--   - Grants authenticated SELECT on the table, still limited by own-profile RLS.
--   - Grants authenticated UPDATE only on full_name and avatar_url.
--   - Revokes authenticated INSERT because profile creation is trigger-based.
--   - Leaves service_role table privileges unchanged.
--   - Does not change RLS policies, triggers, handle_new_user(), recovery objects,
--     or schema-wide default privileges.

begin;

-- 1) Remove table-level rights that RLS does not fully constrain.
--    TRUNCATE and MAINTAIN are not protected by RLS.
revoke all on table public.profiles from public;
revoke all on table public.profiles from anon;
revoke all on table public.profiles from authenticated;

-- 2) Remove explicit column grants. These survive table-level REVOKE ALL.
revoke all (
  id,
  full_name,
  avatar_url,
  role,
  created_at,
  updated_at,
  auth_provider
) on table public.profiles from public;

revoke all (
  id,
  full_name,
  avatar_url,
  role,
  created_at,
  updated_at,
  auth_provider
) on table public.profiles from anon;

revoke all (
  id,
  full_name,
  avatar_url,
  role,
  created_at,
  updated_at,
  auth_provider
) on table public.profiles from authenticated;

-- 3) Authenticated users may read their own profile through existing RLS.
grant select on table public.profiles to authenticated;

-- 4) Authenticated users may update only display fields on their own row.
--    Direct updates to id, role, auth_provider, created_at, and updated_at fail
--    with insufficient privilege. The existing updated_at trigger can still
--    maintain updated_at because trigger assignments are not treated as a
--    client column UPDATE.
grant update (full_name, avatar_url) on table public.profiles to authenticated;

commit;
