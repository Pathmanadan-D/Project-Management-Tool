const SESSION_COOKIE_CHUNK_SUFFIX = /^(0|[1-9][0-9]*)$/;

export function getSessionCookieStorageKey(
  supabaseUrl: string | undefined
): string | null {
  const trimmedUrl = supabaseUrl?.trim();

  if (!trimmedUrl) {
    return null;
  }

  try {
    const projectRef = new URL(trimmedUrl).hostname.split(".")[0];

    if (!projectRef) {
      return null;
    }

    return `sb-${projectRef}-auth-token`;
  } catch {
    return null;
  }
}

export function isSessionCookieName(
  cookieName: string,
  storageKey: string
): boolean {
  if (cookieName === storageKey) {
    return true;
  }

  const prefix = `${storageKey}.`;

  if (!cookieName.startsWith(prefix)) {
    return false;
  }

  return SESSION_COOKIE_CHUNK_SUFFIX.test(cookieName.slice(prefix.length));
}

export function listSessionCookieNames(
  cookieNames: readonly string[],
  storageKey: string
): string[] {
  return cookieNames.filter((cookieName) =>
    isSessionCookieName(cookieName, storageKey)
  );
}

export function shouldClearStaleSessionCookies(input: {
  authStatus: "authenticated" | "unauthenticated" | "unavailable";
  remainingSessionCookieCount: number;
}): boolean {
  return (
    input.authStatus === "unauthenticated" &&
    input.remainingSessionCookieCount > 0
  );
}
