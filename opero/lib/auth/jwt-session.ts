import "server-only";

/**
 * Extract the stable Supabase JWT `session_id` claim from an access token.
 *
 * Call only after Auth has already validated the session (e.g. getUser()).
 * This does not verify the JWT signature; it only reads claims from a token
 * that belongs to an already-authenticated server session.
 */
export function getAccessTokenSessionId(accessToken: string): string | null {
  const segments = accessToken.split(".");

  if (segments.length < 2 || !segments[1]) {
    return null;
  }

  try {
    const json = Buffer.from(segments[1], "base64url").toString("utf8");
    const payload = JSON.parse(json) as { session_id?: unknown };

    if (typeof payload.session_id !== "string" || payload.session_id.length === 0) {
      return null;
    }

    return payload.session_id;
  } catch {
    return null;
  }
}
