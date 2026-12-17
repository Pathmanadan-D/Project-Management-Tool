import "server-only";

import { createHmac, randomUUID, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { getAccessTokenSessionId } from "@/lib/auth/jwt-session";
import {
  createRecoveryGrant,
  inspectRecoveryGrant,
} from "@/lib/auth/recovery-grants";

/**
 * Application-level password-recovery authorization.
 *
 * Short-lived, HttpOnly, HMAC-signed cookie established only by trusted
 * server code after verifyOtp({ type: "recovery" }) succeeds and a
 * single-use DB grant is created. Ordinary login sessions are not enough.
 */

export const RECOVERY_AUTHORIZATION_COOKIE_NAME = "opero-password-recovery";

/** Short-lived recovery window (15 minutes). */
export const RECOVERY_AUTHORIZATION_MAX_AGE_SECONDS = 15 * 60;

interface RecoveryAuthorizationPayload {
  v: 2;
  sub: string;
  /** Verified JWT session_id (stable across access-token refresh). */
  sid: string;
  /** Single-use grant id mirrored in password_recovery_grants.jti. */
  jti: string;
  exp: number;
}

export type RecoveryAuthorizationVerification =
  | {
      ok: true;
      jti: string;
      sessionId: string;
      exp: number;
    }
  | {
      ok: false;
      code:
        | "MISSING_SECRET"
        | "MISSING"
        | "INVALID"
        | "EXPIRED"
        | "USER_MISMATCH"
        | "SESSION_MISMATCH";
    };

export type RecoveryPageAuthorizationState =
  | "valid"
  | "missing"
  | "expired"
  | "invalid"
  | "system_error";

function getRecoveryAuthorizationSecret(): string | null {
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

function serializeAuthorization(
  payload: RecoveryAuthorizationPayload,
  secret: string
): string {
  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const signature = signPayload(encodedPayload, secret);
  return `${encodedPayload}.${signature}`;
}

function parseAuthorization(
  token: string,
  secret: string
): RecoveryAuthorizationPayload | null {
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
    ) as Partial<RecoveryAuthorizationPayload>;

    if (
      parsed.v !== 2 ||
      typeof parsed.sub !== "string" ||
      typeof parsed.sid !== "string" ||
      typeof parsed.jti !== "string" ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }

    return {
      v: 2,
      sub: parsed.sub,
      sid: parsed.sid,
      jti: parsed.jti,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

function getRecoveryCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

/**
 * Establish recovery authorization after trusted verifyOtp(type=recovery).
 * Creates the DB grant first, then sets the signed HttpOnly cookie.
 */
export async function establishRecoveryAuthorization(input: {
  userId: string;
  accessToken: string;
}): Promise<
  | { success: true }
  | {
      success: false;
      reason: "MISSING_SECRET" | "SESSION_ID_MISSING" | "GRANT_CREATE_FAILED";
    }
> {
  const secret = getRecoveryAuthorizationSecret();

  if (!secret) {
    console.error(
      "establishRecoveryAuthorization error: missing PASSWORD_RECOVERY_SECRET"
    );
    return { success: false, reason: "MISSING_SECRET" };
  }

  const sessionId = getAccessTokenSessionId(input.accessToken);

  if (!sessionId) {
    console.error(
      "establishRecoveryAuthorization error: session_id claim missing"
    );
    return { success: false, reason: "SESSION_ID_MISSING" };
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  const exp = nowSeconds + RECOVERY_AUTHORIZATION_MAX_AGE_SECONDS;
  const jti = randomUUID();

  const grantResult = await createRecoveryGrant({
    jti,
    userId: input.userId,
    sessionId,
    expiresAt: new Date(exp * 1000),
  });

  if (!grantResult.success) {
    return { success: false, reason: "GRANT_CREATE_FAILED" };
  }

  const payload: RecoveryAuthorizationPayload = {
    v: 2,
    sub: input.userId,
    sid: sessionId,
    jti,
    exp,
  };

  const cookieStore = await cookies();
  cookieStore.set(
    RECOVERY_AUTHORIZATION_COOKIE_NAME,
    serializeAuthorization(payload, secret),
    getRecoveryCookieOptions(RECOVERY_AUTHORIZATION_MAX_AGE_SECONDS)
  );

  return { success: true };
}

/**
 * Verify recovery authorization for the authenticated user and session.
 * Does not consume the grant — consumption happens in updatePassword.
 */
export async function verifyRecoveryAuthorization(input: {
  userId: string;
  accessToken: string;
}): Promise<RecoveryAuthorizationVerification> {
  const secret = getRecoveryAuthorizationSecret();

  if (!secret) {
    console.error(
      "verifyRecoveryAuthorization error: missing PASSWORD_RECOVERY_SECRET"
    );
    return { ok: false, code: "MISSING_SECRET" };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(RECOVERY_AUTHORIZATION_COOKIE_NAME)?.value;

  if (!token) {
    return { ok: false, code: "MISSING" };
  }

  const payload = parseAuthorization(token, secret);

  if (!payload) {
    return { ok: false, code: "INVALID" };
  }

  const nowSeconds = Math.floor(Date.now() / 1000);

  if (payload.exp <= nowSeconds) {
    return { ok: false, code: "EXPIRED" };
  }

  if (payload.sub !== input.userId) {
    return { ok: false, code: "USER_MISMATCH" };
  }

  const sessionId = getAccessTokenSessionId(input.accessToken);

  if (!sessionId || payload.sid !== sessionId) {
    return { ok: false, code: "SESSION_MISMATCH" };
  }

  return {
    ok: true,
    jti: payload.jti,
    sessionId,
    exp: payload.exp,
  };
}

/**
 * Server-side gate for the Reset Password page.
 *
 * After cookie + user + session verification succeeds, inspects the live DB
 * grant. The form is shown only when inspect returns ACTIVE. Consume-before-
 * update in updatePassword remains the authoritative submission check.
 * Not cached — callers must invoke this on every request.
 */
export async function getRecoveryPageAuthorizationState(input: {
  userId: string | null;
  accessToken: string | null;
}): Promise<RecoveryPageAuthorizationState> {
  if (!input.userId || !input.accessToken) {
    const cookieStore = await cookies();
    const hasCookie = Boolean(
      cookieStore.get(RECOVERY_AUTHORIZATION_COOKIE_NAME)?.value
    );

    return hasCookie ? "invalid" : "missing";
  }

  const verification = await verifyRecoveryAuthorization({
    userId: input.userId,
    accessToken: input.accessToken,
  });

  if (!verification.ok) {
    switch (verification.code) {
      case "EXPIRED":
        return "expired";
      case "MISSING":
        return "missing";
      case "MISSING_SECRET":
        return "system_error";
      case "INVALID":
      case "USER_MISMATCH":
      case "SESSION_MISMATCH":
        return "invalid";
    }
  }

  const inspection = await inspectRecoveryGrant({
    jti: verification.jti,
    userId: input.userId,
    sessionId: verification.sessionId,
  });

  switch (inspection.code) {
    case "ACTIVE":
      return "valid";
    case "EXPIRED":
      return "expired";
    case "INVALID_INPUT":
    case "NOT_FOUND":
    case "USER_MISMATCH":
    case "SESSION_MISMATCH":
    case "ALREADY_CONSUMED":
      return "invalid";
    case "RPC_ERROR":
      return "system_error";
  }
}

/**
 * Invalidate recovery authorization cookie after successful password update
 * or when abandoning a failed recovery attempt that must fail closed.
 */
export async function clearRecoveryAuthorization(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(RECOVERY_AUTHORIZATION_COOKIE_NAME, "", {
    ...getRecoveryCookieOptions(0),
    maxAge: 0,
  });
}
