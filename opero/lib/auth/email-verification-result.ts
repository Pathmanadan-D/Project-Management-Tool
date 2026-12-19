import "server-only";

import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

/**
 * Trusted Verify Email result markers.
 *
 * Success is bound to the verified user and established session.
 * System-error is display-only after a classified temporary failure.
 * Neither marker authorizes authentication or password recovery.
 */

export const EMAIL_VERIFICATION_SUCCESS_COOKIE_NAME =
  "opero-email-verification-success";
export const EMAIL_VERIFICATION_SYSTEM_ERROR_COOKIE_NAME =
  "opero-email-verification-system-error";

/** Long enough for the success screen and a refresh; short enough to limit replay. */
export const EMAIL_VERIFICATION_SUCCESS_MAX_AGE_SECONDS = 2 * 60;

/** Display-only lifetime for a classified temporary verification failure. */
export const EMAIL_VERIFICATION_SYSTEM_ERROR_MAX_AGE_SECONDS = 60;

interface EmailVerificationSuccessPayload {
  v: 1;
  kind: "email_verification_success";
  sub: string;
  sid: string;
  exp: number;
}

interface EmailVerificationSystemErrorPayload {
  v: 1;
  kind: "email_verification_system_error";
  exp: number;
}

export type EmailVerificationSuccessVerification =
  | {
      ok: true;
      userId: string;
      sessionId: string;
      exp: number;
    }
  | {
      ok: false;
      code: "MISSING_SECRET" | "MISSING" | "INVALID" | "EXPIRED";
    };

export type EmailVerificationSystemErrorVerification =
  | { ok: true; exp: number }
  | {
      ok: false;
      code: "MISSING_SECRET" | "MISSING" | "INVALID" | "EXPIRED";
    };

function getResultSecret(): string | null {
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

function signPayload(
  encodedPayload: string,
  secret: string,
  purpose: string
): string {
  return toBase64Url(
    createHmac("sha256", secret)
      .update(`${purpose}:${encodedPayload}`)
      .digest()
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

function serializePayload(
  payload: EmailVerificationSuccessPayload | EmailVerificationSystemErrorPayload,
  secret: string,
  purpose: string
): string {
  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const signature = signPayload(encodedPayload, secret, purpose);
  return `${encodedPayload}.${signature}`;
}

function parseSignedPayload(
  token: string,
  secret: string,
  purpose: string
): unknown {
  const [encodedPayload, signature] = token.split(".");

  if (!encodedPayload || !signature) {
    return null;
  }

  const expectedSignature = signPayload(encodedPayload, secret, purpose);

  if (!signaturesMatch(signature, expectedSignature)) {
    return null;
  }

  try {
    return JSON.parse(fromBase64Url(encodedPayload).toString("utf8")) as unknown;
  } catch {
    return null;
  }
}

function getResultCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

export async function establishEmailVerificationSuccess(input: {
  userId: string;
  sessionId: string;
}): Promise<{ success: true } | { success: false; reason: "MISSING_SECRET" }> {
  const secret = getResultSecret();

  if (!secret) {
    console.error(
      "establishEmailVerificationSuccess error: missing PASSWORD_RECOVERY_SECRET"
    );
    return { success: false, reason: "MISSING_SECRET" };
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  const payload: EmailVerificationSuccessPayload = {
    v: 1,
    kind: "email_verification_success",
    sub: input.userId,
    sid: input.sessionId,
    exp: nowSeconds + EMAIL_VERIFICATION_SUCCESS_MAX_AGE_SECONDS,
  };

  const cookieStore = await cookies();
  cookieStore.set(
    EMAIL_VERIFICATION_SUCCESS_COOKIE_NAME,
    serializePayload(payload, secret, "email-verification-success"),
    getResultCookieOptions(EMAIL_VERIFICATION_SUCCESS_MAX_AGE_SECONDS)
  );

  return { success: true };
}

export async function verifyEmailVerificationSuccess(): Promise<EmailVerificationSuccessVerification> {
  const secret = getResultSecret();

  if (!secret) {
    console.error(
      "verifyEmailVerificationSuccess error: missing PASSWORD_RECOVERY_SECRET"
    );
    return { ok: false, code: "MISSING_SECRET" };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(EMAIL_VERIFICATION_SUCCESS_COOKIE_NAME)?.value;

  if (!token) {
    return { ok: false, code: "MISSING" };
  }

  const parsed = parseSignedPayload(
    token,
    secret,
    "email-verification-success"
  ) as Partial<EmailVerificationSuccessPayload> | null;

  if (
    !parsed ||
    parsed.v !== 1 ||
    parsed.kind !== "email_verification_success" ||
    typeof parsed.sub !== "string" ||
    typeof parsed.sid !== "string" ||
    typeof parsed.exp !== "number"
  ) {
    return { ok: false, code: "INVALID" };
  }

  const nowSeconds = Math.floor(Date.now() / 1000);

  if (parsed.exp <= nowSeconds) {
    return { ok: false, code: "EXPIRED" };
  }

  return {
    ok: true,
    userId: parsed.sub,
    sessionId: parsed.sid,
    exp: parsed.exp,
  };
}

export async function clearEmailVerificationSuccess(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(EMAIL_VERIFICATION_SUCCESS_COOKIE_NAME, "", {
    ...getResultCookieOptions(0),
    maxAge: 0,
  });
}

export async function establishEmailVerificationSystemError(): Promise<
  { success: true } | { success: false; reason: "MISSING_SECRET" }
> {
  const secret = getResultSecret();

  if (!secret) {
    console.error(
      "establishEmailVerificationSystemError error: missing PASSWORD_RECOVERY_SECRET"
    );
    return { success: false, reason: "MISSING_SECRET" };
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  const payload: EmailVerificationSystemErrorPayload = {
    v: 1,
    kind: "email_verification_system_error",
    exp: nowSeconds + EMAIL_VERIFICATION_SYSTEM_ERROR_MAX_AGE_SECONDS,
  };

  const cookieStore = await cookies();
  cookieStore.set(
    EMAIL_VERIFICATION_SYSTEM_ERROR_COOKIE_NAME,
    serializePayload(payload, secret, "email-verification-system-error"),
    getResultCookieOptions(EMAIL_VERIFICATION_SYSTEM_ERROR_MAX_AGE_SECONDS)
  );

  return { success: true };
}

export async function verifyEmailVerificationSystemError(): Promise<EmailVerificationSystemErrorVerification> {
  const secret = getResultSecret();

  if (!secret) {
    return { ok: false, code: "MISSING_SECRET" };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(
    EMAIL_VERIFICATION_SYSTEM_ERROR_COOKIE_NAME
  )?.value;

  if (!token) {
    return { ok: false, code: "MISSING" };
  }

  const parsed = parseSignedPayload(
    token,
    secret,
    "email-verification-system-error"
  ) as Partial<EmailVerificationSystemErrorPayload> | null;

  if (
    !parsed ||
    parsed.v !== 1 ||
    parsed.kind !== "email_verification_system_error" ||
    typeof parsed.exp !== "number"
  ) {
    return { ok: false, code: "INVALID" };
  }

  const nowSeconds = Math.floor(Date.now() / 1000);

  if (parsed.exp <= nowSeconds) {
    return { ok: false, code: "EXPIRED" };
  }

  return { ok: true, exp: parsed.exp };
}

export async function clearEmailVerificationSystemError(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(EMAIL_VERIFICATION_SYSTEM_ERROR_COOKIE_NAME, "", {
    ...getResultCookieOptions(0),
    maxAge: 0,
  });
}
