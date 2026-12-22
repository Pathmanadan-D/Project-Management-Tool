import "server-only";

import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

/**
 * Short-lived completion marker for post-password-reset success UI.
 *
 * Completely separate from recovery authorization (different cookie name,
 * payload kind, and route). Established only after Supabase confirms
 * updateUser succeeded. Does not authorize password updates.
 *
 * Bound to the recovery user (`sub`) and recovery session (`sid`).
 */

export const PASSWORD_RESET_COMPLETION_COOKIE_NAME =
  "opero-password-reset-complete";

/** Long enough for success UI + cleanup retry; short enough to limit replay. */
export const PASSWORD_RESET_COMPLETION_MAX_AGE_SECONDS = 60;

interface PasswordResetCompletionPayload {
  v: 2;
  kind: "password_reset_complete";
  sub: string;
  /** Recovery JWT session_id at the time of the password update. */
  sid: string;
  /** Consumed recovery grant jti (audit binding only). */
  jti: string;
  cleanupComplete: boolean;
  exp: number;
}

export type PasswordResetCompletionVerification =
  | {
      ok: true;
      userId: string;
      sessionId: string;
      jti: string;
      cleanupComplete: boolean;
      exp: number;
    }
  | {
      ok: false;
      code: "MISSING_SECRET" | "MISSING" | "INVALID" | "EXPIRED";
    };

function getCompletionSecret(): string | null {
  const secret = process.env.PASSWORD_RECOVERY_SECRET?.trim();
  return secret && secret.length > 0 ? secret : null;
}

function toBase64Url(value: Buffer | string): string {
  const buffer = typeof value === "string" ? Buffer.from(value, "utf8") : value;
  return buffer
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function fromBase64Url(value: string): Buffer {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const padLength = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + "=".repeat(padLength), "base64");
}

function signPayload(encodedPayload: string, secret: string): string {
  return toBase64Url(
    createHmac("sha256", secret).update(encodedPayload).digest()
  );
}

function signaturesMatch(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);

  if (left.length !== right.length) {
    return false;
  }

  return timingSafeEqual(left, right);
}

function serializeCompletion(
  payload: PasswordResetCompletionPayload,
  secret: string
): string {
  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const signature = signPayload(encodedPayload, secret);
  return `${encodedPayload}.${signature}`;
}

function parseCompletion(
  token: string,
  secret: string
): PasswordResetCompletionPayload | null {
  const [encodedPayload, signature] = token.split(".");

  if (!encodedPayload || !signature) {
    return null;
  }

  const expectedSignature = signPayload(encodedPayload, secret);

  if (!signaturesMatch(signature, expectedSignature)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      fromBase64Url(encodedPayload).toString("utf8")
    ) as Partial<PasswordResetCompletionPayload>;

    if (
      parsed.v !== 2 ||
      parsed.kind !== "password_reset_complete" ||
      typeof parsed.sub !== "string" ||
      typeof parsed.sid !== "string" ||
      typeof parsed.jti !== "string" ||
      typeof parsed.cleanupComplete !== "boolean" ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }

    return {
      v: 2,
      kind: "password_reset_complete",
      sub: parsed.sub,
      sid: parsed.sid,
      jti: parsed.jti,
      cleanupComplete: parsed.cleanupComplete,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

function getCompletionCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/reset-password",
    maxAge: maxAgeSeconds,
  };
}

/**
 * Establish or refresh the completion marker after a confirmed password update.
 */
export async function establishPasswordResetCompletion(input: {
  userId: string;
  sessionId: string;
  jti: string;
  cleanupComplete: boolean;
}): Promise<{ success: true } | { success: false; reason: "MISSING_SECRET" }> {
  const secret = getCompletionSecret();

  if (!secret) {
    console.error(
      "establishPasswordResetCompletion error: missing PASSWORD_RECOVERY_SECRET"
    );
    return { success: false, reason: "MISSING_SECRET" };
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  const payload: PasswordResetCompletionPayload = {
    v: 2,
    kind: "password_reset_complete",
    sub: input.userId,
    sid: input.sessionId,
    jti: input.jti,
    cleanupComplete: input.cleanupComplete,
    exp: nowSeconds + PASSWORD_RESET_COMPLETION_MAX_AGE_SECONDS,
  };

  const cookieStore = await cookies();
  cookieStore.set(
    PASSWORD_RESET_COMPLETION_COOKIE_NAME,
    serializeCompletion(payload, secret),
    getCompletionCookieOptions(PASSWORD_RESET_COMPLETION_MAX_AGE_SECONDS)
  );

  return { success: true };
}

export async function verifyPasswordResetCompletion(): Promise<PasswordResetCompletionVerification> {
  const secret = getCompletionSecret();

  if (!secret) {
    console.error(
      "verifyPasswordResetCompletion error: missing PASSWORD_RECOVERY_SECRET"
    );
    return { ok: false, code: "MISSING_SECRET" };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(PASSWORD_RESET_COMPLETION_COOKIE_NAME)?.value;

  if (!token) {
    return { ok: false, code: "MISSING" };
  }

  const payload = parseCompletion(token, secret);

  if (!payload) {
    return { ok: false, code: "INVALID" };
  }

  const nowSeconds = Math.floor(Date.now() / 1000);

  if (payload.exp <= nowSeconds) {
    return { ok: false, code: "EXPIRED" };
  }

  return {
    ok: true,
    userId: payload.sub,
    sessionId: payload.sid,
    jti: payload.jti,
    cleanupComplete: payload.cleanupComplete,
    exp: payload.exp,
  };
}

export async function clearPasswordResetCompletion(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(PASSWORD_RESET_COMPLETION_COOKIE_NAME, "", {
    ...getCompletionCookieOptions(0),
    maxAge: 0,
  });
}

export type PasswordResetCompletionSessionBinding =
  | "no_session"
  | "recovery_session"
  | "same_user_other_session"
  | "unrelated_user";

/**
 * Classify the current Auth session against a verified completion marker.
 * Cleanup may sign out only the original recovery session.
 */
export function getPasswordResetCompletionSessionBinding(input: {
  markerUserId: string;
  markerSessionId: string;
  currentUserId: string | null;
  currentSessionId: string | null;
}): PasswordResetCompletionSessionBinding {
  if (!input.currentUserId) {
    return "no_session";
  }

  if (input.currentUserId !== input.markerUserId) {
    return "unrelated_user";
  }

  if (
    input.currentSessionId &&
    input.currentSessionId === input.markerSessionId
  ) {
    return "recovery_session";
  }

  return "same_user_other_session";
}
