-- Sprint 2 / Task 1.3 — Extend public.profiles with Sprint 2 account fields
--
-- Status: Applied manually in the Supabase SQL Editor.
-- Depends on: live Sprint 1 profiles table and Task 10.6 privilege restrictions.
-- Does not add the last_workspace_id foreign key. That belongs to Task 1.4.
-- Does not backfill display_name from full_name.
-- Does not grant UPDATE on the new columns. That belongs to Task 1.14.
--
-- Apply manually in the Supabase SQL Editor only after review and approval.
-- Do not apply from the Next.js app or with the service-role key from client code.

begin;

alter table public.profiles
  add column if not exists display_name text,
  add column if not exists avatar_path text,
  add column if not exists theme text,
  add column if not exists last_workspace_id uuid;

alter table public.profiles
  drop constraint if exists profiles_theme_check;

alter table public.profiles
  add constraint profiles_theme_check
  check (
    theme is null
    or theme in ('light', 'dark')
  );

comment on column public.profiles.display_name is
  'Optional Sprint 2 display name. Application code falls back to full_name when empty.';

comment on column public.profiles.avatar_path is
  'Private Storage object path for the user avatar. Never a public or signed URL.';

comment on column public.profiles.theme is
  'Account-level theme preference: light or dark. NULL means unset.';

comment on column public.profiles.last_workspace_id is
  'Preferred workspace for entry flow. Preference only; never an authorization source. Foreign key added after workspaces exists.';

commit;
