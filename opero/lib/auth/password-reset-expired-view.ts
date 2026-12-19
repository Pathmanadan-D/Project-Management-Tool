import "server-only";

import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

/**
 * Display-only marker for the Task 7.6 expired-link screen.
 *
 * Separate from recovery authorization and from the Task 7.5 completion
 * marker. Created only after trusted expiration detection. Does not
 * authorize password updates.
 */

export const PASSWORD_RESET_EXPIRED_VIEW_COOKIE_NAME =
  "opero-password-reset-expired";

/** Long enough to keep the expired screen visible; not an auth grant. */
export const PASSWORD_RESET_EXPIRED_VIEW_MAX_AGE_SECONDS = 10 * 60;

interface PasswordResetExpiredViewPayload {
  v: 1;
  kind: "password_reset_expired";
  exp: number;
}

export type PasswordResetExpiredViewVerification =
  | { ok: true; exp: number }
  | {
      ok: false;
      code: "MISSING_SECRET" | "MISSING" | "INVALID" | "EXPIRED";
    };

function getExpiredViewSecret(): string | null {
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

function serializeExpiredView(
  payload: PasswordResetExpiredViewPayload,
  secret: string
): string {
  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const signature = signPayload(encodedPayload, secret);
  return `${encodedPayload}.${signature}`;
}

function parseExpiredView(
  token: string,
  secret: string
): PasswordResetExpiredViewPayload | null {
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
    ) as Partial<PasswordResetExpiredViewPayload>;

    if (
      parsed.v !== 1 ||
      parsed.kind !== "password_reset_expired" ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }

    return {
      v: 1,
      kind: "password_reset_expired",
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

function getExpiredViewCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/reset-password",
    maxAge: maxAgeSeconds,
  };
}

export async function establishPasswordResetExpiredView(): Promise<
  { success: true } | { success: false; reason: "MISSING_SECRET" }
> {
  const secret = getExpiredViewSecret();

  if (!secret) {
    console.error(
      "establishPasswordResetExpiredView error: missing PASSWORD_RECOVERY_SECRET"
    );
    return { success: false, reason: "MISSING_SECRET" };
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  const payload: PasswordResetExpiredViewPayload = {
    v: 1,
    kind: "password_reset_expired",
    exp: nowSeconds + PASSWORD_RESET_EXPIRED_VIEW_MAX_AGE_SECONDS,
  };

  const cookieStore = await cookies();
  cookieStore.set(
    PASSWORD_RESET_EXPIRED_VIEW_COOKIE_NAME,
    serializeExpiredView(payload, secret),
    getExpiredViewCookieOptions(PASSWORD_RESET_EXPIRED_VIEW_MAX_AGE_SECONDS)
  );

  return { success: true };
}

export async function verifyPasswordResetExpiredView(): Promise<PasswordResetExpiredViewVerification> {
  const secret = getExpiredViewSecret();

  if (!secret) {
    console.error(
      "verifyPasswordResetExpiredView error: missing PASSWORD_RECOVERY_SECRET"
    );
    return { ok: false, code: "MISSING_SECRET" };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(PASSWORD_RESET_EXPIRED_VIEW_COOKIE_NAME)?.value;

  if (!token) {
    return { ok: false, code: "MISSING" };
  }

  const payload = parseExpiredView(token, secret);

  if (!payload) {
    return { ok: false, code: "INVALID" };
  }

  const nowSeconds = Math.floor(Date.now() / 1000);

  if (payload.exp <= nowSeconds) {
    return { ok: false, code: "EXPIRED" };
  }

  return { ok: true, exp: payload.exp };
}

export async function clearPasswordResetExpiredView(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(PASSWORD_RESET_EXPIRED_VIEW_COOKIE_NAME, "", {
    ...getExpiredViewCookieOptions(0),
    maxAge: 0,
  });
}
