# Opero Supabase migrations

Sprint 1 database changes were originally applied in the Supabase SQL Editor (Tasks 2.4–2.9). This folder stores follow-up SQL for manual review and execution.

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

With live table-level `INSERT`/`UPDATE` grants on `anon` and `authenticated`, column-level `REVOKE` is not used.

Protection is enforced by trigger `protect_profiles_auth_provider`, which inspects `current_user`:

- `anon` / `authenticated` (PostgREST end-user roles): cannot set `auth_provider` on INSERT; cannot change it on UPDATE
- Trusted DB execution roles (e.g. `postgres` owning `SECURITY DEFINER` `handle_new_user`, SQL Editor): may write `auth_provider`

Existing RLS policies remain unchanged:

- SELECT / INSERT / UPDATE own profile when `auth.uid() = id`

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

## Reported separately: excessive table privileges (not changed by this migration)

Verified live grants for both `anon` and `authenticated` on `public.profiles` currently include table-level:

`SELECT`, `INSERT`, `UPDATE`, `DELETE`, `REFERENCES`, `TRIGGER`, `TRUNCATE`

RLS still restricts row access for SELECT/INSERT/UPDATE to `auth.uid() = id`, but these table grants are broader than Sprint 1 needs (especially `DELETE`, `TRUNCATE`, `TRIGGER`, `REFERENCES`).

This migration **does not** revoke or alter those grants. Tightening them requires explicit approval.
