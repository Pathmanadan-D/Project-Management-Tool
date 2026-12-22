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

- [x] Task 10.1 — Harden middleware.ts
  - Implementation and follow-up corrections accepted. Middleware uses trusted `getUser()` validation, SSR cookie propagation, Remember Me preservation, and callback-processing exceptions that skip session validation so PKCE verifiers are not cleared before dedicated handlers run. Remaining limitations: live token refresh testing belongs to Task 10.4; handler-level PKCE cleanup risk must be investigated during Task 10.6; live stale/revoked-session callback testing remains deferred; existing baseline ESLint errors remain; `proxy.ts` migration and public-page Auth request optimization are deferred.
- [x] Task 10.2 — Redirect unauthenticated users to /login
  - Implementation and all 11 manual Test A and Test B checks accepted. Unauthenticated users are redirected from `/dashboard`, `/projects`, `/tasks`, and nested protected paths to `/login`. Authenticated users retain access. Public, recovery, and verification routes remain available. Leftover `/__supabase-check` is currently unroutable and scheduled for removal in Task 10.6. Remaining limitations: live token refresh testing belongs to Task 10.4; handler-level PKCE cleanup risk remains for Task 10.6; existing baseline ESLint errors remain.
- [x] Task 10.3 — Redirect authenticated users away from /login and /register
  - Implementation and all eight manual tests accepted. Authenticated users are redirected from `/login`, `/register`, and `/forgot-password` to `/dashboard`. Recovery, verification, callback, and public pages remain available without generic guest-only redirects. Existing login and register server-side guards were preserved, and Forgot Password received the same trusted `getUser()` redirect. Remaining limitations: live token refresh testing belongs to Task 10.4; leftover `/__supabase-check` removal remains scheduled for Task 10.6; existing baseline ESLint errors remain.
- [x] Task 10.4 — Implement session refresh
  - Implementation review accepted. Manual session persistence testing passed: after Remember Me login, closing the Opero tab, waiting approximately 65 minutes, and reopening `/dashboard` restored access without another login. This is recorded as successful manual session continuity testing. Direct token-rotation verification is not claimed because expiry metadata and refreshed-cookie responses were not independently inspected. Remaining limitations: live Remember Me disabled browser-close behaviour, concurrent authenticated refresh, temporary Auth-service failure, provider-side revocation, and independent refreshed-cookie inspection remain untested or deferred. Existing Task 10.6 audit findings remain preserved.
- [x] Task 10.5 — Implement Logout
  - Implementation, logout console-error correction, and manual Test A, Test B, and Test C accepted. Logout uses current-session `signOut({ scope: "local" })`, clears authentication cookies and authentication-specific markers, preserves the theme preference, and redirects to `/login`. Protected routes reject access after logout. Remaining limitation: live logout network-failure handling remains untested.
- [x] Task 10.6 — Verify httpOnly cookie and JWT security
  - Stage A complete: F10 client-role privilege corrections fixed and verified; F11 recovery permission verification passed. The profiles security migration was applied manually. All eight post-migration SQL verification groups passed. Post-migration regression: Test 1 existing authentication 9/9 PASS; Test 2 existing profile integrity PASS; Test 3A own-profile row isolation PASS for both existing accounts using authenticated role simulation; Test 3B permitted `full_name` and `avatar_url` updates 2/2 PASS and rolled back; Test 3C restricted `role`, `auth_provider`, `id`, `created_at`, and `updated_at` updates 5/5 denied; Test 3D authenticated INSERT, DELETE, and anonymous SELECT 3/3 denied; recovery table and RPC permissions remain correctly restricted. Remaining limitations: new signup and automatic profile-creation runtime verification deferred to Priority 11; database role simulation is not end-to-end API authorization testing; existing `service_role` `profiles` privileges intentionally retained; schema-wide default privilege review deferred; no destructive TRUNCATE test performed; comprehensive authentication regression deferred to Priority 11.
  - Stage B complete: F4 leftover `/__supabase-check` diagnostic page removed; F7 authentication error logging reduced to allowlisted metadata; F5 shared session-error classification and F6 middleware session-cookie cleanup implemented and verified; F14 login/register ESLint errors corrected without rule suppression. Manual B2.3 Tests 1 (8/8), 2 (6/6), 3A (5/5), and 3B passed, for 24/24 checks. Test 3B was repeated with a clean terminal and no decoding or unavailable-error warnings. Test 4 confirmed browser HTTP 307, correct Location, `no-store`, `no-referrer`, and all three synthetic PKCE cookies remaining present. The follow-up request was canceled. Exact cookie-value preservation and handler non-execution through server logs were not verified. All three synthetic cookies were manually deleted. Remaining B limitations: live Auth outage not induced; `Refresh token is not valid` remains `unavailable`; request-side deletion leaves empty cookie names visible downstream; B1 live server-log inspection unverified.
  - Stage C complete: F3 PKCE sequencing reviewed and corrected. The verification handler snapshots PKCE cookies, runs the existing `getUser()` session check, then restores only those snapshotted cookies before binding and code exchange. Review confirmed the restore cannot revive verifiers absent from the request, cannot run after exchange consumption, and does not skip existing-session rejection or signup-binding validation. F8 Remember Me policy changes deferred: missing `opero-remember-me` is still treated as enabled, and Google OAuth still does not set that preference.
  - Stage D complete: final security audit accepted with documented limitations. Accepted architecture items: F1 JavaScript-readable Supabase auth cookies, F9 concurrent refresh limitation, F12 JWT helper used only after trusted validation, F13 shared server-only marker secret, F15 access-token lifetime after logout. Deferred: F2 production `Secure` cookie flags, F8 Remember Me/OAuth persistence, authenticated concurrent refresh, live Auth outage handling, F3 live email-verification retest, Priority 7/8 deferred security scenarios, and comprehensive authentication regression in Priority 11. No unresolved critical authentication or authorization blocker remains.
- [x] Task 10.7 — Test middleware behaviour
  - Verification accepted. Existing Task 10.1–10.6 evidence was reused. This-pass TypeScript, scoped ESLint, and full-project lint passed. Unsigned automated checks confirmed protected-route redirects, public and guest-page access, recovery and verification safe states, and auth-callback exceptions. Authenticated, logout, invalid-session, and Remember Me continuity checks were reused from earlier accepted manual runs and were not repeated. Remaining limitations: Remember Me disabled browser-close, direct refresh-token rotation, concurrent authenticated refresh, live Auth outage, provider-side revocation, F3 live verification retest, Test 4 exact PKCE value preservation and server-log proof, logout network failure, production `Secure` flags, F8 Remember Me/OAuth persistence, Priority 7/8 deferred security scenarios, and Priority 11 full authentication regression. Comprehensive security verification and production readiness are not claimed.

Priority 10 status: Complete with documented verification limitations. Session protection, guest-only redirects, logout, cookie/JWT audit, and essential middleware regression are accepted. Remaining runtime and production security tests stay deferred to Priority 11 or pre-production validation.

---

## Priority 11 — Testing

- [x] Task 11.1 — Full Register flow test
  - Approved manual results recorded: new registration and verification email PASS; unverified login rejection PASS; email verification and success screen PASS; dashboard access, refresh, reused-link rejection and session preservation PASS; automatic profile creation verified through read-only Supabase SQL PASS; login with newly registered credentials after logout PASS; duplicate email registration rejection PASS. Previously approved Terms of Service submit-time validation is accepted: Create Account remains enabled, and submit is blocked with `You must agree to the Terms of Service`. Empty-form and weak-password register checks passed during Priority 11 start. Remaining limitation: live malformed-session PKCE restoration remains NOT TESTED.
- [x] Task 11.2 — Email verification test
  - Approved with documented limitations. Valid-link success PASS from Task 11.1 and Task 8.4 Stage A. Reused-link rejection PASS. Combined already-used/expired/invalid fallback SUPERSEDES distinct already-used, expired, and invalid states. Original success-screen “Go to Login” SUPERSEDED by accepted “Go to Dashboard” navigation. Original “Request New Link” SUPERSEDED; unavailable UI offers Go to Login and Go to Register. Malformed and invalid verification URLs fail closed to the combined unavailable state, PASS from Task 8.4 Stage B. Go to Register actions on the unavailable UI PASS from Task 8.4 Stage C. Live OTP expiry wait remains NOT TESTED / DEFERRED. Live malformed-session PKCE restoration remains NOT TESTED.
- [x] Task 11.3 — Full Login test
  - Approved with documented limitations. Correct credentials to dashboard PASS from Tasks 11.1 and 10.5 and Stage A Test 1. Wrong password PASS from Task 7.8 B3.3-05. Unverified login rejection PASS from Task 11.1. Non-existent email uses the same generic invalid-credentials message, PASS from Task 5.6 and later invalid-login regression. Original Remember Me 24-hour and 7-day wording SUPERSEDED by the accepted session-cookie versus persistent-cookie implementation. A 24-hour or 7-day wait was not executed. Remember Me continuity after about 65 minutes PASS from Task 10.4. Remember Me disabled browser-close remains NOT TESTED.
- [x] Task 11.4 — Google OAuth test
  - Approved with documented limitations. New Google registration PASS from Task 6.6 user confirmation and was not repeated. Existing Google-account login to dashboard remains NOT TESTED. Google `profiles` row with `avatar_url` remains NOT TESTED. Live confirmation that a Google user has no stored password remains NOT TESTED. Google logout and login-again remains NOT TESTED. Google controls on Login and Register PASS from Priority 11 start checks. F8 Google OAuth Remember Me persistence remains DEFERRED.
- [x] Task 11.5 — Forgot Password test
  - Approved with documented limitations. Valid email Check Inbox and email delivery PASS from Task 6.6 and Task 7.8 B3.3-01. Working reset link PASS from Task 7.8 B3.3-02. Original Google-specific “uses Google Sign-In” message SUPERSEDED by the accepted non-enumerating Check Inbox response; Task 6.6 confirmed the three Forgot Password scenarios against that behavior. Back to Login from the enter-email state PASS from Priority 11 start. Back to Login from Check Inbox remains NOT TESTED. Post-fix Resend Email, 60-second cooldown, and second email delivery remain NOT TESTED after the Task 6.7 defect corrections.
- [x] Task 11.6 — Reset Password test
  - Approved with documented limitations. Valid recovery link, form load, success, and redirect to `/login` PASS from Task 7.8 B3.3-02 through B3.3-04. New-password login PASS from B3.3-06. Old-password rejection PASS from B3.3-05. Expired-link UI and Request New Reset Link PASS from accepted Task 7.6 expiration testing after the persistence fix; the live wait was not repeated in Priority 11. Invalid-link UI and Go to Login PASS from Task 7.8 B3-01 and Task 10.7. Weak-password blocking PASS from accepted Task 7.8 client-validation evidence and B3-15 server policy rejection; this pass did not re-submit a live recovery form. Live recovery after the F10/F11 profiles migration was not repeated. Previously deferred Priority 7 security scenarios remain NOT TESTED / DEFERRED.
- [x] Task 11.7 — Session expiry test
  - Approved with documented limitations. Synthetic invalid and rejected session cookies redirect `/dashboard` to `/login`, PASS from Task 10.6 Tests 3A/3B. Remember Me continuity PASS from Task 10.4. Comparison that Remember Me persists longer than Remember Me unchecked after browser close remains NOT TESTED, so “session persists longer” is PARTIAL PASS. Natural live session-expiry wait remains NOT TESTED. Synthetic expired or rejected sessions fail closed to `/login` without an authentication error banner, PASS from Tasks 10.2, 10.6, and 10.7. Direct token-rotation verification is not claimed.
- [x] Task 11.8 — Logout test
  - Approved with documented limitations. Logout redirect to `/login` PASS from Task 10.5 Tests A–C and Task 11.1. Post-logout `/dashboard` rejection PASS. Session-cookie clearance PASS. Signed-out localStorage contains no JWT, PASS from Task 10.6. Login again after logout PASS from Task 10.5 and Task 11.1. Refresh after logout still rejects `/dashboard`, PASS from Task 10.5 and Stage A Test 1. Live logout network-failure handling remains NOT TESTED.

Priority 11 status: Implementation complete with documented verification limitations. Final `npx tsc --noEmit`, full-project `npm run lint`, and `npm run build` all PASS. The deferred Next.js `middleware` to `proxy` migration warning remains. Comprehensive security verification and production readiness are not claimed.

---

## Sprint 1 Progress

| Phase | Tasks | Done | Status |
|---|---|---|---|
| Priority 1 — Project Foundation | 8 | 8 | Complete |
| Foundation Verification | 1 | 1 | Complete |
| Priority 2 — Authentication Database | 10 | 10 | Complete |
| Priority 3 — Project Architecture | 9 | 9 | Complete |
| Priority 4 — Registration Module | 12 | 11 | Implementation complete; Task 4.11 remains historically unchecked and is superseded by Task 11.1 |
| Priority 5 — Login Module | 11 | 11 | Complete |
| Priority 6 — Forgot Password Module | 7 | 7 | Complete |
| Priority 7 — Reset Password Module | 8 | 8 | Complete with documented limitations |
| Priority 8 — Verify Email Module | 4 | 4 | Complete with documented limitations |
| Priority 9 — Placeholder Pages | 2 | 2 | Complete |
| Priority 10 — Session & Security | 7 | 7 | Complete with documented limitations |
| Priority 11 — Testing | 8 | 8 | Implementation complete with documented verification limitations |
| **Total** | **87** | **86** | **Sprint 1 implementation complete** |

Sprint 1 status: Implementation complete with documented verification limitations. Comprehensive security verification and production readiness are not claimed. Sprint 2 is not started. Remaining NOT TESTED, PARTIAL PASS, SUPERSEDED, and DEFERRED items stay as recorded and are not converted to PASS.

---

## Development Rule

```
Foundation → Database → Architecture → Register → Login → Forgot Password → Reset Password → Verify Email → Placeholder Pages → Security → Testing
```