-- Sprint 2 / Priority 8 — Constrain avatar_path and logo_path to the owning folder
--
-- Status: Applied manually in the Supabase SQL Editor on 29 December 2026.
-- Targeted path-authorization retest passed after application.
-- Depends on: 20261227_extend_profiles_sprint2.sql and
--             20261227_create_workspace_foundation_tables.sql.
-- Does not modify previously applied migrations.
-- Does not change RLS, Storage policies, column privileges or application code.
-- Does not rewrite or delete existing path values. ADD CONSTRAINT fails if any
-- current non-null path does not already satisfy the ownership rule.
-- Apply the read-only preflight in tasks/p810-path-constraint-preflight.sql first.
--
-- Priority 4 and Priority 8 generate:
--   avatars: {profile.id}/{uuid}.{jpg|png|webp}
--   workspace-logos: {workspace.id}/{uuid}.{jpg|png|webp}
-- Storage policies already require exactly one UUID folder and a non-empty filename.
-- These CHECK constraints enforce the same owner-folder rule at the database row.
-- NULL remains allowed. Empty filenames, foreign folders, nested paths,
-- traversal filenames and backslash paths are rejected.
--
-- Apply manually in the Supabase SQL Editor only after review and approval.

begin;

alter table public.profiles
  add constraint profiles_avatar_path_owner_check
  check (
    avatar_path is null
    or (
      avatar_path = btrim(avatar_path)
      and position(chr(92) in avatar_path) = 0
      and avatar_path ~ ('^' || id::text || '/[^/]+$')
      and split_part(avatar_path, '/', 2) not in ('.', '..')
    )
  );

alter table public.workspaces
  add constraint workspaces_logo_path_owner_check
  check (
    logo_path is null
    or (
      logo_path = btrim(logo_path)
      and position(chr(92) in logo_path) = 0
      and logo_path ~ ('^' || id::text || '/[^/]+$')
      and split_part(logo_path, '/', 2) not in ('.', '..')
    )
  );

comment on constraint profiles_avatar_path_owner_check on public.profiles is
  'avatar_path must be NULL or {profile.id}/{filename} with a single non-empty filename and no traversal segments.';

comment on constraint workspaces_logo_path_owner_check on public.workspaces is
  'logo_path must be NULL or {workspace.id}/{filename} with a single non-empty filename and no traversal segments.';

commit;
