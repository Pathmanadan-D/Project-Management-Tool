-- Sprint 3 / Task 1.6 — Secure project authorization helpers
--
-- Status: PREPARED for review. Not applied.
-- Depends on: 20261231000101_create_project_foundation_tables.sql
-- Helpers use auth.uid() only. They never accept a caller-supplied user id.
-- SECURITY DEFINER avoids recursive RLS on projects and project_members.
-- An unassigned Workspace Admin is not an explicit project member or PM.
-- Current workspace membership is required.
--
-- Apply manually in the Supabase SQL Editor only after review and approval.

begin;

create or replace function public.is_project_member(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    auth.uid() is not null
    and p_project_id is not null
    and exists (
      select 1
      from public.projects as p
      join public.project_members as m
        on m.project_id = p.id
       and m.user_id = auth.uid()
      where p.id = p_project_id
        and public.is_workspace_member(p.workspace_id)
    );
$$;

create or replace function public.is_project_pm(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    auth.uid() is not null
    and p_project_id is not null
    and exists (
      select 1
      from public.projects as p
      join public.project_members as m
        on m.project_id = p.id
       and m.user_id = auth.uid()
       and m.role = 'pm'
      where p.id = p_project_id
        and public.is_workspace_member(p.workspace_id)
    );
$$;

alter function public.is_project_member(uuid) owner to postgres;
alter function public.is_project_pm(uuid) owner to postgres;

revoke all on function public.is_project_member(uuid) from public, anon, authenticated, service_role;
revoke all on function public.is_project_pm(uuid) from public, anon, authenticated, service_role;

grant execute on function public.is_project_member(uuid) to authenticated;
grant execute on function public.is_project_pm(uuid) to authenticated;

comment on function public.is_project_member(uuid) is
  'True only when the current authenticated user is a current workspace member and an explicit member or PM of the project.';
comment on function public.is_project_pm(uuid) is
  'True only when the current authenticated user is a current workspace member and the explicit PM of the project. Workspace Admin status alone is not sufficient.';

commit;
