-- Task 6.6 — Store authentication provider snapshot on public.profiles
--
-- Semantics:
--   auth_provider is a snapshot of the primary Auth provider recorded when the
--   profile row was created (or backfilled from Auth metadata).
--   It is NOT a complete inventory of linked authentication methods.
--   For all linked identities, use auth.identities (and Auth metadata), not this column.
--
-- Known snapshot values: 'email' | 'google'
-- Missing or unrecognized provider metadata: NULL
--   Do NOT default or coerce unknown providers to 'email'.
--
-- Live handle_new_user() insertion of id, full_name, and avatar_url is preserved.
-- Existing RLS policies are not modified.
-- Table-level grants on anon/authenticated are not modified by this migration
-- (see README — excessive privileges reported separately; needs approval to change).
--
-- auth_provider write protection:
--   Relies on PostgreSQL current_user (execution role), not column REVOKE and not a GUC.
--   End-user API roles (anon, authenticated) cannot set/change auth_provider.
--   Trusted DB roles (e.g. postgres owning SECURITY DEFINER handle_new_user, SQL Editor)
--   may write auth_provider.
--
-- Apply manually in the Supabase SQL Editor. Do not auto-run from the app or CI.

begin;

-- 1) Nullable snapshot column (no DEFAULT — unknown must stay NULL)
alter table public.profiles
  add column if not exists auth_provider text;

comment on column public.profiles.auth_provider is
  'Snapshot of the primary auth provider at profile creation/backfill (email|google). NULL if unknown. Not a full list of linked identities.';

-- 2) Allow only known labels; NULL remains valid for unknown providers
do $$
begin
  if not exists (
    select 1
    from pg_catalog.pg_constraint
    where conname = 'profiles_auth_provider_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_auth_provider_check
      check (
        auth_provider is null
        or auth_provider in ('email', 'google')
      );
  end if;
end;
$$;

-- 3) Backfill only when Auth metadata explicitly names a known provider.
--    Missing or unrecognized values are left NULL (never invented as email).
update public.profiles as p
set auth_provider = case
  when coalesce(u.raw_app_meta_data->>'provider', '') = 'google' then 'google'
  when coalesce(u.raw_app_meta_data->>'provider', '') = 'email' then 'email'
  else null
end
from auth.users as u
where u.id = p.id
  and p.auth_provider is null
  and coalesce(u.raw_app_meta_data->>'provider', '') in ('email', 'google');

-- 4) Preserve existing handle_new_user() id / full_name / avatar_url behaviour.
--    Add auth_provider snapshot from trusted Auth metadata only.
--    SECURITY DEFINER runs as the function owner (typically postgres), so the
--    profiles INSERT executes as that trusted role and may set auth_provider.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  resolved_provider text;
begin
  resolved_provider := case
    when coalesce(new.raw_app_meta_data->>'provider', '') = 'google' then 'google'
    when coalesce(new.raw_app_meta_data->>'provider', '') = 'email' then 'email'
    else null
  end;

  insert into public.profiles (id, full_name, avatar_url, auth_provider)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name',
      ''
    ),
    new.raw_user_meta_data->>'avatar_url',
    resolved_provider
  );

  return new;
end;
$$;

-- 5) Protect auth_provider using the executing database role (current_user).
--    No custom GUC. No column-level REVOKE (unreliable while table-level
--    INSERT/UPDATE grants exist for anon/authenticated).
--
--    When public.handle_new_user() (SECURITY DEFINER) inserts a profile,
--    current_user is the function owner (trusted) → auth_provider is kept.
--    When PostgREST runs as anon/authenticated → auth_provider is forced NULL
--    on INSERT and preserved from OLD on UPDATE.
create or replace function public.protect_profiles_auth_provider()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.auth_provider := null;
    elsif tg_op = 'UPDATE' then
      new.auth_provider := old.auth_provider;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists protect_profiles_auth_provider on public.profiles;

create trigger protect_profiles_auth_provider
before insert or update on public.profiles
for each row
execute function public.protect_profiles_auth_provider();

commit;
