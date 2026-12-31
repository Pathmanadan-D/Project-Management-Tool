-- Sprint 3 / Tasks 1.2–1.5 — Project foundation tables, constraints and indexes
--
-- Status: PREPARED for review. Not applied.
-- Depends on: Sprint 2 workspace foundation, helpers and owner invariants.
-- Creates tables with RLS enabled and no application-user grants.
-- Policies and helper grants are added only after the later Sprint 3 files.
--
-- Identity and membership:
--   UUID remains the project route identifier.
--   Project key is unique per workspace, including archived projects, and immutable.
--   PM is a project_members.role value, not a projects column.
--   At most one PM is enforced by a partial unique index.
--   Exactly one PM remains a required business rule. Phase 1 blocks unauthorized
--   writes. Phase 2 reviews and implements the complete invariant with atomic
--   project creation, PM replacement and any deferred constraint trigger.
--
-- Deletion behaviour:
--   projects.workspace_id -> workspaces.id ON DELETE CASCADE
--     matches other workspace-owned Sprint 2 child tables. No workspace-delete
--     operation exists in the current application.
--   project_members (project_id, workspace_id) -> projects (id, workspace_id)
--     ON DELETE CASCADE so an authorized project deletion cannot leave orphans.
--   project_members (workspace_id, user_id) -> workspace_members (workspace_id, user_id)
--     ON DELETE RESTRICT so workspace-member removal cannot silently delete a PM
--     or any other project assignment. Phase 2 extends remove_workspace_member.
--   projects.created_by and project_members.added_by -> profiles.id ON DELETE SET NULL
--     preserve project history if a profile is later removed. Workspace-member
--     removal does not delete profiles and therefore does not clear these actors.
--
-- Apply manually in the Supabase SQL Editor only after review and approval.

begin;

-- ---------------------------------------------------------------------------
-- Task 1.2 — projects
-- ---------------------------------------------------------------------------

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  name text not null,
  description jsonb,
  goals text,
  status text not null default 'planned',
  start_date date not null,
  end_date date,
  completed_at timestamptz,
  archived_at timestamptz,
  color text not null default 'blue',
  icon text not null default 'folder',
  key text not null,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_id_workspace_key unique (id, workspace_id),
  constraint projects_workspace_key_key unique (workspace_id, key)
);

comment on table public.projects is
  'Sprint 3 workspace-scoped projects. Direct client inserts, updates and deletes are not allowed. UUID is the route identifier; key is immutable after creation.';

comment on column public.projects.key is
  'Workspace-scoped project key. 2-10 uppercase alphanumeric characters starting with a letter. Unique including archived projects.';

comment on column public.projects.description is
  'Optional TipTap document stored as JSONB. Server-side content and length checks belong to later phases.';

-- ---------------------------------------------------------------------------
-- Task 1.3 — project_members
-- ---------------------------------------------------------------------------

create table public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  workspace_id uuid not null,
  user_id uuid not null,
  role text not null,
  added_by uuid,
  created_at timestamptz not null default now(),
  constraint project_members_project_user_key unique (project_id, user_id),
  constraint project_members_role_check
    check (role = any (array['pm'::text, 'member'::text]))
);

comment on table public.project_members is
  'Sprint 3 project assignments. Source of truth for PM and Member roles. Direct client writes are not allowed.';

-- ---------------------------------------------------------------------------
-- Task 1.4 — foreign keys and composite references
-- ---------------------------------------------------------------------------

alter table public.projects
  add constraint projects_workspace_id_fkey
  foreign key (workspace_id)
  references public.workspaces (id)
  on delete cascade;

alter table public.projects
  add constraint projects_created_by_fkey
  foreign key (created_by)
  references public.profiles (id)
  on delete set null;

alter table public.project_members
  add constraint project_members_project_workspace_fkey
  foreign key (project_id, workspace_id)
  references public.projects (id, workspace_id)
  on delete cascade;

alter table public.project_members
  add constraint project_members_workspace_user_fkey
  foreign key (workspace_id, user_id)
  references public.workspace_members (workspace_id, user_id)
  on delete restrict;

alter table public.project_members
  add constraint project_members_added_by_fkey
  foreign key (added_by)
  references public.profiles (id)
  on delete set null;

-- ---------------------------------------------------------------------------
-- Task 1.5 — checks, immutable identity, timestamps, at-most-one PM, indexes
-- ---------------------------------------------------------------------------

alter table public.projects
  add constraint projects_name_trimmed
    check (name = btrim(name, E' \t\n\r\f\x0B')),
  add constraint projects_name_not_blank
    check (char_length(name) > 0),
  add constraint projects_name_max_length
    check (char_length(name) <= 100),
  add constraint projects_goals_max_length
    check (goals is null or char_length(goals) <= 1000),
  add constraint projects_description_object
    check (description is null or jsonb_typeof(description) = 'object'),
  add constraint projects_status_check
    check (status = any (array['planned'::text, 'active'::text, 'on_hold'::text, 'completed'::text])),
  add constraint projects_end_date_not_before_start
    check (end_date is null or end_date >= start_date),
  add constraint projects_completed_at_matches_status
    check (
      (status = 'completed' and completed_at is not null)
      or (status <> 'completed' and completed_at is null)
    ),
  add constraint projects_color_check
    check (
      color = any (
        array[
          'blue'::text,
          'indigo'::text,
          'purple'::text,
          'pink'::text,
          'red'::text,
          'orange'::text,
          'amber'::text,
          'green'::text,
          'teal'::text,
          'cyan'::text,
          'slate'::text,
          'gray'::text
        ]
      )
    ),
  add constraint projects_icon_check
    check (
      icon = any (
        array[
          'folder'::text,
          'briefcase'::text,
          'rocket'::text,
          'code'::text,
          'globe'::text,
          'layers'::text,
          'target'::text,
          'zap'::text,
          'palette'::text,
          'book-open'::text,
          'shopping-cart'::text,
          'settings'::text,
          'users'::text,
          'chart-bar'::text,
          'lightbulb'::text,
          'box'::text
        ]
      )
    ),
  add constraint projects_key_format
    check (key ~ '^[A-Z][A-Z0-9]{1,9}$');

create or replace function public.protect_project_identity()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id is distinct from old.id
     or new.workspace_id is distinct from old.workspace_id
     or new.key is distinct from old.key
     or new.created_at is distinct from old.created_at then
    raise exception 'project_identity_immutable'
      using errcode = '42501', hint = 'opero';
  end if;

  return new;
end;
$$;

create or replace function public.protect_project_member_identity()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id is distinct from old.id
     or new.project_id is distinct from old.project_id
     or new.workspace_id is distinct from old.workspace_id
     or new.user_id is distinct from old.user_id
     or new.created_at is distinct from old.created_at then
    raise exception 'project_member_identity_immutable'
      using errcode = '42501', hint = 'opero';
  end if;

  return new;
end;
$$;

alter function public.protect_project_identity() owner to postgres;
alter function public.protect_project_member_identity() owner to postgres;

revoke all on function public.protect_project_identity() from public, anon, authenticated, service_role;
revoke all on function public.protect_project_member_identity() from public, anon, authenticated, service_role;

create trigger update_projects_updated_at
before update on public.projects
for each row
execute function public.update_updated_at_column();

create trigger protect_project_identity
before update on public.projects
for each row
execute function public.protect_project_identity();

create trigger protect_project_member_identity
before update on public.project_members
for each row
execute function public.protect_project_member_identity();

create index projects_workspace_status_idx
  on public.projects (workspace_id, status);

create index projects_workspace_archived_at_idx
  on public.projects (workspace_id, archived_at);

create index projects_workspace_updated_at_idx
  on public.projects (workspace_id, updated_at desc);

create index projects_workspace_created_at_idx
  on public.projects (workspace_id, created_at desc);

create index project_members_user_workspace_idx
  on public.project_members (user_id, workspace_id);

create unique index project_members_one_pm_per_project
  on public.project_members (project_id)
  where role = 'pm';

-- ---------------------------------------------------------------------------
-- Immediate lock-down. Do not leave new tables exposed.
-- ---------------------------------------------------------------------------

alter table public.projects enable row level security;
alter table public.project_members enable row level security;

revoke all on table public.projects from public, anon, authenticated, service_role;
revoke all on table public.project_members from public, anon, authenticated, service_role;

commit;
