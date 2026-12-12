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
Implement Remember Me so session duration reflects the user's choice.

- Remember Me unchecked (default): session ends when browser session ends
- Remember Me checked: session persists across browser restarts
- Use Supabase session persistence setting to control this behaviour
- Do not attempt custom JWT expiry durations in Sprint 1

Output:
Remember Me affects session duration correctly. Supabase handles refresh automatically.

---

### Task 5.6 — Handle all error states

Goal:
Ensure all login error cases are handled with correct user-facing messages.

Requirements:
Error messages:
- Wrong credentials: "Invalid email or password. Please try again."
- Unverified email: "Please verify your email before signing in."
- Network/unexpected error: "Something went wrong. Please try again."

Display:
- Error shown below the Sign In button
- Red styling
- Error clears on next submission attempt

Output:
All error states display the correct message. No raw Supabase errors shown to users.

---

### Task 5.7 — Verify session cookie is created correctly by Supabase SSR

Goal:
Confirm Supabase SSR is storing the session in an httpOnly cookie correctly.

Requirements:
- After successful login, open browser DevTools → Application → Cookies
- Confirm the Supabase session cookie exists
- Confirm the cookie is httpOnly (not accessible via JavaScript)
- Confirm the cookie is set on the correct domain
- No JWT visible in localStorage or sessionStorage

Output:
Session is confirmed stored in httpOnly cookie. JWT not exposed to client JavaScript.

---

### Task 5.8 — Implement Google Login

Goal:
Allow users to log in using their existing Google account.

Requirements:
- "Sign in with Google" button triggers Supabase OAuth flow
- If account exists → log in → redirect to `/dashboard`
- If account does not exist → create account → redirect to `/dashboard`
- If email already exists from a previous Google login, use the existing account — do not create a duplicate
- Disable Google button and show loading state while OAuth flow is starting — prevents spam clicking
- Handle errors: show toast if OAuth fails

Output:
Google login works for both existing and new users. Redirect to dashboard works.

---

### Task 5.9 — Redirect to /dashboard on successful login

Goal:
Confirm all successful login paths redirect to the dashboard correctly.

Requirements:
- Manual login success → `/dashboard`
- Google login success → `/dashboard`
- Redirect happens immediately after session is created
- If authenticated user visits /login → redirect to /dashboard
- If authenticated user visits /register → redirect to /dashboard

Output:
All successful login paths redirect to `/dashboard` correctly.

---

### Task 5.10 — Test full login flow

Goal:
Confirm the complete login flow works end to end.

Test cases:
- Login with correct credentials → redirects to dashboard
- Login with wrong password → correct error message
- Login with unverified email → correct error message
- Login with non-existent email → correct error message
- Google login with existing account → dashboard
- Google login with new account → creates account → dashboard
- Empty form submission → validation errors

Output:
All login test cases pass. Flow works correctly end to end.

---

### Task 5.11 — Refactor login page to reuse shared auth components

Goal:
Update the login page to use the reusable components extracted in Task 4.12.

Requirements:
- Replace any duplicated input components with `PasswordInput` from `/features/auth/components`
- Replace any duplicated card structure with `AuthCard` if applicable
- Confirm login page visual output is unchanged after refactor
- No new functionality — refactor only

Output:
Login page uses shared auth components. No visual changes. No duplicated code.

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
Create the server action that sends the password reset email via Supabase.

Requirements:
- Create `/actions/auth/reset-password-request.ts`
- Accept: email
- Call `supabase.auth.resetPasswordForEmail(email, { redirectTo: '/reset-password' })`
- Return `{ success: true }` regardless of whether email exists (security — never confirm if email is registered)
- Return `{ success: false, error: string }` only on system errors
- Use explicit TypeScript types

Output:
resetPasswordRequest server action exists and triggers Supabase password reset email

---

### Task 6.3 — Connect form to server action

Goal:
Wire the forgot password form to the resetPasswordRequest server action.

Requirements:
- Call server action on form submit
- Loading state: button text changes to "Sending..." and is disabled
- On success: swap card to Check Inbox state (Task 6.4)
- On system error: show error toast

Output:
Form submits. Loading state works. Card swaps to Check Inbox on success.

---

### Task 6.4 — Build Check Inbox state

Goal:
After form submission, swap card content to the Check Inbox screen.

Requirements:
- No page navigation — card content swaps in place
- Show: envelope icon
- Show: "Check your inbox!" title
- Show: "We sent a password reset link to:" + email in bold
- Show: "Link expires in 1 hour."
- Show: Resend Email button (Task 6.5)
- Show: "← Back to Login" link → `/login`

Output:
Card swaps to Check Inbox state after form submission

---

### Task 6.5 — Add Resend Reset Email button

Goal:
Allow users to resend the password reset email.

Requirements:
- Same behaviour as Task 4.8 (60 second cooldown)
- After clicking: disabled + countdown "Resend available in Xs"
- At 0: button becomes active again
- On resend: calls resetPasswordRequest server action again
- Show success feedback: "Email sent!"

Output:
Resend button works with 60 second cooldown

---

### Task 6.6 — Handle Google OAuth user edge case

Goal:
Show a helpful message if a Google OAuth user tries to reset a password.

Requirements:
- Do not attempt to detect Google OAuth users by email at the forgot password form level
- Call resetPasswordRequest server action normally for all submitted emails
- If the account uses Google OAuth, Supabase will not send a reset email — this is handled automatically
- Store provider information (google / email) in the profiles table during registration so it can be checked safely in future sprints
- For Sprint 1: after sending the reset request, show a generic message:
  "If an account exists for this email, you will receive a reset link shortly."
- This message works correctly for both email users and Google OAuth users without exposing which accounts exist

Output:
Google OAuth users see a clear message instead of a broken reset flow

---

### Task 6.7 — Test forgot password flow

Goal:
Confirm the complete forgot password flow works end to end.

Test cases:
- Submit valid email → card swaps to Check Inbox
- Reset email arrives in inbox
- Link in email is correct and includes token
- Resend button works with 60 second cooldown
- Google OAuth email → shows correct message
- Back to Login link works from both states

Output:
All forgot password test cases pass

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