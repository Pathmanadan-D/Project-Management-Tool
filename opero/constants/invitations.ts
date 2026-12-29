export const INVITATIONS_PATH = "/invitations";
export const INVITATION_SETTINGS_ROUTE = "settings?section=invitations";

// Only the fixed invitation destination is carried through auth links.
export function authPathWithContinuation(
  path: "/login" | "/register",
  continueToInvitations: boolean
): string {
  return continueToInvitations
    ? `${path}?next=${encodeURIComponent(INVITATIONS_PATH)}`
    : path;
}
