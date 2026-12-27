-- Sprint 2 / Task 1.10 — Secure workspace authorization helpers
--
-- Status: Applied manually in the Supabase SQL Editor.
-- Depends on: 20261227_create_workspace_foundation_tables.sql
-- Helpers use auth.uid() only. They never accept a caller-supplied user id.
-- SECURITY DEFINER avoids recursive RLS on workspace_members / workspaces.
--
-- This migration does not create shares_workspace_with(uuid). Avatar Storage
-- authorization uses private schema helpers added in Task 1.15, so membership
-- overlap cannot be probed through a public RPC.
--
-- Apply manually in the Supabase SQL Editor only after review and approval.

begin;

create or replace function public.is_workspace_member(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    auth.uid() is not null
    and p_workspace_id is not null
    and exists (
      select 1
      from public.workspace_members as m
      where m.workspace_id = p_workspace_id
        and m.user_id = auth.uid()
    );
$$;

create or replace function public.is_workspace_admin(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    auth.uid() is not null
    and p_workspace_id is not null
    and exists (
      select 1
      from public.workspace_members as m
      where m.workspace_id = p_workspace_id
        and m.user_id = auth.uid()
        and m.role = 'admin'
    );
$$;

create or replace function public.is_workspace_owner(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    auth.uid() is not null
    and p_workspace_id is not null
    and exists (
      select 1
      from public.workspaces as w
      where w.id = p_workspace_id
        and w.owner_id = auth.uid()
    );
$$;

create or replace function public.current_verified_email()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select lower(btrim(u.email))
  from auth.users as u
  where u.id = auth.uid()
    and u.email is not null
    and u.email_confirmed_at is not null;
$$;

alter function public.is_workspace_member(uuid) owner to postgres;
alter function public.is_workspace_admin(uuid) owner to postgres;
alter function public.is_workspace_owner(uuid) owner to postgres;
alter function public.current_verified_email() owner to postgres;

revoke all on function public.is_workspace_member(uuid) from public, anon, authenticated, service_role;
revoke all on function public.is_workspace_admin(uuid) from public, anon, authenticated, service_role;
revoke all on function public.is_workspace_owner(uuid) from public, anon, authenticated, service_role;
revoke all on function public.current_verified_email() from public, anon, authenticated, service_role;

grant execute on function public.is_workspace_member(uuid) to authenticated;
grant execute on function public.is_workspace_admin(uuid) to authenticated;
grant execute on function public.is_workspace_owner(uuid) to authenticated;
grant execute on function public.current_verified_email() to authenticated;

comment on function public.is_workspace_member(uuid) is
  'True only when the current authenticated user belongs to the workspace.';
comment on function public.is_workspace_admin(uuid) is
  'True only when the current authenticated user is an admin member of the workspace.';
comment on function public.is_workspace_owner(uuid) is
  'True only when the current authenticated user is workspaces.owner_id.';
comment on function public.current_verified_email() is
  'Verified email of the current authenticated user, or NULL when unauthenticated or unverified.';

commit;
