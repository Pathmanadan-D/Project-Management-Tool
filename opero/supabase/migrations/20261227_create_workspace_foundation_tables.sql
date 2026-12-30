-- Sprint 2 / Tasks 1.4–1.9 — Workspace foundation tables, constraints and indexes
--
-- Status: Applied manually in the Supabase SQL Editor.
-- Depends on: 20261227_extend_profiles_sprint2.sql
-- Creates tables with RLS enabled and no application-user grants.
-- Policies are added only after authorization helpers exist.
-- Task 1.9 verification runs after this migration is applied.
--
-- Owner integrity:
--   The workspace owner must be an Admin member of that workspace.
--   That invariant is checked by a deferred constraint trigger so a future
--   atomic create-workspace transaction can insert the workspace row and the
--   owner Admin membership in either order, then commit once.
--   Direct client inserts remain blocked. Priority 2 Task 2.1 owns the
--   public create_workspace() operation. This migration does not add it.
--
-- Deletion behaviour:
--   workspaces.owner_id -> profiles.id ON DELETE RESTRICT
--   workspace_members / invitations / notifications / workspace_onboarding
--     workspace_id -> workspaces.id ON DELETE CASCADE
--   membership, invitation and notification profile references ON DELETE CASCADE
--     except invitations.invited_by ON DELETE RESTRICT to preserve invite history
--   notifications.actor_id ON DELETE SET NULL
--   profiles.last_workspace_id -> workspaces.id ON DELETE SET NULL
--
-- Apply manually in the Supabase SQL Editor only after review and approval.

begin;

-- ---------------------------------------------------------------------------
-- Task 1.4 — workspaces
-- ---------------------------------------------------------------------------

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  logo_path text,
  owner_id uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workspaces_name_trimmed
    check (name = btrim(name, E' \t\n\r\f\x0B')),
  constraint workspaces_name_not_blank
    check (char_length(name) > 0),
  constraint workspaces_name_max_length
    check (char_length(name) <= 80),
  constraint workspaces_description_max_length
    check (description is null or char_length(description) <= 500)
);

comment on table public.workspaces is
  'Sprint 2 workspace records. Direct client inserts and deletes are not allowed. owner_id must remain an Admin member.';

create trigger update_workspaces_updated_at
before update on public.workspaces
for each row
execute function public.update_updated_at_column();

alter table public.profiles
  add constraint profiles_last_workspace_id_fkey
  foreign key (last_workspace_id)
  references public.workspaces (id)
  on delete set null;

create index profiles_last_workspace_id_idx
  on public.profiles (last_workspace_id);

-- ---------------------------------------------------------------------------
-- Task 1.5 — workspace_members
-- ---------------------------------------------------------------------------

create table public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null,
  joined_at timestamptz not null default now(),
  invited_by uuid references public.profiles (id) on delete set null,
  constraint workspace_members_role_check
    check (role in ('admin', 'member')),
  constraint workspace_members_workspace_user_key
    unique (workspace_id, user_id)
);

comment on table public.workspace_members is
  'Workspace membership and workspace-scoped role. Owner is stored on workspaces.owner_id, not as a third role. The owner membership must remain admin.';

create index workspace_members_user_id_idx
  on public.workspace_members (user_id);

create index workspace_members_workspace_id_idx
  on public.workspace_members (workspace_id);

-- ---------------------------------------------------------------------------
-- Owner membership invariant and protection
-- ---------------------------------------------------------------------------

create or replace function public.protect_workspace_owner_id()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.owner_id is distinct from old.owner_id then
    raise exception 'workspace owner_id cannot be changed'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create or replace function public.protect_workspace_owner_membership()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_workspace_id uuid;
  v_owner_id uuid;
begin
  if tg_op = 'DELETE' then
    v_workspace_id := old.workspace_id;
  else
    v_workspace_id := new.workspace_id;
  end if;

  select w.owner_id
    into v_owner_id
  from public.workspaces as w
  where w.id = v_workspace_id;

  -- Workspace already deleted, including ON DELETE CASCADE of memberships.
  if v_owner_id is null then
    if tg_op = 'DELETE' then
      return old;
    end if;
    return new;
  end if;

  if tg_op = 'DELETE' and old.user_id = v_owner_id then
    raise exception 'workspace owner membership cannot be removed'
      using errcode = '42501';
  end if;

  if tg_op = 'UPDATE' then
    if old.user_id = v_owner_id
       and (
         new.user_id is distinct from old.user_id
         or new.workspace_id is distinct from old.workspace_id
         or new.role is distinct from 'admin'
       ) then
      raise exception 'workspace owner membership cannot be changed'
        using errcode = '42501';
    end if;
  end if;

  if tg_op in ('INSERT', 'UPDATE')
     and new.user_id = v_owner_id
     and new.role is distinct from 'admin' then
    raise exception 'workspace owner membership must be admin'
      using errcode = '23514';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;

  return new;
end;
$$;

create or replace function public.enforce_workspace_owner_is_admin_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_workspace_id uuid;
  v_owner_id uuid;
begin
  if tg_table_name = 'workspaces' then
    v_workspace_id := new.id;
  elsif tg_op = 'DELETE' then
    v_workspace_id := old.workspace_id;
  else
    v_workspace_id := new.workspace_id;
  end if;

  select w.owner_id
    into v_owner_id
  from public.workspaces as w
  where w.id = v_workspace_id;

  if not found then
    return null;
  end if;

  if not exists (
    select 1
    from public.workspace_members as m
    where m.workspace_id = v_workspace_id
      and m.user_id = v_owner_id
      and m.role = 'admin'
  ) then
    raise exception 'workspace owner must be an admin member'
      using errcode = '23514';
  end if;

  return null;
end;
$$;

alter function public.protect_workspace_owner_id() owner to postgres;
alter function public.protect_workspace_owner_membership() owner to postgres;
alter function public.enforce_workspace_owner_is_admin_member() owner to postgres;

revoke all on function public.protect_workspace_owner_id() from public, anon, authenticated, service_role;
revoke all on function public.protect_workspace_owner_membership() from public, anon, authenticated, service_role;
revoke all on function public.enforce_workspace_owner_is_admin_member() from public, anon, authenticated, service_role;

create trigger protect_workspace_owner_id
before update on public.workspaces
for each row
execute function public.protect_workspace_owner_id();

create trigger protect_workspace_owner_membership
before insert or update or delete on public.workspace_members
for each row
execute function public.protect_workspace_owner_membership();

create constraint trigger workspaces_owner_must_be_admin_member
after insert or update of owner_id on public.workspaces
deferrable initially deferred
for each row
execute function public.enforce_workspace_owner_is_admin_member();

create constraint trigger workspace_members_owner_must_remain_admin
after insert or update or delete on public.workspace_members
deferrable initially deferred
for each row
execute function public.enforce_workspace_owner_is_admin_member();

comment on function public.enforce_workspace_owner_is_admin_member() is
  'Deferred invariant: every remaining workspace owner must have an admin membership.';
comment on function public.protect_workspace_owner_membership() is
  'Blocks owner membership removal, reassignment and demotion while the workspace exists.';
comment on function public.protect_workspace_owner_id() is
  'Blocks ownership transfer. Sprint 2 has no owner-transfer operation.';

-- ---------------------------------------------------------------------------
-- Task 1.6 — invitations
-- ---------------------------------------------------------------------------

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  email text not null,
  invited_by uuid not null references public.profiles (id) on delete restrict,
  role text not null default 'member',
  status text not null default 'pending',
  expires_at timestamptz not null default (now() + interval '7 days'),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  accepted_by uuid references public.profiles (id) on delete set null,
  constraint invitations_email_normalized
    check (email = lower(btrim(email)) and char_length(email) > 0),
  constraint invitations_role_member_only
    check (role = 'member'),
  constraint invitations_status_check
    check (status in ('pending', 'accepted', 'declined', 'expired', 'revoked')),
  constraint invitations_expires_after_created
    check (expires_at > created_at)
);

comment on table public.invitations is
  'Email-bound workspace invitations. No acceptance token column. Direct client mutations are not allowed.';

create unique index invitations_one_pending_per_workspace_email
  on public.invitations (workspace_id, email)
  where status = 'pending';

create index invitations_email_status_idx
  on public.invitations (email, status);

create index invitations_workspace_status_idx
  on public.invitations (workspace_id, status);

-- ---------------------------------------------------------------------------
-- Task 1.7 — notifications
-- ---------------------------------------------------------------------------

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  type text not null,
  entity_type text,
  entity_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint notifications_type_check
    check (type in ('invitation_accepted', 'role_changed'))
);

comment on table public.notifications is
  'Private in-app notifications. Sprint 2 types: invitation_accepted, role_changed. read_at NULL means unread.';

comment on column public.notifications.entity_type is
  'invitation_accepted uses entity_type=invitation. role_changed uses entity_type=workspace_member.';

create index notifications_recipient_workspace_read_idx
  on public.notifications (recipient_id, workspace_id, read_at);

-- ---------------------------------------------------------------------------
-- Task 1.8 — workspace_onboarding
-- ---------------------------------------------------------------------------

create table public.workspace_onboarding (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  dismissed_at timestamptz,
  primary key (workspace_id, user_id)
);

comment on table public.workspace_onboarding is
  'Per-user, per-workspace onboarding dismissal. Missing row or NULL dismissed_at means not dismissed.';

-- ---------------------------------------------------------------------------
-- Immediate lock-down. Do not leave new tables exposed.
-- ---------------------------------------------------------------------------

alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.invitations enable row level security;
alter table public.notifications enable row level security;
alter table public.workspace_onboarding enable row level security;

revoke all on table public.workspaces from public, anon, authenticated, service_role;
revoke all on table public.workspace_members from public, anon, authenticated, service_role;
revoke all on table public.invitations from public, anon, authenticated, service_role;
revoke all on table public.notifications from public, anon, authenticated, service_role;
revoke all on table public.workspace_onboarding from public, anon, authenticated, service_role;

commit;
