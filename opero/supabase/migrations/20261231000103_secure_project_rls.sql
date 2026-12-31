-- Sprint 3 / Task 1.7 — Project RLS and least-privilege grants
--
-- Status: PREPARED for review. Not applied.
-- Depends on: 20261231000102_create_project_auth_helpers.sql
-- Direct client project creation, updates, deletes and membership writes remain
-- blocked. Those writes belong to later SECURITY DEFINER operations.
-- Archived projects remain readable to authorized users.
-- Profile reads stay on the existing own-profile RLS and
-- get_workspace_member_directory(); this migration does not broaden profiles.
--
-- Apply manually in the Supabase SQL Editor only after review and approval.

begin;

create policy projects_select_admin_or_assigned
on public.projects
for select
to authenticated
using (
  public.is_workspace_member(workspace_id)
  and (
    public.is_workspace_admin(workspace_id)
    or public.is_project_member(id)
  )
);

create policy project_members_select_admin_or_assigned
on public.project_members
for select
to authenticated
using (
  public.is_workspace_member(workspace_id)
  and (
    public.is_workspace_admin(workspace_id)
    or public.is_project_member(project_id)
  )
);

grant select on table public.projects to authenticated;
grant select on table public.project_members to authenticated;

comment on policy projects_select_admin_or_assigned on public.projects is
  'Workspace Admins can read all projects in their workspace. Other current workspace members can read only projects to which they are explicitly assigned. Archived projects remain readable to those authorized users.';

comment on policy project_members_select_admin_or_assigned on public.project_members is
  'Project rosters are readable only when the caller can read the parent project. Unassigned users cannot discover another project team.';

commit;
