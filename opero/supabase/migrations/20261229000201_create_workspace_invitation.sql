-- Sprint 2 / Tasks 9.1 and 9.4 — Secure invitation creation with expiry handling
--
-- Status: PROPOSED. Not applied. Awaiting review and approval.
-- Depends on: 20261228000104_add_invitation_accepted_notification.sql.
-- Lock order: workspace, invitation, membership (matches accept_invitation).
-- No table grants, RLS changes or new tables.
-- Apply manually in the Supabase SQL Editor only after review and approval.

begin;

create function public.create_workspace_invitation(
  p_workspace_id uuid,
  p_email text
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_email text;
  v_existing public.invitations%rowtype;
  v_created public.invitations%rowtype;
  v_now timestamptz;
  v_constraint text;
  v_hint text;
begin
  if v_actor is null then
    raise exception 'authentication_required' using errcode = '42501', hint = 'opero';
  end if;

  -- Unknown workspaces and non-admin callers get the same answer.
  if not coalesce(public.is_workspace_admin(p_workspace_id), false) then
    raise exception 'workspace_admin_required' using errcode = '42501', hint = 'opero';
  end if;

  if p_email is null or char_length(p_email) > 320 then
    raise exception 'invalid_invitation_email' using errcode = '22023', hint = 'opero';
  end if;

  v_email := lower(btrim(p_email, E' \t\n\r\f\x0B'));

  -- One plain address only. Separators, quotes and brackets are rejected so a
  -- single invitation cannot address several recipients.
  if char_length(v_email) > 254
     or char_length(split_part(v_email, '@', 1)) > 64
     or v_email !~ '^[a-z0-9!#$%&''*+/=?^_`{|}~-]+(\.[a-z0-9!#$%&''*+/=?^_`{|}~-]+)*@([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$' then
    raise exception 'invalid_invitation_email' using errcode = '22023', hint = 'opero';
  end if;

  perform 1
  from public.workspaces as w
  where w.id = p_workspace_id
  for no key update;

  if not found then
    raise exception 'workspace_admin_required' using errcode = '42501', hint = 'opero';
  end if;

  select i.* into v_existing
  from public.invitations as i
  where i.workspace_id = p_workspace_id
    and i.email = v_email
    and i.status = 'pending'
  for update;

  perform 1
  from public.workspace_members as m
  where m.workspace_id = p_workspace_id
    and m.user_id = v_actor
  for no key update;

  -- Authorization is rechecked after waiting for locks.
  if auth.uid() is distinct from v_actor
     or not coalesce(public.is_workspace_admin(p_workspace_id), false) then
    raise exception 'workspace_admin_required' using errcode = '42501', hint = 'opero';
  end if;

  -- Only current members of this workspace are inspected.
  if exists (
    select 1
    from public.workspace_members as m
    join auth.users as u on u.id = m.user_id
    where m.workspace_id = p_workspace_id
      and lower(btrim(u.email)) = v_email
  ) then
    raise exception 'already_workspace_member' using errcode = '23505', hint = 'opero';
  end if;

  -- Read the clock after locking so time spent waiting is counted.
  v_now := clock_timestamp();

  if v_existing.id is not null then
    if v_existing.expires_at > v_now then
      raise exception 'invitation_already_pending' using errcode = '23505', hint = 'opero';
    end if;

    update public.invitations as i
    set status = 'expired'
    where i.id = v_existing.id
      and i.status = 'pending';
  end if;

  begin
    insert into public.invitations (
      workspace_id, email, invited_by, role, status, created_at, expires_at
    )
    values (
      p_workspace_id, v_email, v_actor, 'member', 'pending', v_now,
      v_now + interval '168 hours'
    )
    returning * into v_created;
  exception
    when unique_violation then
      get stacked diagnostics v_constraint = constraint_name;
      if v_constraint = 'invitations_one_pending_per_workspace_email' then
        raise exception 'invitation_already_pending' using errcode = '23505', hint = 'opero';
      end if;
      raise;
  end;

  return jsonb_build_object(
    'id', v_created.id,
    'email', v_created.email,
    'role', v_created.role,
    'status', v_created.status,
    'created_at', v_created.created_at,
    'expires_at', v_created.expires_at
  );
exception
  when others then
    get stacked diagnostics v_hint = pg_exception_hint;
    if v_hint = 'opero' then
      raise;
    end if;
    if sqlstate in ('40P01', '40001', '55P03') then
      raise exception 'transaction_conflict' using errcode = sqlstate, hint = 'opero';
    end if;
    raise exception 'create_workspace_invitation_failed' using errcode = 'P0001', hint = 'opero';
end;
$$;

alter function public.create_workspace_invitation(uuid, text) owner to postgres;
revoke all on function public.create_workspace_invitation(uuid, text)
  from public, anon, authenticated, service_role;
grant execute on function public.create_workspace_invitation(uuid, text) to authenticated;

comment on function public.create_workspace_invitation(uuid, text) is
  'Allows a current workspace Admin to create a seven-day Member invitation, retiring an expired pending row in the same transaction.';

commit;
