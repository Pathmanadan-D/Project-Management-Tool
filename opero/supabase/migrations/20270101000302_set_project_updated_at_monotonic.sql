-- Sprint 3 / Phase 2 — Additive File 32 project updated_at monotonicity correction
--
-- Status: PREPARED for review. Not applied.
-- Depends on applied File 24 projects trigger and the shared Sprint 1
-- public.update_updated_at_column() function.
--
-- The deterministic rollback-only test demonstrated a project token collision:
--   first_update  = 2027-01-01T11:22:38.163552+00:00
--   second_update = 2027-01-01T11:22:38.163552+00:00
--   token_collision = true
--   strictly_increasing = false
-- The shared trigger assigns new.updated_at = now(), which is the transaction
-- timestamp. A later successful write can therefore reuse an earlier token.
--
-- This file:
--   1. Creates public.set_project_updated_at().
--   2. Assigns new.updated_at = greatest(
--        clock_timestamp(),
--        old.updated_at + interval '1 microsecond'
--      ).
--   3. Replaces only public.projects trigger update_projects_updated_at.
--
-- This file does not:
--   - change public.update_updated_at_column()
--   - change profiles, workspaces or any other table trigger
--   - replace RPCs, signatures, grants, RLS, locking or no-op RPC behavior
--   - edit applied Files 24-31
--
-- Apply manually in the Supabase SQL Editor only after review and approval.

begin;

create or replace function public.set_project_updated_at()
returns trigger
language plpgsql
volatile
set search_path = ''
as $$
begin
  new.updated_at = greatest(
    clock_timestamp(),
    old.updated_at + interval '1 microsecond'
  );
  return new;
end;
$$;

alter function public.set_project_updated_at() owner to postgres;

revoke all on function public.set_project_updated_at() from public, anon, authenticated, service_role;

drop trigger if exists update_projects_updated_at on public.projects;

create trigger update_projects_updated_at
before update on public.projects
for each row
execute function public.set_project_updated_at();

commit;
