-- Sprint 2 / Task 1.14 — Safe profile directory access and preference updates
--
-- Status: Applied manually in the Supabase SQL Editor.
-- Depends on: 20261227_secure_workspace_rls.sql
-- Preserves Sprint 1 own-profile RLS and protected columns.
-- Does not grant UPDATE on last_workspace_id, role, auth_provider, id or timestamps.
--
-- avatar_url reconciliation:
--   Task 1.14 approved client UPDATE fields are full_name, display_name,
--   avatar_path and theme. avatar_url is not an approved Sprint 2 write field.
--   Google and email signup continue to store avatar_url through
--   SECURITY DEFINER public.handle_new_user(), which does not need a client
--   UPDATE grant. Authenticated users keep SELECT on avatar_url so existing
--   Google avatar values remain readable. Sprint 2 avatar uploads use avatar_path.
--
-- Apply manually in the Supabase SQL Editor only after review and approval.

begin;

-- Sprint 1 left authenticated UPDATE on full_name and avatar_url.
-- Keep full_name. Revoke avatar_url. Add only the Task 1.14 Sprint 2 fields.
revoke update (avatar_url) on table public.profiles from authenticated;
grant update (full_name, display_name, avatar_path, theme) on table public.profiles to authenticated;

create or replace function public.get_workspace_member_directory(p_workspace_id uuid)
returns table (
  user_id uuid,
  display_name text,
  avatar_path text,
  avatar_url text,
  workspace_role text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    m.user_id,
    coalesce(nullif(btrim(p.display_name), ''), p.full_name) as display_name,
    p.avatar_path,
    p.avatar_url,
    m.role as workspace_role
  from public.workspace_members as m
  join public.profiles as p
    on p.id = m.user_id
  where auth.uid() is not null
    and public.is_workspace_member(p_workspace_id)
    and m.workspace_id = p_workspace_id;
$$;

create or replace function public.set_last_workspace_id(p_workspace_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'authentication required'
      using errcode = '42501';
  end if;

  if p_workspace_id is null or not public.is_workspace_member(p_workspace_id) then
    raise exception 'workspace preference requires current membership'
      using errcode = '42501';
  end if;

  update public.profiles as p
  set last_workspace_id = p_workspace_id
  where p.id = auth.uid();

  return p_workspace_id;
end;
$$;

alter function public.get_workspace_member_directory(uuid) owner to postgres;
alter function public.set_last_workspace_id(uuid) owner to postgres;

revoke all on function public.get_workspace_member_directory(uuid) from public, anon, authenticated, service_role;
revoke all on function public.set_last_workspace_id(uuid) from public, anon, authenticated, service_role;

grant execute on function public.get_workspace_member_directory(uuid) to authenticated;
grant execute on function public.set_last_workspace_id(uuid) to authenticated;

comment on function public.get_workspace_member_directory(uuid) is
  'Returns member id, display name, avatar fields and workspace role for one authorized workspace.';
comment on function public.set_last_workspace_id(uuid) is
  'Saves last_workspace_id for auth.uid() only after membership is confirmed.';

commit;
