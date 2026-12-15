# Opero — Sprint 1 Authentication
# Task Details File

---

## How to Use

This file contains full details for every task in sprint-1-auth.md.
When starting a task in Cursor, say:
"Start [Task X.X] from sprint-1-auth.md. Read sprint-1-details.md for full task details."

---

## Priority 1 — Project Foundation

---

### Task 1.1 — Create Next.js project with TypeScript and App Router

Goal:
Initialise the Opero Next.js project with correct configuration.

Requirements:
- Use `create-next-app` with TypeScript enabled
- Use App Router (not Pages Router)
- Project name: opero
- No src/ directory
- Tailwind selected during setup
- ESLint enabled

Output:
Working Next.js project that runs locally on localhost:3000

---

### Task 1.2 — Configure Tailwind CSS and verify it works

Goal:
Confirm Tailwind CSS is correctly configured and working.

Requirements:
- Verify `tailwind.config.ts` exists and covers `/app` and `/components` paths
- Verify `globals.css` has Tailwind directives: base, components, utilities
- Add a test class to the home page to confirm Tailwind is rendering
- Remove test class after confirming

Output:
Tailwind utility classes apply correctly to elements

---

### Task 1.3 — Install and initialise ShadCN UI. Add base components

Goal:
Set up ShadCN UI component library for the project.

Requirements:
- Initialise ShadCN using `npx shadcn@latest init`
- Style: Default
- Base color: Neutral
- Add these components: button, input, label, card
- Verify components appear under `/components/ui`

Output:
ShadCN components available and importable in the project

---

### Task 1.4 — Create Supabase project. Get project URL and anon key

Goal:
Create the Supabase backend project for Opero.

Requirements:
- Go to supabase.com and create a new project
- Project name: opero
- Save the Project URL
- Save the anon public key
- Save the service role key (keep this secret — never expose to client)

Output:
Supabase project exists with credentials ready for next task

---

### Task 1.5 — Install Supabase packages

Goal:
Add Supabase dependencies to the Next.js project.

Requirements:
- Install `@supabase/supabase-js`
- Install `@supabase/ssr`

Output:
Both packages present in package.json

---

### Task 1.6 — Create .env.local with Supabase credentials

Goal:
Store Supabase credentials as environment variables.

Requirements:
- Create `.env.local` in project root
- Add: `NEXT_PUBLIC_SUPABASE_URL`
- Add: `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- Add `NEXT_PUBLIC_SITE_URL= http://localhost:3000`
- Add: `SUPABASE_SERVICE_ROLE_KEY` (server only — never expose to client)
- Confirm `.env.local` is in `.gitignore`

Output:
Environment variables available to the application. Credentials not committed to Git.

---

### Task 1.7 — Create Supabase server client and browser client

Goal:
Set up reusable Supabase client helpers following the correct SSR pattern.

Requirements:
- Create `/lib/supabase/server.ts` — uses `createServerClient` from `@supabase/ssr`
- Create `/lib/supabase/client.ts` — uses `createBrowserClient` from `@supabase/ssr`
- Server client reads cookies from Next.js headers
- Browser client uses public env variables only
- Follow `@supabase/ssr` documentation patterns exactly

Output:
Two reusable Supabase client helpers ready to import across the project

---

### Task 1.8 — Verify Supabase connection works

Goal:
Confirm the Supabase connection is working correctly.

Requirements:
- In a temporary server component or server action, call a simple Supabase query
- Example: fetch from `profiles` table or call `supabase.auth.getSession()`
- Confirm no connection errors in terminal
- Remove test code after confirming

Output:
Supabase connection confirmed working. No errors.

---

## Task F1 - Audit Foundation Setup Against Sprint 1 Requirements

Goal:
Verify that all Foundation tasks (1.1 - 1.10) have been completed correctly and follow the Sprint 1 architecture requirements.

Requirements:
- Review project structure
- Review package.json
- Review Next.js configuration
- Review Tailwind configuration
- Review ShadCN setup
- Review Supabase setup
- Verify @supabase/ssr is installed
- Verify SSR client structure exists:
  /lib/supabase/client.ts
  /lib/supabase/server.ts
- Verify environment variables
- Verify GitHub repository
- Verify Vercel deployment

Output:
A checklist report showing:
✅ Correctly completed tasks
⚠️ Tasks needing correction
❌ Missing tasks

Acceptance Criteria:
All Foundation requirements are verified before Priority 2 begins.

---

## Priority 2 — Authentication Database

---

### Task 2.1 — Enable Supabase Auth in dashboard

Goal:
Confirm Supabase Auth is active and ready to use.

Requirements:
- Go to Supabase Dashboard → Authentication → Settings
- Confirm Auth is enabled
- Set Site URL to: `http://localhost:3000` for development
- Note: Update Site URL to production Vercel URL before going live
- Add http://localhost:3000/auth/callback to Redirect URLs in Supabase Auth settings

Output:
Supabase Auth is active and configured for the project

---

### Task 2.2 — Configure email verification settings

Goal:
Enable email confirmation so users must verify their email before logging in.

Requirements:
- Go to Supabase Dashboard → Authentication → Settings
- Enable "Confirm email" option
- Set email redirect URL according to Supabase SSR confirmation flow (confirm correct URL during Task 8.1 — do not hardcode /verify-email yet)
- Set verification token expiry to: 24 hours
- Customise verification email template if needed

Output:
Email verification is active. New registrations require email confirmation before login.

---

### Task 2.3 — Configure Google OAuth provider

Goal:
Enable Google Sign-In for registration and login.

Requirements:
- Go to Supabase Dashboard → Authentication → Providers → Google
- Enable Google provider
- Create Google OAuth credentials in Google Cloud Console
- Add Client ID and Client Secret to Supabase
- Add authorised redirect URI in Google Console: `https://<your-supabase-project>.supabase.co/auth/v1/callback`
- Add authorised redirect URI for local: `http://localhost:3000/auth/callback`
- Add http://localhost:3000/auth/callback as authorised redirect URI for local development
- Add https://your-vercel-url.vercel.app/auth/callback as authorised redirect URI for production

Output:
Google OAuth is enabled and configured. Ready to use in registration and login.

---

### Task 2.4 — Create profiles table

Goal:
Create the profiles table that extends Supabase auth.users with app-specific data.

Requirements:
Create table with these columns:
- `id` — UUID, primary key, references auth.users(id) on delete cascade
- `full_name` — text, not null
- `avatar_url` — text, nullable
- `role` — text, not null, default 'Member'
- `created_at` — timestamptz, default now()
- `updated_at` — timestamptz, default now()

Run in Supabase SQL Editor:
```sql
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  avatar_url text,
  role text not null default 'Member',
  created_at timestamptz default now(),
  updated_at timestamptz default now() not null
);
```
Auto-update trigger for updated_at:

create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger update_profiles_updated_at
before update on profiles
for each row
execute function update_updated_at_column();

Output:
profiles table exists in Supabase database

---

### Task 2.5 — Enable RLS on profiles table

Goal:
Enable Row Level Security so users can only access their own profile data.

Requirements:
Run in Supabase SQL Editor:
```sql
alter table profiles enable row level security;
```
Note: No DELETE policy is added in Sprint 1. This is intentional.

Output:
RLS is active on profiles table. No data is accessible without an explicit policy.

---

### Task 2.6 — Create RLS policy — select own profile

Goal:
Allow users to read only their own profile row.

Requirements:
```sql
create policy "Users can view own profile"
on profiles
for select
using (auth.uid() = id);
```

Output:
Users can only SELECT their own profile. Other profiles are not accessible.

---

### Task 2.7 — Create RLS policy — insert own profile

Goal:
Allow users to insert only their own profile row.

Requirements:
```sql
create policy "Users can insert own profile"
on profiles
for insert
with check (auth.uid() = id);
```

Output:
Users can only INSERT a profile row matching their own auth ID.

---

### Task 2.8 — Create RLS policy — update own profile

Goal:
Allow users to update only their own profile row.

Requirements:
```sql
create policy "Users can update own profile"
on profiles
for update
using (auth.uid() = id);
```

Output:
Users can only UPDATE their own profile. Other profiles are protected.

---

### Task 2.9 — Create auto-insert trigger

Goal:
Automatically create a profiles row whenever a new user registers via Supabase Auth.

Requirements:
```sql
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
```

Output:
Every new Supabase Auth user automatically gets a corresponding profiles row created.

---

### Task 2.10 — Test database structure

Goal:
Confirm the full database setup works correctly end to end.

Test Cases:
1. Email registration → profiles row auto-created with correct full_name
2. Google registration → profiles row auto-created with name and avatar_url
3. Auto profile creation → confirm trigger fired and row exists in profiles table
4. Profile read access → user can read their own profile
5. Profile update access → user can update their own profile
6. Cross-user access blocked → user cannot read or update another user's profile

Output:
Database structure confirmed working. Auto-trigger works. RLS is enforced.

---

## Priority 3 — Project Architecture

---

### Task 3.1 — Create App Router folder structure

Goal:
Set up the top-level folder structure for the Next.js App Router.

Requirements:
Create these folders inside `/app`:
- `/(auth)` — all auth routes grouped here
- `/(dashboard)` — all protected app routes grouped here
- `/api` — API route handlers

Output:
Folder structure exists and matches the Opero project architecture

---

### Task 3.2 — Create all route folders

Goal:
Create every route folder needed for Sprint 1.

Requirements:
Create these route folders:
- `/app/(auth)/login`
- `/app/(auth)/register`
- `/app/(auth)/forgot-password`
- `/app/(auth)/reset-password`
- `/app/(auth)/verify-email`
- `/app/(dashboard)/dashboard`
- `/app/privacy-policy`
- `/app/terms-of-service`

Output:
All route folders exist in correct locations

---

### Task 3.3 — Create dashboard placeholder page

Goal:
Create a working dashboard placeholder so auth flows have a valid redirect target.
This must exist before any auth pages are built.

Requirements:
- Create `/app/(dashboard)/dashboard/page.tsx`
- Simple page — no real dashboard content yet
- Show: "Dashboard — Coming in Sprint 2"
- Create /app/(dashboard)/dashboard/page.tsx
- Show: "Dashboard — Coming in Sprint 2"
- Add a visible Logout button placeholder (no logic yet)
- No session logic at this stage
- User email display will be added during the Login/Session module
- Add a visible Logout button (wired up properly in Priority 10 — for now just show the button)

Output:
`/dashboard` route loads without errors. Auth flows can redirect here successfully.

---

#### Task 3.4 — Create Shared Auth Layout

Goal:
Create a single shared layout used by all auth pages to prevent duplicated structure.

Requirements:
- Create `/app/(auth)/layout.tsx`
- Centered card layout
- Opero logo at top of every auth page
- Logo click → navigates to `/` (landing page)
- Clean white/dark background consistent with Opero design system

Visual Design:
- Include subtle background illustration or gradient pattern
- Illustration must not distract from the form
- Maintain professional SaaS appearance
- Works in both light and dark mode
- Auth card remains the primary focus
- Responsive design (illustration may be hidden or simplified on mobile)

This layout wraps:
- login
- register
- forgot-password
- reset-password
- verify-email

Output:
All auth pages share one consistent layout. No duplicated page structure.
---

### Task 3.5 — Add basic page.tsx placeholder in every route folder

Goal:
Ensure every route returns a valid response so nothing throws a 404 during development.

Requirements:
Add a minimal `page.tsx` to every route that does not yet have one:
- `/app/(auth)/login/page.tsx` — "Login Page"
- `/app/(auth)/register/page.tsx` — "Register Page"
- `/app/(auth)/forgot-password/page.tsx` — "Forgot Password Page"
- `/app/(auth)/reset-password/page.tsx` — "Reset Password Page"
- `/app/(auth)/verify-email/page.tsx` — "Verify Email Page"
- `/app/privacy-policy/page.tsx` — "Privacy Policy"
- `/app/terms-of-service/page.tsx` — "Terms of Service"

Output:
Every route loads without a 404. Ready to be replaced with real pages.

---

### Task 3.6 — Create skeleton middleware.ts

Goal:
Create the middleware file in the correct location with basic structure.
No logic yet — just the skeleton so the file exists and is recognised by Next.js.

Requirements:
- Create `middleware.ts` in project root (same level as `/app`)
- Export a basic middleware function and config matcher
- No redirect logic yet — just pass through all requests
- Include a comment: "// Auth logic added in Priority 10"

Output:
`middleware.ts` exists and Next.js recognises it without errors

---

### Task 3.7 — Create skeleton protected route logic

Goal:
Create the structure for protected route handling without enforcing it yet.

Requirements:
- Create `/lib/supabase/middleware.ts` helper
- Function accepts request and checks for session
- Returns session or null
- No redirect enforcement yet — logic only
- Comment: "// Enforcement added in Priority 10"

Output:
Protected route helper exists as a function. Ready to be wired into middleware in Priority 10.

---

### Task 3.8 — Create auth helper functions

Goal:
Create reusable server-side helpers for reading auth session and user data.

Requirements:
Create `/lib/supabase/auth-helpers.ts` with these functions:
- `getSession()` — returns current session from Supabase server client
- `getUser()` — returns current user from Supabase server client
- Both functions use `createServerClient` from `/lib/supabase/server.ts`
- Both return null if no session exists (no throwing errors)
- Use explicit TypeScript return types

Output:
Auth helper functions available for use in server components and server actions

---

### Task 3.9 — Verify all routes resolve in browser

Goal:
Confirm every route works before building real page content.

Requirements:
- Visit every route in the browser:
  - `/login`
  - `/register`
  - `/forgot-password`
  - `/reset-password`
  - `/verify-email`
  - `/dashboard`
  - `/privacy-policy`
  - `/terms-of-service`
- Confirm no 404 errors
- Confirm no build errors in terminal
- Confirm shared Auth Layout renders correctly on all auth routes
- Confirm dashboard placeholder renders correctly
- Confirm no console errors in browser on any route

Output:
All routes load successfully. Project architecture is solid.

---

## Priority 4 — Registration Module

---

### Task 4.1 — Build Register form UI

Goal:
Build the visual register form. No backend connection yet.

Requirements:
Fields:
- Full Name input
- Email Address input
- Password input with eye toggle (show/hide)
- Confirm Password input with eye toggle
- Terms of Service checkbox
- Create Account button (disabled until checkbox is ticked)

Additional:
- OR divider
- Continue with Google button
- Bottom link: "Already have an account? Sign In" → `/login`
- Logo at top via shared Auth Layout

Design:
- Use ShadCN components: Input, Button, Label, Card
- Follow Opero design system (clean, minimal, professional)
- Button is grey/disabled when checkbox unchecked
- Button turns blue/active when checkbox is checked

Output:
Register form renders correctly. All fields visible. No backend connection yet.

---

### Task 4.2 — Add password strength bar

**Goal:**

Show real-time password strength feedback as the user types.

**1\. Password Strength Calculation**

Implement the following exact strength levels:

* **Weak (Red):** Password contains fewer than 6 characters.  
* **Medium (Yellow):** Password contains at least 6 characters but does not satisfy all Strong requirements.  
* **Strong (Green):** Password contains at least 8 characters, at least one uppercase letter, at least one number, and at least one special character.

**Calculation priority:**

* First, check whether the password satisfies all Strong requirements. If so, classify it as Strong.  
* Otherwise, if the password contains fewer than 6 characters, classify it as Weak.  
* Otherwise, classify it as Medium.

**2\. UI Requirements**

* Display a password strength bar directly below the Password input.  
* Display the corresponding strength label: `Weak`, `Medium`, or `Strong`.  
* Use red for Weak, yellow for Medium, and green for Strong.  
* The bar and label must update immediately as the user types.  
* No submit action should be required.  
* The strength indicator must respond only to the Password field, not the Confirm Password field.  
* When the Password field is empty, hide the strength bar and label.  
* Ensure the strength indicator continues working when the existing password visibility toggle is used.  
* Follow the existing Opero design system and registration form styling.  
* Keep the existing registration form layout unchanged apart from adding the strength indicator.

**3\. Output**

* Password strength bar renders correctly below the Password input.  
* Strength calculation follows the exact rules above.  
* Bar color and label update correctly in real time.  
* Empty password does not display strength feedback.  
* Existing password visibility functionality continues working.

**4\. Restrictions**

* Do not implement password validation or validation error messages.  
* Do not implement the confirm password match indicator.  
* Do not modify the Confirm Password field behavior.  
* No server actions or Supabase calls.  
* No OAuth logic.  
* No form submission behavior.  
* Do not modify the shared Auth Layout or unrelated files.  
* Do not implement Tasks 4.3–4.12.  
* Do not rebuild or redesign the registration form.  
* Implement only Task 4.2.



---

### Task 4.3 — Add confirm password match indicator

Goal:
Show real-time feedback on whether the Confirm Password field matches the Password field.

Requirements:
Update in real time when the user types in either Password or Confirm Password field.
When both passwords match: show a green checkmark + "Passwords match".
When passwords do not match: show a red X + "Passwords don't match".
Do not show any indicator until the user starts typing in the Confirm Password field.
If either password changes, update the match indicator immediately.
Preserve the existing registration form layout and Opero design system.

Output:
Match indicator renders correctly.
Indicator updates in real time when either password field changes.
Correct green checkmark and red X states are displayed.
No indicator is displayed before the user starts typing in the Confirm Password field.

Restrictions:
Do not implement form validation or validation error messages.
No server actions or Supabase calls.
No OAuth logic.
No form submission behavior.
Do not modify the shared Auth Layout or unrelated files.
Do not implement Tasks 4.4–4.12.
Implement Task 4.3 only.

---

### Task 4.4 — Add client-side validation

Task 4.4 — Add Client-Side Validation
Goal:
Validate all registration form fields before allowing form submission.
Requirements:
Validate the following fields when the user attempts to submit the form:
Full Name: Must not be empty.
Email: Must not be empty and must have a valid email format (must contain @ and a domain).
Password: Must not be empty and must meet the minimum password strength requirement (Medium or above, based on Task 4.2).
Confirm Password: Must match the Password field.
Terms Checkbox: Must be checked.
Error Display:
Show a red border around each invalid field.
Display a clear error message directly below each invalid field.
Display all applicable validation errors together after a submit attempt.
Clear the corresponding error when the user corrects that field.
Update validation feedback appropriately when the user changes either password field or the Terms checkbox.
Preserve the existing registration form layout and Opero design system.
Output:
All five registration fields are validated correctly.
All applicable errors appear together after a submit attempt.
Invalid form submissions are blocked.
Error messages and red borders clear when the corresponding fields are corrected.
Valid form data passes client-side validation.
Restrictions:
Implement client-side validation only.
Do not connect the form to a backend or server action.
No Supabase calls.
No OAuth logic.
Do not implement actual registration or form submission behavior.
Do not modify the shared Auth Layout or unrelated files.
Do not implement Tasks 4.5–4.12.
Preserve the existing password strength bar and confirm password match indicator.
Implement Task 4.4 only.

---

### Task 4.5 — Create signUp server action

Goal:
Create a server action that handles user registration using Supabase Auth.
Requirements:
Create the server action file at /actions/auth/sign-up.ts.
Add the "use server" directive at the top of the file.
Accept the following registration data:
full_name
email
password
Use explicit TypeScript types for input and return values. Do not use any.
Use the existing Supabase server client from the project's established Supabase setup.
Call supabase.auth.signUp() with:
email
password
options.data.full_name containing the user's full name.
Set emailRedirectTo to ${process.env.NEXT_PUBLIC_SITE_URL}/verify-email.
Return { success: true } when registration succeeds.
Return { success: false, error: string } when registration fails.
Handle the email-already-registered error with a clear, user-friendly message.
Handle other registration errors without exposing raw Supabase error messages to the client.
Keep sensitive operations and Supabase error handling on the server side.
Output:
sign-up.ts server action is created successfully.
Registration data is accepted with explicit TypeScript types.
Supabase Auth signup is called with the correct email, password, and full-name metadata.
Email verification redirect URL is configured correctly.
Success and failure responses follow the specified return structure.
Existing Supabase server client setup is reused.
Restrictions:
Create only the signUp server action.
Do not connect the Register Form to this action yet.
No form submission integration.
No OAuth implementation.
Do not modify the existing registration UI.
Do not modify the shared Auth Layout or unrelated files.
Do not expose raw Supabase error messages.
Do not create or modify database tables, triggers, or RLS policies.
Do not implement Tasks 4.6–4.12.
Implement Task 4.5 only.


---

### Task 4.6 — Connect Register form to server action

Goal:
Connect the existing Register Form to the signUp server action and handle the registration process.

Requirements:
Import and call the existing signUp server action from /actions/auth/sign-up.ts.
Call the server action only after all client-side validation from Task 4.4 passes.
Pass the following values to the server action:
full_name
email
password
Handle the server action's success and failure responses correctly.
Display a loading state while the registration request is processing:
Change Create Account button text to Creating account....
Disable the button while processing.
Prevent duplicate submissions.

On successful registration:
Store the submitted email for the Check Inbox screen.
Swap the existing registration card content to the Check Inbox state (Task 4.7).
Do not navigate to another page.

On registration failure:
Display a clear error message below the Create Account button.
If the email is already registered, display exactly: An account with this email already exists.
Display other server errors using the safe error message returned by the server action.
Clear the previous server error when the user makes another submission attempt.
Preserve the existing registration form UI, password strength bar, confirm password match indicator, and client-side validation.

Output:
Register Form successfully calls the signUp server action after client-side validation passes.
Registration data is submitted correctly to Supabase Auth.
Loading state works correctly.
Duplicate submissions are prevented while processing.
Successful registration switches to the Check Inbox state without page navigation.
Registration errors display correctly below the button.
Existing registration UI and functionality remain intact.

Restrictions:
Use the existing signUp server action from Task 4.5.
Do not duplicate the Supabase signup logic in the Register Form.
Do not bypass or remove Task 4.4 client-side validation.
Do not implement the Check Inbox screen itself; use the state transition needed for Task 4.7.
Do not implement resend email functionality.
No Google OAuth implementation.
Do not modify the shared Auth Layout or unrelated files.
Do not modify database tables, triggers, or RLS policies.
Do not implement Tasks 4.7–4.12.
Implement Task 4.6 only.


---

### Task 4.7 — Build Check Inbox state

Goal:
Display a Check Inbox screen inside the existing Auth Card after successful registration.

Requirements:
After successful registration (Task 4.6), replace the registration form content with the Check Inbox screen.
Do not navigate to another page. Swap the card content in place.
Display an envelope icon.
Display the title: Check your inbox!
Display the message: We sent a verification link to:
Display the submitted email address in bold.
Display the message: Click the link in the email to continue setting up your account.
Display: Link expires in 24 hours.
Display a Resend Email button (functionality will be implemented in Task 4.8).
Display a Use a different email link (functionality will be implemented in Task 4.9).
Use the email address stored during the successful registration in Task 4.6.
Follow the existing Opero design system and authentication page styling.
Keep the Check Inbox screen clean, minimal, professional, and responsive.
Ensure the screen works correctly inside the existing shared Auth Layout.

Output:
Check Inbox screen renders after successful registration.
Registration form content is replaced by the Check Inbox content.
Submitted email address is displayed correctly in bold.
All required messages and UI elements are visible.
No page navigation occurs during the transition.
Existing Auth Card styling and shared Auth Layout remain intact.

Restrictions:
Do not modify the existing registration flow unnecessarily.
Do not implement resend email functionality; only display the button.
Do not implement the Use a different email functionality; only display the link.
Do not add new Supabase calls.
No Google OAuth implementation.
Do not modify the shared Auth Layout or unrelated files.
Do not implement Tasks 4.8–4.12.
Implement Task 4.7 only.


---

### Task 4.8 — Build Resend Email button with cooldown timer

Goal:
Allow users to resend the email verification link with a 60-second cooldown.

Requirements:

1. Resend Email Functionality
Display a button with the text "Resend Email" on the existing Check Inbox screen.
When clicked, call Supabase Auth using:
supabase.auth.resend({ type: 'signup', email: storedEmail }).
Use the email address stored during Task 4.6.
Use the existing Supabase client setup.
Send a new verification email only when the user explicitly clicks "Resend Email".
Do not automatically call the resend function when the Check Inbox screen appears.
Do not call the signup function again when resending.

2. Prevent Duplicate Verification Emails
Task 4.6 signup action must send only the initial verification email.
The Check Inbox screen must not trigger any additional email request automatically.
Ensure the signup action is not accidentally executed more than once for a single registration submission.
Ensure the resend function is not triggered automatically by useEffect or component mounting.
One click on "Resend Email" must trigger only one resend request.

3. Cooldown Timer
When the user clicks "Resend Email", immediately disable the button.
Start the 60-second countdown immediately after the click.
Display the countdown as "Resend available in 60s".
Update the countdown every second:
60s → 59s → 58s → ... → 0s.
When the countdown reaches 0:
Enable the button again.
Display "Resend Email".
The countdown must work independently of the resend request result.
Ensure the timer is cleaned up properly to prevent duplicate intervals or memory leaks.

4. Success and Error Feedback
Display "Email sent!" only when Supabase successfully completes the resend request.
If the resend request fails, display an appropriate error message.
Do not display a success message when the request fails.
Handle loading and error states without breaking the countdown.
Prevent additional resend requests while the button is disabled or a resend request is in progress.

5. UI Requirements
Keep the existing Check Inbox screen and its design unchanged.
Keep the existing "Resend Email" button placement and styling.
Display success and error feedback clearly without disrupting the layout.

Output:
Creating an account sends exactly one initial verification email.
Opening the Check Inbox screen does not send another email.
Clicking "Resend Email" sends exactly one additional verification email.
The 60-second countdown starts immediately after clicking.
Countdown updates correctly every second.
Button becomes active again when the countdown reaches 0.
Success and error messages display correctly.
No duplicate email requests occur.

Restrictions:
Implement Task 4.8 only.
Use the existing Supabase client setup and stored registration email.
Do not unnecessarily modify the Task 4.6 signup action.
Do not modify the existing registration flow unless a change is necessary to prevent duplicate signup requests.
Do not implement the "Use a different email" functionality (Task 4.9).
Do not implement Google OAuth or other future tasks.
Do not modify shared layouts or unrelated components.
Do not rewrite working components unnecessarily.

---

### Task 4.9 — Add "Use a different email" link

Goal:
Allow users to return to the registration form from the Check Inbox state and register using a different email address.

Requirements:
Display a link with the exact text: "← Use a different email".
When clicked, switch the Auth Card from the Check Inbox state back to the registration form (State 1).
Reset the registration form completely:
Clear Full Name.
Clear Email.
Clear Password.
Clear Confirm Password.
Uncheck the Terms checkbox.
Clear password strength indicator.
Clear password match indicator.
Clear validation and server error messages.
Reset any previous registration success or submission state.
Allow the user to enter new registration details.
Keep the user on the same page without navigation or page reload.
Preserve the existing Auth Layout and design.

Output:
Clicking "← Use a different email" returns the user to the registration form.
All registration fields and related indicators are reset.
The user can enter new details and register again.
No page navigation occurs.

Restrictions:
Implement Task 4.9 only.
Do not modify the Supabase resend email functionality (Task 4.8).
Do not remove or change the Check Inbox screen unnecessarily.
Do not implement future tasks.
Do not modify shared layouts or unrelated components.

---

### Task 4.10 — Implement Google OAuth registration

Goal:
Allow users to register or sign in using their Google account through Supabase OAuth.
Requirements:
Connect the existing "Continue with Google" button to Supabase Google OAuth.
Call supabase.auth.signInWithOAuth({ provider: 'google' }) using the appropriate existing Supabase client setup.
Set the OAuth redirect URL to the existing authentication callback route.
Ensure the callback route handles the Google OAuth response and establishes the user's session.
After successful authentication, redirect the user to /dashboard.
For a new Google user:
Supabase creates a new record in auth.users.
The existing database trigger automatically creates the corresponding profiles row.
For an existing Google user, allow them to sign in normally.
Display an appropriate toast notification if the OAuth process fails.
Prevent repeated OAuth requests while an OAuth request is already in progress.
Preserve the existing registration UI and button design.
Output:
Clicking "Continue with Google" starts the Google OAuth flow.
New Google users receive an auth.users record and corresponding profiles record.
Existing Google users can sign in.
Successful authentication redirects to /dashboard.
OAuth errors display an appropriate toast notification.
Restrictions:
Implement Task 4.10 only.
Use the existing Supabase configuration and authentication callback route.
Do not create duplicate Supabase clients or unnecessary authentication routes.
Do not modify the email/password registration flow.
Do not modify the database schema or existing profile trigger.
Do not implement future tasks.
Do not modify shared layouts or unrelated components.

---

### Task 4.11 — Test full registration flow

Goal:
Verify that the complete Opero registration and authentication flow works correctly from registration to successful dashboard access.

Requirements:
1. Email/Password Registration
Register using valid details (Full Name, Email, Password, Confirm Password, and Terms acceptance).
Confirm that client-side validation passes.
Confirm that the registration request is successfully processed by the existing Supabase signUp server action.
Verify that the Check Inbox state appears after successful registration.
Confirm that the submitted email address is displayed correctly.
Verify that a corresponding user record is created in Supabase Authentication.
Verify that the corresponding profile record is created in the public.profiles table.

2. Email Verification
Confirm that the verification email arrives at the registered email address.
Open the verification email and click its verification link.
Verify that the email confirmation process completes successfully.
Confirm that the user is redirected to the configured verification destination.
Verify that the user's email confirmation status is updated in Supabase Authentication.

3. Login After Verification
Navigate to the Login page after successful email verification.
Log in using the registered email address and password.
Confirm that authentication succeeds.
Verify that the user is redirected to /dashboard.
Confirm that the authenticated session is maintained correctly.

4. Duplicate Email Registration
Attempt to register using an email address that is already registered.
Confirm that registration is rejected.
Verify that the exact error message is displayed: An account with this email already exists.
Confirm that no duplicate profile record is created.

5. Empty Form Validation
Attempt to submit the registration form with all fields empty.
Confirm that submission is blocked.
Verify that all applicable validation errors appear.
Confirm that invalid fields display the expected red borders and error messages.

6. Google OAuth Registration
Click the existing "Continue with Google" button.
Complete Google authentication using a Google account that has not previously registered with Opero.
Confirm that Supabase successfully creates the authentication user.
Verify that the existing database trigger creates the corresponding profile record.
Confirm that the user is redirected to /dashboard.
Verify that the authenticated session is established correctly.

7. Regression Testing
Confirm that the password strength indicator still works correctly.
Confirm that the confirm-password match indicator still works correctly.
Confirm that client-side validation still works correctly.
Confirm that the Check Inbox screen displays the correct registration email.
Confirm that the Resend Email button and its 60-second cooldown work correctly.
Confirm that the "Use a different email" link returns to the registration form and resets its fields.
Confirm that the existing authentication UI and shared Auth Layout remain intact.

Output:
All applicable registration and authentication test cases are executed.
Each test case is reported as PASS, FAIL, or BLOCKED.
Failed test cases include the observed issue and relevant error details.
Supabase user and profile records are verified where applicable.
Registration, email verification, login, and Google OAuth flows work correctly.
Existing registration features continue to work without regression.
A final test summary identifies whether the registration module is ready for approval.

Restrictions:
This task is for testing and verification only.
Do not modify application code, UI components, database schema, triggers, or RLS policies.
Do not change Supabase authentication settings or OAuth configuration.
Do not bypass existing client-side validation.
Do not create duplicate users or unnecessary test records.
Do not expose passwords, access tokens, refresh tokens, or other sensitive authentication data in test reports.
Do not modify the shared Auth Layout or unrelated files.
If a test fails, report the issue and the likely cause without automatically fixing it.
If a test cannot be performed because of missing configuration, external access, or unavailable credentials, report it as BLOCKED rather than PASS.
Do not implement Task 4.12 or any future tasks.
Implement Task 4.11 only.


---

### Task 4.12 — Extract reusable auth components

Goal:
Review the completed Register page and extract reusable authentication components that can be shared across Login, Forgot Password, and Reset Password pages.
Requirements:

1. PasswordInput Component
Extract the existing password input with its show/hide eye toggle into a reusable PasswordInput component.
Place it inside /features/auth/components/.
Support controlled input using value and onChange.
Support appropriate input properties such as placeholder, disabled state, and required state.
Preserve the existing eye toggle functionality.
Allow the component to be reused for Password and Confirm Password fields.
Preserve the existing Opero styling and ShadCN UI conventions.

2. PasswordStrengthBar Component
Extract the existing password strength indicator into a reusable PasswordStrengthBar component.
Place it inside /features/auth/components/.
Accept the password value as a prop.
Preserve the existing Weak, Medium, and Strong calculation rules from Task 4.2.
Preserve the existing colors, strength bar, and label.
Update automatically when the password value changes.
Hide the indicator when the password is empty.
Keep the component independent of registration form state and submission logic.

3. AuthCard Component
Review the existing shared authentication layout.
If an existing reusable Auth Card wrapper is already available, reuse it instead of creating a duplicate.
Otherwise, extract an AuthCard component into /features/auth/components/.
Support reusable card content through children.
Preserve the existing card styling, spacing, responsiveness, and Opero design system.
4. Identify Other Reusable Patterns
Review the completed Register page for other genuinely repeated authentication UI patterns.
Extract only components that have a clear reuse purpose across authentication pages.
Avoid extracting one-time UI elements unnecessarily.
Keep component responsibilities focused and independent.

5. Refactor Register Page
Update the Register page to import and use the extracted components.
Replace the existing inline implementations with the reusable components.
Preserve all existing registration functionality.
Preserve client-side validation from Task 4.4.
Preserve the Supabase registration integration from Task 4.5 and Task 4.6.
Preserve the Check Inbox state from Task 4.7.
Preserve the Resend Email functionality and cooldown from Task 4.8.
Preserve the Use a Different Email functionality from Task 4.9.
Preserve Google OAuth functionality from Task 4.10.
Preserve all existing visual behavior and responsive layouts.

6. Component Organization
Place reusable authentication components inside /features/auth/components/.
Follow the existing project folder structure and naming conventions.
Use explicit TypeScript types for component props.
Avoid any.
Export components using the project's established export conventions.
Reuse existing utilities and ShadCN components wherever appropriate.
Remove duplicated implementations only after confirming the reusable components work correctly.

Output:
PasswordInput component is extracted and reusable.
PasswordStrengthBar component is extracted and reusable.
AuthCard component is extracted if an equivalent reusable wrapper does not already exist.
Other genuinely reusable authentication patterns are extracted where appropriate.
Components are placed inside /features/auth/components/.
Register page successfully uses the extracted components.
All existing registration functionality and UI remain unchanged.
TypeScript and production build checks pass.
Components are ready for reuse in future authentication pages.

Restrictions:
Implement Task 4.12 only.
Treat this task as component extraction and refactoring, not a redesign.
Do not change the existing registration behavior.
Do not modify Supabase authentication logic, server actions, or database configuration.
Do not modify database tables, triggers, or RLS policies.
Do not implement Login, Forgot Password, or Reset Password pages.
Do not introduce new authentication functionality.
Do not duplicate existing shared components.
Do not modify unrelated features or shared layouts unnecessarily.
Do not remove existing functionality during refactoring.
Preserve the existing Opero design system and responsive behavior.

---

## Priority 5 — Login Module

---

### Task 5.1 — Build Login form UI

Goal
Build the visual Login form using the existing Opero authentication design system. This task is UI-only.
Requirements

1. Login Form Fields
Email Address input.
Password input with eye visibility toggle.
Reuse the PasswordInput component extracted in Task 4.12.
Remember Me checkbox, unchecked by default.
Sign In button.
"Forgot Password?" text link, right-aligned, navigating to /forgot-password.

2. Additional Elements
OR divider below the Sign In button.
"Sign in with Google" button.
Bottom account link: "Don't have an account? Sign Up", navigating to /register.
Bottom links: "Privacy Policy" and "Terms of Service", using the existing routes.
Display the Opero logo through the existing shared Auth Layout.

Design Requirements
Follow the existing Opero design system.
Reuse existing shared authentication components where applicable.
Use the shared Auth Layout.
Maintain consistent spacing, typography, colors, borders, and button styles with the Register page.
Ensure the form is responsive across desktop and mobile.
Keep "Forgot Password?" small and right-aligned.

Output
Login form renders correctly.
All required elements are visible and properly aligned.
Navigation links point to the correct routes.
Password visibility toggle works.
Remember Me is unchecked by default.

Restrictions
UI only. Do not implement client-side validation.
Do not connect the form to Supabase or create a server action.
Do not implement login submission or authentication.
Do not implement session persistence or Remember Me functionality.
Do not implement Google OAuth.
Do not add loading states or authentication error handling.
Do not modify the shared Auth Layout or unrelated components unless strictly required.
Do not implement Tasks 5.2–5.11.
Preserve the existing Register page and its functionality.


---

### Task 5.2 — Add client-side validation

Goal:
Validate login fields before allowing form submission.

Requirements:
Validate on submit:
Email: Must not be empty and must have a valid email format (must contain @ and a valid domain).
Password: Must not be empty.

Error display:
Show a red border around each invalid field.
Display a clear error message directly below each invalid field.
Display all applicable validation errors together after a submit attempt.
Clear the corresponding error when the user corrects that field.
Update validation feedback immediately when the user changes the email or password field.
Prevent form submission if any validation errors exist.

Form behavior:
Validation must run when the user clicks the Sign In button.
Preserve the existing Login form layout and Opero design system.
Preserve the existing password visibility toggle.
Remember Me checkbox must continue working visually without being affected by validation.
Validation must work independently of the password visibility toggle.

Output:
Email and Password fields are validated correctly.
All applicable validation errors appear together after a submit attempt.
Invalid form submissions are blocked.
Error messages and red borders clear when the corresponding fields are corrected.
Valid login details pass client-side validation.

Restrictions:
Implement client-side validation only.
Do not create or connect a server action.
No Supabase calls.
No authentication or session logic.
Do not implement actual login submission behavior.
Do not implement loading states or redirects.
Do not modify the shared Auth Layout or unrelated files.
Do not implement Tasks 5.3–5.11.
Implement Task 5.2 only.


---

### Task 5.3 — Create signIn server action

Goal:
Create a server action to authenticate users with Supabase Auth using their email and password.

Requirements:
Create the file /actions/auth/sign-in.ts.
Include the "use server" directive.
Export an asynchronous signIn server action.
Accept the following input:
email
password
Define explicit TypeScript types for the function parameters and return value.
Do not use any.
Reuse the existing Supabase server client from the project.
Call supabase.auth.signInWithPassword() with the provided email and password.
Handle authentication results:
On successful authentication, return { success: true }.
On authentication failure, return { success: false, error: string }.

Error Handling:
Wrong credentials (incorrect password or non-existent email):
Return the exact message: "Invalid email or password. Please try again."
Email not verified:
Return the exact message: "Please verify your email before signing in."
Handle unexpected authentication errors safely without exposing raw Supabase error details to the client.
Never reveal whether an email exists when authentication fails due to incorrect credentials.

Output:
The /actions/auth/sign-in.ts server action is created.
The action authenticates users through Supabase Auth.
Successful authentication returns { success: true }.
Failed authentication returns { success: false, error: string } with the appropriate user-friendly error message.
Wrong passwords and non-existent email addresses return the same error message.
TypeScript types are explicit, with no use of any.

Restrictions:
Implement Task 5.3 only.
Use the existing Supabase server client and project configuration.
Do not create duplicate Supabase clients.
Do not connect the Login form to this action (Task 5.4).
Do not modify the Login UI or client-side validation.
Do not implement loading states, redirects, or toast notifications.
Do not modify database schema, RLS policies, or authentication configuration.
Do not implement Tasks 5.4–5.11.
Do not modify unrelated files.

---

### Task 5.4 — Connect Login form to server action

Goal:
Connect the existing Login form to the signIn server action and implement the complete client-side login submission flow.

Requirements:
Form Submission:
Import and call the existing signIn server action from /actions/auth/sign-in.ts.
Trigger the action when the user submits the Login form.
Run the existing Task 5.2 client-side validation before calling the server action.

If validation fails:
Display the existing validation errors.
Do not call the server action.
Do not start the loading state.
If validation passes, submit the email and password to the signIn action.
Do not send unnecessary form fields such as Remember Me to the server action.

Loading State:
When a valid submission starts, change the Sign In button text to "Signing in...".
Disable the Sign In button while the request is processing.
Prevent duplicate submissions while a login request is in progress.
Restore the normal button text and enabled state when the request finishes, including when an error occurs.

Success Handling:
If the server action returns { success: true }, redirect the authenticated user to /dashboard.
Use the Next.js App Router navigation approach.
Do not redirect before authentication succeeds.
Ensure the existing Supabase SSR session cookie is preserved so the dashboard recognizes the authenticated user.

Error Handling:
If the server action returns { success: false, error: string }, display the returned safe error message below the Sign In button.
Style the error message in red, consistent with the Opero design system.
Clear the previous server error when the user starts a new submission attempt.
If an unexpected client-side exception occurs, display a safe generic message instead of exposing technical details.
Keep the user on the Login page when authentication fails.

Validation Integration:
Preserve all Task 5.2 validation rules:
Email must not be empty and must have a valid format.
Password must not be empty.
Preserve the existing red borders and field-level error messages.
Ensure server errors and client-side validation errors are handled separately.
Correcting a field must continue to clear its corresponding validation error.
UI and State Preservation:
Preserve the existing Login form design and Opero Auth Layout.
Preserve the password visibility toggle.
Preserve the Remember Me checkbox and its existing default unchecked state.
Preserve the Forgot Password link, Google login button, and other existing Login page elements.
Do not allow repeated submissions while loading.
Manual Supabase Configuration and Verification:
Verify that the existing Supabase project URL and anon/publishable key environment variables are correctly configured.
Verify that the Email authentication provider is enabled in Supabase Dashboard under Authentication → Sign In / Providers.
Verify that the existing email confirmation configuration is consistent with the registration flow.
Confirm that the existing Supabase server client uses the correct SSR cookie handling so the authenticated session is available after the server action.
Do not change Supabase Dashboard settings or authentication configuration unless an actual configuration issue is identified.
No new Supabase redirect URL is required specifically for email/password login.

Output:
The Login form calls the existing signIn server action after successful client-side validation.
Invalid form submissions never reach the server action.
The button displays "Signing in..." and is disabled while processing.
Successful authentication redirects to /dashboard.
Failed authentication displays the appropriate red error message below the Sign In button.
Previous server errors clear on a new submission attempt.
The authenticated Supabase session remains available after redirect.
Existing Login UI functionality remains intact.

Restrictions:
Implement Task 5.4 only.
Reuse the existing signIn server action from Task 5.3.
Do not recreate or duplicate the server action.
Do not modify the server action's authentication logic unnecessarily.
Do not create another Supabase client.
Do not implement Remember Me session persistence (Task 5.5).
Do not implement additional error-state handling beyond what is necessary for this task (Task 5.6).
Do not implement Google Login (Task 5.8).
Do not modify database schema, RLS policies, or Supabase authentication settings unnecessarily.
Do not modify the shared Auth Layout or unrelated components.
Do not implement future tasks.
Implement Task 5.4 only.


---

### Task 5.5 — Configure Remember Me behaviour using Supabase session persistence

Goal:
Implement Remember Me so the Supabase authentication session uses a browser-session cookie when unchecked and a persistent cookie when checked.

Requirements:
Remember Me Integration:
Use the existing Remember Me checkbox on the Login form.
Keep the checkbox unchecked by default.
Read the checkbox state when the user submits the Login form.
Pass the rememberMe boolean value to the existing signIn server action.
Extend the existing server action input type to accept rememberMe: boolean.
Preserve the existing email and password authentication logic.
Ensure the Remember Me choice is applied when Supabase creates the authenticated session.

Session Cookie Behaviour:
Remember Me unchecked:
Store the Supabase authentication session in a browser-session cookie.
Do not set a persistent Max-Age or Expires attribute on the authentication cookie.
The browser should remove the session cookie when its browsing session ends.

Remember Me checked:
Store the Supabase authentication session in a persistent cookie.
Configure an appropriate persistent cookie lifetime.
The session should remain available after closing and reopening the browser, subject to Supabase session validity and refresh-token policies.
Do not change Supabase JWT expiry settings or introduce custom JWT expiration logic.
Allow Supabase to refresh authentication tokens through the existing SSR session mechanism.

Supabase SSR Integration:
Inspect the existing Supabase server client implementation before making changes.
Inspect the existing cookie handling in the Next.js middleware or proxy.
Reuse the existing @supabase/ssr configuration and cookie adapter.
Ensure the selected Remember Me preference is applied to the authentication cookies created during login.
Preserve the selected cookie persistence behaviour when Supabase refreshes the session.
If necessary, store the Remember Me preference in a separate secure, server-readable cookie so the existing middleware or proxy can apply the correct cookie options during subsequent token refreshes.
The preference cookie must not contain authentication tokens or sensitive user information.
Do not use localStorage or sessionStorage as a replacement for the Supabase SSR session.
Do not configure auth.persistSession or custom storage as a workaround for SSR cookie persistence. The existing @supabase/ssr implementation manages the session through cookies.
Ensure both browser-session and persistent login sessions continue working with the existing Supabase SSR architecture.

Error and State Handling:
Preserve the existing login loading state and error handling.
Ensure the Remember Me value is captured correctly before submitting the form.
Do not lose the selected Remember Me value during the login request.
Authentication failures must not create an incorrect persistent login preference.
Clear or update any previous Remember Me preference appropriately when a new login attempt establishes a different session preference.

Manual Supabase Configuration and Verification:
No new Supabase Dashboard configuration should be required for this task.
Do not change Authentication → Session Settings or JWT expiry settings.
Verify that the existing Supabase Auth session and refresh-token configuration allow normal session refresh.
Use the existing project URL, API keys, and SSR configuration.
Do not make unnecessary changes to Supabase Dashboard settings.

Output:
Remember Me is unchecked by default.
Unchecked login uses a browser-session cookie.
Checked login uses a persistent cookie.
The selected behaviour remains consistent when Supabase refreshes the session.
Supabase continues to handle token refresh automatically.
Existing login functionality, validation, loading state, and error handling remain intact.

Restrictions:
Implement Task 5.5 only.
Reuse the existing Supabase server client and SSR cookie architecture.
Do not create duplicate Supabase clients.
Do not change custom JWT expiry durations.
Do not introduce custom authentication or token-refresh logic.
Do not replace Supabase SSR cookies with localStorage or sessionStorage.
Do not modify database schema or RLS policies.
Do not implement Google Login (Task 5.8).
Do not implement future tasks.
Do not modify unrelated components or layouts.


---

### Task 5.6 — Handle all error states

Goal:
Ensure all login authentication failures, network errors, and unexpected errors display the correct user-friendly messages without exposing internal Supabase or server details.

Requirements:
Error Messages:
Handle the following error cases:
Wrong credentials (incorrect password or non-existent email):
Display: "Invalid email or password. Please try again."
Unverified email:
Display: "Please verify your email before signing in."
Network or unexpected error:
Display: "Something went wrong. Please try again."

Error Display:
Display the error message directly below the Sign In button.
Use red text and styling consistent with the Opero design system.
Keep the error message clearly visible and readable.
Display only one relevant login error at a time.
Do not display raw Supabase error messages, error codes, stack traces, or server details to users.

Error State Management:
Clear the previous server error when the user starts a new submission attempt.
If the new submission fails, display the new appropriate error message.
If the new submission succeeds, redirect to /dashboard without displaying an old error.
Keep the user on the Login page when authentication fails.
Ensure the error state does not interfere with the existing client-side validation from Task 5.2.
Ensure errors are handled correctly when the server action returns an unsuccessful result.
Handle unexpected exceptions or network failures when calling the server action.
Ensure the loading state from Task 5.4 is restored after both successful and failed requests.
Prevent duplicate error messages or multiple simultaneous error notifications.

Authentication Error Classification:
Reuse the existing error handling in /actions/auth/sign-in.ts from Task 5.3.
Ensure wrong credentials and non-existent email addresses always produce the same message.
Ensure unverified-email errors are identified and mapped to the correct message.
Map network failures and unexpected errors to the generic error message.
Keep detailed technical errors available only for appropriate server-side debugging where necessary.
Do not expose sensitive authentication information through client-side logs or UI messages.
Integration with Existing Login Flow:
Preserve the existing Task 5.2 client-side validation.
Preserve the Task 5.4 server action integration and loading state.
Preserve the Task 5.5 Remember Me behaviour.
Ensure the selected Remember Me preference is not incorrectly changed when authentication fails.
Preserve the password visibility toggle and existing Login UI.

Output:
Wrong credentials display the correct invalid-credentials message.
Non-existent email addresses display the same invalid-credentials message.
Unverified email displays the correct verification message.
Network and unexpected errors display the generic error message.
Errors appear below the Sign In button with red styling.
Previous errors clear when a new submission attempt begins.
No raw Supabase errors or internal technical details are exposed to users.
Existing validation, loading, Remember Me, and successful login behaviour remain intact.

Restrictions:
Implement Task 5.6 only.
Reuse the existing signIn server action and Login form integration.
Do not create duplicate authentication error-handling systems.
Do not unnecessarily rewrite the existing authentication logic from Task 5.3.
Do not modify the Supabase database schema or RLS policies.
Do not change Supabase Dashboard authentication settings unnecessarily.
Do not implement Google Login (Task 5.8).
Do not implement future tasks.
Do not modify the shared Auth Layout or unrelated components.


---

### Task 5.7 — Verify session cookie is created correctly by Supabase SSR

Goal:

Verify that Supabase SSR correctly stores the authenticated user's session in secure browser cookies after successful login.

Confirm that the Supabase authentication cookie exists, uses the correct domain and path, has the HttpOnly attribute enabled, and does not expose authentication tokens through localStorage or sessionStorage.

This is a verification-only task. No code changes are required.

Requirements:

1. Verify Supabase Session Cookie Exists:

Successfully log in using an existing verified email/password account.

Open browser DevTools → Application → Storage → Cookies.

Select the application's origin (for example, http://localhost:3000).

Locate the Supabase authentication session cookie.

Identify the cookie using the existing Supabase project cookie name, normally following the sb-<PROJECT_REF>-auth-token naming pattern.

If Supabase splits the session into multiple cookie chunks, identify and inspect the relevant chunks.

Confirm that the authentication cookie contains the session data required by the existing Supabase SSR implementation.

Distinguish the Supabase authentication cookie from the separate opero-remember preference cookie.

Expected Result:

The Supabase authentication cookie exists after successful login.

The cookie belongs to the correct application origin.

The authentication session is stored through cookies rather than browser storage.

2. Verify HttpOnly Cookie Attribute:

Select the Supabase authentication cookie in DevTools → Application → Cookies.

Inspect the HttpOnly column.

Confirm that the HttpOnly attribute is enabled (checked).

Confirm that the authentication cookie cannot be accessed through JavaScript using document.cookie.

Do not confuse the HttpOnly attribute with Secure or SameSite attributes. They serve different purposes.

Expected Result:

The Supabase authentication cookie has the HttpOnly attribute enabled.

Authentication cookie values are not accessible through document.cookie.

Authentication session data is not directly exposed to client-side JavaScript through the cookie.

3. Verify Cookie Domain and Path:

Inspect the Domain and Path columns of the Supabase authentication cookie.

For local development, confirm that the cookie belongs to the application's localhost origin.

For production, confirm that the cookie belongs to the intended application domain.

Confirm that the cookie path is / so it is available to the application's required routes.

Check whether the cookie is host-only or uses an explicitly configured domain.

Do not require a Domain attribute when a valid host-only cookie is used.

Expected Result:

The authentication cookie belongs to the correct application domain.

The cookie path is correctly configured.

The cookie is available to the application routes that require the authenticated session.

4. Verify No Authentication Tokens in localStorage:

Open DevTools → Application → Storage → Local Storage.

Select the application's origin.

Inspect the stored keys and values.

Look for Supabase authentication session data, access tokens, refresh tokens, or JWT values.

Confirm that no authentication tokens or Supabase session objects are stored in localStorage.

Ignore unrelated application preferences or non-authentication data.

Expected Result:

No Supabase authentication tokens or session data are stored in localStorage.

5. Verify No Authentication Tokens in sessionStorage:

Open DevTools → Application → Storage → Session Storage.

Select the application's origin.

Inspect the stored keys and values.

Look for Supabase authentication session data, access tokens, refresh tokens, or JWT values.

Confirm that no authentication tokens or Supabase session objects are stored in sessionStorage.

Expected Result:

No Supabase authentication tokens or session data are stored in sessionStorage.

6. Verify Supabase SSR Session Availability:

After successful login, confirm that the user is redirected to /dashboard.

Refresh the dashboard page.

Confirm that the user remains authenticated.

Navigate to another protected application route, if available.

Confirm that the authenticated session remains available through the existing Supabase SSR cookie mechanism.

Verify that the browser sends the required authentication cookie with applicable application requests.

Do not expose or copy authentication token values during verification.

Expected Result:

The authenticated session remains available after page refresh.

Supabase SSR correctly reads the session from the browser cookies.

The user remains authenticated without relying on localStorage or sessionStorage.

7. Verify Remember Me Cookie Compatibility:

Perform the verification with Remember Me unchecked.

Confirm that the Supabase authentication cookie uses browser-session expiry.

Perform the verification again with Remember Me checked.

Confirm that the Supabase authentication cookie uses persistent expiry.

Confirm that the HttpOnly attribute and correct domain/path settings remain consistent in both cases.

Verify that the existing opero-remember preference cookie is not mistaken for the Supabase authentication cookie.

Expected Result:

Both Remember Me states preserve the correct Supabase SSR cookie behaviour.

Cookie security attributes remain correctly configured.

Session persistence works according to the selected Remember Me preference.

8. Verification Report:

After completing all checks:

Record whether the Supabase authentication cookie exists.

Record whether HttpOnly is enabled.

Record whether the cookie domain and path are correct.

Record whether authentication tokens are absent from localStorage.

Record whether authentication tokens are absent from sessionStorage.

Record whether the Supabase SSR session survives page refresh.

Record whether both Remember Me states behave correctly.

Identify any failed checks or configuration issues without attempting to fix them.

Output:

Supabase authentication session cookie is verified.

HttpOnly attribute is confirmed.

Cookie domain and path are verified.

No authentication tokens are exposed through localStorage.

No authentication tokens are exposed through sessionStorage.

Supabase SSR session availability is verified after page refresh.

Remember Me cookie behaviour is verified for both checked and unchecked states.

A clear verification report identifies passed and failed checks.

No application code changes are made.

Restrictions:

This is a verification-only task. Do not implement or modify application functionality.

Do not modify the Login page or authentication components.

Do not modify the existing Supabase server client or browser client.

Do not modify the @supabase/ssr cookie configuration.

Do not change cookie options or authentication session settings.

Do not modify middleware or proxy authentication logic.

Do not modify the Remember Me implementation from Task 5.5.

Do not modify Supabase Dashboard settings.

Do not modify database schema, RLS policies, or authentication triggers.

Do not expose, copy, or log access tokens, refresh tokens, JWTs, or session secrets.

If HttpOnly or another security requirement fails, report the issue instead of attempting to fix it.

Do not implement Tasks 5.8–5.11.

Do not perform any future tasks.

Implement Task 5.7 verification only.

---

### Task 5.8 — Implement Google Login



Goal:
Allow users to authenticate using an existing Google account or register automatically using a new Google account through Supabase OAuth.
Requirements:
Google OAuth Integration:
Connect the existing "Sign in with Google" button to the Supabase Google OAuth flow.
Reuse the existing Supabase authentication infrastructure implemented in Task 4.10.
Use supabase.auth.signInWithOAuth({ provider: 'google' }) with the appropriate existing Supabase client.
Use the existing authentication callback route.
Pass the correct application redirect URL through the OAuth configuration.
Do not create a separate OAuth implementation for the Login page.
Existing and New Account Handling:
If the user already has an account authenticated through Google, sign in using that existing account.
If the user does not have an account, allow Supabase to create a new authentication account.

For a new Google user:
Supabase creates the corresponding auth.users record.
The existing database trigger automatically creates the corresponding public.profiles record.
If the user previously registered with Google, authenticate using the existing Google identity and account.
Do not manually create another account for an existing Google identity.
Do not manually link accounts using email addresses or bypass Supabase identity-linking security.
Preserve the existing profile and role creation behaviour.
OAuth Callback and Redirect:
Reuse the existing /auth/callback route implemented for Google OAuth registration in Task 4.10.
Ensure the callback exchanges the OAuth authorization code for a Supabase session using the existing SSR authentication architecture.
Ensure the session is correctly stored using the existing Supabase SSR cookie handling.
After successful authentication, redirect the user to /dashboard.
Ensure both new and existing Google users follow the same successful authentication and redirect flow.
Handle OAuth cancellation, callback failures, and missing authorization codes safely.
Do not redirect to the dashboard if authentication fails.
Loading State:
When the user clicks "Sign in with Google", immediately disable the Google button.
Display an appropriate loading state, such as "Connecting to Google...".
Prevent repeated clicks while the OAuth flow is starting.
Keep the button disabled while the browser is navigating to Google.
If OAuth initialization fails before navigation, restore the button to its normal state.

Error Handling:
Display an appropriate toast notification if OAuth initialization fails.
Handle authentication callback errors safely.
Display a user-friendly toast or existing error feedback when the OAuth callback fails.
Do not expose raw Supabase errors, OAuth credentials, authorization codes, or internal technical details.
Ensure error feedback does not interfere with the existing email/password login error handling.
Use the existing toast notification system if available.
Do not introduce a new toast library unnecessarily.
Integration with Existing Login Flow:
Preserve the existing email/password login functionality.
Preserve Task 5.2 client-side validation.
Preserve Task 5.4 loading and submission behaviour.
Preserve Task 5.5 Remember Me functionality without changing its existing behaviour.
Preserve Task 5.6 error handling.
Preserve the existing Login page layout, Google button design, and Opero Auth Layout.
Ensure Google OAuth and email/password login can work independently.
Manual Supabase and Google Cloud Configuration:
Verify the existing configuration before making changes.

Supabase Dashboard:
Authentication → Sign In / Providers → Google:
Confirm the Google provider is enabled.
Confirm the correct Google OAuth Client ID is configured.
Confirm the correct Google OAuth Client Secret is configured.
Authentication → URL Configuration:
Confirm the Site URL is configured correctly.
Confirm the existing application callback URL is included in the allowed redirect URLs.
Include the correct localhost callback URL for development and production callback URL for deployment.
Google Cloud Console:
Confirm the existing OAuth 2.0 Web Client ID and Client Secret are correct.
Confirm the Supabase authentication callback URL is configured as an authorized redirect URI.
The authorized redirect URI should follow this format:
https://<PROJECT_REF>.supabase.co/auth/v1/callback
Confirm the required application origins are configured if needed.
Environment Configuration:
Reuse the existing Supabase environment variables.
Do not expose the Google OAuth Client Secret in frontend code.
Do not create duplicate OAuth credentials or unnecessary environment variables.
Output:
Clicking "Sign in with Google" starts the Supabase Google OAuth flow.
Existing Google users can sign in successfully.
New Google users can register automatically.
New users receive the expected auth.users and public.profiles records.
The existing callback route establishes the authenticated session correctly.
Successful authentication redirects to /dashboard.
The Google button displays a loading state and prevents repeated clicks.
OAuth initialization and callback errors are handled safely with user-friendly feedback.
Existing email/password login functionality remains intact.

Restrictions:
Implement Task 5.8 only.
Reuse the existing Google OAuth implementation and callback route from Task 4.10.
Do not create duplicate OAuth routes or Supabase clients.
Do not manually create duplicate user accounts.
Do not implement insecure manual account linking.
Do not modify the existing database schema, RLS policies, or profile creation trigger.
Do not modify email/password authentication unnecessarily.
Do not change Supabase JWT expiry or session configuration unnecessarily.
Do not modify the shared Auth Layout or unrelated components.
Do not implement Task 5.9 or Task 5.10.
Do not implement future tasks.


---

### Task 5.9 — Redirect to /dashboard on successful login

Goal:

Ensure users are redirected to the correct page based on their authentication status. All successful login methods must redirect authenticated users to /dashboard, while already-authenticated users must not be able to access the Login or Register pages.

1. Redirect Authenticated Users from Login and Register Pages

Implement redirect logic for the following routes:

Login Page (/login):

Check whether the user already has a valid authenticated session.

If the user is authenticated, immediately redirect to /dashboard.

If the user is not authenticated, allow access to the Login page.

Do not redirect users who have an expired, invalid, or missing session.

Register Page (/register):

Check whether the user already has a valid authenticated session.

If the user is authenticated, immediately redirect to /dashboard.

If the user is not authenticated, allow access to the Register page.

Important:

Perform authentication checks securely on the server side using the existing Supabase SSR authentication setup.

Reuse the existing Supabase server client and authentication helpers where applicable.

Prefer getUser() for verifying the authenticated user rather than relying only on getSession() for authorization decisions.

Do not create a new Supabase client or duplicate authentication logic.

Use the existing Next.js routing and redirect approach.

2. Redirect After Successful Email and Password Login

Ensure the existing email/password login flow redirects correctly.

Requirements:

After signInAction successfully authenticates the user, redirect to /dashboard.

Ensure the Supabase session and authentication cookies are established before navigation.

Do not redirect if authentication fails.

If authentication fails, keep the user on the Login page and display the existing error message.

Preserve the existing validation, loading state, Remember Me behaviour, and error handling.

Prevent duplicate submissions while the login request is processing.

3. Redirect After Successful Google Login

Ensure the existing Google OAuth flow redirects correctly.

Requirements:

Reuse the existing Google OAuth implementation from Task 5.8.

After successful Google authentication, Supabase must establish the session through the existing /auth/callback route.

The callback must exchange the authorization code for a session using the existing Supabase SSR setup.

Once the session has been successfully established, redirect the user to /dashboard.

Do not redirect to /dashboard before the OAuth callback has successfully established the session.

If Google authentication is cancelled or fails, do not redirect to /dashboard.

Preserve the existing Google login error handling and loading behaviour.

Important: Do not create another OAuth callback route or implement a separate Google authentication flow.

4. Handle Authentication and Redirect Errors

Ensure redirect behaviour does not cause authentication problems.

Requirements:

An unauthenticated user must be able to access /login and /register.

An authenticated user visiting /login or /register must be redirected to /dashboard.

A failed email/password login must remain on /login.

A failed or cancelled Google login must not redirect to /dashboard.

If the user has an invalid or expired session, do not treat them as authenticated.

Avoid redirect loops between /login, /register, /auth/callback, and /dashboard.

Do not expose raw Supabase errors or sensitive authentication information.

5. Preserve Existing Authentication Functionality

Do not change the existing Login or Register UI.

Do not change email/password validation rules.

Do not change Remember Me functionality or session persistence settings.

Do not change Google OAuth provider configuration.

Do not modify the existing Supabase database schema, RLS policies, or profile creation trigger.

Do not affect the email verification, forgot-password, or reset-password flows.

Preserve the existing authentication architecture and reusable components.

6. Testing and Verification

Verify the following scenarios:

A. Unauthenticated User

Open /login without an authenticated session → Login page should appear.

Open /register without an authenticated session → Register page should appear.

B. Authenticated User

Log in successfully using email and password → Redirect to /dashboard.

Open /login after successful login → Redirect to /dashboard.

Open /register after successful login → Redirect to /dashboard.

Refresh /dashboard → The authenticated session should remain available.

Open /login and /register in a new browser tab while authenticated → Both should redirect to /dashboard.

C. Google Login

Log in using an existing Google account → Complete OAuth callback → Redirect to /dashboard.

Register using a new Google account → Complete OAuth callback and profile creation → Redirect to /dashboard.

Cancel Google authentication → Do not redirect to /dashboard.

D. Failed Authentication

Enter an incorrect password → Remain on /login and display the existing error.

Enter an unregistered email → Remain on /login and display the existing error.

Submit an empty Login form → Existing validation errors should appear.

Confirm failed authentication does not create an authenticated session.

E. Session Verification

Remove or expire the authentication session and open /login → Login page should be accessible.

Remove or expire the authentication session and open /register → Register page should be accessible.

Confirm that redirects do not create infinite redirect loops.

7. Implementation Restrictions

Read and understand the existing authentication implementation before making changes.

Reuse the existing Supabase SSR client, authentication helpers, Server Actions, and OAuth callback.

Use server-side authentication verification for protected redirect decisions.

Do not rely only on client-side checks to protect authenticated-only redirects.

Do not introduce unnecessary middleware, proxy files, route groups, or additional authentication utilities if the existing architecture already supports the required behaviour.

Do not modify unrelated authentication functionality.

Do not implement any Task 5.10 or Task 5.11 requirements.

Expected Output

Authenticated users visiting /login are redirected to /dashboard.

Authenticated users visiting /register are redirected to /dashboard.

Successful email/password login redirects to /dashboard.

Successful Google login redirects to /dashboard after the OAuth callback establishes the session.

Failed authentication does not trigger a dashboard redirect.

Existing authentication functionality remains unchanged.

No unnecessary duplicate authentication logic or redirect loops.

Final Requirement: After implementation, provide a summary of the files changed, the redirect logic implemented, and the testing results. Clearly identify any scenarios that still require manual browser testing.

---

### Task 5.10 — Test full login flow

Goal:

Verify that the complete Opero Login Module works correctly from the user interface to Supabase authentication, session creation, and dashboard redirection.

This task is for testing and verification only. Do not implement new functionality or modify existing code.

1. Email and Password Login — Successful Login

Verify that an already-registered and email-verified user can log in successfully.

Test steps:

Open /login.

Enter a registered email address.

Enter the correct password.

Click the Sign In button.

Expected results:

Client-side validation passes.

The Sign In button displays its loading state.

Duplicate submissions are prevented.

Supabase authenticates the user successfully.

An authenticated session is established.

The user is redirected to /dashboard.

The dashboard loads successfully.

Refreshing the dashboard does not unexpectedly log the user out.

2. Incorrect Password

Verify that an existing user's incorrect password is handled correctly.

Test steps:

Open /login.

Enter a registered email address.

Enter an incorrect password.

Click Sign In.

Expected results:

Authentication fails.

The user remains on /login.

Display the existing generic error message:

Invalid email or password. Please try again.

No authenticated session is created.

The error is displayed in the existing error area.

The error clears when the user submits another login attempt.

The loading state ends correctly.

3. Non-existent Email Address

Verify that an email address not registered in Opero cannot log in using email and password.

Test steps:

Open /login.

Enter an email address that does not exist in Supabase Auth.

Enter any valid-format password.

Click Sign In.

Expected results:

Authentication fails.

The user remains on /login.

Display the same generic error message used for an incorrect password:

Invalid email or password. Please try again.

Do not reveal whether the email address is registered.

Do not automatically create a new account.

No authenticated session is created.

4. Unverified Email Account

Verify that an account registered with email and password cannot log in before completing email verification.

Test steps:

Create or use an account that has not completed email verification.

Open /login.

Enter the unverified email address and correct password.

Click Sign In.

Expected results:

Login is rejected according to the existing Supabase email-confirmation configuration.

Display the existing verification message:

Please verify your email before signing in.

The user remains on /login.

No authenticated session is established.

The login page does not redirect to /dashboard.

5. Empty Form Validation

Verify that the Login form prevents submission when required fields are empty or invalid.

Test A — Both fields empty:

Open /login.

Leave both email and password empty.

Click Sign In.

Expected results:

Email error: Email address is required

Password error: Password is required

Both errors appear together.

Both fields display their existing error styles.

The Server Action is not called.

Test B — Invalid email:

Enter an invalid email format.

Enter a password.

Submit the form.

Expected results:

Display: Enter a valid email address

The invalid email field displays its error style.

The Server Action is not called.

Test C — Empty password:

Enter a valid email address.

Leave the password empty.

Submit the form.

Expected results:

Display: Password is required

The Server Action is not called.

Test D — Correcting validation errors:

Correct the invalid fields.

Confirm the corresponding validation errors clear.

Submit again.

Confirm valid input proceeds to authentication.

6. Google Login — Existing Account

Verify that a user who has previously registered with Google can log in again.

Test steps:

Open /login.

Click the Sign in with Google button.

Select an existing Google account already registered with Opero.

Complete Google authentication.

Expected results:

The Google button displays its loading state.

The button is disabled while authentication is processing.

Supabase authenticates the existing Google identity.

The existing account is used rather than creating a duplicate account.

The OAuth callback successfully establishes the session.

The user is redirected to /dashboard.

The existing profile and account information remain intact.

7. Google Login — New Account

Verify that a user who has never registered with Opero can access the application through Google OAuth.

Test steps:

Use a Google account that has never been used to access Opero.

Open /login.

Click the Sign in with Google button.

Select the new Google account.

Complete Google authentication.

Expected results:

Supabase creates a new authentication user.

The existing database trigger creates the corresponding public.profiles record.

The user receives an authenticated session.

The OAuth callback completes successfully.

The user is redirected to /dashboard.

The newly created account can access Opero.

Important: Google OAuth supports both registration and login. Do not expect a new Google user to be rejected simply because they have not previously registered with Opero.

8. Google OAuth Cancellation and Error Handling

Verify that unsuccessful Google authentication does not produce an incorrect successful-login redirect.

Test steps:

Open /login.

Click the Google login button.

Cancel the authentication process or simulate an OAuth failure where practical.

Expected results:

The user is not redirected to /dashboard.

The existing error-handling behaviour is preserved.

The loading state is restored when the OAuth initiation fails.

No incomplete or invalid session is treated as an authenticated session.

9. Remember Me Functionality

Verify that the Remember Me option behaves according to Task 5.5.

Test A — Remember Me unchecked:

Log in with Remember Me unchecked.

Confirm the authentication cookie uses browser-session persistence.

Close the browser session and reopen the application.

Verify that the user is not expected to remain logged in after the session ends.

Test B — Remember Me checked:

Log in with Remember Me checked.

Confirm the authentication cookie uses persistent expiration.

Refresh the page and reopen the application.

Verify that the session remains available according to its configured expiration.

Do not change session settings during this task.

10. Authenticated User Redirects

Verify the redirect behaviour implemented in Task 5.9.

Test steps:

Log in successfully.

Open /login while authenticated.

Open /register while authenticated.

Refresh /dashboard.

Expected results:

Authenticated users visiting /login are redirected to /dashboard.

Authenticated users visiting /register are redirected to /dashboard.

The authenticated session remains available after refreshing /dashboard.

Also verify that:

Unauthenticated users can access /login.

Unauthenticated users can access /register.

Expired or invalid sessions are not treated as authenticated sessions.

11. Login UI and Interaction Checks

Verify that existing Login UI behaviour has not been affected.

Checklist:

Email input accepts valid email addresses.

Password input supports show/hide functionality.

Remember Me checkbox works.

Forgot Password link navigates to /forgot-password.

Continue with Google button starts OAuth.

Sign Up link navigates to /register.

Privacy Policy link opens /privacy-policy.

Terms of Service link opens /terms-of-service.

Loading states appear correctly.

Login buttons prevent repeated submissions.

Error messages are readable and displayed in the correct locations.

Desktop and mobile layouts remain responsive.

Light and dark themes display correctly, if configured.

12. Testing Report

After completing the tests, prepare a testing report with the following information for every test case:

Test case name.

Testing steps.

Expected result.

Actual result.

Status: PASS / FAIL / NOT TESTED.

Notes for any failures.

Clearly identify:

Tests completed successfully.

Tests that failed.

Tests requiring manual Supabase Dashboard configuration.

Tests requiring a real Google account.

Any issues that need to be addressed before proceeding.

Implementation Restrictions

This is a testing-only task.

Do not modify existing source code.

Do not create new components, functions, routes, or Server Actions.

Do not change Supabase configuration, database schema, RLS policies, or authentication settings.

Do not change the existing Login UI or functionality.

Do not automatically fix issues discovered during testing.

Do not implement Task 5.11 or any future tasks.

If a test fails, document the problem, the affected file or functionality where identifiable, and the recommended correction. Wait for approval before making any code changes.

Expected Output

A complete Login Module testing checklist.

Actual test results documented as PASS / FAIL / NOT TESTED.

Identified authentication, validation, session, OAuth, and redirect issues.

A final testing report indicating whether the Login Module is ready to proceed to Task 5.11.

Final Requirement: Do not claim that a test passed unless it was actually executed and verified. Clearly distinguish automated/code inspection results from tests that require manual browser interaction.

---

### Task 5.11 — Refactor login page to reuse shared auth components

Goal:

Refactor the existing Login page to use reusable authentication components extracted during Task 4.12.

The purpose is to reduce duplicated code, improve maintainability, and keep the authentication UI consistent across Login, Register, Forgot Password, and Reset Password pages.

This task must not introduce any visual or functional changes.

1. Review Existing Shared Components

Before making changes:

Read and understand the existing Login page implementation.

Review the shared authentication components inside /features/auth/components/.

Review the existing PasswordInput component.

Review the existing AuthCard component, if available.

Check how these components are currently used in the Register page.

Understand their props, validation handling, and styling before reusing them.

Reuse the existing components instead of creating duplicate versions.

2. Replace the Login Password Input

Replace the existing Login password input implementation with the shared PasswordInput component.

Requirements:

Import PasswordInput from the existing /features/auth/components/ location.

Use the existing component's supported props and interface.

Preserve controlled input behaviour.

Preserve the existing password state and onChange handling.

Preserve show/hide password functionality.

Preserve the existing password validation and error handling.

Preserve the existing error message and input styling.

Ensure the password value is correctly passed to the existing login submission logic.

Do not create another password input component.

3. Reuse AuthCard Where Applicable

Review the existing Login page card/container structure.

If the shared AuthCard component supports the existing Login layout:

Replace the duplicated card structure with AuthCard.

Reuse the existing component's supported props.

Preserve the Login page's existing content structure.

Preserve spacing, padding, alignment, borders, shadows, and responsive behaviour.

If AuthCard cannot represent the existing Login layout without changing its appearance or behaviour, retain the current structure and explain why it is not suitable.

Do not unnecessarily modify the shared AuthCard component.

4. Preserve Existing Login Functionality

All existing Login functionality must continue working exactly as before.

Verify that the refactor does not affect:

Email and Password Login

Email input state and handling.

Password input state and handling.

Client-side validation.

Existing validation messages.

Server Action integration.

Successful login and dashboard redirect.

Incorrect credential error handling.

Unverified email error handling.

Loading state and duplicate-submission prevention.

Remember Me

Checkbox state and behaviour.

Existing session persistence handling.

Checked and unchecked behaviour.

Google Login

Google OAuth button.

OAuth initiation.

Loading state.

Existing callback and dashboard redirect.

Existing error handling.

Other Navigation

Forgot Password link.

Sign Up link.

Privacy Policy link.

Terms of Service link.

5. Preserve Existing UI and Responsiveness

The refactored Login page must look identical to the existing implementation.

Verify:

No changes to the Login page layout.

No changes to typography or font sizes.

No changes to colours or theme styling.

No changes to button sizes or styles.

No changes to input sizes or styles.

No changes to spacing, margins, or padding.

No changes to icons or alignment.

No changes to light and dark theme appearance.

No changes to desktop and mobile responsiveness.

Do not redesign or improve the existing UI during this task.

6. Code Quality and Duplication Review

Remove duplicated password input implementation from the Login page once the shared component is correctly integrated.

Reuse existing shared authentication components wherever appropriate.

Preserve existing TypeScript types.

Avoid using any.

Avoid unnecessary component creation.

Avoid unnecessary changes to unrelated authentication files.

Do not introduce additional dependencies.

7. Testing and Verification

After refactoring, verify the following:

A. PasswordInput

Password input displays correctly.

Show/hide toggle works.

Password value updates correctly.

Existing validation messages appear correctly.

Existing error styling is preserved.

B. AuthCard

Login page card structure remains unchanged.

Content alignment and spacing remain unchanged.

Desktop and mobile layouts remain unchanged.

C. Login Functionality

Successful email/password login works.

Incorrect password displays the existing error.

Empty form validation works.

Remember Me continues working.

Google login still works.

Forgot Password and Sign Up navigation still work.

D. Visual Verification

Compare the Login page before and after refactoring.

Check desktop layout.

Check mobile layout.

Check light theme.

Check dark theme.

Confirm there are no unexpected visual changes.

Implementation Restrictions

Refactor the existing Login page only where necessary.

Reuse components from Task 4.12.

Do not create duplicate shared components.

Do not change the shared component behaviour unless absolutely necessary for correct integration.

Do not modify Supabase authentication logic.

Do not modify Server Actions.

Do not modify database schema, RLS policies, or session configuration.

Do not change Google OAuth implementation.

Do not add new functionality.

Do not redesign the Login page.

Do not implement future tasks.

If a shared component cannot be reused without changing existing functionality or UI, keep the original implementation and explain the limitation instead of forcing the refactor.

Expected Output

Login page reuses the shared PasswordInput component.

Login page reuses AuthCard where applicable.

Duplicated password input code is removed.

Existing Login functionality remains unchanged.

Existing Login UI remains visually unchanged.

No unnecessary files or dependencies are introduced.

Final Requirement: Provide a summary of the files changed, shared components reused, duplicated code removed, and verification results. Clearly identify any manual testing that is still required.

---

## Priority 6 — Forgot Password Module

---

### Task 6.1 — Build Forgot Password UI

Goal:
Build the visual forgot password form. No backend connection yet.

Requirements:
State 1 — Enter Email:
- "Forgot password?" title
- "No worries! Enter your email and we'll send you a reset link." subtitle
- Email Address input
- Send Reset Link button
- "← Back to Login" link → `/login`
- Logo at top via shared Auth Layout

Design:
- Reuse shared Auth Layout
- Subtle background illustration or gradient pattern (must not distract from the form)
- Maintain professional SaaS appearance
- Works in both light and dark mode
- Auth card remains the primary focus

Output:
Forgot Password form renders correctly. No backend connection yet.

---

### Task 6.2 — Create resetPasswordRequest server action

Goal:

Create a secure Next.js Server Action that requests a password reset email through Supabase Auth.

The action must accept an email address, request a password reset link, and return a safe response without revealing whether the submitted email belongs to an existing Opero account.

Requirements:

1. Create the Server Action

Create the file:
src/actions/auth/reset-password-request.ts

Use the existing project folder structure and naming conventions. If the existing authentication Server Actions use a different established path, follow that convention instead of creating a duplicate structure.

Add the "use server" directive.

Export an asynchronous function named resetPasswordRequest.

Accept the submitted email address as its argument.

Define explicit TypeScript types for the function argument and return value.

Do not use any.

2. Reuse the Existing Supabase Server Client

Use the existing Supabase SSR server client from the project's shared Supabase configuration.

Reuse the existing createClient() implementation.

Do not create a new Supabase client or duplicate its configuration.

Do not use the browser Supabase client inside this Server Action.

Do not introduce new environment variables or packages.

3. Normalize the Email Address

Trim leading and trailing whitespace from the submitted email before sending it to Supabase.

Do not change the actual email address or perform unnecessary transformations.

Treat the submitted email as untrusted input.

Handle unexpected input safely without allowing the action to crash.

4. Request the Password Reset Email

Call the existing Supabase server client's password reset method:

supabase.auth.resetPasswordForEmail(email, { redirectTo })

Requirements:

Pass the normalized email address.

Use the existing NEXT_PUBLIC_SITE_URL environment variable to construct the redirect URL.

The redirect destination must be:

http://localhost:3000/reset-password during local development.

The production environment must use the configured production site URL.

Construct the URL safely so that trailing slashes do not create duplicate slashes.

Do not hardcode the localhost URL.

Do not use only /reset-password as the redirect URL.

Ensure the redirect destination is compatible with the allowed redirect URLs configured in Supabase.

5. Handle the Response Securely

The action must follow this response structure:

If Supabase successfully processes the reset request, return:

{ success: true }

Do not check whether the submitted email exists in auth.users or profiles.

Do not perform a database query to identify the account.

Do not return different responses for registered and unregistered email addresses.

Do not include account-existence information in the response.

Security requirement:

The action must not reveal whether an Opero account exists for the submitted email address. The same success response must be used for both registered and unregistered email addresses when the reset request is processed without an error.

6. Handle System Errors

Handle Supabase errors without exposing raw Supabase error messages to the client.

Return a safe, generic error response when a genuine system or configuration error prevents the reset request from being processed:

{ success: false, error: "Unable to process your request right now. Please try again later." }

Handle a missing or invalid site URL configuration safely.

Do not expose API keys, access tokens, internal configuration, database details, or raw provider errors.

Do not allow unexpected exceptions to crash the Server Action.

Use the project's existing safe error-handling and logging conventions where applicable.

Never log the submitted email address, password reset token, or other sensitive authentication information.

Log only safe technical metadata when necessary.

7. TypeScript and Code Quality

Define an explicit return type, such as:

Promise<{ success: true } | { success: false; error: string }>

Keep the implementation focused on requesting a password reset email.

Follow the existing authentication Server Action patterns.

Maintain compatibility with the current Next.js App Router and Supabase SSR architecture.

Avoid unnecessary abstractions, duplicate helpers, or additional dependencies.

Scope Restrictions:

Do not modify the Forgot Password UI created in Task 6.1.

Do not connect the form to this Server Action yet. That is Task 6.3.

Do not implement the Check Inbox state. That is Task 6.4.

Do not implement the Resend Email button or cooldown timer. That is Task 6.5.

Do not add Google OAuth account detection.

Do not modify the profiles table or add provider information. That belongs to Task 6.6.

Do not modify the reset-password page or implement password updating.

Do not modify existing login, registration, or Google OAuth functionality.

Do not change Supabase database schemas, RLS policies, triggers, or authentication settings unless a genuine configuration issue is identified. Report such an issue instead of making unrelated changes.

Verification Requirements:

After implementation:

Confirm that reset-password-request.ts exists in the correct location.

Confirm that resetPasswordRequest is exported and has explicit TypeScript types.

Confirm that it uses the existing Supabase server client.

Confirm that it calls supabase.auth.resetPasswordForEmail().

Confirm that the redirect URL is constructed from NEXT_PUBLIC_SITE_URL and points to /reset-password.

Confirm that no account-existence database query is performed.

Confirm that successful requests return { success: true }.

Confirm that errors return a safe generic response without exposing raw Supabase errors.

Confirm that no existing authentication functionality or unrelated files were changed.

Run the relevant TypeScript checks and ESLint checks if available.

Important: This task is primarily an implementation task. Do not claim that an actual reset email was received unless the request has been tested at runtime.

Expected Output:

A reusable resetPasswordRequest Server Action.

Supabase password reset requests are initiated through the existing SSR client.

The redirect URL points to the Opero reset-password page.

Responses do not reveal whether an email address is registered.

Safe error handling and explicit TypeScript types.

No changes to future Priority 6 tasks.

---

### Task 6.3 — Connect form to server action

Goal:

Connect the existing Forgot Password form to the resetPasswordRequest Server Action created in Task 6.2.

The user must be able to submit an email address, see a loading state, and receive the appropriate success or error feedback.

Requirements:
1. Connect the Existing Form
- Locate the existing Forgot Password page created in Task 6.1.
- Import resetPasswordRequest from the existing Server Action:
  actions/auth/reset-password-request.ts
- Connect the existing form submission handler to this Server Action.
- Pass the entered email address to resetPasswordRequest.
- Use the existing form and input components wherever possible.
- Do not create a second Forgot Password page or duplicate the form.
2. Handle Form Submission
- Prevent the browser's default form submission behaviour.
- Ensure the form cannot be submitted repeatedly while a request is in progress.
- Clear any previous server error before starting a new submission.
- Preserve the existing email validation from Task 6.1, if implemented.
- Do not call the Server Action when the email field is empty or fails the existing validation.
- Do not introduce unnecessary additional validation rules.
3. Implement Loading State

When the user submits a valid email:
- Set the loading state before calling the Server Action.
- Change the button text from Send Reset Link to Sending....
- Disable the button while the request is processing.
- Prevent duplicate submissions.
- Restore the normal button state after the request finishes, including when an unexpected error occurs.
4. Handle Successful Responses

When the Server Action returns { success: true }:
- Store the submitted email address in component state so it can be displayed in the next state.
- Change the Forgot Password card to its Check Inbox state without navigating to another page.
- Use a clear state-management approach that can be extended in Task 6.4.
- For this task, implement only the minimum state transition and placeholder needed to confirm that the success transition works. Task 6.4 will build the complete Check Inbox UI.
5. Handle System Errors

When the Server Action returns { success: false, error }:
- Keep the user on the Forgot Password form.
- Display the returned safe error using the project's existing toast notification system.
- Do not show raw Supabase errors.
- Do not switch to the Check Inbox state.
- Allow the user to try again.
If an unexpected client-side exception occurs, show a safe generic error notification and restore the form's normal state.

6. Preserve Existing UI
- Keep the shared Auth Layout.
- Preserve the existing logo, background, responsive design, and light/dark themes.
- Preserve the Back to Login link.
- Do not redesign the Forgot Password card.
- Do not introduce unnecessary components or dependencies.
Scope Restrictions:
- Do not implement the complete Check Inbox design. That is Task 6.4.
- Do not implement the Resend Email button or cooldown. That is Task 6.5.
- Do not add Google OAuth provider detection or database changes. That is Task 6.6.
- Do not modify the Task 6.2 Server Action unless a genuine implementation defect is discovered. Report the issue before making unrelated changes.
- Do not implement the Reset Password page or password update functionality.
- Do not modify existing login, registration, or Google OAuth functionality.

Verification Requirements:
1. Confirm that the form imports the existing resetPasswordRequest action.
2. Confirm that the submitted email is passed correctly.
3. Confirm that invalid or empty input does not call the Server Action.
4. Confirm that the button displays Sending... during submission.
5. Confirm that the button is disabled during submission.
6. Confirm that duplicate submissions are prevented.
7. Confirm that a successful response triggers the Check Inbox state transition without page navigation.
8. Confirm that a system error displays a toast and keeps the form visible.
9. Confirm that the loading state is restored after success or failure.
10. Run relevant TypeScript and ESLint checks.
Important: Do not claim that an actual email was delivered unless it has been verified separately.

Expected Output:
- Forgot Password form connected to the Task 6.2 Server Action.
- Correct loading and submission behaviour.
- Successful requests trigger the Check Inbox state transition.
- System errors display safe toast notifications.
- Existing UI and authentication functionality remain unchanged.

---

### Task 6.4 — Build Check Inbox state

Goal:

Build the complete Check Inbox state that appears after a successful Forgot Password request.

The Check Inbox content must replace the Enter Email form inside the existing authentication card without navigating to another page.

Requirements:

1. Implement the Check Inbox State

Use the success state and submitted email stored in Task 6.3.

Display the Check Inbox content inside the existing Forgot Password card.

Do not navigate to a new route.

Preserve the shared Auth Layout and surrounding page structure.

Do not reload the page.

2. Check Inbox Design

Display the following elements:

A suitable envelope/mail icon using the project's existing icon library.

Title: Check your inbox!

Description: We sent a password reset link to:

Display the submitted email address in bold.

Supporting text: Link expires in 1 hour.

A Resend Email button for Task 6.5.

A ← Back to Login link pointing to /login.

Use the existing Opero design system, spacing, typography, button styles, and colours.

3. Email Display

Display the exact email address submitted in Task 6.3.

Keep the email visually distinct using bold text.

Handle long email addresses without breaking the card layout.

Do not expose any authentication tokens or sensitive information.

4. Back to Login Navigation

The Back to Login link must navigate to /login.

It must work from the Check Inbox state.

Use the project's existing navigation conventions.

5. Resend Button Placeholder

Display the Resend Email button.

Keep it visually consistent with the authentication design.

Do not implement its functionality or countdown yet. That is Task 6.5.

6. Responsive and Theme Support

Support desktop, tablet, and mobile layouts.

Maintain light and dark mode.

Keep the authentication card as the primary focus.

Ensure the icon, text, email address, and buttons remain properly aligned.

Avoid horizontal overflow.

Scope Restrictions:

Do not modify the Task 6.2 Server Action.

Do not change the Task 6.3 submission logic unless necessary to integrate the Check Inbox state.

Do not implement the Resend Email functionality or cooldown. That is Task 6.5.

Do not add Google OAuth detection or profile database changes. That is Task 6.6.

Do not implement the Reset Password page.

Do not change unrelated authentication pages or shared components.

Verification Requirements:

Submit the Forgot Password form with a valid email.

Confirm that the Check Inbox state replaces the Enter Email form.

Confirm that no page navigation occurs.

Confirm that the correct submitted email appears in bold.

Confirm that the title and supporting text display correctly.

Confirm that the Back to Login link navigates to /login.

Confirm that the Resend Email button is visible.

Verify light mode and dark mode.

Verify mobile and desktop layouts.

Run relevant TypeScript and ESLint checks.

Important: A displayed Check Inbox state only confirms that the request was accepted without a reported error. It does not prove that an email was delivered.

Expected Output:

Complete Check Inbox state.

Smooth in-place transition from the Enter Email state.

Correct email display.

Working Back to Login navigation.

Resend button displayed and ready for Task 6.5.

---

### Task 6.5 — Add Resend Reset Email button

Goal:

Implement the Resend Email functionality in the Check Inbox state.

Users must be able to request another password reset email, with a 60-second cooldown to prevent repeated requests.

Requirements:

1. Connect the Resend Button

Use the existing Resend Email button created in Task 6.4.

Reuse the resetPasswordRequest Server Action from Task 6.2.

Use the submitted email address already stored in the Check Inbox state.

Do not ask the user to enter the email address again.

Do not create another Server Action or Supabase client.

2. Implement the Cooldown

After the user clicks Resend Email, disable the button.

Start a 60-second countdown.

Display the remaining time using:

Resend available in 60s

Update the countdown once per second.

Continue decreasing until it reaches zero.

At zero, restore the button to its active state and display Resend Email.

Prevent duplicate clicks and multiple simultaneous countdowns.

3. Countdown Implementation

Use the project's existing React and Next.js conventions.

Use a suitable React state and effect approach for the countdown.

Clean up any interval or timeout when the component unmounts.

Prevent multiple intervals from running simultaneously.

Ensure the countdown does not continue incorrectly after the Check Inbox component is removed.

4. Call the Server Action

When the user clicks the enabled Resend Email button:

Call resetPasswordRequest with the stored submitted email.

Disable the button immediately.

Start the 60-second cooldown.

Prevent additional requests during the cooldown.

Do not navigate away from the Check Inbox state.

5. Handle Successful Responses

When the Server Action returns { success: true }:

Keep the user on the Check Inbox state.

Show success feedback using the existing toast notification system.

Display the message:

Email sent!

Do not clear the submitted email.

Do not reset the cooldown prematurely.

6. Handle System Errors

When the Server Action returns { success: false, error }:

Show the safe error using the existing toast notification system.

Do not expose raw Supabase errors.

Keep the user on the Check Inbox state.

Restore the button and countdown appropriately so the user can retry without being trapped in a disabled state.

7. Prevent Duplicate Requests

Disable the button immediately when a request starts.

Prevent rapid repeated clicks.

Ensure only one resend request can be active at a time.

Avoid creating multiple countdown timers.

Scope Restrictions:

Do not modify the original Task 6.2 Server Action unless a genuine defect is found.

Do not redesign the Check Inbox state.

Do not change the initial Forgot Password submission logic unnecessarily.

Do not implement Google OAuth provider detection or database changes. That is Task 6.6.

Do not implement the Reset Password page or password update functionality.

Do not change unrelated authentication features.

Verification Requirements:

Submit a Forgot Password request and reach the Check Inbox state.

Confirm that the Resend Email button is enabled initially.

Click Resend Email.

Confirm that the button becomes disabled immediately.

Confirm that the countdown starts at approximately 60 seconds.

Confirm that the countdown decreases once per second.

Confirm that the button becomes active again at zero.

Confirm that another click triggers another Server Action request.

Confirm that successful resend displays Email sent!.

Confirm that system errors display a safe toast.

Confirm that duplicate clicks cannot trigger multiple simultaneous requests.

Confirm that leaving the page does not leave an active timer behind.

Run relevant TypeScript and ESLint checks.

Important: Supabase may enforce its own password recovery rate limits. The UI cooldown must not be treated as a replacement for Supabase's server-side rate limiting.

Expected Output:

Working Resend Email button.

60-second countdown.

Correct disabled and enabled states.

Success and error feedback.

No duplicate requests or unmanaged timers.
---

### Task 6.6 — Handle Google OAuth user edge case

Goal:

Ensure that the Forgot Password flow handles both email/password accounts and Google OAuth accounts safely, without revealing the user's authentication provider or whether an account exists.

Also, store the user's authentication provider information in the profiles table for potential future use, following the existing Opero database architecture.

Requirements:

1. Keep Forgot Password Provider-Agnostic

Do not detect Google OAuth users using their email address in the Forgot Password form.

Do not query the profiles table or auth.users to identify the submitted email's provider.

Do not introduce separate UI flows for Google and email/password accounts.

All submitted email addresses must use the same resetPasswordRequest Server Action.

Do not expose whether the account exists or which authentication provider it uses.

2. Generic Confirmation Message

After a successful Server Action response, display the same generic confirmation message for all submitted email addresses:

If an account exists for this email, you will receive a reset link shortly.

Use this message in the Check Inbox state.

Do not display messages such as "Google account detected" or "This email is not registered".

Do not show different confirmation messages based on the submitted email.

Preserve the submitted email display, but do not reveal account or provider information.

3. Understand Supabase OAuth Password Behaviour

Do not assume that every Google OAuth account is automatically excluded from Supabase password recovery.

Do not add custom logic to block password reset requests for Google accounts.

Do not manually link identities or add passwords to OAuth accounts.

Continue using resetPasswordForEmail() normally.

Allow Supabase Auth to handle the reset request according to the account's available authentication methods and project configuration.

4. Inspect Existing Profile Structure

Before making database changes:

Inspect the existing profiles table definition.

Inspect the existing database migrations and the trigger that creates profile rows after Supabase user registration.

Check how email/password registration and Google OAuth registration currently create profile records.

Reuse the existing database structure and migration conventions.

Do not create duplicate provider fields or modify unrelated profile columns.

5. Store Authentication Provider Information

If the existing schema does not already store this information:

Add a suitable provider field to public.profiles using the project's existing migration approach.

Use a clear name such as auth_provider.

Store the authentication provider associated with the new user:

email for email/password registration.

google for Google OAuth registration.

Obtain provider information from trusted Supabase Auth metadata on the server/database side, not from user-submitted form values.

Update the existing profile-creation trigger/function so newly created profiles receive the correct provider value.

Choose an appropriate default or nullable strategy based on the existing profile data and migration conventions.

Handle existing profile records safely through an appropriate backfill or nullable migration strategy.

Do not overwrite unrelated profile information.

Do not expose provider metadata to unauthenticated clients.

6. Database Security and Compatibility

Preserve existing profile relationships and constraints.

Preserve existing RLS policies.

Do not expose Supabase service-role credentials.

Do not add client-side permission to update another user's provider information.

Do not break the existing registration trigger.

Ensure email/password and Google OAuth registration continue creating profile rows correctly.

Follow the existing migration and database change workflow.

7. Keep the Reset Flow Unchanged

The Forgot Password form must continue calling resetPasswordRequest.

The same generic Check Inbox state must appear after a successful response.

Resend functionality must continue working.

Provider information must not be used to reveal account existence or change the user-facing confirmation message.

Scope Restrictions:

Do not implement a separate Google-specific Forgot Password page.

Do not query user accounts by email from the Forgot Password form.

Do not modify the Google OAuth login flow unnecessarily.

Do not manually link Google and email identities.

Do not modify password recovery tokens, email templates, or password expiry settings without a verified requirement.

Do not implement the Reset Password page or password update functionality.

Do not introduce unrelated database changes.

Verification Requirements:

Confirm that the Forgot Password form does not detect authentication providers.

Confirm that all submitted emails use the same Server Action.

Confirm that the generic confirmation message is displayed.

Confirm that the message does not reveal whether an account exists or which provider it uses.

Inspect the provider field and migration, if added.

Confirm that new email/password registrations store email.

Confirm that new Google OAuth registrations store google.

Confirm that existing profile records remain valid.

Confirm that the existing profile-creation trigger still works.

Review RLS and permissions to ensure provider information is not exposed or improperly editable.

Run relevant TypeScript, ESLint, and database migration checks.

Important: Do not claim that a Google OAuth account cannot receive a reset email unless this behaviour has been verified for the actual Opero Supabase configuration. Do not make assumptions about provider-specific recovery behaviour.

Expected Output:

One provider-independent Forgot Password experience.

A generic confirmation message for every submitted email.

Provider information stored safely in profiles for future use, if not already available.

Existing email/password and Google OAuth registration remain functional.

No account-existence or provider information leakage.
---

### Task 6.7 — Test forgot password flow

Goal:

Verify that the complete Opero Forgot Password and Check Inbox flow works correctly, including Server Action integration, email delivery, resend functionality, generic confirmation messages, and navigation.

This is a testing and verification task. Do not introduce new features or make automatic code changes.

Requirements:

1. Test Forgot Password Page

Open /forgot-password.

Confirm that the Forgot Password form displays correctly.

Confirm that the email input accepts user input.

Confirm that the Send Reset Link button is visible.

Confirm that the Back to Login link navigates to /login.

Verify desktop and mobile layouts.

Verify light and dark modes.

2. Test Form Validation

Test the following cases:

Submit with an empty email address.

Submit with an invalid email format.

Enter a valid email address.

Confirm that invalid submissions do not call the Server Action.

Confirm that validation messages appear correctly.

Confirm that correcting the email removes the relevant validation error.

3. Test Loading State

Submit a valid email address.

Confirm that the button changes from Send Reset Link to Sending....

Confirm that the button is disabled while the request is processing.

Confirm that repeated clicks cannot trigger duplicate submissions.

Confirm that the normal button state is restored after the request completes.

4. Test Successful Request and Check Inbox State

Using an existing email/password Opero account:

Submit the account's registered email address.

Confirm that the Server Action returns success.

Confirm that the Check Inbox state replaces the original form without page navigation.

Confirm that the submitted email appears correctly.

Confirm that the generic confirmation message is displayed:

If an account exists for this email, you will receive a reset link shortly.

Confirm that the Back to Login link works.

5. Test Email Delivery

Check the registered email address's inbox.

Check the spam/junk folder if the message is not visible.

Confirm that a password reset email arrives.

Confirm that the email contains a working reset link.

Confirm that the link points to the configured Opero /reset-password destination.

Confirm that the link contains the recovery information required by the configured Supabase PKCE flow.

Confirm that the link has not expired when tested.

Do not expose or share recovery tokens, verification codes, or complete private reset URLs in the test report.

6. Test an Unregistered Email

Submit an email address that does not belong to an Opero account.

Confirm that the user receives the same generic Check Inbox state.

Confirm that no account-existence information is displayed.

Confirm that Supabase does not send a reset email for an unknown account.

Confirm that no new Opero account is created.

7. Test Resend Email Functionality

Reach the Check Inbox state.

Confirm that the Resend Email button is enabled.

Click the button.

Confirm that the button becomes disabled immediately.

Confirm that the 60-second countdown starts.

Verify that the displayed countdown decreases once per second.

Confirm that the button becomes active again when the countdown reaches zero.

Click again and confirm that another request is initiated.

Confirm that successful resend displays Email sent!.

Confirm that system errors display safe feedback.

Confirm that multiple requests cannot be triggered simultaneously.

8. Test Google OAuth Account Behaviour

Use an existing Google OAuth account associated with Opero.

Submit its email address through the same Forgot Password form.

Confirm that the same generic Check Inbox state appears.

Confirm that the UI does not identify the Google provider.

Confirm that no account-existence information is revealed.

Observe the actual Supabase email behaviour without assuming that every Google account is excluded from password recovery.

Do not manually link identities or modify the account during this test.

9. Test Back to Login Navigation

Test the Back to Login link from:

The Enter Email state.

The Check Inbox state.

Confirm that both navigate to /login correctly.

10. Test Error Handling

Test a genuine system or network failure where practical.

Confirm that a safe error notification appears.

Confirm that the user remains on the appropriate page.

Confirm that loading states are restored.

Confirm that raw Supabase errors and sensitive information are not displayed.

Confirm that the user can retry after an error.

11. Test Provider Information (If Implemented in Task 6.6)

Confirm that new email/password registrations store email.

Confirm that new Google OAuth registrations store google.

Confirm that existing profile records remain valid.

Confirm that the existing profile-creation trigger works.

Confirm that provider information is not exposed to unauthenticated users or improperly editable by clients.

12. Regression Testing

Confirm that existing authentication functionality still works:

Email/password login.

Google OAuth login.

Registration.

Email verification.

Login and registration authenticated-user redirects.

Existing shared authentication components.

Forgot Password and Check Inbox responsive layouts.

Testing Report Format:

Record every test using one of the following statuses:

PASS — Actually tested and working.

FAIL — Tested and not working.

NOT TESTED — Not executed yet.

BLOCKED — Cannot test because of an external configuration or account limitation.

For every failed or blocked test, include:

Test case number.

Expected behaviour.

Actual behaviour.

Error message, if any.

Likely cause, if identifiable.

Whether the issue appears to be code-related or configuration-related.

Include a final summary containing:

Total tests.

Passed tests.

Failed tests.

Not-tested cases.

Blocked cases.

Remaining issues.

Scope Restrictions:

This is a verification-only task.

Do not modify source code automatically.

Do not fix issues without reporting them first and receiving approval.

Do not modify Supabase settings or database configuration.

Do not change existing authentication functionality.

Do not implement the Reset Password page or password update flow. That belongs to the next priority.

Do not begin unrelated tasks.

Expected Output:

A complete Forgot Password testing report.

Actual browser and email test results clearly separated from code-inspection findings.

All failures and blockers documented.

Confirmation of which test cases have genuinely passed.

No unapproved source-code or Supabase configuration changes.

---

## Priority 7 — Reset Password Module

---

### Task 7.1 — Build Reset Password UI

Goal:
Build the visual reset password form. No backend connection yet.

Requirements:
Fields:
- New Password input with eye toggle + strength bar (reuse PasswordStrengthBar)
- Confirm New Password input with eye toggle + match indicator
- Reset Password button

Additional:
- "Create new password" title
- Logo at top via shared Auth Layout

Design:
- Reuse PasswordInput and PasswordStrengthBar from `/features/auth/components`

Design:
- Reuse shared Auth Layout
- Include subtle background illustration or gradient pattern
- Illustration must not distract from the form
- Maintain professional SaaS appearance
- Works in both light and dark mode
- Auth card remains the primary focus

Output:
Reset Password form renders correctly. All elements visible. No backend connection yet.

---

### Task 7.2 — Add client-side validation

Goal:
Validate reset password fields before submission.

Requirements:
- New password: not empty, must be strong (8+ chars, uppercase, number, special char)
- Confirm password: must match new password
- Show inline errors on invalid submit
- Real-time match indicator same as Task 4.3

Output:
Form validates correctly. Invalid submissions blocked with clear messages.

---

### Task 7.3 — Create updatePassword server action

Goal:
Create the server action that updates the user's password in Supabase.

Requirements:
- Create `/actions/auth/update-password.ts`
- Accept: new password
- Call `supabase.auth.updateUser({ password: newPassword })`
- Return `{ success: true }` on success
- Return `{ success: false, error: string }` on failure
- Handle expired token error
- Use explicit TypeScript types

Output:
updatePassword server action exists and updates password correctly

---

### Task 7.4 — Connect form to server action

Goal:
Wire the reset password form to the updatePassword server action.

Requirements:
- Call server action on form submit (after validation passes)
- Loading state: button text changes to "Resetting..." and is disabled
- On success: show success message (Task 7.5)
- On token expired error: show expired state (Task 7.6)
- On invalid token: show invalid state (Task 7.7)

Output:
Form submits. Loading state works. Correct state shown based on result.

---

### Task 7.5 — Show success message and auto redirect

Goal:
After successful password reset, confirm to the user and redirect to login.

Requirements:
- Show success message: "✓ Password updated! Please login with your new password"
- Green styling for success message
- After 2 seconds: automatically redirect to `/login`
- No manual button needed

Output:
Success message shows. Auto redirect to `/login` happens after 2 seconds.

---

### Task 7.6 — Build expired token state UI

Goal:
Handle the case where the reset link has expired.

Requirements:
- Show: warning icon
- Show: "This link has expired"
- Show: "Reset links are valid for 1 hour."
- Show: "Request New Reset Link" button → navigates to `/forgot-password`

Output:
Expired token state renders correctly with correct navigation

---

### Task 7.7 — Build invalid token state UI

Goal:
Handle the case where the reset link is broken or invalid.

Requirements:
- Show: warning icon
- Show: "This link is broken or invalid"
- Show: "Go to Login" button → navigates to `/login`

Output:
Invalid token state renders correctly with correct navigation

---

### Task 7.8 — Test reset password flow

Goal:
Confirm the complete reset password flow works end to end.

Test cases:
- Valid reset link → form loads → submit new password → success message → redirect to login
- Login with new password → works correctly
- Expired reset link → expired state shown → Request New Link navigates to /forgot-password
- Invalid reset link → invalid state shown → Go to Login navigates to /login

Output:
All reset password test cases pass

---

## Priority 8 — Verify Email Module

---

### Task 8.1 — CONFIRM FIRST: Test Supabase email verification redirect behaviour

Goal:
Determine the exact behaviour of Supabase email verification before building this module.

⚠️ Do NOT start Tasks 8.2–8.8 until this task is complete.

Requirements:
- Register a test user
- Click the verification link in the email
- Observe where Supabase redirects after verification
- Document the result:
  - Option A: Supabase redirects directly to `/login` → Phase 8 reduces to 1–2 tasks only
  - Option B: Supabase lands on `/verify-email` with token in URL → full Phase 8 is needed

Decision:
- If Option A → build only a simple success confirmation page at `/verify-email`
- If Option B → build all states in Tasks 8.2–8.8

Output:
Redirect behaviour confirmed. Scope of Phase 8 is determined.

---

### Task 8.2 — Build Verify Email page shell

Goal:
Create the verify email page that reads the token from the URL.

Requirements:
- Page lives at `/app/(auth)/verify-email/page.tsx`
- Read verification parameters supplied by Supabase (exact format confirmed in Task 8.1)
- Pass verification parameters to Supabase for validation
- Render correct state based on validation result
- Logo at top via shared Auth Layout

Design:
- Reuse shared Auth Layout
- Subtle background illustration or gradient pattern (must not distract from the content)
- Maintain professional SaaS appearance
- Works in both light and dark mode
- Auth card remains the primary focus

Output:
Verify Email page exists, reads token from URL, and prepares to render states

---

### Task 8.3 — Build Success state UI

Goal:
Show confirmation when email verification succeeds.

Requirements:
- Checkmark icon (green)
- "Email verified!" title
- "Your account is ready." subtitle
- "Go to Login" button → `/login`

Output:
Success state renders correctly

---

### Task 8.4 — Build Already Used state UI

Goal:
Handle the case where the verification link has already been used.

Requirements:
- Warning icon
- "This link has already been used" title
- "You've already verified your email." message
- "Go to Login" button → `/login`

Output:
Already Used state renders correctly

---

### Task 8.5 — Build Expired state UI

Goal:
Handle the case where the verification link has expired (24 hours passed).

Requirements:
- Warning icon
- "This link has expired" title
- "Verification links are valid for 24 hours." message
- "Request New Link" button → `/register`

Output:
Expired state renders correctly

---

### Task 8.6 — Build Invalid state UI

Goal:
Handle the case where the verification link is broken or tampered with.

Requirements:
- Warning icon
- "Invalid verification link" title
- "This link is broken or invalid. Please try registering again." message
- "Go to Register" button → `/register`

Output:
Invalid state renders correctly

---

### Task 8.7 — Wire token validation to Supabase

Goal:
Connect token validation to Supabase and map the result to the correct UI state.

Requirements:
- On page load: extract verification parameters supplied by Supabase (format confirmed in Task 8.1)
- Call Supabase to validate token
- Map result to: success / already used / expired / invalid state
- Handle all four outcomes correctly

Output:
Correct UI state is shown based on real Supabase token validation result

---

### Task 8.8 — Test all token states

Goal:
Confirm all four verification token states work correctly.

Test cases:
- Valid token → success state → Go to Login works
- Already used token (click link second time) → already used state
- Expired token (wait 24 hours or modify expiry in Supabase settings for testing) → expired state
- Invalid/tampered token → invalid state

Output:
All four token states confirmed working

---

## Priority 9 — Placeholder Pages

---

### Task 9.1 — Build Privacy Policy static page

Goal:
Create a simple Privacy Policy page linked from auth forms.

Requirements:
- Route: `/privacy-policy`
- Title: "Privacy Policy"
- Placeholder content: "This privacy policy will be updated soon."
- Clean layout consistent with Opero design
- No auth layout — standalone page
- Logo at top linking back to `/`

Design:
- Responsive layout
- Centered content container
- Comfortable reading width (max-width)
- Supports light and dark mode
- Uses Opero typography styles

Output:
`/privacy-policy` page loads correctly and is linkable from auth pages

---

### Task 9.2 — Build Terms of Service static page

Goal:
Create a simple Terms of Service page linked from auth forms.

Requirements:
- Route: `/terms-of-service`
- Title: "Terms of Service"
- Placeholder content: "Terms of service will be updated soon."
- Clean layout consistent with Opero design
- No auth layout — standalone page
- Logo at top linking back to `/`

Design:
- Responsive layout
- Centered content container
- Comfortable reading width (max-width)
- Supports light and dark mode
- Uses Opero typography styles

Output:
`/terms-of-service` page loads correctly and is linkable from auth pages

---

## Priority 10 — Session & Security

---

### Task 10.1 — Harden middleware.ts

Goal:
Add full session checking and route enforcement to middleware.ts.

Requirements:
- Read session from Supabase cookie using `createServerClient` from `@supabase/ssr`
- Check session on every request to protected routes
- Pass session result to route protection logic
- Refresh session token if needed (Supabase SSR handles this automatically)
- Replace the skeleton from Task 3.6 with real logic

Output:
middleware.ts reads and validates session on every request to protected routes

---

### Task 10.2 — Redirect unauthenticated users to /login

Goal:
Protect all dashboard routes so unauthenticated users cannot access them.

Requirements:
- If no valid session → redirect to `/login`
- Protected routes: everything under `/(dashboard)/`
- Redirect happens in middleware before the page renders
- No flash of protected content

Output:
Unauthenticated users are redirected to `/login` when accessing protected routes

---

### Task 10.3 — Redirect authenticated users away from /login and /register

Goal:
Prevent logged-in users from accessing auth pages.

Requirements:
- If valid session exists and user visits `/login` → redirect to `/dashboard`
- If valid session exists and user visits `/register` → redirect to `/dashboard`
- Same for `/forgot-password` if session exists
- Do NOT redirect authenticated users away from /reset-password — reset flow may require Supabase temporary tokens and aggressive middleware can break it
- Authenticated users visiting /verify-email may be redirected to /dashboard if verification is already complete (confirm behaviour during Task 8.1)

Output:
Logged-in users cannot access auth pages — they are redirected to `/dashboard`

---

### Task 10.4 — Implement session refresh

Goal:
Ensure sessions are kept alive automatically by Supabase SSR.

Requirements:
- Supabase SSR auto-refreshes the session token via middleware
- Confirm `updateSession` is called in middleware to keep session fresh
- Confirm session cookie is updated on each request when needed

Output:
Sessions refresh automatically. Users are not unexpectedly logged out during active use.

---

### Task 10.5 — Implement Logout

Goal:
Allow users to log out and have their session fully cleared.

Requirements:
- Create `/actions/auth/sign-out.ts` server action
- Call `supabase.auth.signOut()`
- Clear session cookie
- Redirect to `/login` after logout
- Wire the Logout button on the dashboard placeholder to the signOut server action
- After logout, user must not be able to access /dashboard without signing in again

Output:
Logout clears session, deletes cookie, and redirects to `/login`

---

### Task 10.6 — Verify httpOnly cookie and JWT security

Goal:
Confirm the session is stored securely and JWT is not exposed to client JavaScript.

Requirements:
- After login, open browser DevTools → Application → Cookies
- Confirm Supabase session cookie is httpOnly
- Check localStorage: confirm no JWT token is stored there
- Check sessionStorage: confirm no JWT token is stored there
- Confirm cookie has Secure flag in production (Vercel)

Output:
JWT confirmed stored only in httpOnly cookie. Not accessible via client JavaScript.

---

### Task 10.7 — Test middleware behaviour

Goal:
Confirm all middleware route protection scenarios work correctly.

Test cases:
- Visit `/dashboard` without session → redirects to `/login`
- Visit `/login` while logged in → redirects to `/dashboard`
- Visit `/register` while logged in → redirects to `/dashboard`
- Session expires → next visit to protected route redirects to `/login`
- Logout → session cleared → `/dashboard` no longer accessible

Output:
All middleware test cases pass. Route protection is working correctly.

---

## Priority 11 — Testing

---

### Task 11.1 — Full Register flow test

Goal:
Test the complete registration flow from start to finish.

Test cases:
- Fill form with valid data → submit → Check Inbox state appears
- Verification email arrives
- Click verification link → account verified
- Login with new credentials → dashboard
- Try to register with same email → correct error shown
- Submit empty form → all validation errors appear
- Submit with weak password → strength bar shows weak, error on submit
- Terms checkbox unchecked → Create Account button is disabled and cannot be submitted

Output:
All registration scenarios confirmed working

---

### Task 11.2 — Email verification test

Goal:
Test all verification token states.

Note: This task only applies if Priority 8 requires custom verification handling.
If Supabase redirects directly to /login after verification, this task can be simplified or skipped.

Test cases:
- Click valid link → success state → Go to Login works
- Click same link again → already used state
- Wait for expiry (or adjust Supabase settings) → expired state → Request New Link works
- Modify token URL manually → invalid state → Go to Register works

Output:
All four verification token states confirmed working

---

### Task 11.3 — Full Login test

Goal:
Test the complete login flow including all error paths.

Test cases:
- Login with correct credentials → dashboard
- Login with wrong password → "Invalid email or password"
- Login with unverified account → "Please verify your email"
- Login with non-existent email → "Invalid email or password. Please try again." (same message as wrong password — never reveal which failed)
- Remember Me unchecked → session expires in 24 hours
- Remember Me checked → session persists 7 days

Output:
All login scenarios confirmed working

---

### Task 11.4 — Google OAuth test

Goal:
Test Google authentication for both new and existing users.

Test cases:
- Register new account via Google → account created → dashboard
- Login existing Google account → dashboard
- Check profiles table: Google user row created with avatar_url
- Confirm no password stored for Google user
- Logout Google user → login again with same Google account works correctly

Output:
Google OAuth confirmed working for registration and login

---

### Task 11.5 — Forgot Password test

Goal:
Test the complete forgot password flow.

Test cases:
- Submit valid email → card swaps → email arrives in inbox
- Email contains working reset link
- Resend button works → 60 second cooldown → email arrives
- Google OAuth email → shows "uses Google Sign-In" message
- Back to Login link works from both card states

Output:
All forgot password scenarios confirmed working

---

### Task 11.6 — Reset Password test

Goal:
Test the complete reset password flow.

Test cases:
- Valid link → form loads → submit new password → success → redirect to /login
- Login with new password → works
- Try old password → fails
- Expired link → expired state → Request New Link → /forgot-password
- Invalid link → invalid state → Go to Login → /login
- Attempt to reset to a weak password → strength validation blocks submission

Output:
All reset password scenarios confirmed working

---

### Task 11.7 — Session expiry test

Goal:
Test session duration behaviour based on Remember Me setting.

Test cases:
- Manually invalidate session cookie in browser DevTools → visit /dashboard → redirects to /login
- Login with Remember Me → session persists longer
- Expired session → visit protected route → redirects to /login cleanly
- No error messages shown on expired session redirect — just login page

Output:
Session expiry behaviour confirmed working for both Remember Me states

---

### Task 11.8 — Logout test

Goal:
Test the complete logout flow.

Test cases:
- Click Logout → session cleared → redirected to /login
- After logout: visit /dashboard → redirected to /login
- After logout: check cookies → session cookie cleared
- After logout: check localStorage → no JWT present
- Login again after logout → works correctly
- After logout, refresh browser and attempt to access /dashboard → still redirected to /login

Output:
Logout confirmed working. Session fully cleared. Protected routes blocked after logout.