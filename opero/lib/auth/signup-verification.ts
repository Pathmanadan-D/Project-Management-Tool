import "server-only";

import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import {
  fingerprintsMatch,
  readCurrentSignupPkceBinding,
  readPkceVerifierForExchange,
  validatePkceFlowId,
} from "@/lib/auth/pkce-verifier";

/**
 * Short-lived signup verification marker.
 *
 * Marker presence alone is not enough. The signed payload is bound to an
 * HMAC fingerprint of the actual signup PKCE verifier. A later OAuth,
 * recovery, or resend flow that replaces that verifier makes the marker
 * stale and the exchange is rejected.
 *
 * Independent of password recovery authorization cookies.
 */

export const SIGNUP_VERIFICATION_COOKIE_NAME = "opero-signup-verification";

/** Matches the configured signup OTP lifetime of 1 hour. */
export const SIGNUP_VERIFICATION_MAX_AGE_SECONDS = 60 * 60;

interface SignupVerificationPayload {
  v: 1;
  kind: "signup_verification";
  fp: string;
  fid: string | null;
  exp: number;
}

export type SignupVerificationVerification =
  | {
      ok: true;
      fingerprint: string;
      flowId: string | null;
      exp: number;
    }
  | {
      ok: false;
      code: "MISSING_SECRET" | "MISSING" | "INVALID" | "EXPIRED";
    };

export type SignupPkceBindingCheck =
  | { ok: true; flowId: string | null }
  | {
      ok: false;
      code:
        | "MISSING_SECRET"
        | "MISSING"
        | "INVALID"
        | "EXPIRED"
        | "STALE"
        | "VERIFIER_MISSING";
    };

function getSignupVerificationSecret(): string | null {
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
    createHmac("sha256", secret)
      .update(`signup-verification:${encodedPayload}`)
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

function serializeSignupVerification(
  payload: SignupVerificationPayload,
  secret: string
): string {
  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const signature = signPayload(encodedPayload, secret);
  return `${encodedPayload}.${signature}`;
}

function parseSignupVerification(
  token: string,
  secret: string
): SignupVerificationPayload | null {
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
    ) as Partial<SignupVerificationPayload>;

    if (
      parsed.v !== 1 ||
      parsed.kind !== "signup_verification" ||
      typeof parsed.fp !== "string" ||
      parsed.fp.length === 0 ||
      !(parsed.fid === null || typeof parsed.fid === "string") ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }

    const flowId =
      parsed.fid === null ? null : validatePkceFlowId(parsed.fid);

    if (parsed.fid !== null && !flowId) {
      return null;
    }

    return {
      v: 1,
      kind: "signup_verification",
      fp: parsed.fp,
      fid: flowId,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

function getSignupVerificationCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

export async function establishSignupVerificationBinding(): Promise<
  | { success: true }
  | {
      success: false;
      reason: "MISSING_SECRET" | "VERIFIER_MISSING";
    }
> {
  const secret = getSignupVerificationSecret();

  if (!secret) {
    console.error(
      "establishSignupVerificationBinding error: missing PASSWORD_RECOVERY_SECRET"
    );
    return { success: false, reason: "MISSING_SECRET" };
  }

  const binding = await readCurrentSignupPkceBinding();

  if (!binding) {
    console.error(
      "establishSignupVerificationBinding error: signup PKCE verifier unavailable"
    );
    return { success: false, reason: "VERIFIER_MISSING" };
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  const payload: SignupVerificationPayload = {
    v: 1,
    kind: "signup_verification",
    fp: binding.fingerprint,
    fid: binding.flowId,
    exp: nowSeconds + SIGNUP_VERIFICATION_MAX_AGE_SECONDS,
  };

  const cookieStore = await cookies();
  cookieStore.set(
    SIGNUP_VERIFICATION_COOKIE_NAME,
    serializeSignupVerification(payload, secret),
    getSignupVerificationCookieOptions(SIGNUP_VERIFICATION_MAX_AGE_SECONDS)
  );

  return { success: true };
}

export async function verifySignupVerificationMarker(): Promise<SignupVerificationVerification> {
  const secret = getSignupVerificationSecret();

  if (!secret) {
    console.error(
      "verifySignupVerificationMarker error: missing PASSWORD_RECOVERY_SECRET"
    );
    return { ok: false, code: "MISSING_SECRET" };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SIGNUP_VERIFICATION_COOKIE_NAME)?.value;

  if (!token) {
    return { ok: false, code: "MISSING" };
  }

  const payload = parseSignupVerification(token, secret);

  if (!payload) {
    return { ok: false, code: "INVALID" };
  }

  const nowSeconds = Math.floor(Date.now() / 1000);

  if (payload.exp <= nowSeconds) {
    return { ok: false, code: "EXPIRED" };
  }

  return {
    ok: true,
    fingerprint: payload.fp,
    flowId: payload.fid,
    exp: payload.exp,
  };
}

/**
 * Validate the signed marker against the PKCE verifier that would be used
 * for this callback. Must run before `exchangeCodeForSession`.
 */
export async function verifySignupPkceBinding(input: {
  requestFlowId: string | null;
}): Promise<SignupPkceBindingCheck> {
  const marker = await verifySignupVerificationMarker();

  if (!marker.ok) {
    return { ok: false, code: marker.code };
  }

  const requestFlowId = validatePkceFlowId(input.requestFlowId);

  if (requestFlowId && marker.flowId && requestFlowId !== marker.flowId) {
    return { ok: false, code: "STALE" };
  }

  const currentBinding = await readPkceVerifierForExchange({
    flowId: requestFlowId,
  });

  if (!currentBinding) {
    return { ok: false, code: "VERIFIER_MISSING" };
  }

  if (!fingerprintsMatch(marker.fingerprint, currentBinding.fingerprint)) {
    return { ok: false, code: "STALE" };
  }

  if (
    marker.flowId &&
    currentBinding.flowId &&
    marker.flowId !== currentBinding.flowId
  ) {
    return { ok: false, code: "STALE" };
  }

  // Pass a flow id to exchange only when the callback URL supplied one.
  // Otherwise auth-js uses the latest-flow verifier, which is what we
  // fingerprinted above. Passing a stored flow id after another flow
  // replaced that latest verifier would skip the stale-marker check.
  return {
    ok: true,
    flowId: requestFlowId,
  };
}

export async function clearSignupVerificationBinding(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SIGNUP_VERIFICATION_COOKIE_NAME, "", {
    ...getSignupVerificationCookieOptions(0),
    maxAge: 0,
  });
}
