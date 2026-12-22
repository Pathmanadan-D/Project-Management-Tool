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

### **Module Overview**

**Goal:**

Implement a complete, secure, and user-friendly password reset flow that allows eligible Opero users to create a new password after opening a valid password recovery link sent through Supabase Auth.

This module continues the Forgot Password functionality implemented in Priority 6\.

### **Existing Dependencies**

Reuse the existing:

* Next.js App Router architecture.  
* TypeScript configuration.  
* Supabase server and browser clients.  
* Supabase Auth password recovery functionality.  
* Existing PKCE authentication flow.  
* Existing authentication callback route.  
* Shared Auth Layout.  
* PasswordInput component.  
* PasswordStrengthBar component.  
* Registration password validation patterns.  
* Authentication error handling patterns.  
* Toast notification system.  
* Global light and dark theme configuration.  
* Opero design tokens and typography.

### **Expected User Flow**

1. User opens the Forgot Password page.  
2. User submits a registered email address.  
3. Supabase sends a password recovery email.  
4. User opens the recovery link.  
5. The application processes and validates the recovery information.  
6. A valid recovery context allows the Reset Password form to be displayed.  
7. User enters and confirms a new password.  
8. Client-side validation passes.  
9. Server-side validation and recovery authorization pass.  
10. Supabase updates the user's password.  
11. The application clears the recovery authorization and ends the current recovery session.  
12. A success message is displayed.  
13. After two seconds, the user is redirected to `/login`.  
14. User logs in using the new password.

If the recovery link is expired, invalid, already used, or cannot establish an authorized recovery context, the application must prevent password updates and display the appropriate recovery error state.

### **General Implementation Rules**

* Read `context.md`, `rules.md`, `current-task.md`, and the relevant existing implementation before starting.  
* Follow the existing Opero architecture and coding conventions.  
* Implement only the currently assigned task.  
* Do not automatically implement subsequent tasks.  
* Reuse existing components and utilities wherever practical.  
* Do not create duplicate authentication clients or unnecessary abstractions.  
* Preserve existing Registration, Login, Forgot Password, and Google OAuth functionality.  
* Maintain compatibility with existing light and dark themes.  
* Do not modify the database schema or `profiles` table.  
* Do not modify Supabase configuration without explicit approval.  
* If manual Supabase configuration is required, report the exact requirement and reason before proceeding.  
* Do not expose passwords, recovery tokens, authorization codes, access tokens, refresh tokens, or sensitive authentication information.  
* Never store passwords in localStorage, sessionStorage, cookies, URLs, or application logs.  
* Do not use the Supabase service role key for user password recovery.  
* Do not bypass recovery authorization for testing convenience.  
* Report existing unrelated errors without automatically fixing them.   
* Clearly report completed work, changed files, testing results, and remaining limitations.


---

### Task 7.1 — Build Reset Password UI

**Goal:**

Build the visual Reset Password form using existing Opero authentication components and design patterns.

This task is UI-only. Do not connect the form to Supabase or implement recovery-token processing.

**Route:**

* `/reset-password`

**Requirements:**

#### **1\. Page Structure**

* Replace the existing Reset Password placeholder with the actual Reset Password interface.  
* Reuse the existing shared Auth Layout.  
* Display the Opero logo through the shared layout.  
* Display the page title:  
  "Create new password"  
* Display a supporting subtitle:  
  "Enter a strong new password to secure your account."  
* Keep the authentication card as the primary visual focus.  
* Do not introduce a separate navigation bar or duplicate theme toggle.

#### **2\. New Password Field**

* Display the label "New Password".  
* Display an appropriate password placeholder.  
* Reuse the existing PasswordInput component from `/features/auth/components`.  
* Hide the password by default.  
* Provide an eye icon to toggle password visibility.  
* Ensure toggling visibility does not clear or modify the entered password.  
* Reuse the existing PasswordStrengthBar component.  
* Display password strength dynamically as the user types.  
* Maintain consistency with the Registration form's strength indicator.

#### **3\. Confirm New Password Field**

* Display the label "Confirm New Password".  
* Reuse the existing PasswordInput component.  
* Hide the password by default.  
* Provide an independent password visibility toggle.  
* Reserve space for the password match indicator.  
* Reuse the existing Registration match-indicator pattern where practical.  
* Full match validation will be implemented in Task 7.2.

#### **4\. Reset Password Button**

* Display a primary button with the text "Reset Password".  
* Use the existing Opero primary button styling.  
* Maintain consistent button height, spacing, border radius, and typography.  
* Prevent the UI-only form from performing a real password update.  
* Do not display fake success messages.

#### **5\. Design and Responsiveness**

* Use existing Opero design tokens.  
* Use the existing global font configuration.  
* Maintain consistent spacing with Login, Registration, and Forgot Password pages.  
* Reuse the shared authentication background illustration or gradient pattern.  
* Ensure the background does not distract from the form.  
* Support both desktop and mobile screen sizes.  
* Prevent horizontal overflow on small screens.  
* Ensure the form remains usable when validation messages are added later.  
* Support light and dark modes.  
* Ensure password strength indicators remain readable in both themes.

#### **6\. Accessibility**

* Associate input labels with their corresponding fields.  
* Provide accessible names for password visibility buttons.  
* Ensure visibility buttons use `type="button"` to avoid accidental form submission.  
* Support keyboard navigation.  
* Preserve visible keyboard focus states.  
* Use appropriate password autocomplete attributes, including `new-password`.  
* Do not communicate password strength using color alone.

**Testing Requirements:**

* Open `/reset-password`.  
* Confirm the page renders without errors.  
* Confirm all required fields and buttons are visible.  
* Confirm both password visibility toggles work independently.  
* Confirm the password strength indicator updates.  
* Confirm the shared Auth Layout is reused.  
* Confirm desktop and mobile layouts work.  
* Confirm light and dark themes work.  
* Confirm no real password update request is initiated.

**Scope Restrictions:**

* Do not implement client-side submission validation.  
* Do not create the updatePassword Server Action.  
* Do not process recovery tokens or authorization codes.  
* Do not implement success, expired-link, or invalid-link states.  
* Do not modify Supabase.  
* Do not begin Task 7.2.

**Expected Output:**

* Reset Password form renders correctly.  
* Existing reusable password components are integrated.  
* Password visibility toggles and strength indicator work.  
* Responsive layouts and themes work correctly.  
* No backend password update functionality is connected.


---

### Task 7.2 — Add client-side validation

**Goal:**

Implement complete client-side validation for the Reset Password form before connecting it to the backend.

Ensure password validation remains consistent with the Registration module.

**Requirements:**

#### **1\. New Password Validation**

The new password must:

* Not be empty.  
* Contain at least eight characters.  
* Contain at least one uppercase letter.  
* Contain at least one number.  
* Contain at least one special character.  
* Satisfy the required Opero password strength policy.

Inspect the existing Registration password validation implementation before adding new validation logic.

Reuse existing password validation utilities where practical.

If the existing strength indicator and actual password validation rules are inconsistent, report the inconsistency rather than silently changing the global password policy.

Do not trim or otherwise silently modify the password.

#### **2\. New Password Error Messages**

Display appropriate inline validation messages.

Examples:

* Empty password:  
  "New password is required."  
* Password shorter than eight characters:  
  "Password must contain at least 8 characters."  
* Password missing required complexity:  
  "Password must include an uppercase letter, a number, and a special character."

Use the existing authentication form's error styling.

* Display the message below the relevant input.  
* Apply the existing error-border styling.  
* Ensure messages remain readable in both themes.  
* Avoid displaying unnecessary system-error toasts for ordinary field validation failures.

#### **3\. Confirm New Password Validation**

* Confirm New Password must not be empty.  
* Confirm New Password must exactly match New Password.  
* Comparison must be case-sensitive.  
* Do not trim either password before comparing.

Display appropriate inline messages:

* Empty confirmation:  
  "Please confirm your new password."  
* Mismatched passwords:  
  "Passwords do not match."

#### **4\. Real-Time Match Indicator**

Reuse the match-indicator behaviour implemented in Task 4.3.

* Do not display a mismatch indicator before the user begins entering the confirmation password.  
* Display a positive match indicator when both passwords match.  
* Display a mismatch indicator when both passwords do not match.  
* Update the indicator when either password changes.  
* If the new password changes after confirmation, re-evaluate the match immediately.  
* Matching passwords must not override the new password's strength requirements.

#### **5\. Form Submission Validation**

When the user clicks Reset Password:

* Validate both fields.  
* Display all relevant validation errors.  
* Prevent submission if either field is invalid.  
* Keep the user on the same form.  
* Preserve entered values so the user can correct mistakes.  
* Keep the Reset Password button enabled while idle so users can trigger validation.  
* Do not require users to guess why a disabled button cannot be clicked.

#### **6\. Validation Error Clearing**

* Re-evaluate relevant validation errors when the user corrects an input.  
* Clear an error when its validation requirement is satisfied.  
* Remove the error border when the field becomes valid.  
* Do not clear unrelated validation errors incorrectly.  
* Avoid displaying unnecessary validation errors before the user interacts with the form.

#### **7\. Password Strength Consistency**

* PasswordStrengthBar must update as the user types.  
* A visually strong password must still satisfy all required validation rules.  
* Do not use the strength indicator as the only validation mechanism.  
* Ensure the actual validation policy is consistent with Registration.

**Testing Requirements:**

Test the following cases:

1. Both fields empty.  
2. New Password empty.  
3. Confirm New Password empty.  
4. Password shorter than eight characters.  
5. Password missing an uppercase letter.  
6. Password missing a number.  
7. Password missing a special character.  
8. Weak password with matching confirmation.  
9. Strong password with mismatched confirmation.  
10. Strong password with matching confirmation.  
11. Correcting an invalid password clears the relevant error.  
12. Changing New Password after confirmation updates the match indicator.  
13. Pressing Enter triggers the same validation as clicking Reset Password.  
14. Invalid submissions are blocked.  
15. Valid submissions pass client-side validation.

**Scope Restrictions:**

* Do not connect to Supabase.  
* Do not implement the updatePassword Server Action.  
* Do not display fake password-update success messages.  
* Do not implement recovery-token validation.  
* Do not modify existing Registration validation behaviour.  
* Do not begin Task 7.3.

**Expected Output:**

* Reset Password fields validate correctly.  
* Weak, empty, and mismatched passwords are blocked.  
* Inline error messages and error borders work.  
* Real-time password match indicator works.  
* Valid passwords pass client-side validation.  
* No backend password update is performed.

---

### Task 7.3 — Create updatePassword server action

**Goal:**

Create a secure, typed Server Action that updates the password of an appropriately authorized password recovery user through Supabase Auth.

This task implements backend password-update logic. Do not connect the Reset Password form yet.

**File:**

* `/actions/auth/update-password.ts`

Follow the existing project structure and import conventions.

**Requirements:**

#### **1\. Inspect Existing Recovery Architecture**

Before implementation, inspect:

* Existing Supabase server client.  
* Existing Supabase browser client.  
* Existing `resetPasswordRequest` Server Action.  
* Existing `/auth/callback` route.  
* Existing `/reset-password` route.  
* Existing session and authentication helpers.  
* Existing Supabase PKCE configuration and code-exchange implementation, where available.  
* Existing password validation utilities.

Determine how a password recovery link establishes a session in the current application.

Do not assume that reaching `/reset-password` proves that the recovery link is valid.

Do not assume that an existing authenticated session is necessarily a password recovery session.

If the current recovery architecture cannot securely establish a recovery-specific authorization context, report the limitation and propose the required integration before enabling password updates.

#### **2\. Server Action Structure**

* Use `"use server"`.  
* Export an asynchronous function named `updatePassword`.  
* Accept the new password as a string.  
* Use explicit TypeScript input and return types.  
* Follow existing authentication Server Action conventions.  
* Reuse the existing Supabase server client.

Recommended result structure:

* Success:  
  `{ success: true }`  
* Failure:  
  `{ success: false, error: string, code: UpdatePasswordErrorCode }`

Use a typed error-code union or equivalent discriminated result structure.

Support meaningful application-level error categories, such as:

* `VALIDATION_ERROR`  
* `RECOVERY_REQUIRED`  
* `RECOVERY_EXPIRED`  
* `RECOVERY_INVALID`  
* `PASSWORD_REJECTED`  
* `RATE_LIMITED`  
* `SESSION_ERROR`  
* `SYSTEM_ERROR`

Do not expose raw Supabase errors directly to the client.

#### **3\. Server-Side Password Validation**

Validate the password independently of client-side validation.

The password must:

* Be a string.  
* Not be empty.  
* Contain at least eight characters.  
* Contain at least one uppercase letter.  
* Contain at least one number.  
* Contain at least one special character.  
* Satisfy the existing Opero password policy.

Reuse a shared validation utility where practical.

Do not trust the client-side strength indicator.

Do not trim, log, or silently modify the submitted password.

If validation fails:

* Return a safe validation error.  
* Do not call `supabase.auth.updateUser()`.

#### **4\. Recovery Authorization**

Before updating the password:

* Verify the current authenticated user using the existing server-side Supabase authentication mechanism.  
* Verify that the request belongs to an authorized password recovery flow.  
* Ensure the recovery authorization belongs to the same authenticated user and session.  
* Ensure recovery authorization has not expired or been consumed.  
* Reject requests without a valid recovery context.  
* Reject ordinary authenticated sessions that do not have recovery authorization.  
* Reject attempts to invoke the Server Action directly without recovery authorization.

Recovery authorization must be established from a trustworthy, server-validated recovery flow.

Do not trust:

* A client-provided boolean.  
* A query parameter such as `type=recovery`.  
* A `next=/reset-password` parameter.  
* The current page URL.  
* A localStorage or sessionStorage flag.  
* An unsigned cookie.  
* The existence of an authenticated user alone.

If the existing Supabase integration requires an application-level recovery authorization mechanism, use an appropriately protected server-controlled approach.

Any recovery authorization must be:

* Established only after trustworthy recovery verification.  
* Bound to the authenticated user and relevant session.  
* Short-lived.  
* Protected against tampering.  
* Invalidated after successful password reset.  
* Inaccessible for arbitrary creation by the client.

A successful generic PKCE code exchange alone must not be treated as proof of password recovery if the same exchange mechanism also handles OAuth or other authentication flows.

If the current flow cannot distinguish these safely, stop and report the architectural blocker.

Do not implement a weaker authorization mechanism simply to complete the task.

#### **5\. Update Password Through Supabase**

After password validation and recovery authorization pass:

Call:

`supabase.auth.updateUser({ password: newPassword })`

Requirements:

* Use the authenticated user's Supabase session.  
* Do not accept a target user ID or email address from the client.  
* Do not use administrative password-update APIs.  
* Do not use the service role key.  
* Do not update another user's password.  
* Do not manually modify `auth.users`.  
* Do not modify the `profiles` table.  
* Do not modify authentication provider information.

Return `{ success: true }` only when Supabase confirms that the password update succeeded.

#### **6\. Error Handling**

Handle relevant Supabase and application errors safely.

Examples:

* Missing recovery authorization.  
* Missing or invalid authentication session.  
* Expired recovery authorization.  
* Invalid or unusable recovery information.  
* Password rejected by Supabase.  
* Password reuse rejection, if enforced.  
* Rate-limit errors.  
* Network failures.  
* Unexpected system errors.

Use actual supported Supabase error codes and verified recovery information where available.

Do not classify every missing session as an expired link.

Do not classify every unexpected error as an invalid token.

When the exact cause cannot be determined, return an appropriate generic error.

Suggested user-facing messages:

* Validation:  
  "Please enter a strong password that meets the password requirements."  
* Recovery authorization required:  
  "Please request a new password reset link."  
* Expired recovery:  
  "Your password reset session has expired."  
* Invalid recovery:  
  "This password reset link is invalid or can no longer be used."  
* Password rejected:  
  "Please choose a different password."  
* Rate limit:  
  "Too many requests. Please try again later."  
* Unexpected error:  
  "Unable to update your password right now. Please try again."

#### **7\. Safe Logging**

If server-side logging is required:

* Log only safe diagnostic metadata.  
* Use sanitized error codes and statuses.  
* Do not log submitted passwords.  
* Do not log complete recovery URLs.  
* Do not log authorization codes.  
* Do not log access or refresh tokens.  
* Do not log raw authentication error objects containing sensitive information.

#### **8\. Recovery Authorization Consumption**

After a successful password update:

* Invalidate the application-level recovery authorization, if one exists.  
* Prevent reuse of the same recovery authorization.  
* Ensure the authorization cannot be reused through direct Server Action invocation.  
* Coordinate the recovery-session cleanup with Task 7.5.

Do not invalidate a valid recovery authorization merely because client-side or server-side password validation failed.

If concurrent requests can bypass single-use recovery authorization, report the issue and use an appropriate server-side safeguard before considering the flow secure.

**Testing Requirements:**

Verify through code inspection and available safe tests:

* Server Action uses explicit TypeScript types.  
* Invalid passwords are rejected before Supabase password update.  
* Missing recovery authorization is rejected.  
* Ordinary authenticated sessions cannot use the recovery-only action.  
* Password update targets only the authenticated recovery user.  
* Supabase errors are mapped to safe application errors.  
* Sensitive information is not logged.  
* No service role key is used.  
* Recovery authorization cannot be reused after successful consumption.

Actual end-to-end password updates will be verified after form integration.

Do not change a real user's password merely to test this isolated task.

**Scope Restrictions:**

* Do not connect the Reset Password form to the Server Action.  
* Do not implement success or redirect UI.  
* Do not implement expired or invalid token UI.  
* Do not modify Supabase configuration without approval.  
* Do not change existing OAuth or Forgot Password behaviour.  
* Do not implement unrelated account-settings password changes.  
* Do not begin Task 7.4.

**Expected Output:**

* A typed and secure `updatePassword` Server Action exists.  
* Server-side password validation is implemented.  
* Password updates require appropriate recovery authorization.  
* Supabase password update logic is implemented.  
* Errors are handled safely.  
* Any recovery architecture blockers are clearly documented.  
* No form integration is performed yet.

---

### Task 7.4 — Connect form to server action

**Goal:**

Connect the Reset Password form to the `updatePassword` Server Action and integrate the existing Supabase recovery flow.

Ensure only an appropriately authorized password recovery user can submit a new password.

**Requirements:**

#### **1\. Recovery Link Integration**

Inspect the actual password recovery redirect generated by the existing Forgot Password implementation.

Verify how the current Supabase recovery flow reaches Opero.

For the existing PKCE flow:

* Process the recovery authorization code using the existing callback architecture.  
* Exchange the authorization code for a session using the appropriate Supabase mechanism.  
* Ensure authentication cookies are written correctly through the existing SSR client.  
* Verify that the resulting session is associated with an authorized recovery flow.  
* Establish the trusted recovery authorization required by Task 7.3.  
* Redirect to `/reset-password` after successful recovery processing.

If the existing flow uses a different supported Supabase verification mechanism, preserve and correctly integrate that mechanism rather than mixing incompatible authentication flows.

Do not create a second competing authentication callback.

Do not blindly exchange the same authorization code more than once.

Do not assume that all successful authorization-code exchanges represent password recovery.

If secure recovery verification requires changes to the Supabase email template, redirect configuration, or recovery initiation architecture, report the requirement and obtain approval before making those changes.

#### **2\. Recovery State Management**

The Reset Password route must distinguish between the following states:

* Checking recovery authorization.  
* Valid recovery form.  
* Submitting password update.  
* Successful password update.  
* Expired recovery.  
* Invalid or missing recovery.  
* Recoverable system error.

Use an explicit state model or equivalent clear implementation.

Do not rely on multiple conflicting boolean states.

Ensure only one primary page state is displayed at a time.

#### **3\. Initial Recovery Verification**

When the Reset Password page loads:

* Verify the trusted recovery authorization.  
* Verify the corresponding Supabase session.  
* Do not display an actionable password reset form before authorization is established.  
* Display a suitable loading state while verification is in progress, if required.  
* Prevent unauthorized users from submitting a password update.

If the user opens `/reset-password` directly without valid recovery authorization:

* Do not display an actionable Reset Password form.  
* Transition to the invalid or missing recovery state.  
* Do not update any password.

An ordinary logged-in user must not gain access to the recovery-only form simply by opening the route.

#### **4\. Recovery Information Handling**

* Handle missing authorization codes.  
* Handle malformed recovery information.  
* Handle failed code exchanges.  
* Handle expired recovery information.  
* Handle already-used recovery links.  
* Handle missing PKCE code verifier information.  
* Handle session establishment failures.  
* Handle network and system errors separately.

Do not fabricate an expired-token result when the provider cannot distinguish expiration from invalidity or previous use.

After recovery information has been processed, remove sensitive parameters from the visible application URL where practical.

Do not place recovery credentials in client-side storage or application logs.

#### **5\. Preserve Existing Authentication Behaviour**

If the existing callback route is shared with Google OAuth or other authentication functionality:

* Preserve all existing supported callback behaviours.  
* Preserve normal Google login and registration.  
* Preserve existing authentication redirects.  
* Do not treat a normal OAuth callback as a password recovery callback.  
* Restrict redirect destinations to safe, approved internal paths.  
* Do not introduce open redirect vulnerabilities.

#### **6\. Connect Form Submission**

When the user submits the Reset Password form:

* Run all client-side validation.  
* Stop submission if validation fails.  
* Confirm the form is in the valid recovery state.  
* Call `updatePassword` with the new password only.  
* Do not pass the confirmation password to the Server Action.  
* Do not pass a target user ID or email address.  
* Do not pass raw recovery tokens unnecessarily.

#### **7\. Loading State**

While the password update request is processing:

* Change the Reset Password button text to:  
  "Resetting..."  
* Disable the Reset Password button.  
* Prevent further form submissions.  
* Prevent duplicate requests from repeated clicks or pressing Enter.  
* Prevent password fields from changing during an active request, where appropriate.  
* Preserve a consistent loading appearance in both themes.

Use the existing authentication submission-guard pattern where practical.

Do not rely solely on the visual disabled state to prevent duplicate requests.

#### **8\. Handle Successful Response**

When `updatePassword` returns success:

* Stop the submission loading state.  
* Transition to the success state.  
* Prevent additional password update requests.  
* Clear password values from component state.  
* Prepare the recovery-session cleanup and redirect behaviour required by Task 7.5.

Do not display a success state if Supabase did not confirm the password update.

#### **9\. Handle Validation and Password Errors**

When the Server Action returns a validation or password-policy error:

* Keep the user on the Reset Password form.  
* Display appropriate safe feedback.  
* Restore the button state.  
* Allow the user to correct the password.  
* Preserve valid recovery authorization where appropriate.  
* Do not incorrectly display an expired or invalid token state.

#### **10\. Handle Recovery Errors**

When a verified expiration error occurs:

* Transition to the expired recovery state.

When recovery information is invalid, missing, already used, or otherwise unusable:

* Transition to the invalid recovery state.

When a temporary network or system error occurs:

* Display safe feedback.  
* Restore the submission state.  
* Allow retry if the recovery authorization remains valid.  
* Do not incorrectly classify the error as token expiration.

The final success, expired, and invalid state designs belong to Tasks 7.5, 7.6, and 7.7.

Use minimal safe intermediate state handling where necessary, without implementing those complete UI tasks prematurely.

#### **11\. Session Expiration During Form Use**

If the recovery session expires while the user is entering a new password:

* Prevent the password update.  
* Display the appropriate recovery error state.  
* Do not silently create a new session.  
* Do not automatically send another reset email.  
* Allow the user to request a new recovery link through the appropriate navigation.

#### **12\. Cleanup**

* Restore loading states after unsuccessful requests.  
* Prevent state updates after component unmount where applicable.  
* Clear sensitive password values when transitioning to terminal recovery states.  
* Avoid unnecessary authentication requests and redirect loops.

**Testing Requirements:**

Verify:

1. Valid recovery flow reaches the Reset Password form.  
2. Direct URL access without recovery authorization is blocked.  
3. Ordinary authenticated users cannot access recovery-only functionality.  
4. Missing or invalid recovery information is handled safely.  
5. Client validation prevents invalid submissions.  
6. Valid form submission calls the Server Action.  
7. Button displays "Resetting...".  
8. Button is disabled during processing.  
9. Duplicate submissions are prevented.  
10. Successful responses transition to the success state.  
11. Recovery errors transition to the correct error state.  
12. Temporary system errors allow appropriate retry.  
13. Existing Google OAuth callback behaviour remains unchanged.

Use a dedicated test account for any actual password-update test.

Do not repeatedly send recovery emails unnecessarily.

**Scope Restrictions:**

* Do not implement the complete success message design or automatic redirect timer.  
* Do not implement the complete expired-link UI.  
* Do not implement the complete invalid-link UI.  
* Do not modify Supabase settings without approval.  
* Do not modify unrelated authentication functionality.  
* Do not begin Task 7.5.

**Expected Output:**

* Reset Password form is connected to the Server Action.  
* Recovery authorization is integrated securely.  
* Unauthorized password updates are prevented.  
* Loading and duplicate-submission protection work.  
* Responses transition to the appropriate page states.  
* Existing authentication functionality is preserved.
---

### Task 7.5 — Show success message and auto redirect

**Goal:**

Display a clear success confirmation after a successful password update, safely end the recovery session, and automatically redirect the user to the Login page.

**Requirements:**

#### **1\. Success State UI**

After the Server Action confirms that the password update succeeded:

* Replace the Reset Password form with a success state.  
* Reuse the existing shared Auth Layout.  
* Display a success checkmark icon.  
* Display the title:  
  "Password updated\!"  
* Display the supporting message:  
  "Please login with your new password."  
* Display an optional supporting status:  
  "Redirecting to login..."  
* Use accessible green success styling.  
* Maintain consistent Opero typography, spacing, and card styling.  
* Support light and dark themes.  
* Support desktop and mobile layouts.  
* Do not display the password fields in the success state.  
* Do not display a manual button during the normal successful automatic redirect flow.

#### **2\. Success State Conditions**

Display the success state only when:

* The password update was confirmed by Supabase.  
* The application received a successful Server Action result.

Do not display success merely because:

* The form passed validation.  
* A recovery link was opened.  
* The user reached `/reset-password`.  
* A request was initiated.

#### **3\. Recovery Authorization Cleanup**

After a successful password update:

* Ensure the recovery authorization has been invalidated.  
* Ensure the same recovery authorization cannot be reused.  
* Clear any remaining application-level recovery state.  
* Clear sensitive password values from component state.  
* Do not retain recovery credentials unnecessarily.

#### **4\. Recovery Session Sign-Out**

Supabase password recovery may establish an authenticated session.

The existing Login page redirects authenticated users to `/dashboard`.

Therefore:

* End the current recovery session before redirecting to `/login`.  
* Use the existing Supabase authentication client and supported sign-out mechanism.  
* Use an appropriate sign-out scope that ends the current recovery session.  
* Ensure authentication cookies are cleared correctly.  
* Preserve existing SSR session handling.  
* Ensure the user is no longer authenticated in the current recovery session before completing the Login redirect.

Do not manually delete unrelated cookies or browser storage.

Do not change the existing Login redirect logic simply to bypass an active recovery session.

Do not assume that signing out the current session revokes every other session or immediately invalidates all previously issued access tokens.

If broader session revocation is required by Opero's security policy, report it separately for approval.

#### **5\. Automatic Redirect**

After successful password update and recovery-session cleanup:

* Display the success state.  
* Start a two-second redirect timer.  
* Redirect the user to `/login`.  
* Use the appropriate Next.js navigation mechanism.  
* Prefer replacement navigation where appropriate to avoid returning to a completed recovery form through browser history.  
* Ensure the redirect does not navigate to `/dashboard`.  
* Ensure the Login page renders normally.

#### **6\. Redirect Timer Cleanup**

* Prevent multiple redirect timers.  
* Clear the timer when the component unmounts.  
* Avoid unnecessary state updates after navigation.  
* Prevent repeated redirects.  
* Prevent the success state from triggering another password update.

#### **7\. Session Cleanup Failure**

If the password update succeeds but sign-out or session cleanup fails:

* Do not incorrectly report that the password update failed.  
* Do not call the password update action again.  
* Display that the password was successfully updated.  
* Display safe feedback explaining that session cleanup could not be completed.  
* Provide an appropriate way to retry session cleanup.  
* Do not perform the normal automatic Login redirect until the recovery session is safely ended.  
* Do not expose raw Supabase errors.

A recovery option may be displayed for this exceptional failure state, even though the normal success state requires no manual button.

#### **8\. Browser History Behaviour**

After successful password reset:

* Using the browser Back button must not allow another authorized password update through the consumed recovery context.  
* Refreshing the Reset Password page must not recreate recovery authorization.  
* Reopening the same consumed recovery link must not permit another password reset.

**Testing Requirements:**

Using a dedicated test account, verify:

1. Successful password update displays the success state.  
2. Success icon and message render correctly.  
3. Password fields are no longer visible.  
4. Password values are cleared.  
5. Recovery authorization is invalidated.  
6. Current recovery session is ended.  
7. Automatic redirect occurs after approximately two seconds.  
8. The user reaches `/login`, not `/dashboard`.  
9. Browser Back does not restore an authorized reset form.  
10. Light and dark themes work.  
11. Session cleanup errors are handled safely where practical.

**Scope Restrictions:**

* Do not implement expired-link UI.  
* Do not implement invalid-link UI.  
* Do not modify existing Login redirect behaviour.  
* Do not modify Supabase configuration without approval.  
* Do not introduce unrelated logout or session-management features.  
* Do not begin Task 7.6.

**Expected Output:**

* Success message displays after confirmed password update.  
* Recovery authorization is consumed.  
* Current recovery session is safely ended.  
* User automatically reaches the Login page after two seconds.  
* Repeated password updates through the consumed recovery context are prevented.

---

### Task 7.6 — Build expired token state UI


**Goal:**

Display a professional and helpful recovery error state when the password reset link or authorized recovery context has genuinely expired.

Allow the user to request a new password reset link.

**Requirements:**

#### **1\. Expired State UI**

Reuse the existing shared Auth Layout.

Display:

* Warning icon.  
* Title:  
  "This link has expired"  
* Supporting message:  
  "Reset links are valid for 1 hour."  
* Primary button:  
  "Request New Reset Link"  
* Optional supporting text:  
  "Request a new password reset link to continue."

Maintain the existing Opero authentication card design.

#### **2\. Expiration Duration Accuracy**

The one-hour message must match the actual configured recovery-link expiration policy.

Inspect existing configuration information where available.

If the actual Supabase expiration duration cannot be verified:

* Report that manual configuration verification is required.  
* Do not claim that the one-hour duration has been verified.  
* Use a duration-neutral message if necessary and report the difference.

Do not modify Supabase expiration settings automatically.

#### **3\. Expired State Conditions**

Display the expired state when:

* Supabase provides a reliable expiration-specific result.  
* Trusted recovery information establishes that the recovery link has expired.  
* An established application-level recovery authorization has expired.

Do not display the expired state solely because:

* The user is unauthenticated.  
* A recovery code is missing.  
* The recovery code is malformed.  
* The PKCE verifier is unavailable.  
* A network request failed.  
* An authorization code was already used.  
* Supabase returned an ambiguous error.

If Supabase does not reliably distinguish an expired link from an invalid or already-used link, use the appropriate combined or invalid-link fallback state and document the limitation.

#### **4\. Form Access Prevention**

When the expired state is displayed:

* Do not display an actionable Reset Password form.  
* Prevent password-update submissions.  
* Clear sensitive password values from component state.  
* Clear expired recovery authorization where applicable.  
* Do not allow the expired recovery context to be reused.

Do not sign out an unrelated ordinary authenticated session merely because an expired recovery link was opened.

#### **5\. Request New Reset Link Navigation**

When the user clicks "Request New Reset Link":

* Navigate to `/forgot-password`.  
* Display the existing Forgot Password form.  
* Allow the user to enter their email address again.  
* Do not automatically submit a password reset request.  
* Do not automatically resend an email.  
* Do not expose recovery information through the navigation URL.

#### **6\. Design and Accessibility**

* Reuse existing button and card styling.  
* Use appropriate warning colors from the existing design system.  
* Ensure warning text is readable in both themes.  
* Do not rely on color alone to communicate the error.  
* Support desktop and mobile layouts.  
* Maintain keyboard navigation and visible focus states.

**Testing Requirements:**

Verify:

1. Expired state renders correctly.  
2. Warning icon is visible.  
3. Expired-link title is displayed.  
4. Expiration-duration message is accurate or appropriately neutral.  
5. Reset Password form is not actionable.  
6. Request New Reset Link navigates to `/forgot-password`.  
7. No email is sent automatically.  
8. Light and dark themes work.  
9. Desktop and mobile layouts work.

Use an existing genuinely expired recovery link where available.

If obtaining an expired link is impractical, verify the UI through a safe component-level test and mark actual expired-link integration testing as NOT TESTED or BLOCKED.

Do not shorten the live Supabase expiration duration merely to test this task.

Do not introduce a production query parameter or authentication bypass to simulate expiration.

**Scope Restrictions:**

* Do not implement invalid-link UI.  
* Do not modify Supabase expiration settings.  
* Do not send additional emails automatically.  
* Do not modify existing Forgot Password functionality.  
* Do not begin Task 7.7.

**Expected Output:**

* Expired recovery state renders correctly.  
* Expired recovery authorization cannot update a password.  
* Request New Reset Link navigates correctly.  
* Expiration messaging is accurate.  
* Existing themes and responsive layouts are preserved.

---

### Task 7.7 — Build invalid token state UI

**Goal:**

Handle broken, invalid, missing, already-used, or otherwise unusable password recovery information safely.

Prevent unauthorized password updates and provide clear navigation back to the Login page.

**Requirements:**

#### **1\. Invalid State UI**

Reuse the existing shared Auth Layout.

Display:

* Warning icon.  
* Title:  
  "This link is broken or invalid"  
* Supporting message:  
  "This password reset link is invalid or can no longer be used."  
* Primary button:  
  "Go to Login"

Maintain the existing Opero authentication card design.

#### **2\. Invalid Recovery Conditions**

Display the invalid state for applicable cases, including:

* Missing recovery information.  
* Malformed recovery information.  
* Invalid authorization code.  
* Already-used recovery link.  
* Missing required PKCE verifier.  
* Recovery information that cannot establish an authorized recovery session.  
* Direct access to `/reset-password` without valid recovery authorization.  
* Ordinary authenticated session without recovery authorization.  
* Ambiguous expired-or-invalid recovery errors where expiration cannot be reliably established.

Temporary network failures and unexpected system failures must be handled separately where identifiable.

Do not incorrectly classify all authentication errors as invalid links.

#### **3\. Recovery Authorization Prevention**

When the invalid state is displayed:

* Do not display an actionable Reset Password form.  
* Prevent password-update submissions.  
* Reject direct Server Action invocation without valid recovery authorization.  
* Clear invalid recovery state where applicable.  
* Clear sensitive password values from component state.  
* Do not create recovery authorization from untrusted URL parameters.  
* Do not reuse an existing unrelated authenticated session as recovery authorization.

#### **4\. Go to Login Navigation**

When the user clicks "Go to Login":

* Navigate to `/login`.  
* Do not automatically send a password reset email.  
* Do not automatically create an account.  
* Do not expose recovery information through the navigation URL.

For unauthenticated users:

* The Login form should appear.

For users who already have an unrelated valid authenticated session:

* Preserve the existing Task 5.9 authenticated-user redirect behaviour.  
* Do not automatically sign out an unrelated session merely because an invalid recovery link was opened.

#### **5\. Safe Error Messaging**

* Do not display raw Supabase errors.  
* Do not display complete recovery URLs.  
* Do not display authorization codes or tokens.  
* Do not display stack traces.  
* Do not expose unnecessary authentication implementation details.  
* Do not reveal account-existence or provider information.

#### **6\. Design and Accessibility**

* Reuse existing Opero design tokens.  
* Maintain consistent styling with the expired recovery state.  
* Support light and dark modes.  
* Support desktop and mobile layouts.  
* Ensure warning icons and text remain readable.  
* Support keyboard navigation and visible focus states.

**Testing Requirements:**

Verify:

1. Invalid state renders correctly.  
2. Direct unauthenticated access to `/reset-password` is blocked.  
3. Direct authenticated access without recovery authorization is blocked.  
4. Missing recovery information is handled.  
5. Malformed recovery information is handled.  
6. Already-used recovery links cannot update passwords.  
7. Invalid state does not display an actionable password form.  
8. Go to Login navigates correctly.  
9. Existing authenticated-user redirects remain unchanged.  
10. No raw authentication errors or sensitive credentials are displayed.  
11. Light and dark themes work.  
12. Desktop and mobile layouts work.

Use only dedicated test accounts and safe invalid recovery cases.

Do not modify or expose a valid private recovery URL in the testing report.

**Scope Restrictions:**

* Do not modify existing Login functionality.  
* Do not modify Supabase settings.  
* Do not introduce automatic recovery email requests.  
* Do not implement unrelated account-management functionality.  
* Do not begin Task 7.8.

**Expected Output:**

* Invalid recovery state renders correctly.  
* Unauthorized password updates are prevented.  
* Go to Login navigation works.  
* Existing authentication behaviour is preserved.  
* Sensitive recovery information remains protected.

---

### Task 7.8 — Test reset password flow

**Goal:**

Verify the complete Opero password recovery and password update functionality end to end.

Confirm that valid recovery requests work correctly, invalid recovery requests are blocked, existing authentication functionality remains unaffected, and sensitive information is handled securely.

This is a testing and verification task.

Do not introduce new features or automatically modify application code.

**Testing Preparation:**

* Use dedicated test accounts owned by the project team.  
* Avoid changing passwords belonging to unrelated users.  
* Use the existing Forgot Password flow to request recovery links.  
* Use the same browser profile for the recovery request and link opening when required by PKCE.  
* Avoid unnecessary recovery email requests.  
* Respect Supabase email rate limits.  
* Reuse previously verified evidence where relevant, clearly identifying its origin.  
* Do not expose passwords, recovery tokens, authorization codes, session cookies, or complete private reset URLs in the report.

#### **1\. Reset Password UI Testing**

Verify:

* Reset Password page renders correctly after valid recovery authorization.  
* Opero logo is visible.  
* Shared Auth Layout is reused.  
* New Password input is visible.  
* Confirm New Password input is visible.  
* Both password visibility toggles work independently.  
* Password strength indicator works.  
* Password match indicator works.  
* Reset Password button is visible.  
* Desktop and mobile layouts work.  
* Light and dark themes work.  
* Keyboard navigation works.

#### **2\. Client-Side Validation Testing**

Test:

* Both fields empty.  
* New Password empty.  
* Confirm New Password empty.  
* Password shorter than eight characters.  
* Password missing an uppercase letter.  
* Password missing a number.  
* Password missing a special character.  
* Weak password with matching confirmation.  
* Strong password with mismatched confirmation.  
* Strong password with matching confirmation.

Confirm:

* Appropriate inline validation messages appear.  
* Error borders are displayed.  
* Correcting inputs clears relevant errors.  
* Password match indicator updates when either field changes.  
* Invalid submissions do not call the Server Action.  
* Valid submissions proceed.

#### **3\. Server-Side Validation Testing**

Verify through safe tests and code inspection:

* Server Action independently validates the new password.  
* Invalid passwords are rejected even if client validation is bypassed.  
* Passwords are not trimmed or silently modified.  
* Invalid requests do not call Supabase password update.  
* Explicit TypeScript result types are used.  
* Safe validation errors are returned.

Do not mark server-side runtime tests as PASS solely because code inspection indicates correct implementation.

#### **4\. Valid Recovery Link Testing**

Using an existing email/password test account:

1. Open `/forgot-password`.  
2. Submit the registered email address.  
3. Receive the password reset email.  
4. Open the recovery link in the appropriate browser profile.  
5. Confirm the recovery callback processes successfully.  
6. Confirm the required Supabase recovery session is established.  
7. Confirm trusted recovery authorization is established.  
8. Confirm the Reset Password form is displayed.

Verify:

* Recovery information is processed correctly.  
* The correct user is associated with the recovery session.  
* The form is not enabled before recovery authorization is established.  
* Sensitive recovery information is not unnecessarily retained in the URL.  
* No redirect loops occur.

#### **5\. Password Update and Loading State Testing**

Using the valid recovery form:

* Enter a new strong password.  
* Enter the matching confirmation password.  
* Click Reset Password.

Confirm:

* Button changes to "Resetting...".  
* Button becomes disabled.  
* Duplicate submissions are prevented.  
* Server Action receives the new password.  
* Server-side validation passes.  
* Supabase updates the correct user's password.  
* No other user account is modified.  
* Successful result transitions to the success state.

#### **6\. Success Message and Redirect Testing**

Confirm:

* Success icon is displayed.  
* "Password updated\!" message appears.  
* Supporting Login instruction is displayed.  
* Password fields are no longer visible.  
* Password values are cleared.  
* Recovery authorization is consumed.  
* Current recovery session is ended.  
* Automatic redirect occurs after approximately two seconds.  
* User reaches `/login`.  
* User is not incorrectly redirected to `/dashboard`.  
* No duplicate password-update requests occur.

#### **7\. Login With New Password**

Using the same test account:

* Attempt to log in using the old password.  
* Confirm the old password is rejected.  
* Attempt to log in using the new password.  
* Confirm the new password works.  
* Confirm successful Login redirects to `/dashboard`.  
* Confirm the correct existing user account is authenticated.  
* Confirm no duplicate account or profile was created.  
* Confirm existing profile information remains unchanged.

#### **8\. Expired Recovery Link Testing**

Use a genuinely expired recovery link or expired authorized recovery context where available.

Confirm:

* Password update is blocked.  
* Expired state is displayed when expiration is reliably identifiable.  
* Warning icon and message appear.  
* Request New Reset Link button works.  
* User is redirected to `/forgot-password`.  
* No email is sent automatically.  
* No password is modified.

If Supabase returns an ambiguous expired-or-invalid error, verify that the safe fallback state appears and document the limitation.

If a genuinely expired link is unavailable, mark the integration test as NOT TESTED or BLOCKED.

Do not change Supabase expiration settings merely to complete this test.

#### **9\. Invalid and Missing Recovery Testing**

Test:

* Direct access to `/reset-password` without recovery authorization.  
* Missing recovery information.  
* Malformed recovery information.  
* Invalid recovery code.  
* Already-used recovery link.  
* Missing PKCE verifier where practical.  
* Ordinary authenticated session without recovery authorization.

Confirm:

* Unauthorized password updates are blocked.  
* Invalid state is displayed where appropriate.  
* No actionable Reset Password form appears.  
* Go to Login navigation works.  
* No sensitive information is exposed.

#### **10\. Recovery Authorization Security Testing**

Verify:

* A normal authenticated session is insufficient to authorize the recovery-only Server Action.  
* Client-provided recovery flags cannot grant authorization.  
* Arbitrary query parameters cannot grant authorization.  
* Recovery authorization is bound to the correct user and session.  
* Expired recovery authorization cannot be used.  
* Consumed recovery authorization cannot be reused.  
* Direct Server Action invocation without authorization is rejected.  
* Recovery authorization cannot be transferred to another user.  
* Repeated or concurrent requests cannot bypass recovery authorization consumption.  
* No service role key is used for user password recovery.

Use safe integration tests or dedicated test accounts where practical.

Clearly separate code-inspection findings from actual runtime security tests.

#### **11\. Recovery Link Reuse and Browser History**

After successful password reset:

* Reopen the same recovery link.  
* Confirm another password reset is not authorized.  
* Use the browser Back button.  
* Confirm a completed recovery form cannot perform another password update.  
* Refresh `/reset-password`.  
* Confirm consumed recovery authorization is not recreated.  
* Confirm the new password remains valid.

#### **12\. Error Handling Testing**

Where practical, test:

* Network failure.  
* Temporary system failure.  
* Supabase password-policy rejection.  
* Expired recovery session during form use.  
* Rate-limit errors.  
* Session cleanup failure after successful password update.

Confirm:

* Safe user-facing messages appear.  
* Raw Supabase errors are not displayed.  
* Loading states are restored where appropriate.  
* Retry is allowed only when recovery authorization remains valid.  
* Failed requests do not display false success messages.  
* A successful password update followed by sign-out failure is not incorrectly reported as a failed password update.  
* Session cleanup can be retried without updating the password again.

#### **13\. Google OAuth Account Behaviour**

Verify that Priority 7 does not break the existing provider-independent Forgot Password flow.

Where practical:

* Use a dedicated Google OAuth test account.  
* Observe the actual Supabase password recovery behaviour.  
* Do not assume that Google OAuth accounts are automatically excluded from password recovery.  
* If Supabase establishes an authorized recovery flow, verify that the application handles it according to the existing recovery policy.  
* If recovery is unavailable, document the actual provider or configuration limitation.

Do not manually link identities.

Do not add passwords to a real Google-only account merely to complete testing.

If completing a password reset would change a test account's available authentication methods, obtain approval before performing that test.

Do not modify the `auth_provider` snapshot in the profiles table.

#### **14\. Authentication Regression Testing**

Confirm existing functionality remains unaffected:

* Email/password Login.  
* Google OAuth Login.  
* Manual Registration.  
* Google Registration.  
* Existing email verification flow, where implemented.  
* Forgot Password validation.  
* Forgot Password generic confirmation messages.  
* Check Inbox state.  
* Resend Email cooldown.  
* Back to Login navigation.  
* Existing authenticated-user redirects.  
* Existing shared authentication components.  
* Existing authentication callback functionality.  
* Existing light and dark theme behaviour.  
* Existing profile creation and provider information.

Previously deferred Priority 6 tests may be included where practical, but must not be marked PASS without sufficient evidence.

#### **15\. TypeScript and ESLint Verification**

Run:

`npx tsc --noEmit`

Confirm whether TypeScript completes without errors.

Run:

`npm run lint`

Record:

* Existing lint errors.  
* Existing lint warnings.  
* Newly introduced errors.  
* Newly introduced warnings.

Known Priority 6 baseline:

* Login form: `react-hooks/set-state-in-effect`.  
* Registration form: `react-hooks/set-state-in-effect`.  
* Middleware: unused `_request` parameter.

Do not automatically fix unrelated existing issues.

Do not report the overall ESLint check as PASS if errors remain.

#### **16\. Security and Data Integrity Review**

Confirm through appropriate inspection and testing:

* No passwords are stored in browser storage.  
* No passwords are logged.  
* No recovery tokens or authorization codes are logged.  
* No raw authentication errors are exposed.  
* No service role key is exposed to the client.  
* No unrelated database records are modified.  
* No duplicate profiles are created.  
* Existing profile provider information remains unchanged.  
* No database schema changes were introduced without approval.  
* Existing Supabase RLS configuration remains unchanged unless explicitly approved.  
* Existing unresolved database permission concerns remain documented.  
* No authentication bypass was introduced for testing.

### **Testing Report Format**

Record every test case using one of the following statuses:

* PASS — Actually tested and working.  
* FAIL — Actually tested and not working.  
* NOT TESTED — Not executed yet.  
* BLOCKED — Cannot execute because of an external configuration, account, or environment limitation.

Clearly distinguish the following evidence types:

* MANUAL — Actual browser, email, or dashboard testing.  
* AUTOMATED — Actual executed automated tests.  
* CODE — Findings obtained through code inspection.  
* PREVIOUS — Previously executed and documented tests.  
* DEFERRED — Tests postponed with a documented reason.

Code inspection alone must not be presented as successful runtime testing.

For every failed or blocked test, include:

* Test case number.  
* Test case description.  
* Expected behaviour.  
* Actual behaviour.  
* Error message, if available.  
* Likely cause, if identifiable.  
* Whether the issue is code-related, configuration-related, or environment-related.  
* Recommended next action.

Do not include sensitive authentication information.

### **Final Report Summary**

Include:

* Total test cases.  
* Passed test cases.  
* Failed test cases.  
* Not-tested cases.  
* Blocked cases.  
* Previously verified cases.  
* Code-inspection findings.  
* TypeScript results.  
* ESLint results.  
* Remaining security issues.  
* Deferred testing and reasons.  
* Any Supabase configuration requirements.  
* Final implementation readiness.

Do not invent test counts or claim that tests were executed when they were not.

### **Scope Restrictions**

* This is a verification-only task.  
* Do not automatically modify source code.  
* Do not fix defects without reporting them and receiving approval.  
* Do not modify Supabase settings or database configuration.  
* Do not modify unrelated user accounts.  
* Do not send unnecessary recovery emails.  
* Do not introduce authentication bypasses for testing.  
* Do not implement Priority 8\.  
* Do not begin unrelated tasks.

### **Expected Output**

* Complete Reset Password testing report.  
* Actual manual and automated results clearly separated from code-inspection findings.  
* Successful password recovery and password update verified.  
* Login with the new password verified.  
* Old password rejection verified.  
* Recovery-session cleanup and Login redirect verified.  
* Invalid and unauthorized password updates prevented.  
* Expired and invalid recovery handling verified where practical.  
* All failures, blockers, and deferred tests documented.  
* No unapproved source-code or Supabase configuration changes.  
* Priority 7 implementation readiness clearly stated.

---

## **Priority 7 — Completion Criteria**

Priority 7 implementation can be considered complete when:

* Reset Password UI is implemented.  
* Client-side and server-side password validation are implemented.  
* Secure recovery authorization is implemented.  
* Password update Server Action is connected.  
* Valid recovery users can successfully update their passwords.  
* Unauthorized password updates are prevented.  
* Success state and recovery-session cleanup work.  
* Automatic Login redirect works.  
* Expired and invalid recovery states are implemented.  
* Core end-to-end testing passes.  
* TypeScript verification is completed.  
* ESLint results are documented.  
* Remaining security concerns and deferred tests are documented.

Do not mark Priority 7 as fully verified if important recovery authorization, password-update, or session-cleanup requirements remain untested or unresolved.

Do not begin Priority 8 until Priority 7 has been reviewed and approved.

---



---

## **Priority 8 — Verify Email Module**

### **Module Overview**

**Purpose:**

Complete Opero's email verification flow using the existing Supabase Auth PKCE mechanism.

Provide secure authorization code processing, appropriate verification feedback, and correct authenticated-user navigation without duplicating Supabase's existing email confirmation functionality.

### **Approved Implementation Scope**

Task 8.1 confirmed that Supabase successfully verifies the user's email before redirecting to Opero with a PKCE authorization code.

The existing application does not exchange this code or establish an authenticated session.

Based on the investigation, Priority 8 has been reduced from eight tasks to four tasks:

* Task 8.1 — Investigation and confirmation.  
* Task 8.2 — Verify Email UI and supported states.  
* Task 8.3 — Secure PKCE verification integration.  
* Task 8.4 — Essential testing and module completion.

Separate Already Used and Expired states are combined into a shared unavailable-link state because reliable distinctions have not been established.

### **General Implementation Rules**

* Follow the existing project architecture, `context.md`, and `rules.md`.  
* Implement only the currently assigned task.  
* Reuse existing Supabase server and browser clients.  
* Reuse the shared Auth Layout and existing ShadCN UI components.  
* Maintain Opero's existing design system, typography, spacing, and brand colors.  
* Support light and dark themes.  
* Support responsive desktop and mobile layouts.  
* Do not introduce unnecessary dependencies.  
* Keep UI and authentication processing responsibilities separate.  
* Do not duplicate functionality already handled by Supabase.  
* Preserve existing Registration, Login, Google OAuth, Forgot Password, and Reset Password functionality.  
* Preserve existing password recovery security mechanisms.  
* Never expose authorization codes, access tokens, refresh tokens, service-role keys, or other authentication secrets.  
* Never log complete verification URLs or sensitive authentication data.  
* Never use client-controlled flags as proof of successful verification.  
* Do not manually modify email confirmation status.  
* Do not change Supabase configuration or execute SQL without approval.  
* Run TypeScript and scoped ESLint after implementation tasks.  
* Keep existing unrelated lint failures documented separately.  
* Do not begin the next task without developer approval.  
* Do not begin Priority 9 without approval.

---

### **Task 8.1 — Investigate Supabase Email Verification Behaviour**

**Status: COMPLETED — Investigation reviewed and accepted.**

**Goal:**

Determine the actual Supabase email verification behaviour and identify the minimum required implementation scope.

#### **Confirmed Investigation Results**

* New account registration works correctly.  
* Registration reaches the Check Inbox state.  
* Verification email is successfully delivered.  
* Confirm Signup template uses `{{ .ConfirmationURL }}`.  
* Supabase confirms the email before redirecting to Opero.  
* Supabase redirects to `/verify-email?code=REDACTED`.  
* The existing Verify Email placeholder does not process the authorization code.  
* Supabase Authentication dashboard confirms the account email is verified.  
* Opening `/login` in the same browser session displays the Login form.  
* No authenticated application session was established during the observed verification flow.  
* Email OTP expiration is configured as 3600 seconds (1 hour).  
* Registration Check Inbox incorrectly displays a 24-hour expiration message.

#### **Confirmed Supabase Configuration**

Site URL:

`http://localhost:3000`

Allowed Redirect URLs:

* `http://localhost:3000/auth/callback`  
* `http://localhost:3000/verify-email`  
* `http://localhost:3000/reset-password`  
* `http://localhost:3000/auth/confirm`

No configuration changes are required for the approved local verification flow.

#### **Approved Architecture**

* Use the existing Supabase PKCE authorization code flow.  
* Process the authorization code using `supabase.auth.exchangeCodeForSession(code)`.  
* Keep email verification separate from Google OAuth and password recovery.  
* Establish the application session after successful code exchange.  
* Display trusted success confirmation.  
* Navigate to `/dashboard` after successful verification.  
* Use a shared unavailable-link state for ambiguous verification failures.  
* Provide separate system error feedback where reliably distinguishable.  
* Correct the Registration Check Inbox expiration wording.

#### **Scope Decision**

The original eight-task implementation plan is superseded by this revised four-task plan.

No custom verification tokens, token-hash verification mechanism, database tables, database migrations, or service-role operations are required.

#### **Outstanding Investigation Limitations**

* Reused verification link behaviour was not tested.  
* Actual expired-link behaviour was not tested.  
* Cross-browser PKCE behaviour was not tested.  
* Resend verification was not tested during this investigation.  
* Distinct provider error classifications remain unconfirmed.

These limitations must not be recorded as passed tests.

**Output:**

Verification architecture confirmed and minimum implementation scope approved.

---

### **Task 8.2 — Build Verify Email UI and Supported States**

**Goal:**

Replace the existing Verify Email placeholder with a professional, responsive verification interface and reusable state components.

This task is responsible for UI and presentation only. Real Supabase authorization code processing belongs to Task 8.3.

#### **Step 1 — Page Structure**

* Use the existing `app/(auth)/verify-email/page.tsx` route.  
* Replace the current placeholder.  
* Reuse the shared Auth Layout.  
* Display the Opero logo through the shared layout.  
* Reuse existing authentication card styling.  
* Follow existing component and feature organization conventions.  
* Keep the authentication card as the primary visual focus.  
* Keep presentational components independent of Supabase verification logic.

#### **Step 2 — Verification State Architecture**

Define a typed verification state structure supporting:

* `verifying` — optional loading state.  
* `success` — trusted successful verification and session establishment.  
* `unavailable` — missing, invalid, expired, used, or otherwise unavailable verification information.  
* `system-error` — reliably identifiable temporary system failure.

Use a discriminated state structure or an equivalent type-safe approach.

Requirements:

* Render only one state at a time.  
* Avoid multiple independent boolean values that can produce conflicting states.  
* Do not invent unsupported verification classifications.  
* Do not implement separate Already Used or Expired components.  
* Do not implement real authorization code exchange during this task.

#### **Step 3 — Verifying State**

Implement a loading state only if it is useful for the approved server-side processing architecture.

Display:

* Loading spinner or appropriate loading indicator.  
* Title: "Verifying your email..."  
* Supporting text: "Please wait while we complete your email verification."

Requirements:

* Do not introduce artificial loading delays.  
* Do not display success before verification processing completes.  
* Avoid flashing incorrect success or error states.  
* Do not initiate Supabase verification from component mount effects.  
* Do not perform repeated requests caused by client re-renders.

If the final server-side architecture does not require a visible loading state, document this and omit unnecessary loading logic.

#### **Step 4 — Success State**

Create a reusable success confirmation component.

Display:

* Green checkmark or check-circle icon.  
* Title: "Email verified\!"  
* Supporting text: "Your account is ready."  
* Primary button: "Go to Dashboard".

Navigation:

* Go to Dashboard → `/dashboard`.

Requirements:

* The success component must only be rendered through trusted verification result handling implemented in Task 8.3.  
* Do not render success based on `?success=true`, `?verified=true`, or similar query parameters.  
* Do not treat the presence of an authorization code as proof of success.  
* Do not treat an existing unrelated authenticated session as proof of successful verification.  
* Do not create a public preview route or URL flag that forces success.  
* Do not implement automatic logout.  
* Do not require the successfully authenticated user to log in again.  
* Do not introduce unnecessary automatic redirect timers.

The Dashboard button is the approved navigation behaviour.

#### **Step 5 — Shared Unavailable State**

Create one reusable state for missing, invalid, expired, already-used, malformed, or otherwise unavailable verification information.

Display:

* Amber warning icon.  
* Title: "Verification link unavailable"  
* Supporting text: "This verification link may have expired, already been used, or become invalid."  
* Additional text: "If you have already verified your email, you can sign in to your account."  
* Primary button: "Go to Login".  
* Secondary link: "Go to Register".

Navigation:

* Go to Login → `/login`.  
* Go to Register → `/register`.

Requirements:

* Do not claim that the email is definitely unverified.  
* Do not claim that a link is definitely expired or consumed without reliable evidence.  
* Do not expose raw Supabase error messages.  
* Do not reveal account-existence information.  
* Do not automatically send replacement verification emails.  
* Do not automatically create another account.  
* Preserve existing authenticated-user redirect behaviour.

The existing Registration and Resend Email functionality must remain available.

Do not introduce a new resend endpoint or promise that visiting Registration automatically sends another verification email.

#### **Step 6 — System Error State**

Create a reusable error component for reliably identifiable network, provider, or server failures.

Display:

* Warning or error icon.  
* Title: "Unable to complete verification"  
* Supporting text: "Something went wrong while completing your verification. Your email may already be verified."  
* Primary button: "Go to Login".  
* Secondary link: "Go to Register".

Requirements:

* Do not expose stack traces, provider responses, or internal errors.  
* Do not automatically retry a potentially consumed authorization code.  
* Do not implement a retry loop.  
* Provide safe navigation instead of repeatedly processing the same code.  
* Do not sign out existing users.

#### **Step 7 — Safe Direct Page Access**

When `/verify-email` is opened directly without trusted verification context:

* Display the shared unavailable state.  
* Do not display success.  
* Do not confirm an account.  
* Do not create a session.  
* Do not exchange authorization codes during this UI task.  
* Do not sign out an existing session.  
* Do not crash when unexpected query parameters are present.

Real verification processing will be implemented in Task 8.3.

#### **Step 8 — Correct Registration Expiration Wording**

Update the existing Registration Check Inbox message.

Current incorrect message:

"Link expires in 24 hours."

Preferred replacement:

"Link expires in 1 hour."

The confirmed Supabase Email OTP expiration is 3600 seconds.

Requirements:

* Change only the relevant expiration wording.  
* Preserve the existing Check Inbox layout.  
* Preserve Resend Email functionality.  
* Preserve the resend cooldown.  
* Preserve Use a different email behaviour.  
* Do not modify Supabase expiration settings.  
* Do not change password recovery expiration wording.  
* Do not refactor unrelated Registration functionality.

If neutral wording is preferred to avoid future configuration mismatches, obtain approval before using it.

#### **Step 9 — Design Requirements**

* Reuse the existing shared Auth Layout.  
* Use Opero's primary brand color `#3B82F6`.  
* Use the existing hover color `#2563EB`.  
* Reuse existing theme tokens.  
* Maintain consistent typography and spacing.  
* Use success and warning colors consistent with the Reset Password module.  
* Maintain responsive desktop and mobile layouts.  
* Support light and dark themes.  
* Ensure accessible text contrast.  
* Maintain visible keyboard focus indicators.  
* Prevent horizontal overflow.  
* Avoid unnecessary animations or new design systems.

#### **Step 10 — Lightweight Verification**

Verify:

* `/verify-email` renders correctly.  
* Shared Auth Layout appears correctly.  
* Direct access displays the unavailable state.  
* Fake success query parameters cannot display success.  
* Success, unavailable, and system error components are implemented correctly.  
* Navigation destinations are correct.  
* Light and dark themes work.  
* Mobile and desktop layouts remain responsive.  
* Registration expiration wording is corrected.  
* No new console errors are introduced.

Inspect unreachable success and error components through safe component-level checks or code review.

Do not introduce public testing bypasses.

Run:

* `npx tsc --noEmit`  
* Scoped ESLint on changed files.

Do not request a verification email during this task.

#### **Expected Output**

* Verify Email page shell implemented.  
* Typed verification state architecture established.  
* Reusable success, unavailable, and system error components implemented.  
* Optional verifying state implemented only where necessary.  
* Safe direct-access behaviour established.  
* Registration expiration wording corrected.  
* Existing authentication functionality preserved.  
* TypeScript and scoped ESLint pass.  
* No real verification code consumed.

Provide a concise implementation report listing changed files, verification results, and remaining limitations.

Stop after Task 8.2 and wait for approval.

---

### **Task 8.3 — Secure PKCE Verification Integration**

**Goal:**

Connect the Verify Email interface to the confirmed Supabase PKCE authorization code flow.

Complete secure session establishment, trusted verification result handling, clean URL navigation, and protection of existing authenticated sessions.

#### **Step 1 — Review Existing Authentication Architecture**

Before implementation, inspect:

* Existing Supabase server client.  
* Existing Supabase browser client.  
* Authentication helpers.  
* Registration Server Action.  
* Resend verification functionality.  
* Existing `/auth/callback` Route Handler.  
* Existing `/auth/confirm` Route Handler.  
* Login and Registration authenticated-user redirects.  
* Verify Email components implemented in Task 8.2.

Determine the simplest supported server-side architecture that can process authorization codes and write Supabase session cookies.

Do not reuse `/auth/callback` as-is because it is the existing Google OAuth flow.

Do not modify the recovery-only `/auth/confirm` route.

#### **Step 2 — Implement Dedicated Verification Processing**

Use a dedicated server-side handler for email verification.

A dedicated Route Handler such as:

`app/auth/verify-email/route.ts`

may be used where appropriate.

The existing `/verify-email` route remains responsible for the verification interface and trusted result presentation.

Choose the exact route organization based on the existing project architecture.

Requirements:

* Accept the authorization code returned through the confirmed `/verify-email?code=...` flow.  
* Forward processing internally to the dedicated handler where necessary.  
* Ensure session cookies can be written through a supported Next.js server-side context.  
* Use the existing Supabase SSR client.  
* Do not attempt cookie mutation from an unsupported Server Component rendering context.  
* Keep sensitive code processing outside unnecessary Client Components.  
* Do not introduce duplicate verification processing paths.  
* Do not change the Supabase redirect configuration unless a demonstrated requirement exists.

If the existing redirect configuration cannot support the selected architecture, stop and explain the minimum required change before applying it.

#### **Step 3 — Validate Incoming Verification Parameters**

The confirmed verification mechanism uses a PKCE authorization code.

Requirements:

* Validate that the code is present and non-empty before processing.  
* Reject ambiguous or duplicated code parameters.  
* Reject clearly malformed or unreasonable input.  
* Treat authorization codes as opaque values.  
* Do not assume that all authorization codes must follow a UUID format.  
* Do not modify or truncate a valid authorization code.  
* Do not accept token hashes or recovery-specific parameters as an alternative verification mechanism.  
* Do not treat arbitrary query parameters as trusted verification results.  
* Do not exchange a code when the incoming request represents a provider error.

Handle missing or invalid verification information through the shared unavailable state.

Do not perform unnecessary Supabase requests when local validation can safely reject malformed input.

#### **Step 4 — Protect Existing Authenticated Sessions**

Before exchanging an authorization code, determine whether a verified authenticated session already exists.

Use the existing trusted authentication helpers or Supabase user verification methods.

Requirements:

* Do not rely solely on the presence of browser cookies as proof of authentication.  
* Do not overwrite an unrelated authenticated session.  
* Do not sign out an existing user.  
* Do not automatically switch accounts.  
* Do not treat an existing authenticated session as evidence that the incoming verification code succeeded.  
* Distinguish an absent session from a temporary authentication system failure.

If an authenticated session already exists and the incoming verification attempt cannot be safely associated with that session:

* Do not exchange the code.  
* Preserve the existing session.  
* Remove sensitive verification parameters from the URL.  
* Provide neutral feedback and safe navigation.  
* Do not display verification success.

If session verification fails due to a temporary system error, fail safely rather than assuming the browser is unauthenticated.

Do not introduce advanced account-switching functionality.

#### **Step 5 — Exchange the Authorization Code**

For an eligible verification request, call:

`supabase.auth.exchangeCodeForSession(code)`

Requirements:

* Perform the exchange using the existing server-side Supabase client.  
* Allow Supabase to validate the PKCE code and verifier.  
* Do not implement a custom authorization code validation algorithm.  
* Do not manually confirm the user's email.  
* Do not call `verifyOtp()` for the already-processed signup confirmation token.  
* Do not use the service-role client.  
* Do not use administrative Auth APIs.  
* Do not bypass missing or invalid PKCE context.  
* Do not automatically retry failed or uncertain exchanges.

Treat the exchange as successful only when the provider returns a successful result and the expected authenticated session and user are established.

Confirm the returned user's email verification status through trusted Auth information.

A successful code exchange alone must not be treated as proof of a signup verification event if the flow's purpose cannot be reliably established.

#### **Step 6 — Maintain Authentication Flow Separation**

Email verification, Google OAuth, and password recovery must remain separate.

Requirements:

* Keep signup verification processing separate from Google OAuth callback handling.  
* Keep password recovery authorization and grants unchanged.  
* Do not accept recovery token hashes as signup verification inputs.  
* Do not create password recovery authorization cookies.  
* Do not issue password recovery grants.  
* Do not use email verification success as password update authorization.  
* Do not rely on an untrusted `type=signup` parameter to establish the purpose of an authorization code.

Review how the existing signup PKCE initiation context identifies the intended authentication flow.

If the existing context cannot reliably distinguish signup verification from another authentication flow, stop and report the limitation.

Propose the smallest necessary trusted flow-binding mechanism before implementing additional security infrastructure.

Do not claim that separate route names alone prove authorization code purpose.

#### **Step 7 — Handle Verification Results**

Map trusted processing results into the states implemented in Task 8.2.

**Successful result:**

* Authorization code exchange succeeds.  
* Expected authenticated user and session are established.  
* Email confirmation and signup verification context are reliably established.  
* Display the trusted success state.  
* Preserve the authenticated session.

**Unavailable result:**

Use the shared unavailable state for:

* Missing authorization code.  
* Malformed authorization code.  
* Invalid authorization code.  
* Missing or invalid PKCE verifier.  
* Already-consumed authorization code.  
* Expired verification information.  
* Ambiguous provider errors.  
* Untrusted or unsupported verification parameters.

**System error result:**

Use the system error state only when a temporary network, server, or provider failure can be reliably identified.

Requirements:

* Prefer structured provider error codes and status information.  
* Avoid fragile error-message matching where possible.  
* Unknown failures must fail safely.  
* Do not claim that email confirmation failed merely because the code exchange failed.  
* Do not perform account lookups to classify invalid links.  
* Do not expose raw provider errors.

#### **Step 8 — Remove Sensitive URL Parameters**

After processing, redirect to an appropriate clean internal URL.

Requirements:

* Remove the authorization code from the browser address bar.  
* Remove sensitive provider error descriptions.  
* Do not include tokens, codes, or session credentials in the destination URL.  
* Use fixed internal redirect destinations.  
* Do not accept arbitrary external redirect URLs.  
* Prevent open redirects.  
* Avoid caching verification processing or personalized results.  
* Do not store raw verification information in localStorage or sessionStorage.  
* Do not expose complete request URLs in application logs.  
* Use appropriate no-store and referrer protections for verification responses where supported.

Apply clean URL handling to both successful and failed processing outcomes.

#### **Step 9 — Establish Trusted Success Presentation**

The clean Verify Email page must only display success when the current verification attempt has been reliably completed.

Requirements:

* Do not trust `?success=true`, `?verified=true`, or equivalent flags.  
* Do not treat an existing authenticated session alone as proof of the current verification event.  
* Do not allow direct access to a success route to display false verification success.  
* Do not expose authentication credentials to the UI.

Use the simplest secure mechanism supported by the existing architecture.

If temporary trusted result context is required after a redirect, it must be:

* Server-issued.  
* Tamper-resistant.  
* Short-lived.  
* Scoped specifically to email verification.  
* Bound to the verified user and established session where applicable.  
* Display-only.  
* Independent of password recovery authorization.  
* Free of raw access tokens, refresh tokens, authorization codes, and token hashes.

If a result cookie is used:

* Use HttpOnly.  
* Use an appropriate SameSite policy.  
* Use Secure in production.  
* Apply a narrow cookie path where compatible with the architecture.  
* Validate the marker before rendering success.  
* Clear invalid or expired markers through a supported cookie-writing context.  
* Avoid redirect loops and repeated cleanup requests.

Do not reuse password recovery completion markers or authorization cookies.

Do not introduce a custom marker system if an existing trusted mechanism is sufficient.

#### **Step 10 — Prevent Duplicate Code Processing**

Authorization codes are single-use.

Requirements:

* Use one authoritative code exchange handler.  
* Do not exchange the same code in both a page and a Route Handler.  
* Do not trigger code exchange from repeated client renders.  
* Do not automatically retry uncertain exchange results.  
* Redirect to a clean URL after processing.  
* Ensure refreshing the clean result page does not repeat the exchange.  
* Ensure reopening a consumed link fails safely.  
* Preserve an already-established authenticated session.  
* Do not convert a successful verification into a misleading failure merely because the clean result page refreshes.  
* Do not display success for a different or unrelated verification attempt.

Rely on Supabase's authorization code consumption guarantees.

Do not introduce custom database locking or grant tables.

#### **Step 11 — Successful Navigation**

After successful verification:

* Display "Email verified\!"  
* Display "Your account is ready."  
* Provide the "Go to Dashboard" button.  
* Navigate to `/dashboard` when the button is selected.  
* Preserve the established authenticated session.

Requirements:

* Do not automatically sign out the user.  
* Do not require another Login operation.  
* Preserve the existing authenticated-user redirects from `/login` and `/register`.  
* Do not introduce automatic redirect loops.  
* Do not modify Dashboard functionality.  
* Do not implement advanced session management belonging to Priority 10\.

#### **Step 12 — Review Registration and Resend Compatibility**

Confirm that:

* Registration continues using the approved verification redirect.  
* Resend Email continues using the approved verification redirect.  
* The Confirm Signup email template remains compatible.  
* The PKCE verifier is preserved correctly through the supported signup flow.  
* The existing Check Inbox state remains functional.  
* The resend cooldown remains unchanged.  
* Existing rate-limit handling remains unchanged.  
* Google OAuth remains unaffected.  
* Password recovery remains unaffected.

Account for the requirement to open the verification link in the browser profile that initiated the PKCE flow.

If useful, add a concise instruction to the existing Check Inbox state:

"Open the verification link in the same browser you used to register."

Do not introduce a new resend interface, email provider, or cross-device verification architecture.

Document cross-browser limitations.

#### **Step 13 — Supabase Configuration Restrictions**

Based on Task 8.1, no Supabase configuration changes are expected.

Do not:

* Change the Site URL.  
* Change allowed redirect URLs without demonstrated need.  
* Modify the Confirm Signup template.  
* Modify the Reset Password template.  
* Change Google OAuth settings.  
* Change Email OTP expiration.  
* Execute SQL migrations.  
* Modify Auth users manually.

If an unexpected configuration dependency is discovered, stop and obtain approval.

#### **Step 14 — Implementation Verification**

Perform lightweight checks:

* Direct Verify Email access.  
* Missing authorization code.  
* Malformed authorization code.  
* Duplicate authorization code parameters.  
* Fake success flags.  
* Direct success-route access, if applicable.  
* Invalid or tampered result markers, if applicable.  
* Safe redirect destinations.  
* Existing authenticated-session preservation.  
* No repeated exchange caused by client rendering.  
* No sensitive data exposure through custom logs or storage.  
* Static review of signup, OAuth, and recovery flow separation.

Run:

* `npx tsc --noEmit`  
* Scoped ESLint on changed files.

Do not request a new verification email during this implementation task unless explicitly approved.

The final live end-to-end test belongs to Task 8.4.

#### **Expected Output**

* Secure server-side PKCE authorization code exchange implemented.  
* Trusted verification results connected to the UI.  
* Successful verification establishes the expected session.  
* Sensitive verification parameters removed from the URL.  
* Success cannot be forged through URL parameters.  
* Unavailable and system error states handled safely.  
* Existing authenticated sessions protected.  
* Duplicate processing avoided.  
* Google OAuth and password recovery preserved.  
* No unnecessary Supabase configuration or database changes.  
* TypeScript and scoped ESLint pass.

Provide a concise implementation report containing:

* Selected architecture.  
* Changed files.  
* Session handling behaviour.  
* Verification result handling.  
* Configuration requirements, if any.  
* Verification results.  
* Remaining limitations.

Stop after Task 8.3 and wait for approval.

---

### **Task 8.4 — Essential Testing and Module Completion**

**Goal:**

Confirm that Opero's completed email verification flow works correctly and satisfies essential security, navigation, and compatibility requirements.

Use focused testing rather than an extensive manual testing process.

#### **General Testing Rules**

* Preserve applicable evidence from Task 8.1 and earlier tasks.  
* Do not repeat tests unnecessarily.  
* Use one dedicated, previously unregistered test account.  
* Request only one new verification email for the final end-to-end test unless additional emails are approved.  
* Do not resend unnecessarily.  
* Do not expose credentials, authorization codes, cookies, or full verification URLs.  
* Do not change Supabase settings solely for testing.  
* Do not execute SQL unless separately approved.  
* Do not introduce production testing bypasses.  
* Do not modify application source code without approval.  
* Separate actual runtime evidence from static code review.  
* Stop if a security-critical defect is discovered.

Manual testing may be performed in Brave or another supported browser.

Cursor's embedded browser is not mandatory.

#### **Test Group 1 — Successful End-to-End Verification**

Perform one complete registration and verification test.

Procedure:

1. Open a fresh browser profile or private browsing session.  
2. Navigate to `/register`.  
3. Register using a new dedicated test email.  
4. Confirm Check Inbox appears.  
5. Confirm the corrected expiration wording.  
6. Confirm the verification email arrives.  
7. Open the verification link in the same browser profile.  
8. Confirm the application processes the authorization code.  
9. Confirm the browser reaches a clean verification result URL.  
10. Confirm the Email verified success state appears.  
11. Click Go to Dashboard.  
12. Confirm Dashboard navigation succeeds.  
13. Open `/login` and confirm the authenticated-user redirect to `/dashboard`.

Verify:

* Supabase confirms the account email.  
* The application establishes an authenticated session.  
* No additional Login operation is required.  
* The authorization code is removed from the final URL.  
* The success state reflects a trusted verification result.  
* The correct account is authenticated.

Use trusted Supabase Auth information or the Authentication dashboard to confirm the account's verification status.

Do not treat the success screen or Dashboard placeholder alone as proof of authentication.

#### **Test Group 2 — Refresh and Reused Link**

Reuse the same successful verification attempt.

Verify:

* Refreshing the clean success page does not exchange the authorization code again.  
* Refresh does not produce a misleading failure while the trusted success context remains valid.  
* Browser Back does not trigger unauthorized authentication or repeated processing.  
* Reopening the original verification link does not produce a new unauthorized session.  
* The shared unavailable state or other approved safe feedback appears when appropriate.  
* No false success is displayed for a failed verification attempt.  
* Existing authenticated sessions are preserved.  
* No additional email is sent automatically.

Do not request another verification email for these checks.

#### **Test Group 3 — Invalid and Missing Verification Information**

Perform lightweight manual or automated checks for:

* Direct `/verify-email` access.  
* Missing authorization code.  
* Clearly malformed authorization code.  
* Duplicate code parameters.  
* Fake `success=true` parameters.  
* Fake `verified=true` parameters.  
* Unsupported token-hash or recovery parameters.  
* Invalid authorization code.  
* Direct access to a success route, if applicable.  
* Tampered result marker, if applicable.

Expected results:

* No false verification success.  
* No unauthorized session creation.  
* No account confirmation through untrusted input.  
* No application crash.  
* No raw provider error messages.  
* Appropriate safe feedback.  
* Sensitive URL parameters removed where applicable.

Avoid unnecessary provider requests for locally rejectable inputs.

#### **Test Group 4 — Session Protection**

Verify essential session protection behaviour.

At minimum:

* Sign in to an existing test account.  
* Open the Verify Email route without trusted verification context.  
* Confirm that the existing session remains authenticated.  
* Confirm that the unrelated session does not cause verification success to appear.  
* Attempt safe malformed verification input while authenticated.  
* Confirm that the existing session is not signed out or replaced.

Review the existing-session guard before authorization code exchange.

A malformed-input test does not prove that a valid code for another account cannot replace the session.

If live cross-account verification, cross-browser PKCE failure, or simultaneous code processing requires additional emails or substantial setup, record those scenarios as NOT TESTED and defer them to the final authentication security testing phase.

Do not use forged production credentials or bypasses to simulate successful verification.

#### **Test Group 5 — Expiration and Error Handling**

Verify the shared fallback behaviour using available safe evidence.

Acceptable methods:

* Existing genuinely expired verification information.  
* Targeted automated error-mapping checks.  
* Static review of trusted error classification.

Requirements:

* Do not wait one hour solely to create an expired-link test.  
* Do not shorten Supabase OTP expiration.  
* Do not request additional verification emails without approval.  
* Do not claim that a real expired-link test passed when only mocked responses or code review were used.  
* Do not force separate Already Used and Expired states.

Verify that identifiable system errors use safe feedback and do not trigger automatic retry loops.

If real expiration or network-failure scenarios are not executed, record them as NOT TESTED.

#### **Test Group 6 — UI and Navigation**

Perform a quick visual verification:

* Desktop layout.  
* Mobile layout.  
* Light theme.  
* Dark theme.  
* Success icon and message.  
* Unavailable state icon and message.  
* Navigation buttons.  
* Correct Registration expiration wording.  
* No horizontal overflow.  
* No obvious new console errors.

Reuse applicable UI evidence from Task 8.2.

Do not repeat an extensive visual matrix for every component.

#### **Test Group 7 — Authentication Regression**

Perform lightweight checks of:

* `/login`  
* `/register`  
* `/forgot-password`  
* `/reset-password`  
* `/verify-email`

Confirm:

* Existing routes remain accessible according to their authentication requirements.  
* Login and Registration authenticated-user redirects remain unchanged.  
* Existing Registration Check Inbox functionality remains compatible.  
* Google OAuth integration has not been unintentionally modified.  
* Password recovery authorization has not been weakened.  
* Existing password recovery routes remain unchanged.  
* No unnecessary service-role usage was introduced.

Do not request another password recovery email solely for this task.

Do not repeat the entire Priority 7 verification suite.

Defer full authentication regression testing to Priority 11\.

#### **Test Group 8 — Code Quality**

Run:

* `npx tsc --noEmit`  
* Scoped ESLint on Priority 8 changed files.  
* `npm run lint`

Requirements:

* Report actual TypeScript results.  
* Report actual scoped ESLint results.  
* Distinguish new lint failures from existing baseline failures.  
* Do not fix unrelated Priority 6 lint issues without approval.  
* Do not report full-project ESLint as PASS when baseline failures remain.

#### **Test Result Classification**

Use the following statuses:

* PASS — Expected result verified.  
* FAIL — Expected result not achieved.  
* NOT TESTED — Test was not executed.  
* BLOCKED — Test could not proceed due to a dependency or environment limitation.  
* NOT APPLICABLE — Scenario is not required or supported by the approved architecture.

Identify evidence as:

* MANUAL  
* AUTOMATED  
* CODE  
* PREVIOUS  
* DEFERRED

Static code review must not be reported as successful runtime testing.

#### **Defect Handling**

If a defect is discovered:

* Explain the issue.  
* Identify affected functionality.  
* Classify severity.  
* Propose the minimum necessary fix.  
* Wait for approval before modifying source code.  
* Retest only the affected functionality after the approved fix.

Do not repeat the entire test suite after every small correction.

Unresolved critical authentication or session-security defects must block module completion.

#### **Final Completion Report**

Provide a concise report containing:

* Approved verification architecture.  
* Completed tasks.  
* Actual verification and session behaviour.  
* Successful end-to-end test results.  
* Invalid and reused-link results.  
* Session protection results.  
* UI and navigation results.  
* Authentication regression results.  
* TypeScript and ESLint results.  
* Confirmed defects and resolution status.  
* Deferred tests.  
* Remaining security or configuration concerns.  
* Required follow-up work for Priorities 10 and 11\.

#### **Completion Criteria**

Priority 8 may be considered implementation complete when:

* Supabase email confirmation works.  
* PKCE authorization code exchange works.  
* The correct authenticated session is established.  
* Sensitive authorization codes are removed from the final URL.  
* Trusted success confirmation works.  
* Dashboard navigation works.  
* Fake success parameters cannot trigger success.  
* Invalid and reused verification information fails safely.  
* Existing authenticated sessions are protected.  
* Registration expiration wording is corrected.  
* Existing authentication functionality remains compatible.  
* TypeScript and scoped ESLint pass.  
* No unresolved critical defect is identified.  
* Remaining testing limitations are documented and accepted.

Do not claim comprehensive security verification if important runtime scenarios remain untested.

Update `current-task.md` only after the final completion report is reviewed and accepted.

Do not begin Priority 9 without approval.

#### **Expected Output**

* Core Verify Email module implemented.  
* Successful end-to-end verification confirmed.  
* Secure session establishment confirmed.  
* Supported verification states handled correctly.  
* Essential security and regression checks completed.  
* Deferred testing accurately documented.  
* Priority 8 ready for completion approval.

---

### **Priority 8 — Final Module Deliverables**

* Confirmed Supabase PKCE email verification architecture.  
* Responsive Verify Email interface.  
* Trusted success confirmation state.  
* Shared unavailable-link state.  
* System error handling.  
* Secure server-side authorization code exchange.  
* Clean verification result URLs.  
* Correct authenticated-user navigation.  
* Existing session protection.  
* Correct Registration expiration wording.  
* Compatibility with existing authentication modules.  
* Concise testing and completion report.

### **Priority 8 — Scope Exclusions**

The following are outside the approved scope:

* Custom email verification database tables.  
* Custom verification token generation.  
* Custom token-hash verification flow.  
* Separate Already Used and Expired components without reliable classification.  
* Custom email delivery infrastructure.  
* Custom SMTP configuration.  
* New resend endpoints or pages.  
* Cross-device verification redesign.  
* Advanced session management.  
* Automatic account switching.  
* Comprehensive security penetration testing.  
* Full automated authentication test suite.  
* Unrelated authentication refactoring.  
* Password recovery redesign.  
* Database permission restructuring.

These items must not be introduced without a demonstrated requirement and explicit approval.

---


## **Priority 9 — Placeholder Pages**

**Objective:**

Build professional, responsive standalone legal placeholder pages for Opero that are accessible from the authentication module.

Both pages must follow the existing Opero design system, support light and dark themes, and provide a consistent reading experience.

These pages are temporary placeholders. Complete legal documents will be provided before production release.

**Scope:**

* Privacy Policy page  
* Terms of Service page  
* Shared legal page layout  
* Authentication form link verification  
* Responsive design and theme compatibility

**Out of Scope:**

* Actual legal policy drafting  
* Backend integration  
* Database changes  
* Authentication logic changes  
* Consent tracking  
* Cookie consent management  
* Landing page development

---

### **Task 9.1 — Build Privacy Policy Static Page**

**Goal:**

Build a professional standalone Privacy Policy placeholder page that users can access from the Opero authentication forms without requiring authentication.

#### **Requirements**

**1\. Route and Page Structure**

* Route: `/privacy-policy`  
* Inspect the existing Privacy Policy placeholder route before implementation.  
* Update the existing page instead of creating a duplicate route.  
* Use a standalone page structure.  
* Do not use the shared Auth Layout or Dashboard Layout.  
* The page must be accessible to both authenticated and unauthenticated users.  
* Do not introduce authentication checks or protected-route behaviour.

**2\. Page Header**

* Display the existing Opero logo and brand name using the established branding.  
* Make the logo clickable and link it to `/`.  
* Provide a clean, minimal header.  
* Maintain consistent spacing and alignment.  
* Do not introduce unnecessary navigation items.  
* Preserve the existing global theme configuration.

**3\. Main Content**

Display the following content:

Page title:

"Privacy Policy"

Placeholder message:

"This privacy policy will be updated soon."

* Use a clear visual hierarchy between the page title and body content.  
* Use semantic HTML elements.  
* Display only the approved placeholder content.  
* Do not generate actual legal clauses, effective dates, company details, or unsupported privacy commitments.

**4\. Shared Legal Page Layout**

Create a lightweight reusable legal page layout or component that can also be used in Task 9.2.

The shared component should support:

* Page title  
* Page content  
* Opero branding  
* Standalone page structure  
* Responsive content container  
* Light and dark theme compatibility

Follow the existing project architecture and component organization.

Avoid unnecessary abstraction or duplication.

**5\. Design Requirements**

* Maintain a clean, minimal, professional SaaS appearance.  
* Use the existing Opero design tokens and typography.  
* Use the existing primary brand color: `#3B82F6`.  
* Use `#2563EB` for applicable primary hover states.  
* Reuse existing theme-aware background, foreground, border and muted-text colors.  
* Do not introduce a separate color palette.  
* Use a centered content container with a comfortable reading width.  
* Use appropriate vertical spacing and responsive horizontal padding.  
* Avoid unnecessary illustrations, animations, gradients and decorative cards.  
* Ensure the page occupies at least the viewport height.

**6\. Responsive Design**

Ensure the page works correctly on:

* Desktop  
* Tablet  
* Mobile

Requirements:

* No horizontal overflow.  
* No overlapping elements.  
* Logo remains visible and accessible.  
* Text remains readable at smaller screen sizes.  
* Content container adapts to available screen width.

**7\. Theme Support**

* Support both existing light and dark themes.  
* Reuse the global Opero theme provider.  
* Ensure readable text contrast in both themes.  
* Do not create a separate theme provider.  
* Preserve the user's existing theme preference.

**8\. Accessibility**

* Use a single primary `h1` heading.  
* Use semantic header and main elements.  
* Provide an accessible name for the logo link.  
* Ensure keyboard navigation works.  
* Preserve visible keyboard focus indicators.  
* Maintain sufficient text contrast.

**9\. Page Metadata**

Configure appropriate page metadata:

* Title: `Privacy Policy | Opero`  
* Description: `Privacy Policy information for Opero.`

Follow the existing Next.js metadata conventions.

**10\. Authentication Form Integration**

* Inspect existing Privacy Policy links in authentication forms.  
* Confirm they navigate to `/privacy-policy`.  
* Ensure the links remain accessible to unauthenticated users.  
* Correct broken route references only if necessary.  
* Preserve existing registration form behaviour, Terms acceptance validation and authentication functionality.  
* Do not redesign authentication forms.

#### **Testing**

Verify the following:

* `/privacy-policy` loads without a 404 or runtime error.  
* The correct page title and placeholder message appear.  
* Opero logo is displayed correctly.  
* Clicking the logo navigates to `/`.  
* The page does not use the Auth Layout or Dashboard Layout.  
* The page is accessible while signed out.  
* The page remains accessible while signed in.  
* Existing Privacy Policy links navigate correctly.  
* Desktop, tablet and mobile layouts render correctly.  
* Light and dark themes render correctly.  
* No horizontal overflow or broken layout.  
* Keyboard navigation and focus indicators work.  
* Page metadata is correct.  
* TypeScript and scoped ESLint checks pass.

Do not request verification emails or create new test accounts.

#### **Expected Output**

* A fully functional `/privacy-policy` static placeholder page.  
* A reusable legal page layout ready for Task 9.2.  
* Responsive and theme-aware styling consistent with Opero.  
* Working Privacy Policy links from authentication forms.  
* No backend, database or authentication logic changes.  
* No newly introduced TypeScript or ESLint errors.

Report changed files, test results and any limitations.

Do not begin Task 9.2 until Task 9.1 is reviewed and approved.

---

### **Task 9.2 — Build Terms of Service Static Page**

**Goal:**

Build a professional standalone Terms of Service placeholder page using the shared legal page layout created in Task 9.1.

#### **Requirements**

**1\. Route and Page Structure**

* Route: `/terms-of-service`  
* Inspect the existing Terms of Service placeholder route.  
* Update the existing page instead of creating a duplicate route.  
* Reuse the shared legal page layout created in Task 9.1.  
* Do not use the Auth Layout or Dashboard Layout.  
* The page must be accessible to authenticated and unauthenticated users.  
* Do not introduce authentication checks.

**2\. Page Header**

* Reuse the shared Opero branding and header.  
* Display the Opero logo and brand name.  
* Make the logo clickable and link it to `/`.  
* Maintain the same header structure, alignment and spacing as the Privacy Policy page.  
* Do not duplicate the shared header implementation.

**3\. Main Content**

Display the following content:

Page title:

"Terms of Service"

Placeholder message:

"Terms of service will be updated soon."

* Use the shared legal page content structure.  
* Maintain a clear visual hierarchy.  
* Use semantic HTML elements.  
* Do not generate actual legal terms, effective dates, contractual clauses or unsupported commitments.

**4\. Design Requirements**

Maintain complete visual consistency with the Privacy Policy page, including:

* Page background  
* Header structure  
* Logo placement  
* Typography  
* Heading size  
* Content width  
* Horizontal and vertical spacing  
* Brand colors  
* Theme-aware styling

Reuse existing components and design tokens.

Do not introduce unnecessary page-specific styling or duplicate layout code.

**5\. Responsive Design**

Ensure the page works correctly on:

* Desktop  
* Tablet  
* Mobile

Requirements:

* No horizontal overflow.  
* No overlapping elements.  
* Readable typography.  
* Responsive content width and padding.  
* Consistent behaviour with the Privacy Policy page.

**6\. Theme Support**

* Support the existing light and dark themes.  
* Reuse the global Opero theme provider.  
* Preserve the user's existing theme preference.  
* Maintain appropriate text and background contrast.

**7\. Accessibility**

* Use a single primary `h1` heading.  
* Use semantic page structure.  
* Ensure the logo link has an accessible name.  
* Support keyboard navigation.  
* Preserve visible focus indicators.  
* Maintain readable text contrast.

**8\. Page Metadata**

Configure appropriate page metadata:

* Title: `Terms of Service | Opero`  
* Description: `Terms of Service information for Opero.`

Follow the existing Next.js metadata conventions.

**9\. Authentication Form Integration**

* Inspect existing Terms of Service links in authentication forms.  
* Confirm they navigate to `/terms-of-service`.  
* Correct broken route references only if necessary.  
* Preserve the existing Terms acceptance checkbox and validation behaviour.  
* Ensure users can access both legal pages without authentication.  
* Do not modify registration or login logic.

**10\. Shared Layout Verification**

Confirm that both legal pages:

* Reuse the same shared legal page layout.  
* Maintain consistent branding and styling.  
* Do not contain unnecessary duplicated components.  
* Remain independent of the Auth Layout and Dashboard Layout.  
* Can support complete legal content in the future without major layout changes.

#### **Testing**

**Terms of Service Page:**

* `/terms-of-service` loads without a 404 or runtime error.  
* The correct title and placeholder message appear.  
* Opero logo is displayed correctly.  
* Logo navigation to `/` works.  
* The page is accessible while signed out.  
* The page remains accessible while signed in.  
* Existing Terms of Service links navigate correctly.  
* Desktop, tablet and mobile layouts render correctly.  
* Light and dark themes render correctly.  
* Keyboard navigation and focus indicators work.  
* Page metadata is correct.

**Combined Priority 9 Regression:**

* Privacy Policy page still works correctly.  
* Terms of Service page works correctly.  
* Both pages maintain consistent visual design.  
* Both pages reuse the shared legal page layout.  
* Authentication form legal links work correctly.  
* Registration Terms acceptance behaviour remains unchanged.  
* Login and Register pages remain accessible.  
* No authentication or session behaviour is changed.  
* No new console or runtime errors.

**Code Quality:**

* Run `npx tsc --noEmit`.  
* Run scoped ESLint on Priority 9 files.  
* Run full-project lint and distinguish existing baseline errors from newly introduced errors.  
* Do not fix unrelated baseline errors without approval.

Reuse existing test evidence where applicable.

Do not request verification emails, create new test accounts, change Supabase settings or execute SQL.

#### **Expected Output**

* A fully functional `/terms-of-service` static placeholder page.  
* Both legal pages share a reusable, consistent layout.  
* Responsive design with light and dark theme support.  
* Working legal links from authentication forms.  
* Existing authentication behaviour remains unchanged.  
* No newly introduced TypeScript or ESLint errors.  
* Priority 9 implementation and testing report.

Report changed files, test results and any remaining limitations.

Do not mark Priority 9 complete or begin Priority 10 until the final report is reviewed and approved.

---



## **Priority 10 — Session & Security**

**Objective:**

Implement secure and reliable authentication session management, server-side route protection, authenticated-user redirects, automatic session refresh, logout and authentication security verification for Opero.

Extend the existing Next.js App Router and Supabase SSR authentication architecture without breaking previously completed authentication modules.

### **Existing Authentication Architecture**

The implementation must preserve:

* Supabase Auth and `@supabase/ssr`  
* Existing server and browser Supabase clients  
* Existing authentication helper functions  
* Email/password authentication  
* Google OAuth authentication  
* Remember Me functionality  
* Forgot Password functionality  
* Password recovery authorization grants  
* Secure Reset Password flow  
* PKCE-based email verification  
* Signed signup verification markers  
* Signed verification success markers  
* Existing authentication callback routes  
* Existing light and dark theme preferences

### **General Security Requirements**

* Never trust authentication state based only on cookie presence.  
* Never use unverified JWT payloads as proof of authentication.  
* Do not use `getSession()` alone as the server-side authorization authority.  
* Use a trusted Supabase authentication validation method supported by the installed SDK version.  
* Do not expose service-role keys, signing secrets, passwords, access tokens or refresh tokens.  
* Do not log raw authentication cookies, authorization codes or JWTs.  
* Preserve existing Supabase Row Level Security policies.  
* Middleware route protection must not replace server-side authorization or database RLS.  
* Fail closed when authentication cannot be safely established.  
* Distinguish missing or invalid sessions from temporary infrastructure failures where possible.  
* Do not silently weaken existing security controls.  
* Do not introduce unnecessary dependencies or architectural changes.  
* Follow the existing project architecture, `context.md` and `rules.md`.

### **Scope**

* Middleware and session validation  
* Dashboard route protection  
* Authenticated-user redirects  
* Session refresh and persistence  
* Secure logout  
* Cookie and JWT security audit  
* Essential authentication security testing

### **Out of Scope**

* Multi-factor authentication  
* Device management dashboard  
* Advanced session management UI  
* Custom JWT implementation  
* Custom authentication provider  
* Account deletion  
* Role-based workspace authorization  
* Advanced audit logging  
* Complete production penetration testing  
* Full authentication regression suite reserved for Priority 11

Do not modify Supabase settings, execute SQL, change email templates or introduce database migrations without explicit approval.

---

### **Task 10.1 — Audit and Harden Middleware**

**Goal:**

Inspect and extend the existing middleware and Supabase SSR session infrastructure to provide a reliable foundation for route protection and session refresh.

#### **Requirements**

**1\. Existing Architecture Investigation**

Before modifying code, inspect:

* Installed Next.js version  
* Installed `@supabase/ssr` version  
* Installed `@supabase/supabase-js` version  
* Existing `middleware.ts` or version-appropriate middleware entry point  
* Existing middleware session helper  
* Server Supabase client  
* Browser Supabase client  
* Authentication helper functions  
* Login and registration server actions  
* Remember Me implementation  
* Google OAuth callback  
* Password recovery callback  
* Email verification callback  
* Existing cookie configuration

Identify the current session validation, cookie handling and token refresh behaviour.

Do not assume middleware is still the original Task 3.6 skeleton.

Preserve all security-related changes introduced during previous priorities.

If the installed Next.js version uses a newer middleware convention, report the compatibility implications before performing a migration. Do not rename or restructure middleware unnecessarily.

**2\. Supabase SSR Middleware Client**

Use the existing Supabase SSR architecture and `createServerClient` from `@supabase/ssr`.

Requirements:

* Read authentication cookies from the incoming request.  
* Use the supported cookie adapter for the installed SSR package version.  
* Support reading and writing multiple cookies, including chunked authentication cookies.  
* Make refreshed authentication cookies available to downstream server components when required.  
* Propagate updated cookies to the outgoing browser response.  
* Preserve cookie options and existing Remember Me behaviour.  
* Preserve unrelated cookies and preferences.

Do not introduce a service-role client into middleware.

**3\. Trusted Authentication Validation**

Implement or reuse a trusted authentication validation mechanism.

Use `supabase.auth.getUser()` or another supported, appropriately verified Supabase method when suitable for the installed SDK and security requirements.

Requirements:

* Do not trust raw cookie values.  
* Do not authorize protected access using `getSession()` alone.  
* Do not authorize protected access using an unverified decoded JWT.  
* Distinguish a verified authenticated user from an unauthenticated request.  
* Handle missing, malformed, expired and revoked session conditions safely.  
* Document the limitations of the selected validation method, including token revocation behaviour where applicable.

Avoid unnecessary duplicate authentication requests when existing trusted results can be safely reused.

**4\. Middleware Response and Cookie Handling**

Ensure middleware preserves authentication cookie changes across:

* Normal responses  
* Redirect responses  
* Existing verification callback forwarding  
* Session refresh responses  
* Authentication failure handling

Do not create a replacement response that accidentally discards updated Supabase cookies.

Preserve existing security headers, including applicable verification-route cache and referrer protections.

Do not cache or share personalized authenticated responses across users.

**5\. Middleware Matcher**

Inspect and configure middleware matching appropriately.

Requirements:

* Include protected application routes.  
* Include authentication pages requiring redirect decisions.  
* Preserve existing callback and verification processing.  
* Exclude unnecessary static assets, framework assets, images and other irrelevant requests where safe.  
* Avoid running unnecessary authentication validation for static public content.  
* Do not accidentally exclude protected routes or sensitive server endpoints.

Document which routes are included and excluded.

**6\. Error Handling**

Handle expected authentication errors safely.

Requirements:

* Missing session must not cause an unhandled exception.  
* Invalid authentication state must not authorize protected access.  
* Temporary Supabase or network failures must not expose protected content.  
* Do not automatically destroy a potentially recoverable session solely because of a temporary infrastructure failure.  
* Avoid redirect loops and repeated authentication attempts.  
* Do not expose raw provider error details to users.

Use sanitized diagnostic logging only when necessary.

**7\. Existing Authentication Flow Preservation**

Preserve existing handling for:

* `/auth/callback`  
* `/auth/confirm`  
* `/auth/verify-email`  
* `/verify-email`  
* `/verify-email/clear`  
* `/verify-email/clear-fragment`  
* `/reset-password`  
* Existing Reset Password success, expired and invalid-state routes

Inspect the actual project routes and include any additional existing authentication processing endpoints.

Do not apply generic authenticated-user redirects to callback or cleanup routes.

#### **Testing**

Verify:

* Middleware loads without runtime errors.  
* Supabase SSR client uses the supported cookie adapter.  
* Missing authentication cookies are handled safely.  
* Invalid authentication cookies do not produce trusted authentication state.  
* A valid existing session can be recognized.  
* Cookie updates are preserved when responses are returned.  
* Existing callback routes retain their expected behaviour.  
* Verification-specific security headers remain intact.  
* Public legal pages remain accessible.  
* Static assets load correctly.  
* TypeScript and scoped ESLint checks pass.

Full dashboard route enforcement belongs to Task 10.2.

#### **Expected Output**

* Audited and hardened middleware/session infrastructure.  
* Trusted authentication validation.  
* Reliable SSR cookie propagation.  
* Preserved authentication callbacks and security controls.  
* Documented matcher and validation strategy.  
* No newly introduced TypeScript or ESLint errors.

Report the existing architecture, implementation decisions, changed files, test evidence and limitations.

Do not begin Task 10.2 until Task 10.1 is reviewed and approved.

---

### **Task 10.2 — Enforce Protected Dashboard Routes**

**Goal:**

Prevent unauthenticated users from accessing protected Opero application pages.

#### **Requirements**

**1\. Protected Route Inventory**

Inspect the existing `app/(dashboard)/` route group and identify all actual public URL paths.

Requirements:

* Protect `/dashboard`.  
* Protect all other existing routes belonging to the dashboard route group.  
* Include applicable nested routes.  
* Establish a maintainable convention for protecting future dashboard routes.

Next.js route groups do not appear in browser URLs.

Do not attempt to protect routes by matching the literal `/(dashboard)/` URL.

Document the actual protected route inventory before implementation.

**2\. Middleware Route Enforcement**

For protected page requests:

* Validate authentication using the trusted mechanism established in Task 10.1.  
* Allow authenticated users with a valid session to continue.  
* Redirect unauthenticated users to `/login`.  
* Attempt supported session refresh when appropriate.  
* Do not render protected content before authentication is established.  
* Preserve required authentication cookie updates on redirects.

Do not rely on client-side redirects as the primary security mechanism.

**3\. Server-Side Authorization Boundary**

Implement or verify an appropriate server-side authentication guard for protected application access.

Requirements:

* Do not rely exclusively on middleware.  
* Protect sensitive server-side data access.  
* Verify authentication within applicable protected server actions and route handlers.  
* Use the existing trusted authentication helpers where appropriate.  
* Ensure future sensitive data operations can enforce user and workspace authorization.

A protected layout may provide an additional page-level guard, but it must not be treated as the sole authorization boundary for sensitive data access.

Do not implement workspace role authorization in this task.

**4\. Public Route Preservation**

Keep existing public routes accessible without authentication, including:

* `/`  
* `/login`  
* `/register`  
* `/forgot-password`  
* `/reset-password`  
* `/verify-email`  
* `/privacy-policy`  
* `/terms-of-service`

Preserve existing authentication callback, recovery and verification-processing routes.

Public access to recovery and verification pages does not authorize their sensitive operations.

Their existing server-side authorization requirements must remain intact.

**5\. Redirect Behaviour**

* Redirect unauthenticated protected-page requests to `/login`.  
* Avoid redirect loops.  
* Do not expose sensitive URL parameters.  
* Do not introduce arbitrary external redirect destinations.  
* Preserve existing login success navigation to `/dashboard`.

A return-to or `next` parameter is not required for this task.

Do not introduce one unless explicitly approved and securely validated.

**6\. Protected Content Rendering**

Ensure:

* No flash of protected dashboard content while signed out.  
* No protected user information in unauthorized responses.  
* No protected data returned solely because a client-side layout is hidden.  
* Browser refresh and direct URL navigation enforce the same protection.  
* Client-side navigation cannot bypass server-side authorization.

#### **Testing**

Verify:

* Signed-out `/dashboard` redirects to `/login`.  
* Signed-out access to each existing protected route is rejected.  
* Nested protected routes follow the same rule.  
* Authenticated users can access `/dashboard`.  
* Authenticated users can access other existing protected routes.  
* Refreshing a protected page preserves valid authenticated access.  
* Direct URL access and client-side navigation enforce protection.  
* Invalid authentication cookies do not authorize access.  
* Public landing and legal pages remain accessible.  
* Authentication callback and recovery routes remain functional.  
* No redirect loops or protected-content flash.  
* TypeScript and scoped ESLint checks pass.

Use existing test accounts.

Do not create accounts or request verification emails.

#### **Expected Output**

* Dashboard routes are protected before unauthorized content renders.  
* Authenticated users retain normal access.  
* Protected server-side access does not rely solely on middleware.  
* Public and authentication-processing routes remain accessible as intended.  
* Maintainable protected-route configuration.

Report changed files, protected route inventory, test results and limitations.

Do not begin Task 10.3 until Task 10.2 is reviewed and approved.

---

### **Task 10.3 — Implement Authenticated-User Redirects**

**Goal:**

Prevent authenticated users from unnecessarily accessing guest-only authentication pages while preserving legitimate password recovery and email verification flows.

#### **Requirements**

**1\. Guest-Only Routes**

Apply authenticated-user redirect behaviour to:

* `/login`  
* `/register`  
* `/forgot-password`

If a valid authenticated session exists, redirect the user to `/dashboard`.

If no valid authenticated session exists, allow the requested page to render.

Use trusted server-side authentication validation.

**2\. Existing Redirect Logic**

Inspect the existing server-side redirects in Login and Register pages.

Requirements:

* Preserve their existing security behaviour.  
* Avoid conflicting redirect decisions.  
* Avoid unnecessary duplicated authentication requests.  
* Do not remove existing server-side protections solely because middleware now performs redirects.

Consolidate duplicated logic only when safe and justified.

**3\. Password Recovery Exception**

Do not automatically redirect authenticated users away from:

* `/reset-password`  
* Existing Reset Password success routes  
* Existing Reset Password expired routes  
* Existing Reset Password invalid-state routes  
* `/auth/confirm`

The password recovery process may establish an authenticated Supabase session.

A valid Supabase session alone must not authorize password recovery.

Preserve:

* Existing recovery authorization grants  
* User and session binding  
* Signed recovery markers  
* Single-use grant enforcement  
* Password update authorization  
* Recovery completion and cleanup behaviour

Do not modify the recovery architecture in this task.

**4\. Email Verification Exception**

Do not automatically redirect authenticated users away from `/verify-email`.

Preserve the approved Priority 8 behaviour:

* A trusted verification success marker may display the success state.  
* Direct access without trusted verification context displays unavailable.  
* Invalid or reused links fail safely.  
* Existing authenticated sessions are preserved.  
* A normal authenticated session does not prove successful email verification.  
* The user can navigate to `/dashboard` using the existing success action.

Preserve `/auth/verify-email` and verification cleanup routes.

Do not bypass the trusted verification result page through a generic middleware redirect.

**5\. Google OAuth Exception**

Preserve `/auth/callback` processing.

Do not redirect away from the callback before its existing authorization-code handling completes.

Do not change Google OAuth account creation behaviour or provider configuration.

**6\. Public Pages**

Authenticated and unauthenticated users must both be able to access:

* `/`  
* `/privacy-policy`  
* `/terms-of-service`

Do not apply guest-only redirects to public legal pages.

#### **Testing**

Verify:

* Signed-out `/login` renders normally.  
* Signed-out `/register` renders normally.  
* Signed-out `/forgot-password` renders normally.  
* Authenticated `/login` redirects to `/dashboard`.  
* Authenticated `/register` redirects to `/dashboard`.  
* Authenticated `/forgot-password` redirects to `/dashboard`.  
* Authenticated direct `/reset-password` follows the existing recovery authorization gate.  
* Authenticated direct `/verify-email` follows the existing verification state rules.  
* Invalid verification input does not replace or destroy an existing session.  
* Callback and cleanup routes are not intercepted by guest-only redirects.  
* Both legal pages remain accessible while authenticated.  
* No redirect loops.  
* TypeScript and scoped ESLint checks pass.

Reuse previous test evidence where appropriate.

Do not request new recovery or verification emails unless explicitly approved.

#### **Expected Output**

* Guest-only routes redirect authenticated users correctly.  
* Password recovery and email verification exceptions remain functional.  
* Existing authenticated sessions are preserved.  
* Public pages remain accessible.  
* No conflicting authentication redirects.

Report changed files, redirect rules, test results and limitations.

Do not begin Task 10.4 until Task 10.3 is reviewed and approved.

---

### **Task 10.4 — Verify Session Refresh and Persistence**

**Goal:**

Ensure Supabase SSR refreshes authentication sessions when necessary and preserves the intended session persistence behaviour.

#### **Requirements**

**1\. Existing Refresh Mechanism**

Inspect the session validation and refresh infrastructure established in Task 10.1.

Requirements:

* Confirm the supported Supabase SSR refresh mechanism is invoked through the existing middleware/session helper.  
* Reuse the existing session helper where possible.  
* Do not introduce a duplicate refresh system.  
* Do not force token refresh on every request.  
* Do not implement a custom refresh-token rotation mechanism.

**2\. Automatic Session Refresh**

When an access token expires or requires refresh:

* Allow Supabase to refresh the session using its supported mechanism.  
* Preserve authentication when a valid refresh token exists.  
* Propagate refreshed cookies to the request and response as required.  
* Ensure downstream server components receive the appropriate authentication state.  
* Ensure subsequent browser requests use the updated session.

Do not expose refreshed tokens to application logs or user-facing output.

**3\. Unrecoverable Session Handling**

If the session cannot be restored because authentication is no longer valid:

* Reject protected access.  
* Redirect protected-page requests to `/login`.  
* Handle stale or invalid authentication cookies safely.  
* Use supported Supabase cookie handling.  
* Avoid redirect loops.

Do not treat every temporary network failure as proof that a refresh token is invalid.

Do not unnecessarily clear a potentially valid session during temporary service failures.

**4\. Remember Me Compatibility**

Preserve the existing Remember Me functionality.

Inspect and verify:

* Remember Me enabled persistence behaviour.  
* Remember Me disabled browser-session behaviour.  
* Cookie expiry and persistence options.  
* Preference handling during session refresh.  
* Behaviour after page refresh and navigation.  
* Behaviour after closing and reopening the browser, where testable.

Do not change the selected persistence policy without approval.

Do not claim browser-session cookies always disappear after closing a browser. Browser session restoration may affect that behaviour.

Document any browser-specific limitations.

**5\. Concurrent Requests**

Inspect the handling of simultaneous authenticated requests.

Requirements:

* Avoid unnecessary duplicate refresh operations introduced by application code.  
* Preserve supported Supabase refresh-token rotation behaviour.  
* Avoid overwriting newer cookies with stale authentication responses where reasonably preventable.  
* Do not introduce custom synchronization infrastructure without an identified requirement.

Document remaining concurrency limitations.

**6\. Session Expiry Terminology**

Distinguish:

* Access-token expiry  
* Refresh-token validity  
* Browser-cookie expiry  
* Application session persistence  
* Provider-side session revocation

An expired access token does not automatically mean the user must sign in again.

Redirect to Login when the session cannot be validly restored.

#### **Testing**

Verify:

* Valid authenticated sessions survive page refresh.  
* Sessions survive navigation between existing protected routes.  
* Remember Me preference remains unchanged.  
* Middleware and SSR client support refresh cookie propagation.  
* Valid refresh behaviour is confirmed through controlled runtime testing where feasible.  
* Invalid or unrecoverable authentication cannot access protected routes.  
* Temporary authentication failures do not expose protected content.  
* No raw authentication tokens appear in logs.  
* TypeScript and scoped ESLint checks pass.

Do not change Supabase JWT expiry settings merely to accelerate testing.

Do not forge JWTs or expose real authentication tokens.

Do not invalidate shared development sessions without approval.

If actual token refresh or expiry cannot be reproduced within the available testing time, report it as NOT TESTED or DEFERRED rather than claiming a runtime PASS.

#### **Expected Output**

* Reliable Supabase SSR session refresh infrastructure.  
* Correct authentication cookie propagation.  
* Preserved Remember Me functionality.  
* Safe handling of unrecoverable sessions.  
* Documented runtime evidence and refresh limitations.

Report changed files, or explicitly report if no implementation changes were required.

Do not begin Task 10.5 until Task 10.4 is reviewed and approved.

---

### **Task 10.5 — Implement Secure Logout**

**Goal:**

Allow authenticated users to securely sign out of Opero and prevent subsequent unauthorized access to protected routes.

#### **Requirements**

**1\. Logout Server Action**

Create or update:

`/actions/auth/sign-out.ts`

Follow the existing project architecture and server-action conventions.

Requirements:

* Use `"use server"`.  
* Use the existing server-side Supabase client.  
* Call the supported `supabase.auth.signOut()` method.  
* Use current-session/local sign-out scope unless a different logout policy is explicitly approved.  
* Do not use a service-role client.  
* Do not require passwords or authentication tokens as client-provided arguments.

Use a consistent action result or redirect contract.

**2\. Session and Cookie Cleanup**

On successful logout:

* Clear the current browser's Supabase authentication state using supported SSR cookie handling.  
* Ensure applicable chunked authentication cookies are removed.  
* Clear authentication-specific Remember Me preferences where appropriate.  
* Preserve unrelated preferences, including the selected light or dark theme.  
* Ensure stale authentication markers cannot authorize future sensitive operations.

Inspect existing recovery and verification marker cleanup requirements.

Clear applicable authentication-specific markers using existing safe helpers where appropriate.

Do not manually delete every application cookie.

Do not introduce unnecessary database operations.

**3\. Logout Scope**

Normal Logout should sign out the current session.

Do not automatically sign the user out of every device unless that behaviour is explicitly approved.

Document the distinction between:

* Current-session logout  
* Global logout  
* Refresh-token revocation  
* Remaining validity of already-issued access tokens

Do not claim logout instantly revokes every previously issued JWT.

**4\. Dashboard Logout Integration**

Connect the existing Logout button on the Dashboard placeholder to the server action.

Requirements:

* Preserve the existing Dashboard design.  
* Show a loading state where appropriate.  
* Prevent duplicate submissions.  
* Redirect to `/login` after successful logout.  
* Handle logout failures safely.  
* Do not display a false success state.

Do not redesign the Dashboard or implement a new Settings page.

**5\. Error Handling**

Handle:

* Missing or already-invalid session  
* Repeated logout requests  
* Temporary network failures  
* Supabase sign-out errors  
* Unexpected server failures

For a temporary failure, do not claim that the remote session has been revoked unless confirmed.

Provide a safe user-facing message and retry option where necessary.

Do not expose raw Supabase errors.

**6\. Post-Logout Route Protection**

After successful logout:

* `/dashboard` must require authentication.  
* Other protected routes must require authentication.  
* `/login` must render normally.  
* Refreshing a previously protected page must not restore access.  
* Browser Back navigation must not permit new protected data access or actions.

Inspect stale browser history or cached UI behaviour.

Distinguish previously rendered browser content from newly authorized server access.

Prevent stale protected content from remaining usable where reasonably possible.

#### **Testing**

Verify:

* Existing authenticated user can click Logout.  
* Logout enters the expected loading state.  
* Duplicate logout requests are prevented or handled safely.  
* Successful logout redirects to `/login`.  
* Supabase authentication cookies are cleared.  
* Authentication tokens are not left in localStorage or sessionStorage.  
* Theme preference remains unchanged.  
* Direct `/dashboard` access redirects to `/login`.  
* Other protected routes reject access.  
* Refreshing or revisiting protected pages does not restore authentication.  
* Browser Back does not allow protected operations.  
* Repeated logout is handled safely.  
* User can sign in again successfully.  
* Logout error handling is verified where feasible.  
* TypeScript and scoped ESLint checks pass.

Use an existing verified account.

Do not create a new account or request authentication emails.

#### **Expected Output**

* Secure logout server action.  
* Functional Dashboard Logout button.  
* Current-session authentication cleanup.  
* Redirect to Login after successful logout.  
* Protected routes reject access after logout.  
* Existing non-authentication preferences remain intact.

Report changed files, logout scope, test results and limitations.

Do not begin Task 10.6 until Task 10.5 is reviewed and approved.

---

### **Task 10.6 — Audit Cookie, JWT and Session Security**

**Goal:**

Inspect the existing Supabase SSR authentication storage and verify that Opero follows security practices appropriate to its architecture.

Identify genuine security weaknesses without introducing incompatible cookie settings or unnecessary authentication redesign.

#### **Requirements**

**1\. Authentication Cookie Inventory**

Inspect authentication cookies after signing in with an existing test account.

Document:

* Cookie purpose  
* Authentication versus preference cookies  
* Domain  
* Path  
* Expiry or session persistence  
* HttpOnly flag  
* Secure flag  
* SameSite configuration  
* Chunked-cookie handling

Never include raw cookie values in the report.

**2\. HttpOnly Compatibility Investigation**

Review the existing Supabase SSR browser-client architecture.

Determine:

* Whether authentication cookies are accessible to browser JavaScript.  
* Whether the installed Supabase SSR browser client requires access to those cookies.  
* Whether forcing HttpOnly would break browser authentication or token refresh.  
* Which application-owned security cookies can safely remain HttpOnly.

Do not automatically force HttpOnly onto Supabase authentication cookies.

If standard Supabase SSR behaviour requires JavaScript-accessible authentication cookies:

* Document the architecture limitation.  
* Document the associated XSS risk.  
* Confirm that application-owned sensitive authorization markers remain protected appropriately.  
* Recommend compatible mitigation measures.  
* Do not claim that all authentication cookies are HttpOnly.

A migration to a server-only authentication architecture requires separate approval.

**3\. Application-Owned Security Cookies**

Inspect existing application-owned authentication cookies, including:

* Remember Me preference cookie  
* Password recovery authorization marker  
* Password recovery completion marker  
* Password recovery expiry marker  
* Signup verification marker  
* Email verification success marker

Verify applicable security properties:

* HttpOnly where appropriate  
* Secure in HTTPS production  
* Appropriate SameSite configuration  
* Appropriate cookie path  
* Appropriate expiry  
* Signature verification  
* Purpose separation  
* User and session binding where required  
* Safe invalid-marker cleanup

Do not weaken existing marker protections.

Do not generate or expose signing secrets during testing.

**4\. Browser Storage Audit**

Inspect:

* localStorage  
* sessionStorage  
* Relevant application-managed browser storage

Confirm that Opero does not separately store:

* Raw access tokens  
* Raw refresh tokens  
* Passwords  
* Recovery authorization secrets  
* Supabase service-role keys

Theme preferences and other non-sensitive application settings are permitted.

Do not remove unrelated browser storage.

**5\. Production Cookie Security**

Inspect production cookie configuration.

Requirements:

* Authentication cookies must use appropriate Secure handling for HTTPS deployment.  
* Cookie domain and path must not be unnecessarily broad.  
* SameSite configuration must be compatible with legitimate OAuth and email callback flows.  
* Do not introduce cookie flags that break authentication redirects.

Distinguish localhost HTTP behaviour from deployed HTTPS behaviour.

If an approved Vercel deployment is available, verify production flags using an existing test account.

Do not deploy, change environment variables or modify production settings without approval.

If production runtime testing is unavailable, report the result as CODE REVIEW, NOT TESTED or DEFERRED as appropriate.

**6\. JWT Validation and Exposure Audit**

Inspect authentication validation throughout the application.

Verify:

* Protected access does not trust an unverified JWT.  
* JWT payload decoding is not treated as authentication verification.  
* User identity is obtained from trusted Supabase validation.  
* Session identifiers used by existing recovery and verification markers are derived from appropriately validated authentication context.  
* Raw JWTs are not unnecessarily passed to UI components.  
* Raw tokens are not exposed in URLs, error messages or logs.  
* No custom insecure JWT validation mechanism exists.

Do not paste or print real JWTs in reports.

**7\. Secret and Client Boundary Audit**

Inspect relevant authentication code and configuration.

Verify:

* Supabase service-role client remains server-only.  
* `SUPABASE_SERVICE_ROLE_KEY` is not exposed through public environment variables.  
* Existing signing secrets remain server-only.  
* No secret is embedded in browser bundles through application imports.  
* `.env.local` is excluded from version control.  
* Public Supabase keys are distinguished from privileged secret keys.

Do not print environment variable values.

If evidence of secret exposure is found, stop and report it immediately without reproducing the secret.

**8\. Server-Side Authorization and RLS Review**

Inspect existing authentication-related authorization boundaries.

Verify:

* Middleware is not the sole authorization mechanism.  
* Sensitive server actions validate authentication and required authorization context.  
* Existing recovery grant operations remain appropriately restricted.  
* Existing profile RLS protections remain in place.  
* No new broad database access permissions were introduced.

Review previously documented concerns about profile table privileges and recovery grant permissions.

Use existing migration files and available previous evidence.

If live database permission inspection is necessary, request approval before executing read-only SQL.

Do not execute database modifications in this task without approval.

**9\. XSS, CSRF and Redirect Security Review**

Perform a focused authentication security review.

Inspect:

* Unsafe rendering of user-controlled HTML  
* Authentication token exposure through client-side code  
* State-changing authentication actions  
* Applicable Origin and CSRF protections  
* Cookie SameSite behaviour  
* OAuth callback validation  
* Open redirect risks  
* Sensitive callback URL cleanup  
* Applicable cache and referrer protections

Do not introduce a broad Content Security Policy or unrelated security middleware without compatibility review.

Document actual findings and practical mitigation recommendations.

**10\. Existing Lint Baseline**

Review the existing authentication-form lint errors:

* `login-form.tsx` — `react-hooks/set-state-in-effect`  
* `register-form.tsx` — `react-hooks/set-state-in-effect`

Identify their causes and potential effect on authentication UI behaviour.

Do not suppress lint rules or disable checks.

Report the smallest safe correction if a fix is appropriate.

Obtain approval before modifying unrelated authentication-form behaviour.

#### **Testing and Audit Report**

Classify each security check using:

* PASS  
* FAIL  
* NOT TESTED  
* NOT APPLICABLE  
* DEFERRED  
* BLOCKED

Identify evidence type:

* MANUAL  
* AUTOMATED  
* CODE REVIEW  
* PREVIOUS EVIDENCE

For each finding, report:

* Affected component  
* Observed behaviour  
* Security impact  
* Severity  
* Recommended action  
* Whether implementation changes are required

Separate confirmed vulnerabilities from architecture limitations and unverified concerns.

Do not mark a security requirement as passed solely because no vulnerability was observed.

#### **Expected Output**

* Authentication cookie inventory without secret values.  
* HttpOnly compatibility assessment.  
* Browser storage security assessment.  
* Production cookie security assessment.  
* JWT and server-side validation review.  
* Secret exposure review.  
* Existing authorization and RLS concerns documented.  
* Confirmed security findings and recommended actions.  
* No unnecessary authentication architecture changes.

If a critical security defect is discovered, stop and report it before proceeding.

Do not begin Task 10.7 until Task 10.6 is reviewed and approved.

---

### **Task 10.7 — Essential Session and Security Testing**

**Goal:**

Verify the completed Priority 10 implementation through focused authentication, route protection, session refresh, logout and security regression testing.

Reuse applicable previous evidence and avoid unnecessary repeated testing.

Full authentication regression remains part of Priority 11\.

#### **Testing Rules**

* Use existing verified test accounts where possible.  
* Use an isolated browser profile when testing unauthenticated access.  
* Do not expose account passwords or authentication tokens.  
* Do not create new accounts unnecessarily.  
* Do not request verification or recovery emails without approval.  
* Do not change Supabase settings to accelerate testing.  
* Do not execute SQL without approval.  
* Do not modify application code during testing without reporting the defect and receiving approval.  
* Do not claim unexecuted scenarios passed.  
* Stop and report critical security defects immediately.

---

#### **Stage A — Core Session and Route Protection**

**Test Group 1 — Unauthenticated Access**

Verify:

* Direct `/dashboard` access redirects to `/login`.  
* Existing protected routes reject unauthenticated access.  
* Nested protected routes reject unauthenticated access.  
* Refreshing a protected URL does not bypass authentication.  
* No protected-content flash occurs.  
* Public landing page remains accessible.  
* Privacy Policy remains accessible.  
* Terms of Service remains accessible.  
* Login, Register and Forgot Password remain accessible.  
* Reset Password and Verify Email retain their existing safe direct-access states.

**Test Group 2 — Authenticated Access**

Using an existing verified account, verify:

* Successful login redirects to `/dashboard`.  
* Protected routes are accessible.  
* Refreshing Dashboard preserves authentication.  
* Navigation between protected routes preserves authentication.  
* `/login` redirects to `/dashboard`.  
* `/register` redirects to `/dashboard`.  
* `/forgot-password` redirects to `/dashboard`.  
* Public legal pages remain accessible.  
* Returning from public pages preserves the existing session.

**Test Group 3 — Logout**

Verify:

* Dashboard Logout button works.  
* Successful logout redirects to `/login`.  
* Authentication cookies are cleared.  
* Protected routes reject subsequent access.  
* Browser refresh does not restore the logged-out session.  
* Browser Back does not permit protected operations.  
* Theme preference remains unchanged.  
* Signing in again works correctly.

---

#### **Stage B — Session Security and Authentication Exceptions**

**Test Group 4 — Session Refresh and Persistence**

Verify:

* Valid sessions survive navigation and refresh.  
* Remember Me enabled behaviour is preserved.  
* Remember Me disabled behaviour is preserved.  
* Supported automatic session refresh works when required.  
* Updated cookies are propagated correctly.  
* Unrecoverable sessions cannot access protected routes.  
* Temporary authentication failures fail safely.

Use controlled runtime evidence where feasible.

Document unexecuted expiry, refresh and concurrency scenarios.

**Test Group 5 — Invalid Authentication State**

Verify safe behaviour for:

* Missing authentication cookies  
* Malformed authentication cookies  
* Invalid session state  
* Expired access token with valid refresh capability  
* Unrecoverable expired session  
* Invalid or revoked refresh token, where safely testable

Ensure invalid authentication does not expose protected content.

Do not forge real authentication credentials or modify shared Supabase settings.

**Test Group 6 — Password Recovery Regression**

Verify:

* Direct `/reset-password` without valid recovery authorization remains blocked.  
* An ordinary authenticated session cannot authorize a recovery password update.  
* Existing recovery success, expired and invalid-state routes retain their safe behaviour.  
* `/auth/confirm` is not incorrectly intercepted by middleware.  
* Existing recovery marker validation remains intact.  
* Existing single-use grant enforcement is preserved.

Reuse accepted Priority 7 evidence where applicable.

A new live recovery email is not required unless a specific regression needs investigation and approval is provided.

**Test Group 7 — Email Verification Regression**

Verify:

* Direct `/verify-email` without trusted context displays unavailable.  
* An ordinary authenticated session does not display false verification success.  
* Invalid and malformed verification inputs fail safely.  
* Existing authenticated sessions are preserved.  
* `/auth/verify-email` is not incorrectly intercepted.  
* Verification cleanup routes remain functional.  
* Existing verification security headers remain intact.  
* Existing signup marker and PKCE fingerprint validation remain enforced.

Reuse accepted Priority 8 evidence where applicable.

A new verification email is not required unless a specific regression needs investigation and approval is provided.

**Test Group 8 — Google OAuth Regression**

Verify:

* Existing Google OAuth controls remain available.  
* `/auth/callback` is not incorrectly intercepted by middleware.  
* Missing or invalid callback input fails safely.  
* Existing OAuth redirect configuration is preserved.

Perform a live OAuth sign-in using an existing authorized test account only if available and approved.

Do not create an unintended new Google OAuth account.

---

#### **Stage C — Security Audit and Completion**

**Test Group 9 — Cookie and JWT Security**

Consolidate Task 10.6 evidence for:

* Authentication cookie configuration  
* HttpOnly compatibility  
* Secure cookie configuration  
* SameSite behaviour  
* Authentication marker protection  
* Browser storage  
* JWT validation  
* Secret exposure  
* Server-side authorization  
* Existing RLS concerns

Distinguish local runtime evidence from production runtime evidence.

**Test Group 10 — Previously Deferred Security Tests**

Review deferred findings from Priority 7 and Priority 8, including:

Password recovery:

* Recovery grant user/session mismatch  
* Concurrent grant consumption  
* Expired grant enforcement  
* Completion-marker session binding  
* Cleanup retry and unrelated-session preservation  
* Temporary provider or network failures

Email verification:

* Stale PKCE fingerprint rejection  
* Expired signup-marker handling  
* Stale-success marker with reused-link fragment  
* Cross-account valid-code replacement  
* Cross-browser PKCE failure  
* Simultaneous authorization-code processing  
* Real OTP expiry  
* Temporary provider or network failures

Determine which checks can be completed safely using existing evidence or isolated tests.

Do not silently mark remaining scenarios as passed.

For tests requiring additional accounts, authentication emails, SQL, extended waiting or provider configuration changes, report the required setup and request approval before execution.

Document remaining scenarios for Priority 11 or pre-production security validation.

**Test Group 11 — Code Quality**

Run:

* `npx tsc --noEmit`  
* Scoped ESLint on Priority 10 files  
* Full-project `npm run lint`

Distinguish:

* New Priority 10 defects  
* Existing baseline errors  
* Previously documented warnings

Do not suppress lint rules or hide failing checks.

Report the actual command results.

**Test Group 12 — Final Completion Report**

Provide a consolidated report containing:

1. Completed Priority 10 tasks.  
2. Middleware architecture and matcher configuration.  
3. Protected route inventory.  
4. Authenticated-user redirect rules.  
5. Password recovery and verification exceptions.  
6. Session validation and refresh behaviour.  
7. Remember Me compatibility.  
8. Logout implementation and scope.  
9. Cookie and JWT security findings.  
10. Server-side authorization and RLS findings.  
11. Authentication regression results.  
12. TypeScript and ESLint results.  
13. Confirmed defects and applied corrections.  
14. Unresolved findings.  
15. Deferred tests and limitations.  
16. Required Priority 11 follow-up.

Use clear PASS, FAIL, NOT TESTED, NOT APPLICABLE, BLOCKED and DEFERRED statuses.

Identify the evidence type for every important result.

#### **Completion Criteria**

Priority 10 may be approved for implementation completion when:

* Existing protected routes reject unauthenticated access.  
* Valid authenticated sessions can access protected routes.  
* Guest-only redirects work correctly.  
* Password recovery and email verification exceptions are preserved.  
* Session refresh infrastructure is correctly implemented.  
* Logout clears current-browser authentication and prevents subsequent protected access.  
* Cookie and JWT security limitations are documented accurately.  
* No unresolved critical authentication or authorization defect remains.  
* No new TypeScript or ESLint errors are introduced.  
* Remaining runtime security tests are explicitly documented and accepted.

Do not claim comprehensive security verification or production readiness solely from completing Priority 10\.

#### **Expected Output**

* Secure and maintainable authentication session infrastructure.  
* Working protected-route enforcement.  
* Correct authenticated-user redirects.  
* Reliable session refresh handling.  
* Functional secure logout.  
* Completed authentication security audit.  
* Essential security regression report.  
* Clearly documented remaining Priority 11 testing requirements.

Do not mark Task 10.7 or Priority 10 complete until the final report is reviewed and approved.

Do not begin Priority 11\.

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