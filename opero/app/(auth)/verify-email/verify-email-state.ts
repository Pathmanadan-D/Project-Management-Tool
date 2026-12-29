/**
 * Presentational Verify Email states.
 *
 * These values describe UI only. They are not proof of email verification.
 * Trusted PKCE processing selects the state after Task 8.3 handling.
 */
export type VerifyEmailUiState =
  | { status: "verifying" }
  | { status: "success"; continueToInvitations?: boolean }
  | { status: "unavailable" }
  | { status: "system-error" };
