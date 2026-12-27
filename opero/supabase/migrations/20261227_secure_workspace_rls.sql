-- Sprint 2 / Tasks 1.11–1.13 — RLS and least-privilege grants
--
-- Status: Applied manually in the Supabase SQL Editor.
-- Depends on: 20261227_create_workspace_auth_helpers.sql
-- Direct client workspace creation, membership mutation, invitation mutation
-- and notification inserts remain blocked. Those writes belong to later
-- SECURITY DEFINER operations, not to table grants or service-role access.
-- See opero/supabase/migrations/README.md, "Future server-side write path".
--
-- Apply manually in the Supabase SQL Editor only after review and approval.

begin;

-- ---------------------------------------------------------------------------
-- Task 1.11 — workspaces and workspace_members
-- ---------------------------------------------------------------------------

create policy workspaces_select_member
on public.workspaces
for select
to authenticated
using (public.is_workspace_member(id));

create policy workspaces_update_admin
on public.workspaces
for update
to authenticated
using (public.is_workspace_admin(id))
with check (public.is_workspace_admin(id));

create policy workspace_members_select_member
on public.workspace_members
for select
to authenticated
using (public.is_workspace_member(workspace_id));

grant select on table public.workspaces to authenticated;
grant update (name, description, logo_path) on table public.workspaces to authenticated;
grant select on table public.workspace_members to authenticated;

-- ---------------------------------------------------------------------------
-- Task 1.12 — invitations
-- ---------------------------------------------------------------------------

create policy invitations_select_admin_or_verified_invitee
on public.invitations
for select
to authenticated
using (
  public.is_workspace_admin(workspace_id)
  or (
    public.current_verified_email() is not null
    and email = public.current_verified_email()
  )
);

grant select on table public.invitations to authenticated;

-- ---------------------------------------------------------------------------
-- Task 1.13 — notifications and workspace_onboarding
-- ---------------------------------------------------------------------------

create policy notifications_select_recipient
on public.notifications
for select
to authenticated
using (
  recipient_id = auth.uid()
  and public.is_workspace_member(workspace_id)
);

create policy notifications_update_own_read_state
on public.notifications
for update
to authenticated
using (
  recipient_id = auth.uid()
  and public.is_workspace_member(workspace_id)
)
with check (
  recipient_id = auth.uid()
  and public.is_workspace_member(workspace_id)
);

create policy workspace_onboarding_select_own
on public.workspace_onboarding
for select
to authenticated
using (
  user_id = auth.uid()
  and public.is_workspace_member(workspace_id)
);

create policy workspace_onboarding_insert_own
on public.workspace_onboarding
for insert
to authenticated
with check (
  user_id = auth.uid()
  and public.is_workspace_member(workspace_id)
);

create policy workspace_onboarding_update_own
on public.workspace_onboarding
for update
to authenticated
using (
  user_id = auth.uid()
  and public.is_workspace_member(workspace_id)
)
with check (
  user_id = auth.uid()
  and public.is_workspace_member(workspace_id)
);

grant select on table public.notifications to authenticated;
grant update (read_at) on table public.notifications to authenticated;
grant select, insert on table public.workspace_onboarding to authenticated;
grant update (dismissed_at) on table public.workspace_onboarding to authenticated;

commit;
