-- Sprint 2 / Priority 2 — Align workspace preference locking with member removal
--
-- Status: PROPOSED. Not applied. Awaiting review and approval.
-- Depends on: 20261228000107_remove_workspace_member.sql.
-- Prevents a concurrent preference update from restoring last_workspace_id
-- after the user has been removed from that workspace.
-- Apply manually in the Supabase SQL Editor only after review and approval.

begin;

create or replace function public.set_last_workspace_id(p_workspace_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
begin
  if v_actor is null then
    raise exception 'authentication required'
      using errcode = '42501';
  end if;

  if p_workspace_id is null or not public.is_workspace_member(p_workspace_id) then
    raise exception 'workspace preference requires current membership'
      using errcode = '42501';
  end if;

  perform 1
  from public.workspaces as w
  where w.id = p_workspace_id
  for share;

  perform 1
  from public.profiles as p
  where p.id = v_actor
  for no key update;

  if auth.uid() is distinct from v_actor
     or not coalesce(public.is_workspace_member(p_workspace_id), false) then
    raise exception 'workspace preference requires current membership'
      using errcode = '42501';
  end if;

  update public.profiles as p
  set last_workspace_id = p_workspace_id
  where p.id = v_actor;

  return p_workspace_id;
end;
$$;

alter function public.set_last_workspace_id(uuid) owner to postgres;
revoke all on function public.set_last_workspace_id(uuid) from public, anon, authenticated, service_role;
grant execute on function public.set_last_workspace_id(uuid) to authenticated;

commit;

notify pgrst, 'reload schema';
