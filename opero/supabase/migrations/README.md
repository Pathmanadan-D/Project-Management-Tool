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

Sprint 3 Phase 1 Batch A files below were **applied manually in the Supabase SQL Editor** on 31 December 2026, in this order, as reported by the user. Every migration returned "Success. No rows returned". Task 1.8 verification is complete. Do not re-apply these files to the same database. Previously applied SQL files were not changed. File headers that still say `PREPARED` were left unchanged after manual application.

24. `20261231000101_create_project_foundation_tables.sql` (Tasks 1.2–1.5; at most one PM via partial unique index; deferred exactly-one-PM trigger reserved for Phase 2 review)
25. `20261231000102_create_project_auth_helpers.sql` (Task 1.6)
26. `20261231000103_secure_project_rls.sql` (Task 1.7)

Sprint 3 Phase 2 Batch A files below were **applied manually in the Supabase SQL Editor** on 1 January 2027, in this order, as reported by the team leader. No SQL execution errors were reported. Catalog verification passed 68/68; see `tasks/p2a-catalog-verification-record.md`. Batch A is implemented, applied and catalog-verified. Catalog evidence is not authenticated RLS proof. Do not re-apply these files to the same database. Previously applied SQL files were not changed. File headers that still say `PREPARED` were left unchanged after manual application.

27. `20270101000101_create_project_operation_helpers.sql` (Tasks 2.1–2.4 helpers and deferred exactly-one-PM)
28. `20270101000102_create_project_batch_a_operations.sql` (Tasks 2.1–2.4 atomic operations)

Sprint 3 Phase 2 Batch B files below were **applied manually in the Supabase SQL Editor** on 1 January 2027, in this order, as reported by the team leader. No SQL execution errors were reported. Do not re-apply these files to the same database. Previously applied SQL files were not changed. File headers that still say `PREPARED` were left unchanged after manual application.

29. `20270101000201_create_project_batch_b_lifecycle_operations.sql` (Tasks 2.5–2.7 lifecycle, archive, restore and delete)
30. `20270101000202_extend_remove_workspace_member_projects.sql` (Task 2.8 workspace member removal integration)

Sprint 3 Phase 2 additive File 31 below was **applied manually in the Supabase SQL Editor**, as shown by later catalog and authenticated `PT409` evidence. Do not re-apply it to the same database. Previously applied SQL files were not changed. The file header that still says `PREPARED` was left unchanged after manual application.

31. `20270101000301_correct_stale_project_sqlstate.sql` (Task 2.9 additive `stale_project` SQLSTATE correction from `40001` to `PT409`)

Sprint 3 Phase 2 additive File 32 below was **applied manually in the Supabase SQL Editor**. Phase 2 is complete with documented limitations. Do not re-apply it to the same database. Previously applied SQL files were not changed. The file header that still says `PREPARED` was left unchanged after manual application.

32. `20270101000302_set_project_updated_at_monotonic.sql` (Task 2.9 project-specific `updated_at` monotonicity correction)

File 31 corrected explicit `stale_project` SQLSTATE from `40001` to `PT409`. File 32 added project-specific `public.set_project_updated_at()` and replaced only `update_projects_updated_at`. The shared Sprint 1 `public.update_updated_at_column()` remains unchanged for profiles and workspaces.

Do not apply these scripts from the Next.js app or with the service-role key from client code.

## Priority 14 handover inventory — 30 December 2026

This section documents the live Sprint 2 database as handed over. It does not rename, edit or re-apply any migration SQL file. File headers that still say `PROPOSED` were left unchanged after manual application.

### How application status was established

Every Sprint 1 and Sprint 2 repository migration listed above (files 1–23) was applied manually in the Supabase SQL Editor. Sprint 3 files 24–26 were applied manually on 31 December 2026, as reported by the user. Task 1.8 catalog, anonymous, constraint, authenticated RLS, demotion, former-member and restoration checks passed. The live project has no formal migration history table: Priority 14 verification recorded `supabase_migrations.schema_migrations` as absent. Applied status therefore comes from:

- recorded manual SQL Editor runs and later read-only catalog or runtime checks
- Priority 14 targeted configuration-drift checks 14–19, which passed on 30 December 2026
- the absence of pending repository files

Those checks are not complete schema equivalence and are not a fresh-environment replay. A successful privileged catalog query does not prove RLS for application users. Priority 14 live tests used authenticated sessions for isolation.

No repository migration is pending. No Sprint 2 migration was added after Priority 9.

### Manually established Sprint 1 baseline

Sprint 1 database objects were created in the Supabase SQL Editor during Sprint 1 Tasks 2.4–2.9, before this folder’s follow-up files. That original baseline includes Auth, `public.profiles`, `public.handle_new_user()`, profile RLS and the original profile triggers. Those original Sprint 1 creation scripts are not all stored in this folder.

The four Sprint 1 follow-up files in this folder were then applied manually, in the order listed at the top of this README. Together they form the Sprint 1 baseline that Sprint 2 files depend on.

Do not treat the absence of a CLI history table as evidence that the baseline is missing. Do not recreate Sprint 1 objects from memory.

### Repository inventory

| Order | File | Sprint | Purpose | Prerequisites | Main objects |
|---|---|---|---|---|---|
| 1 | `20260315_add_profiles_auth_provider.sql` | 1 / Task 6.6 | `profiles.auth_provider` snapshot and write-protect trigger | Live Sprint 1 `profiles` and `handle_new_user()` | Column, trigger `protect_profiles_auth_provider` |
| 2 | `20260317_add_password_recovery_grants.sql` | 1 / Task 7.4 prep | Single-use recovery grants | File 1 | Table `password_recovery_grants`; create/consume/cleanup RPCs; type `recovery_grant_consume_result` |
| 3 | `20260318_add_inspect_password_recovery_grant.sql` | 1 / Task 7.4E | Read-only recovery-grant inspection | File 2 | `inspect_password_recovery_grant` |
| 4 | `20261221_restrict_profiles_privileges.sql` | 1 / Task 10.6 Stage A | Least-privilege `profiles` grants | Files 1–3 | Privilege changes only |
| 5 | `20261227_extend_profiles_sprint2.sql` | 2 / Task 1.3 | `display_name`, `avatar_path`, `theme`, `last_workspace_id` | File 4 | Profile columns and theme check |
| 6 | `20261227_create_workspace_foundation_tables.sql` | 2 / Tasks 1.4–1.8 | Workspace tables, FKs, owner invariants | File 5 | `workspaces`, `workspace_members`, `invitations`, `notifications`, `workspace_onboarding` |
| 7 | `20261227_create_workspace_auth_helpers.sql` | 2 / Task 1.10 | Session-scoped helpers | File 6 | `is_workspace_member`, `is_workspace_admin`, `is_workspace_owner`, `current_verified_email` |
| 8 | `20261227_secure_workspace_rls.sql` | 2 / Tasks 1.11–1.13 | Non-recursive RLS and privilege lock-down | File 7 | Workspace, member, invitation, notification and onboarding policies |
| 9 | `20261227_secure_profile_directory_access.sql` | 2 / Task 1.14 | Directory RPC and safe profile writes | File 8 | `get_workspace_member_directory`, `set_last_workspace_id` |
| 10 | `20261227_create_private_storage.sql` | 2 / Task 1.15 | Private avatar and logo buckets | File 7 | Schema `private`, Storage helpers and policies |
| 11 | `20261228000101_create_workspace.sql` | 2 / Task 2.1 | Atomic workspace creation | Files 5–10 | `create_workspace` |
| 12 | `20261228000102_create_internal_notification.sql` | 2 / Task 2.2 | Internal notification insert | File 11 | `private.create_notification` |
| 13 | `20261228000103_accept_invitation.sql` | 2 / Task 2.3 | Atomic invitation acceptance | File 12 | `accept_invitation` |
| 14 | `20261228000104_add_invitation_accepted_notification.sql` | 2 / Task 2.4 | Accept plus `invitation_accepted` notification | File 13 | Replaces `accept_invitation` |
| 15 | `20261228000105_change_workspace_member_role.sql` | 2 / Task 2.5 | Atomic role change | File 14 | `change_workspace_member_role` |
| 16 | `20261228000106_add_role_changed_notification.sql` | 2 / Task 2.6 | Role change plus `role_changed` notification | File 15 | Replaces `change_workspace_member_role` |
| 17 | `20261228000107_remove_workspace_member.sql` | 2 / Task 2.7 | Atomic member removal | File 16 | `remove_workspace_member` |
| 18 | `20261228000108_align_last_workspace_preference_locking.sql` | 2 / Priority 2 | Preference lock aligned with removal | File 17 | Replaces `set_last_workspace_id` |
| 19 | `20261229000101_constrain_owned_image_paths.sql` | 2 / Priority 8 | Owner-folder CHECK on image paths | Files 5–6 | `profiles.avatar_path` and `workspaces.logo_path` constraints |
| 20 | `20261229000201_create_workspace_invitation.sql` | 2 / Tasks 9.1, 9.4 | Invitation create and expiry handling | File 14 | `create_workspace_invitation` |
| 21 | `20261229000202_revoke_workspace_invitation.sql` | 2 / Task 9.3 | Admin invitation revoke | File 20 | `revoke_workspace_invitation` |
| 22 | `20261229000203_get_my_pending_invitations.sql` | 2 / Task 9.7 | Invitee pending-invitation read | File 21 | `get_my_pending_invitations` |
| 23 | `20261229000204_decline_workspace_invitation.sql` | 2 / Task 9.10 | Verified invitee decline | File 22 | `decline_workspace_invitation` |
| 24 | `20261231000101_create_project_foundation_tables.sql` | 3 / Tasks 1.2–1.5 | Project tables, constraints, at most one PM | Files 5–10 | `projects`, `project_members`, indexes, identity triggers |
| 25 | `20261231000102_create_project_auth_helpers.sql` | 3 / Task 1.6 | Session-scoped project helpers | File 24 | `is_project_member`, `is_project_pm` |
| 26 | `20261231000103_secure_project_rls.sql` | 3 / Task 1.7 | Project SELECT RLS and least-privilege grants | File 25 | Project and roster policies; authenticated SELECT only |
| 27 | `20270101000101_create_project_operation_helpers.sql` | 3 / Tasks 2.1–2.4 | Private project-operation helpers and deferred exactly-one-PM | File 26 | 22 private helpers; constraint triggers `projects_exactly_one_pm` and `project_members_exactly_one_pm` |
| 28 | `20270101000102_create_project_batch_a_operations.sql` | 3 / Tasks 2.1–2.4 | Atomic project create, update, membership and PM replacement | File 27 | `create_project`, `update_project`, `add_project_members`, `remove_project_member`, `replace_project_manager` |
| 29 | `20270101000201_create_project_batch_b_lifecycle_operations.sql` | 3 / Tasks 2.5–2.7 | Status, archive, restore and permanent deletion | File 28 | `change_project_status`, `archive_project`, `restore_project`, `delete_project` |
| 30 | `20270101000202_extend_remove_workspace_member_projects.sql` | 3 / Task 2.8 | Workspace removal PM block and ordinary membership cleanup | File 29 | Replaces `remove_workspace_member` |
| 31 | `20270101000301_correct_stale_project_sqlstate.sql` | 3 / Task 2.9 | Additive `stale_project` SQLSTATE correction from `40001` to `PT409` | Files 28–29 | Replaces `update_project`, `change_project_status`, `archive_project`, `restore_project`, `delete_project` |
| 32 | `20270101000302_set_project_updated_at_monotonic.sql` | 3 / Task 2.9 | Project-specific `updated_at` monotonicity correction | File 24 | Adds `set_project_updated_at`; replaces only `update_projects_updated_at` |

Priorities 3–7 and 10–13 added no migrations. Sprint 3 Phase 1 added files 24–26. Sprint 3 Phase 2 added files 27–32. Files 27–32 are applied.

### Manual setup besides SQL

Dashboard-managed configuration, not created by these files:

- Authentication providers, email confirmation, Site URL and Redirect URLs
- Google OAuth client configuration
- Environment variable names only: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY`, `EMAILJS_PRIVATE_KEY`
- EmailJS service, invitation template and server-side sending, documented in `services/email/README.md`
- Keep schema `private` off the API exposed-schema list
- Buckets `avatars` and `workspace-logos` are created by file 10 as private buckets, 2 MB, JPEG/PNG/WebP. Do not create duplicates in the Dashboard if file 10 already ran

Do not put secret values in documentation. Do not apply SQL from the Next.js app.

### Verification after setup

1. Confirm the 23 files were applied in the order above, or that a later live inspection shows the objects already exist.
2. Run the Sprint 1 read-only checks in this README for files 1–4 if those objects are in doubt.
3. Confirm workspace tables, helpers, RLS, atomic functions and invitation functions exist, with `EXECUTE` for `authenticated` and not for `anon`.
4. Confirm both Storage buckets are private, with the expected size and MIME limits.
5. Confirm `private` is not exposed through the API.
6. Sign in with a test account and confirm login, workspace entry and one authorized dashboard load.

A fresh isolated database has not been replayed from these files. Do not claim that this handover reproduced a new environment.

### Rollback considerations

Do not drop workspace tables as a blanket rollback. Later files depend on earlier ones. Prefer a corrective forward migration after a backup.

| Files | Rollback character | Data-loss risk |
|---|---|---|
| 1–4 | Documented in the Sprint 1 sections above, only before dependent app use | Recovery grants and profile grants |
| 5 | Dropping added profile columns loses Sprint 2 profile data | High |
| 6 | Dropping workspace tables deletes memberships, invitations, notifications and onboarding | Destructive |
| 7–10 | Removing helpers, policies or Storage rules breaks authorization | High; not a data-only undo |
| 11–18 | Dropping or replacing functions breaks create, accept, role, remove and preference flows | High |
| 19 | Dropping CHECK constraints removes path ownership enforcement | Medium |
| 20–23 | Dropping invitation functions breaks invite, revoke, list and decline | High |

No rollback SQL was executed for this handover.

### Drift recorded at Priority 14 close

Priority 14 verification on 30 December 2026, after live and manual tests and before fixture cleanup:

- Checks 14–19 passed: required tables have RLS; listed Sprint 2 functions exist and are configured as expected; listed policies exist; unexpected policies and direct write privileges were not found; both private buckets have the expected limits
- Formal migration history table absent
- File headers for several applied Sprint 2 scripts still say `PROPOSED`
- Filename styles are mixed: `YYYYMMDD_name.sql` and `YYYYMMDDHHMMSS_name.sql`
- Complete function-body equivalence with every repository file was not re-proven
- Previously issued signed Storage URLs remain valid until expiry

No drift repair was applied.

### Future Supabase CLI adoption

Do not rename the applied files to satisfy CLI naming. A later CLI adoption should:

1. Keep the current filenames as the historical applied set
2. Record a baseline of the live database instead of replaying files 1–23
3. Use `YYYYMMDDHHMMSS_description.sql` for new migrations only
4. Create `supabase_migrations.schema_migrations` only as part of an approved CLI baseline, never by guessing versions from filenames
5. Continue to apply new SQL only after review

The current project remains a manual SQL Editor workflow.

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
