import "server-only";

export const DEFAULT_RETURN_DESTINATION = "/dashboard";
export const RETURN_DESTINATION_PARAM = "next";

const INTERNAL_ORIGIN = "https://opero.invalid";
const ALLOWED_CHARACTERS = /^\/[A-Za-z0-9/-]*$/;
const STATIC_DESTINATIONS: readonly string[] = [
  "/dashboard",
  "/create-workspace",
  "/invitations",
  "/settings/profile",
];
const UUID_SEGMENT = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const WORKSPACE_DESTINATION = new RegExp(
  `^\\/w\\/${UUID_SEGMENT}\\/(dashboard|projects|my-tasks|calendar|sprints|time-tracking|reports|notifications|settings)$`,
  "i"
);
const PROJECT_DESTINATION = new RegExp(
  `^\\/w\\/${UUID_SEGMENT}\\/projects\\/${UUID_SEGMENT}$`,
  "i"
);

export function getSafeReturnDestination(destination: unknown): string {
  if (
    typeof destination !== "string" ||
    destination.length === 0 ||
    destination.length > 200 ||
    !destination.startsWith("/") ||
    destination.startsWith("//") ||
    !ALLOWED_CHARACTERS.test(destination) ||
    /[\u0000-\u0020\u007f-\uffff%\\?#]/.test(destination)
  ) {
    return DEFAULT_RETURN_DESTINATION;
  }

  try {
    const normalized = new URL(destination, INTERNAL_ORIGIN);

    if (
      normalized.origin !== INTERNAL_ORIGIN ||
      normalized.username ||
      normalized.password ||
      normalized.pathname !== destination ||
      normalized.search ||
      normalized.hash
    ) {
      return DEFAULT_RETURN_DESTINATION;
    }

    if (
      STATIC_DESTINATIONS.includes(normalized.pathname) ||
      WORKSPACE_DESTINATION.test(normalized.pathname) ||
      PROJECT_DESTINATION.test(normalized.pathname)
    ) {
      return normalized.pathname;
    }
  } catch {
    return DEFAULT_RETURN_DESTINATION;
  }

  return DEFAULT_RETURN_DESTINATION;
}
