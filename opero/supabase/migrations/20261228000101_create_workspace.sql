-- Sprint 2 / Task 2.1 — Atomic workspace creation
--
-- Status: PROPOSED. Not applied. Awaiting review and approval.
-- Depends on: all six 20261227 Sprint 2 Priority 1 migrations.
--
-- Priority 2 lock order for existing workspaces:
--   workspace -> invitation -> memberships (ordered by user_id) -> profile -> onboarding.
-- FOR NO KEY UPDATE serializes these operations while remaining compatible with
-- the FOR KEY SHARE locks taken by foreign-key checks.
--
-- Apply manually in the Supabase SQL Editor only after review and approval.

begin;

create function public.create_workspace(
  p_name text,
  p_description text default null
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_name text;
  v_workspace_id uuid;
  v_hint text;
begin
  if v_actor is null then
    raise exception 'authentication_required' using errcode = '42501', hint = 'opero';
  end if;

  v_name := btrim(p_name, E' \t\n\r\f\x0B');
  if v_name is null or char_length(v_name) = 0 or char_length(v_name) > 80 then
    raise exception 'invalid_workspace_name' using errcode = '22023', hint = 'opero';
  end if;

  if p_description is not null and char_length(p_description) > 500 then
    raise exception 'invalid_workspace_description' using errcode = '22023', hint = 'opero';
  end if;

  -- The new workspace is visible only to this transaction. Locking the creator's
  -- profile serializes preference changes for that user.
  perform 1
  from public.profiles as p
  where p.id = v_actor
  for no key update;

  if not found then
    raise exception 'profile_required' using errcode = '42501', hint = 'opero';
  end if;

  if auth.uid() is distinct from v_actor then
    raise exception 'authentication_required' using errcode = '42501', hint = 'opero';
  end if;

  insert into public.workspaces (name, description, owner_id)
  values (v_name, p_description, v_actor)
  returning id into v_workspace_id;

  insert into public.workspace_members (workspace_id, user_id, role, invited_by)
  values (v_workspace_id, v_actor, 'admin', null);

  update public.profiles as p
  set last_workspace_id = v_workspace_id
  where p.id = v_actor;

  if not found then
    raise exception 'profile_required' using errcode = '42501', hint = 'opero';
  end if;

  return v_workspace_id;
exception
  when others then
    get stacked diagnostics v_hint = pg_exception_hint;
    if v_hint = 'opero' then
      raise;
    end if;
    if sqlstate in ('40P01', '40001', '55P03') then
      raise exception 'transaction_conflict' using errcode = sqlstate, hint = 'opero';
    end if;
    raise exception 'create_workspace_failed' using errcode = 'P0001', hint = 'opero';
end;
$$;

alter function public.create_workspace(text, text) owner to postgres;
revoke all on function public.create_workspace(text, text) from public, anon, authenticated, service_role;
grant execute on function public.create_workspace(text, text) to authenticated;

comment on function public.create_workspace(text, text) is
  'Atomically creates a workspace, its owner Admin membership, and the creator workspace preference.';

commit;
