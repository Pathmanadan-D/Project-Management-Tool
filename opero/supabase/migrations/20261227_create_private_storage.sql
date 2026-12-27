-- Sprint 2 / Task 1.15 — Private avatar and workspace-logo Storage
--
-- Status: Applied manually in the Supabase SQL Editor.
-- Depends on: 20261227_create_workspace_auth_helpers.sql
-- Buckets are private. Object names inside each bucket:
--   avatars: {userId}/{generatedFileName}
--   workspace-logos: {workspaceId}/{generatedFileName}
-- No public URLs. Signed URLs belong to later UI tasks.
--
-- UUID parsing is isolated in private helpers that validate the path before
-- any uuid cast. Storage policies must not cast folder text directly.
-- Coworker avatar reads use private.can_select_avatar(), not a public
-- shares_workspace_with(uuid) RPC.
--
-- The private schema is not an API schema. Do not add it to Supabase
-- exposed schemas. authenticated receives USAGE and EXECUTE only so Storage
-- RLS can evaluate the helpers.
--
-- Apply manually in the Supabase SQL Editor only after review and approval.
-- If the Dashboard is used to create buckets instead, do not create duplicates.

begin;

create schema if not exists private;

revoke all on schema private from public;
revoke all on schema private from anon, authenticated, service_role;
grant usage on schema private to authenticated;

alter schema private owner to postgres;

create or replace function private.storage_object_uuid(p_name text)
returns uuid
language plpgsql
stable
set search_path = ''
as $$
declare
  v_folder text;
  v_filename text;
  v_folders text[];
begin
  if p_name is null or btrim(p_name) = '' then
    return null;
  end if;

  v_folders := storage.foldername(p_name);
  v_filename := storage.filename(p_name);

  if v_folders is null
     or coalesce(array_length(v_folders, 1), 0) <> 1
     or v_filename is null
     or btrim(v_filename) = '' then
    return null;
  end if;

  v_folder := v_folders[1];

  if v_folder is null
     or v_folder !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return null;
  end if;

  begin
    return v_folder::uuid;
  exception
    when invalid_text_representation then
      return null;
  end;
end;
$$;

create or replace function private.can_manage_own_avatar(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_owner_id uuid;
begin
  if auth.uid() is null then
    return false;
  end if;

  v_owner_id := private.storage_object_uuid(p_name);
  return v_owner_id is not null and v_owner_id = auth.uid();
end;
$$;

create or replace function private.can_select_avatar(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_owner_id uuid;
begin
  if auth.uid() is null then
    return false;
  end if;

  v_owner_id := private.storage_object_uuid(p_name);
  if v_owner_id is null then
    return false;
  end if;

  if v_owner_id = auth.uid() then
    return true;
  end if;

  return exists (
    select 1
    from public.workspace_members as me
    join public.workspace_members as them
      on them.workspace_id = me.workspace_id
    where me.user_id = auth.uid()
      and them.user_id = v_owner_id
  );
end;
$$;

create or replace function private.can_select_workspace_logo(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_workspace_id uuid;
begin
  v_workspace_id := private.storage_object_uuid(p_name);
  return v_workspace_id is not null
    and public.is_workspace_member(v_workspace_id);
end;
$$;

create or replace function private.can_manage_workspace_logo(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_workspace_id uuid;
begin
  v_workspace_id := private.storage_object_uuid(p_name);
  return v_workspace_id is not null
    and public.is_workspace_admin(v_workspace_id);
end;
$$;

alter function private.storage_object_uuid(text) owner to postgres;
alter function private.can_manage_own_avatar(text) owner to postgres;
alter function private.can_select_avatar(text) owner to postgres;
alter function private.can_select_workspace_logo(text) owner to postgres;
alter function private.can_manage_workspace_logo(text) owner to postgres;

revoke all on function private.storage_object_uuid(text) from public, anon, authenticated, service_role;
revoke all on function private.can_manage_own_avatar(text) from public, anon, authenticated, service_role;
revoke all on function private.can_select_avatar(text) from public, anon, authenticated, service_role;
revoke all on function private.can_select_workspace_logo(text) from public, anon, authenticated, service_role;
revoke all on function private.can_manage_workspace_logo(text) from public, anon, authenticated, service_role;

grant execute on function private.can_manage_own_avatar(text) to authenticated;
grant execute on function private.can_select_avatar(text) to authenticated;
grant execute on function private.can_select_workspace_logo(text) to authenticated;
grant execute on function private.can_manage_workspace_logo(text) to authenticated;

comment on function private.storage_object_uuid(text) is
  'Returns the first path folder as uuid only when the object name is {uuid}/{filename}. Otherwise NULL.';
comment on function private.can_manage_own_avatar(text) is
  'True only when the current user owns the avatar object path.';
comment on function private.can_select_avatar(text) is
  'True when the current user owns the avatar or shares a workspace with the path user.';
comment on function private.can_select_workspace_logo(text) is
  'True when the current user is a member of the workspace named by the logo path.';
comment on function private.can_manage_workspace_logo(text) is
  'True when the current user is an admin of the workspace named by the logo path.';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'avatars',
    'avatars',
    false,
    2097152,
    array['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'workspace-logos',
    'workspace-logos',
    false,
    2097152,
    array['image/jpeg', 'image/png', 'image/webp']
  )
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy avatars_insert_own
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'avatars'
  and private.can_manage_own_avatar(name)
);

create policy avatars_update_own
on storage.objects
for update
to authenticated
using (
  bucket_id = 'avatars'
  and private.can_manage_own_avatar(name)
)
with check (
  bucket_id = 'avatars'
  and private.can_manage_own_avatar(name)
);

create policy avatars_delete_own
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'avatars'
  and private.can_manage_own_avatar(name)
);

create policy avatars_select_own_or_coworker
on storage.objects
for select
to authenticated
using (
  bucket_id = 'avatars'
  and private.can_select_avatar(name)
);

create policy workspace_logos_select_member
on storage.objects
for select
to authenticated
using (
  bucket_id = 'workspace-logos'
  and private.can_select_workspace_logo(name)
);

create policy workspace_logos_insert_admin
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'workspace-logos'
  and private.can_manage_workspace_logo(name)
);

create policy workspace_logos_update_admin
on storage.objects
for update
to authenticated
using (
  bucket_id = 'workspace-logos'
  and private.can_manage_workspace_logo(name)
)
with check (
  bucket_id = 'workspace-logos'
  and private.can_manage_workspace_logo(name)
);

create policy workspace_logos_delete_admin
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'workspace-logos'
  and private.can_manage_workspace_logo(name)
);

commit;
