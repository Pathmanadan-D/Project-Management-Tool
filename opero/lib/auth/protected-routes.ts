/**
 * Protected Opero application routes.
 *
 * Next.js route groups such as `(dashboard)` do not appear in browser URLs.
 * Match the public pathnames instead of the route-group folder name.
 *
 * Current inventory:
 * - `(dashboard)` group: `/dashboard`, `/w/[workspaceId]`, `/create-workspace`
 * - Planned account-level routes: `/invitations`, `/settings`
 *
 * Nested paths under these prefixes are protected by the same rule so future
 * dashboard routes inherit enforcement without matching `/(dashboard)/`.
 */

export const PROTECTED_ROUTE_PREFIXES = [
  "/dashboard",
  "/w",
  "/create-workspace",
  "/invitations",
  "/settings",
] as const;

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

/**
 * Guest-only authentication pages.
 *
 * Authenticated users are redirected to `/dashboard`.
 * Forgot-password is intentionally excluded so signed-in users can start
 * the existing recovery flow. Recovery grants and token verification remain required.
 * Verification and callback routes are also excluded.
 */
export const GUEST_ONLY_ROUTE_PREFIXES = [
  "/login",
  "/register",
] as const;

export function isGuestOnlyPath(pathname: string): boolean {
  return GUEST_ONLY_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}
