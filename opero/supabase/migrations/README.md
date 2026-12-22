# Opero Supabase migrations

Sprint 1 database changes were originally applied in the Supabase SQL Editor (Tasks 2.4–2.9). This folder stores follow-up SQL for manual review and execution.

Apply files in this order:

1. `20260315_add_profiles_auth_provider.sql` (Task 6.6)
2. `20260317_add_password_recovery_grants.sql` (Task 7.4 prep)
3. `20260318_add_inspect_password_recovery_grant.sql` (Task 7.4E follow-up)
4. `20261221_restrict_profiles_privileges.sql` (Task 10.6 Stage A)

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
