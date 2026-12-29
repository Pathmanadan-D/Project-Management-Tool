# Opero Supabase migrations

Sprint 1 database changes were originally applied in the Supabase SQL Editor (Tasks 2.4–2.9). This folder stores follow-up SQL for manual review and execution.

Apply files in this order:

1. `20260315_add_profiles_auth_provider.sql` (Task 6.6)
2. `20260317_add_password_recovery_grants.sql` (Task 7.4 prep)
3. `20260318_add_inspect_password_recovery_grant.sql` (Task 7.4E follow-up)
4. `20261221_restrict_profiles_privileges.sql` (Task 10.6 Stage A)

Sprint 2 Priority 1 files below were applied manually in the Supabase SQL Editor, in this order.

5. `20261227_extend_profiles_sprint2.sql` (Task 1.3)
6. `20261227_create_workspace_foundation_tables.sql` (Tasks 1.4–1.8; Task 1.9 verifies afterwards)
7. `20261227_create_workspace_auth_helpers.sql` (Task 1.10)
8. `20261227_secure_workspace_rls.sql` (Tasks 1.11–1.13)
9. `20261227_secure_profile_directory_access.sql` (Task 1.14)
10. `20261227_create_private_storage.sql` (Task 1.15)

Sprint 2 Priority 2 files below were **applied manually in the Supabase SQL Editor** on 28 December 2026, in this order, as reported by the user. Every migration returned "Success. No rows returned". Runtime verification is complete with one accepted testing exception; see `tasks/Task_2.8_Verification_Report.md`. Do not re-apply these files to the same database.

11. `20261228000101_create_workspace.sql` (Task 2.1)
12. `20261228000102_create_internal_notification.sql` (Task 2.2)
13. `20261228000103_accept_invitation.sql` (Task 2.3)
14. `20261228000104_add_invitation_accepted_notification.sql` (Task 2.4)
15. `20261228000105_change_workspace_member_role.sql` (Task 2.5)
16. `20261228000106_add_role_changed_notification.sql` (Task 2.6)
17. `20261228000107_remove_workspace_member.sql` (Task 2.7)
18. `20261228000108_align_last_workspace_preference_locking.sql` (Priority 2 concurrency)

Sprint 2 Priority 8 file below was applied manually in the Supabase SQL Editor on 29 December 2026, as reported by the user. Targeted path-authorization retest passed after application. Do not re-apply this file to the same database. Previously applied SQL files were not changed.

19. `20261229000101_constrain_owned_image_paths.sql` (Priority 8 avatar_path and logo_path ownership CHECK constraints)

Sprint 2 Priority 9 files below were **applied manually in the Supabase SQL Editor** on 29 December 2026, in this order, as reported by the user. The read-only metadata check in `tasks/p915-migration-check.sql` passed for all four functions: owner `postgres`, `SECURITY DEFINER`, empty `search_path`, `EXECUTE` for `authenticated` only, and no direct invitation table writes. The file headers still say "PROPOSED" because the applied SQL was preserved unchanged. Runtime verification belongs to Task 9.15. Do not re-apply these files to the same database. Acceptance continues to use `public.accept_invitation(uuid)`.

20. `20261229000201_create_workspace_invitation.sql` (Tasks 9.1 and 9.4)
21. `20261229000202_revoke_workspace_invitation.sql` (Task 9.3)
22. `20261229000203_get_my_pending_invitations.sql` (Task 9.7)
23. `20261229000204_decline_workspace_invitation.sql` (Task 9.10)

Do not apply these scripts from the Next.js app or with the service-role key from client code.

## `auth_provider` semantics (Task 6.6)

`public.profiles.auth_provider` is a **provider snapshot** taken from Supabase Auth `raw_app_meta_data.provider` when the profile is created, or when this migration backfills an existing row.

It is **not**:

- a full list of linked authentication methods (use `auth.identities` for that)
- updated automatically when a user later links another identity
- proof that password recovery will or will not email a given account
- a value end-user API clients may set or change

| Value | Meaning |
|-------|---------|
| `email` | Auth metadata `provider` was explicitly `email` |
| `google` | Auth metadata `provider` was explicitly `google` |
| `NULL` | Provider missing, unrecognized, or not known |

Do **not** treat `NULL` as `email`. There is no `DEFAULT 'email'` on the column.

## Write protection model

Task 6.6 left table-level `INSERT`/`UPDATE` grants in place for `anon` and `authenticated`. Under that earlier grant model, column-level `REVOKE` was not used.

`auth_provider` protection is enforced by trigger `protect_profiles_auth_provider`, which inspects `current_user`:

- `anon` / `authenticated` (PostgREST end-user roles): cannot set `auth_provider` on INSERT; cannot change it on UPDATE
- Trusted DB execution roles (e.g. `postgres` owning `SECURITY DEFINER` `handle_new_user`, SQL Editor): may write `auth_provider`

Existing RLS policies remain unchanged:

- SELECT / INSERT / UPDATE own profile when `auth.uid() = id`

Task 10.6 Stage A later tightened client-role `profiles` privileges. See **Restrict profiles privileges (Task 10.6 Stage A)** below. The Task 6.6 trigger remains in place as an additional `auth_provider` barrier.

## Manual execution (Task 6.6)

1. Open your Opero project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Confirm live `public.handle_new_user()` still inserts `id`, `full_name`, and `avatar_url` as verified for this project.
3. Open **SQL Editor** → **New query**.
4. Paste the full contents of `20260315_add_profiles_auth_provider.sql` (single transaction: `BEGIN` … `COMMIT`).
5. Run the script.
6. Verify:
   - `profiles.auth_provider` exists and is **nullable** (no incorrect `email` default)
   - Explicit `email` / `google` metadata backfills correctly; unknown stays `NULL`
   - New email/password signup stores `email`
   - New Google OAuth signup stores `google`
   - Missing/unknown provider metadata stores `NULL`
   - API clients (`anon` / `authenticated`) cannot set or change `auth_provider`
   - Trusted `handle_new_user()` can still set `auth_provider`
   - Existing RLS policies and normal profile field updates still work

Do not apply this migration from the Next.js app or with the service-role key from client code.

## Historical note: excessive table privileges before Task 10.6

When Task 6.6 was documented, verified live grants for both `anon` and `authenticated` on `public.profiles` included table-level:

`SELECT`, `INSERT`, `UPDATE`, `DELETE`, `REFERENCES`, `TRIGGER`, `TRUNCATE`

RLS still restricted row access for SELECT/INSERT/UPDATE to `auth.uid() = id`, but those table grants were broader than Sprint 1 needed (especially `DELETE`, `TRUNCATE`, `TRIGGER`, `REFERENCES`). `MAINTAIN` was later confirmed as well.

`20260315_add_profiles_auth_provider.sql` **does not** revoke or alter those grants. The later Task 10.6 Stage A migration tightens them. See **Restrict profiles privileges (Task 10.6 Stage A)** below.

The current live database was **not** re-checked while adding this repository copy. The privilege description after Task 10.6 is based on the previously recorded manual apply and verification, not on a new live inspection.

## Password recovery grants (Task 7.4 prep)

File: `20260317_add_password_recovery_grants.sql`

Adds `public.password_recovery_grants` for single-use recovery authorization (`jti`, `user_id`, `session_id`, `expires_at`, `consumed_at`, `created_at`).

| Access path | Allowed? |
|-------------|----------|
| Browser / PostgREST as `anon` or `authenticated` | **No** — no table privileges; no `EXECUTE` on helpers; RLS on with **no** policies |
| Next.js server using `SUPABASE_SERVICE_ROLE_KEY` | **Yes — RPC only** — `EXECUTE` on helpers; **no** direct table DML |
| SQL Editor as `postgres` | **Yes** — table owner; DEFINER function owner |

Design notes:

- **Max lifetime:** table check + create RPC enforce `expires_at <= created_at + 15 minutes` (and `expires_at > created_at`).
- **Unique partial index** `password_recovery_grants_one_active_per_session` allows one `consumed_at IS NULL` row per `session_id`. `create_password_recovery_grant` deletes unconsumed rows for that session first so **expired-unconsumed** rows cannot block a new grant; live unconsumed rows are superseded. Unique index still serializes concurrent creates.
- **Consume:** `consume_password_recovery_grant` returns `public.recovery_grant_consume_result` (`ok`, `code`, grant fields). Success: `ok=true`, `code='CONSUMED'`. Failure: `ok=false` with `INVALID_INPUT` \| `NOT_FOUND` \| `USER_MISMATCH` \| `SESSION_MISMATCH` \| `ALREADY_CONSUMED` \| `EXPIRED` (never a bare SQL `NULL` row ambiguity).
- **Cleanup:** `cleanup_password_recovery_grants(p_retention)` rejects null/negative retention; never deletes unconsumed + unexpired grants. Default retention `1 day`. Call periodically (SQL Editor, cron, or later server job).

This migration does **not** change `public.profiles`, existing triggers, or existing profile RLS policies.

### Manual execution (Task 7.4 prep)

1. Review `20260317_add_password_recovery_grants.sql`.
2. Open Opero in the Supabase Dashboard → **SQL Editor** → **New query**.
3. Paste the full script (`BEGIN` … `COMMIT`) and run it.
4. Run the **read-only verification queries** below.
5. Do **not** wire app code until the rest of Task 7.4 is approved for implementation.

Do not apply from the Next.js app or expose `SUPABASE_SERVICE_ROLE_KEY` to the browser.

### Post-migration verification (read-only)

```sql
-- Table + max-lifetime constraint present
select c.relname as table_name,
       pg_get_constraintdef(con.oid) as constraint_def
from pg_catalog.pg_constraint con
join pg_catalog.pg_class c on c.oid = con.conrelid
join pg_catalog.pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname = 'password_recovery_grants'
  and con.conname = 'password_recovery_grants_max_lifetime_15_minutes';

-- RLS enabled + forced; zero policies
select c.relname,
       c.relrowsecurity as rls_enabled,
       c.relforcerowsecurity as rls_forced,
       (
         select count(*)
         from pg_catalog.pg_policy p
         where p.polrelid = c.oid
       ) as policy_count
from pg_catalog.pg_class c
join pg_catalog.pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname = 'password_recovery_grants';

-- No direct table privileges for anon / authenticated / service_role
select grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name = 'password_recovery_grants'
  and grantee in ('anon', 'authenticated', 'service_role', 'PUBLIC')
order by grantee, privilege_type;

-- Helper ownership + EXECUTE only for service_role (not anon/authenticated)
select p.proname as function_name,
       pg_catalog.pg_get_userbyid(p.proowner) as owner,
       p.prosecdef as security_definer,
       coalesce(
         (
           select string_agg(grantee || ':' || privilege_type, ', ' order by grantee)
           from information_schema.routine_privileges rp
           where rp.routine_schema = 'public'
             and rp.routine_name = p.proname
             and rp.grantee in ('anon', 'authenticated', 'service_role', 'PUBLIC')
         ),
         '(none of anon/authenticated/service_role/PUBLIC)'
       ) as relevant_privileges
from pg_catalog.pg_proc p
join pg_catalog.pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'create_password_recovery_grant',
    'consume_password_recovery_grant',
    'cleanup_password_recovery_grants'
  )
order by p.proname;

-- Consume result type exists
select n.nspname, t.typname
from pg_catalog.pg_type t
join pg_catalog.pg_namespace n on n.oid = t.typnamespace
where n.nspname = 'public'
  and t.typname = 'recovery_grant_consume_result';

-- Profiles untouched (spot-check): table still present; auth_provider protect trigger still there
select tg.tgname
from pg_catalog.pg_trigger tg
join pg_catalog.pg_class c on c.oid = tg.tgrelid
join pg_catalog.pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname = 'profiles'
  and not tg.tgisinternal
order by tg.tgname;
```

Expected highlights:

- Max-lifetime constraint definition includes `15 minutes`
- `rls_enabled` / `rls_forced` true; `policy_count` = 0
- No table grant rows for `anon` / `authenticated` / `service_role`
- Helpers owned by `postgres`, `security_definer` true; `service_role:EXECUTE` only among app roles
- `recovery_grant_consume_result` type present
- Existing `profiles` triggers (including `protect_profiles_auth_provider`) unchanged

### Rollback (Task 7.4 prep)

If you need to undo this migration before app code depends on it:

```sql
begin;

drop function if exists public.cleanup_password_recovery_grants(interval);
drop function if exists public.consume_password_recovery_grant(uuid, uuid, uuid);
drop function if exists public.create_password_recovery_grant(uuid, uuid, uuid, timestamptz);
drop type if exists public.recovery_grant_consume_result;
drop table if exists public.password_recovery_grants;

commit;
```

After Task 7.4 app code starts writing grants, rollback also requires removing that server usage first.

## Inspect password recovery grant (Task 7.4E follow-up)

File: `20260318_add_inspect_password_recovery_grant.sql`

Adds read-only RPC `public.inspect_password_recovery_grant(p_jti, p_user_id, p_session_id) → text`.

| Code | Meaning |
|------|---------|
| `ACTIVE` | Grant exists, matches user + session, unconsumed, unexpired |
| `INVALID_INPUT` | Null `jti` / `user_id` / `session_id` |
| `NOT_FOUND` | No row for `jti` |
| `USER_MISMATCH` | Row exists but `user_id` differs |
| `SESSION_MISMATCH` | Row exists but `session_id` differs |
| `ALREADY_CONSUMED` | `consumed_at` is set |
| `EXPIRED` | Unconsumed but `expires_at <= now()` |

Does **not** update rows. Does **not** change create/consume/cleanup helpers, table constraints, or RLS.

### Manual execution

1. Review `20260318_add_inspect_password_recovery_grant.sql`.
2. Supabase Dashboard → **SQL Editor** → paste `BEGIN`…`COMMIT` → run.
3. Run the verification queries below.
4. Wire app page-gate integration only after explicit approval (not part of this migration prep).

### Post-migration verification (read-only)

```sql
-- Function exists, SECURITY DEFINER, owned by postgres
select p.proname as function_name,
       pg_catalog.pg_get_userbyid(p.proowner) as owner,
       p.prosecdef as security_definer,
       pg_catalog.pg_get_function_identity_arguments(p.oid) as args,
       pg_catalog.pg_get_function_result(p.oid) as result_type
from pg_catalog.pg_proc p
join pg_catalog.pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname = 'inspect_password_recovery_grant';

-- EXECUTE only for service_role among app roles
select grantee, privilege_type
from information_schema.routine_privileges
where routine_schema = 'public'
  and routine_name = 'inspect_password_recovery_grant'
  and grantee in ('anon', 'authenticated', 'service_role', 'PUBLIC')
order by grantee, privilege_type;

-- Existing helpers still present (unchanged by this migration)
select p.proname
from pg_catalog.pg_proc p
join pg_catalog.pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'create_password_recovery_grant',
    'consume_password_recovery_grant',
    'cleanup_password_recovery_grants',
    'inspect_password_recovery_grant'
  )
order by p.proname;

-- Table RLS still forced with zero policies
select c.relname,
       c.relrowsecurity as rls_enabled,
       c.relforcerowsecurity as rls_forced,
       (
         select count(*)
         from pg_catalog.pg_policy p
         where p.polrelid = c.oid
       ) as policy_count
from pg_catalog.pg_class c
join pg_catalog.pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname = 'password_recovery_grants';
```

Expected: owner `postgres`, `security_definer` true, result `text`, `service_role:EXECUTE` only among listed grantees, create/consume/cleanup still listed, RLS forced with `policy_count = 0`.

### Rollback

```sql
begin;

drop function if exists public.inspect_password_recovery_grant(uuid, uuid, uuid);

commit;
```

Safe while app code does not call the RPC. After page-gate integration, remove that usage first.

## Restrict profiles privileges (Task 10.6 Stage A)

File: `20261221_restrict_profiles_privileges.sql`

Applies least-privilege grants on `public.profiles` for `PUBLIC`, `anon`, and `authenticated`.

Purpose:

- Revoke unnecessary table and column privileges from `PUBLIC`, `anon`, and `authenticated`, including `TRUNCATE` and `MAINTAIN`
- Deny all direct `profiles` access to `anon`
- Keep `authenticated` `SELECT`, still limited by the existing own-profile RLS policy
- Restrict `authenticated` `UPDATE` to `full_name` and `avatar_url` only
- Revoke `authenticated` `INSERT` because profile creation is trigger-based through `public.handle_new_user()`
- Prevent direct `authenticated` changes to `role`, `auth_provider`, `id`, `created_at`, and `updated_at`

This migration does **not** change:

- RLS policies
- `protect_profiles_auth_provider`, `update_profiles_updated_at`, or `on_auth_user_created`
- `public.handle_new_user()`
- recovery grant tables or RPCs
- `service_role` `profiles` privileges
- schema-wide default privileges

### Resulting profile privileges

These are the intended grants from the approved SQL, matching the previously recorded post-migration verification. They are **not** a current live-database confirmation.

| Role | Table privileges | Column privileges |
|------|------------------|-------------------|
| `anon` | None | None |
| `authenticated` | `SELECT` only | `SELECT` on all columns of own rows, subject to RLS; `UPDATE` only on `full_name` and `avatar_url` |
| `PUBLIC` | None | None |
| `service_role` | Unchanged by this migration | Unchanged by this migration |

`authenticated` cannot `INSERT`, `DELETE`, `TRUNCATE`, `TRIGGER`, `REFERENCES`, or `MAINTAIN`. Direct updates to `id`, `role`, `auth_provider`, `created_at`, and `updated_at` fail with insufficient privilege. The existing `updated_at` trigger can still maintain `updated_at` during an allowed `full_name` / `avatar_url` update.

Signup still creates profile rows because `handle_new_user()` inserts as the `SECURITY DEFINER` function owner, not as `anon` or `authenticated`.

### Historical application and verification

This SQL was applied manually in the Supabase SQL Editor during Task 10.6 Stage A. The repository file was missing afterwards and has now been restored from the previously approved SQL.

Recorded historical results from that apply:

- Manual apply: successful
- All eight post-migration SQL verification groups: passed
- The recorded confirmation named these checks: table ACL and effective table privileges; explicit and effective column privileges; RLS enabled and all three policy expressions unchanged; all three triggers enabled with unchanged definitions; recovery table privileges denied as expected; recovery RPC permissions matched expectations
- Recorded post-migration regression also passed for existing authentication, existing profile integrity, own-profile isolation, permitted `full_name` / `avatar_url` updates, denied sensitive-column updates, and denied authenticated `INSERT` / `DELETE` plus anonymous `SELECT`

Those results are **historical verification** from the original manual apply. They are not current live database verification. This repository update did not connect to Supabase or re-run SQL.

Remaining recorded limitations from that pass: new signup / automatic profile-creation runtime verification deferred; database role simulation is not end-to-end API authorization testing; existing `service_role` `profiles` privileges intentionally retained; schema-wide default privilege review deferred; no destructive `TRUNCATE` test performed.

### Manual execution

Apply only if a target database has not already received this grant change.

1. Review `20261221_restrict_profiles_privileges.sql`.
2. Confirm Tasks 6.6, 7.4 prep, and 7.4E follow-up are already applied, in the order listed at the top of this README.
3. Open Opero in the Supabase Dashboard → **SQL Editor** → **New query**.
4. Paste the full script (`begin` … `commit`) and run it.
5. Re-run read-only privilege, RLS, trigger, and recovery-permission checks before treating the grant change as verified on that database.

Do not apply from the Next.js app or expose `SUPABASE_SERVICE_ROLE_KEY` to the browser.

Because this project already recorded a successful manual apply, do not re-run the script against that same database unless a later live inspection shows the grants are missing.

## Sprint 2 Priority 1 applied migrations

These files were prepared after the 27 December 2026 live read-only inspection. They were applied manually in the Supabase SQL Editor after review and approval.

They were applied in the order listed at the top of this README. After each batch, read-only verification was required before continuing. Do not re-apply these files against the same database unless a later live inspection shows the objects are missing.

Do not edit the existing Sprint 1 migration files.

### Execution order

1. `20261227_extend_profiles_sprint2.sql`
2. `20261227_create_workspace_foundation_tables.sql`
3. `20261227_create_workspace_auth_helpers.sql`
4. `20261227_secure_workspace_rls.sql`
5. `20261227_secure_profile_directory_access.sql`
6. `20261227_create_private_storage.sql`

Task 1.9 read-only verification belongs after file 2. Task 1.16 isolation fixtures belong after file 6. Do not apply from the Next.js app or with the service-role key from client code.

### Avatar Storage authorization without a public membership RPC

`public.shares_workspace_with(uuid)` is not created. Task 1.10 helpers must not accept a caller-supplied user id, and a public boolean RPC would let any authenticated caller probe whether they share a workspace with an arbitrary user.

Coworker avatar reads use `private.can_select_avatar(object_name)`:

- the helper parses the Storage object name internally
- identity comes only from `auth.uid()`
- the function returns a boolean and no membership rows
- `EXECUTE` is granted to `authenticated` only so Storage RLS can evaluate the policy
- the function lives in schema `private`, which must stay off the Supabase API exposed-schema list

Do not add `private` to Dashboard API settings. PostgREST exposes `public` by default; leaving `private` unexposed keeps these helpers out of the public RPC surface.

### `profiles.avatar_url` and Task 1.14

Live Sprint 1 grants currently allow `authenticated` to `UPDATE` `full_name` and `avatar_url`. Task 1.14 approved client-editable fields are `full_name`, `display_name`, `avatar_path` and `theme`.

Task 1.14 therefore:

- keeps `authenticated` `SELECT` on `avatar_url`
- keeps `authenticated` `UPDATE` on `full_name`
- grants `UPDATE` on `display_name`, `avatar_path` and `theme`
- revokes `UPDATE` on `avatar_url`

Google and email signup remain compatible because `public.handle_new_user()` inserts `avatar_url` as `SECURITY DEFINER`. Existing Google avatar values stay readable. Sprint 2 avatar uploads write `avatar_path`, not client updates to `avatar_url`. The current Opero app has no client `profiles.avatar_url` update path.

### Workspace owner Admin membership

The approved Final Scope requires the owner to be an Admin member. Priority 1 still blocks direct client workspace and membership inserts. Priority 2 Task 2.1 owns the public `create_workspace()` function.

The foundation migration adds database invariants so that later atomic creation cannot commit a workspace without its owner Admin membership:

- deferred constraint triggers require `workspaces.owner_id` to have `workspace_members.role = 'admin'` at commit
- immediate triggers block owner membership removal, reassignment and demotion while the workspace exists
- `owner_id` cannot be changed

Because the owner check is deferred, a single transaction may insert the workspace and the owner Admin membership in either order. A transaction that inserts only the workspace fails at commit. Task 1.16 fixtures must insert both rows in one privileged SQL Editor transaction. That fixture path must not grant application-user insert rights.

### Storage UUID validation

Storage policies no longer combine a regex with a direct `::uuid` cast. PostgreSQL does not guarantee `AND` short-circuit evaluation, so a malformed folder could raise `invalid input syntax for uuid` if the cast ran first.

`private.storage_object_uuid(text)`:

- requires `{uuid}/{filename}`
- validates the UUID regex before casting
- returns `NULL` for malformed paths
- catches `invalid_text_representation` and returns `NULL`

Storage policies call boolean wrappers around that helper. They never cast path text themselves.

### Future server-side write path

Priority 1 leaves these tables without `INSERT` / membership-mutation grants for `anon`, `authenticated` and `service_role`:

- `workspaces`
- `workspace_members`
- `invitations`
- `notifications`

Later operations must keep that lock-down. They must not add unrestricted table grants and must not use the service-role key for ordinary user workspace actions.

| Future operation | Priority | Intended access path | Table grants |
|---|---|---|---|
| Create workspace, owner Admin membership, `last_workspace_id` | 2 / Task 2.1 | `SECURITY DEFINER` `create_workspace()` using `auth.uid()` | No `workspaces` or `workspace_members` `INSERT` grant |
| Accept invitation and create membership | 2 / Tasks 2.3–2.4 | `SECURITY DEFINER` accept function; verified email from the session | No invitation or membership mutation grant |
| Change role / remove member | 2 / Tasks 2.5–2.7 | `SECURITY DEFINER` functions; owner protected | No membership `UPDATE` / `DELETE` grant |
| Create invitation / revoke / decline | 9 | `SECURITY DEFINER` functions after Admin or invitee checks | No invitation `INSERT` / `UPDATE` grant |
| Insert `invitation_accepted` / `role_changed` notifications | 2 / Task 2.2 | Internal `SECURITY DEFINER` helper called only from the atomic operations; actor from `auth.uid()` | No notification `INSERT` grant; no client `EXECUTE` on the internal helper |

Required properties for those later functions:

- `SECURITY DEFINER`, owner `postgres`, `search_path = ''`, fully qualified names
- caller identity from `auth.uid()` only; never accept owner id, actor id or another user's id from the client
- `EXECUTE` revoked from `PUBLIC`, `anon` and `service_role`
- `EXECUTE` granted to `authenticated` only for the public operations the signed-in user is allowed to call
- internal notification insert remains unexecutable by `authenticated`
- app code uses the user session client and RPC, not `SUPABASE_SERVICE_ROLE_KEY`
- Task 1.16 fixtures use the SQL Editor as `postgres`, not weakened RLS and not service-role table writes

Sprint 1 recovery RPCs may continue to use server-side service-role `EXECUTE` on those existing helpers. That exception does not extend to Sprint 2 workspace tables.

### Remaining Priority 1 notes

- The six Sprint 2 files were applied manually in the Supabase SQL Editor. Tasks 1.3–1.16 are complete. Task 1.16 remains complete with accepted exception T116-EX-UNVERIFIED-INVITE-READ. `invite.unverified.read` remains BLOCKED. Invitation privacy remains PARTIALLY VERIFIED.
- `public.is_workspace_member`, `is_workspace_admin`, `is_workspace_owner` and `current_verified_email` remain `EXECUTE`-granted to `authenticated` because Task 1.10 and invitation RLS need them. They answer only about the current session.
- Previously issued signed Storage URLs remain usable until expiry. That limitation is unchanged.
- `service_role` privileges on Sprint 1 `public.profiles` stay unchanged by these Sprint 2 files.
