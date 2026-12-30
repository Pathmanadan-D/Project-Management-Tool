-- Sprint 2 / Task 2.2 — Internal transactional notification insertion
--
-- Status: PROPOSED. Not applied. Awaiting review and approval.
-- Depends on: 20261228000101_create_workspace.sql.
-- Callers must already hold the workspace lock.
-- Apply manually in the Supabase SQL Editor only after review and approval.

begin;

create function private.create_notification(
  p_recipient_id uuid,
  p_workspace_id uuid,
  p_type text,
  p_entity_type text,
  p_entity_id uuid
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_notification_id uuid;
begin
  if v_actor is null then
    raise exception 'authentication_required' using errcode = '42501', hint = 'opero';
  end if;

  if p_type is null or p_type not in ('invitation_accepted', 'role_changed') then
    raise exception 'unsupported_notification_type' using errcode = '22023', hint = 'opero';
  end if;

  if p_recipient_id is null or p_workspace_id is null
     or p_entity_type is null or p_entity_id is null then
    raise exception 'invalid_notification' using errcode = '22023', hint = 'opero';
  end if;

  if not exists (
    select 1 from public.workspaces as w where w.id = p_workspace_id
  ) or not exists (
    select 1
    from public.workspace_members as m
    where m.workspace_id = p_workspace_id
      and m.user_id = p_recipient_id
  ) then
    raise exception 'invalid_notification_recipient' using errcode = '42501', hint = 'opero';
  end if;

  if p_type = 'invitation_accepted' then
    if p_entity_type <> 'invitation' or not exists (
      select 1
      from public.invitations as i
      where i.id = p_entity_id
        and i.workspace_id = p_workspace_id
        and i.status = 'accepted'
        and i.invited_by = p_recipient_id
        and i.accepted_by = v_actor
    ) then
      raise exception 'invalid_notification_entity' using errcode = '22023', hint = 'opero';
    end if;

    if exists (
      select 1
      from public.notifications as n
      where n.workspace_id = p_workspace_id
        and n.type = 'invitation_accepted'
        and n.entity_type = 'invitation'
        and n.entity_id = p_entity_id
    ) then
      raise exception 'duplicate_notification' using errcode = '23505', hint = 'opero';
    end if;
  else
    if p_entity_type <> 'workspace_member'
       or not public.is_workspace_admin(p_workspace_id)
       or not exists (
         select 1
         from public.workspace_members as m
         where m.id = p_entity_id
           and m.workspace_id = p_workspace_id
           and m.user_id = p_recipient_id
       ) then
      raise exception 'invalid_notification_entity' using errcode = '22023', hint = 'opero';
    end if;
  end if;

  insert into public.notifications (
    recipient_id, workspace_id, actor_id, type, entity_type, entity_id, read_at, created_at
  )
  values (
    p_recipient_id, p_workspace_id, v_actor, p_type, p_entity_type, p_entity_id, null, now()
  )
  returning id into v_notification_id;

  if v_notification_id is null then
    raise exception 'notification_insert_failed' using errcode = 'P0001', hint = 'opero';
  end if;

  return v_notification_id;
end;
$$;

alter function private.create_notification(uuid, uuid, text, text, uuid) owner to postgres;
revoke all on function private.create_notification(uuid, uuid, text, text, uuid)
  from public, anon, authenticated, service_role;

comment on function private.create_notification(uuid, uuid, text, text, uuid) is
  'Internal notification insertion for approved atomic operations. Actor is auth.uid().';

commit;
