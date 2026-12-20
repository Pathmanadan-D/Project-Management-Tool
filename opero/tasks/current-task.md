# Opero — Sprint 1 Authentication
# Main Task Control File

---

## How to Use With Cursor

For every task use this prompt:
"Start [Task X.X] from sprint-1-auth.md. Read sprint-1-details.md for full task details."

After task is done — mark [x] and move to next task.
Never skip a priority. Never combine tasks into one prompt.

---

## Dependency Gates

| Priority | Gate Type | Rule |
|---|---|---|
| Priority 1–3 | Hard Dependency Gate | 100% complete before moving forward |
| Priority 4–10 | Functionally Complete Gate | Core must work — minor UI bugs do not block next priority |
| Priority 11 | Testing Gate | All priorities functionally complete before testing |

---

## Priority 1 — Project Foundation

- [x] Task 1.1 — Create Next.js project with TypeScript and App Router
- [x] Task 1.2 — Configure Tailwind CSS and verify it works
- [x] Task 1.3 — Install and initialise ShadCN UI. Add base components
- [x] Task 1.4 — Create Supabase project. Get project URL and anon key
- [x] Task 1.5 — Install Supabase packages
- [x] Task 1.6 — Create `.env.local` with Supabase credentials
- [x] Task 1.7 — Create Supabase server client and browser client
- [x] Task 1.8 — Verify Supabase connection works

---

## Foundation Verification

[x] Task F1 - Audit Foundation Setup Against Sprint 1 Requirements

---

## Priority 2 — Authentication Database

- [x] Task 2.1 — Enable Supabase Auth in dashboard
- [x] Task 2.2 — Configure email verification settings
- [x] Task 2.3 — Configure Google OAuth provider
- [x] Task 2.4 — Create `profiles` table
- [x] Task 2.5 — Enable RLS on profiles table
- [x] Task 2.6 — Create RLS policy — select own profile
- [x] Task 2.7 — Create RLS policy — insert own profile
- [x] Task 2.8 — Create RLS policy — update own profile
- [x] Task 2.9 — Create auto-insert trigger
- [x] Task 2.10 — Test database structure

---

## Priority 3 — Project Architecture

- [x] Task 3.1 — Create App Router folder structure
- [x] Task 3.2 — Create all route folders
- [x] Task 3.3 — Create dashboard placeholder page
- [x] Task 3.4 — Create shared Auth Layout
- [x] Task 3.5 — Add basic page.tsx placeholder in every route folder
- [x] Task 3.6 — Create skeleton middleware.ts
- [x] Task 3.7 — Create skeleton protected route logic
- [x] Task 3.8 — Create auth helper functions
- [x] Task 3.9 — Verify all routes resolve in browser

--- 

## Priority 4 — Registration Module

- [x] Task 4.1 — Build Register form UI
- [x] Task 4.2 — Add password strength bar
- [x] Task 4.3 — Add confirm password match indicator
- [x] Task 4.4 — Add client-side validation
- [x] Task 4.5 — Create signUp server action
- [x] Task 4.6 — Connect Register form to server action
- [x] Task 4.7 — Build Check Inbox state
- [x] Task 4.8 — Build Resend Email button with cooldown timer
- [x] Task 4.9 — Add "Use a different email" link
- [x] Task 4.10 — Implement Google OAuth registration
- [ ] Task 4.11 — Test full registration flow
- [x] Task 4.12 — Extract reusable auth components

---

## Priority 5 — Login Module

- [x] Task 5.1 — Build Login form UI
- [x] Task 5.2 — Add client-side validation
- [x] Task 5.3 — Create signIn server action
- [x] Task 5.4 — Connect Login form to server action
- [x] Task 5.5 — Configure Remember Me behaviour
- [x] Task 5.6 — Handle all error states
- [x] Task 5.7 — Verify session cookie is created correctly
- [x] Task 5.8 — Implement Google Login
- [x] Task 5.9 — Redirect to /dashboard on successful login
- [x] Task 5.10 — Test full login flow
- [x] Task 5.11 — Refactor login page to reuse shared auth components

---

## Priority 6 — Forgot Password Module

- [x] Task 6.1 — Build Forgot Password UI
- [x] Task 6.2 — Create resetPasswordRequest server action
- [x] Task 6.3 — Connect form to server action
- [x] Task 6.4 — Build Check Inbox state
- [x] Task 6.5 — Add Resend Reset Email button
- [x] Task 6.6 — Handle Google OAuth user edge case
- [x] Task 6.7 — Test forgot password flow

---

## Priority 7 — Reset Password Module

- [x] Task 7.1 — Build Reset Password UI
- [x] Task 7.2 — Add client-side validation
- [x] Task 7.3 — Create updatePassword server action
- [x] Task 7.4 — Connect form to server action
- [x] Task 7.5 — Show success message and auto redirect
- [x] Task 7.6 — Build expired token state UI
- [x] Task 7.7 — Build invalid token state UI
- [x] Task 7.8 — Test reset password flow
  - Completed with documented testing limitations. Core reset end-to-end passed. Deferred runtime security tests, database follow-up, and the unrelated Priority 6 ESLint baseline remain NOT TESTED or FAIL and move to the final authentication security and testing phase. Priority 7 is not fully verified. Do not begin Priority 8 until this completion is reviewed.

---

## Priority 8 — Verify Email Module
> ⚠️ CONDITIONAL — Complete Task 8.1 first before planning remaining tasks.
> Scope of this phase depends on Task 8.1 result.

- [x] Task 8.1 — ⚠️ CONFIRM FIRST: Test Supabase email verification redirect behaviour
  - Investigation accepted. Confirmed PKCE `code` flow to `/verify-email`. Simplified remaining scope approved: 8.2 UI and supported states, 8.3 secure PKCE integration and Dashboard navigation, 8.4 essential testing. Combined already-used/expired/invalid fallback unless reliable distinctions exist. Do not implement until revised detailed requirements are provided.
- [x] Task 8.2 — Build Verify Email UI and Supported States
- [x] Task 8.3 — Secure PKCE Verification Integration
  - Implementation and focused security review accepted. Signup PKCE verification uses a dedicated handler, fingerprint-bound signup marker, trusted success marker, clean URLs, and existing-session protection. Google OAuth and password recovery handlers were left unchanged.
- [x] Task 8.4 — Essential Testing and Module Completion
  - Completed with documented testing limitations. Core signup PKCE verification, trusted success handling, reused-link rejection, session preservation, and lightweight regression passed. Deferred runtime security tests remain NOT TESTED, including live stale PKCE fingerprint rejection, expired signup-marker handling, the live stale-success fragment scenario, cross-account/cross-browser/simultaneous code processing, real OTP expiry, and live network failure. Existing login/register ESLint baseline errors remain FAIL. Remaining session-protection and route-protection work moves to Priority 10/11. Priority 8 is not comprehensively security-verified. Do not begin Priority 9 until this completion is reviewed.

Priority 8 status: Completed with documented testing limitations. Comprehensive security verification is not claimed.


---

## Priority 9 — Placeholder Pages

- [x] Task 9.1 — Build Privacy Policy static page
- [x] Task 9.2 — Build Terms of Service static page
  - Implementation and combined Priority 9 regression accepted. Both legal pages reuse the shared standalone layout, inherit the global theme preference, and remain accessible while signed out and signed in. Remaining manual checks passed, including signed-in access, session preservation, keyboard navigation, and focus indicators. Existing login/register ESLint baseline errors remain FAIL and are preserved for Priority 10/11. Complete legal content is deferred until pre-production preparation. Do not begin Priority 10 until this completion is reviewed.

Priority 9 status: Complete. Placeholder legal pages are in place. Complete legal content is deferred until pre-production preparation. Existing baseline ESLint errors remain for Priority 10/11.

---

## Priority 10 — Session & Security

- [ ] Task 10.1 — Harden middleware.ts
- [ ] Task 10.2 — Redirect unauthenticated users to /login
- [ ] Task 10.3 — Redirect authenticated users away from /login and /register
- [ ] Task 10.4 — Implement session refresh
- [ ] Task 10.5 — Implement Logout
- [ ] Task 10.6 — Verify httpOnly cookie and JWT security
- [ ] Task 10.7 — Test middleware behaviour

---

## Priority 11 — Testing

- [ ] Task 11.1 — Full Register flow test
- [ ] Task 11.2 — Email verification test
- [ ] Task 11.3 — Full Login test
- [ ] Task 11.4 — Google OAuth test
- [ ] Task 11.5 — Forgot Password test
- [ ] Task 11.6 — Reset Password test
- [ ] Task 11.7 — Session expiry test
- [ ] Task 11.8 — Logout test

---

## Sprint 1 Progress

| Phase | Tasks | Done | Status |
|---|---|---|---|
| Priority 1 — Project Foundation | 10 | 0 | ⬜ Not Started |
| Priority 2 — Authentication Database | 10 | 0 | ⬜ Not Started |
| Priority 3 — Project Architecture | 9 | 0 | ⬜ Not Started |
| Priority 4 — Registration Module | 12 | 0 | ⬜ Not Started |
| Priority 5 — Login Module | 11 | 0 | ⬜ Not Started |
| Priority 6 — Forgot Password Module | 7 | 0 | ⬜ Not Started |
| Priority 7 — Reset Password Module | 8 | 0 | ⬜ Not Started |
| Priority 8 — Verify Email Module | 8 | 0 | ⬜ Conditional |
| Priority 9 — Placeholder Pages | 2 | 0 | ⬜ Not Started |
| Priority 10 — Session & Security | 7 | 0 | ⬜ Not Started |
| Priority 11 — Testing | 8 | 0 | ⬜ Not Started |
| **Total** | **92** | **0** | |

---

## Development Rule

```
Foundation → Database → Architecture → Register → Login → Forgot Password → Reset Password → Verify Email → Placeholder Pages → Security → Testing
```