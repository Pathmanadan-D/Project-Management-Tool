import "server-only";

import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { INVITATIONS_PATH } from "@/constants/invitations";
import { readPkceVerifierForExchange } from "@/lib/auth/pkce-verifier";
import { getSafeReturnDestination } from "@/lib/auth/safe-return-destination";

/**
 * Navigation-only marker for returning to /invitations after authentication.
 * It is separate from the signup verification markers, stores no destination,
 * and never authorizes anything. Any problem falls back to the default route.
 */

const COOKIE_NAME = "opero-invitation-continuation";
const MAX_AGE = { signup: 60 * 60, oauth: 10 * 60, verified: 10 * 60 } as const;

type ContinuationStage = keyof typeof MAX_AGE;

export function isInvitationDestination(destination: unknown): boolean {
  return getSafeReturnDestination(destination) === INVITATIONS_PATH;
}

function sign(stage: ContinuationStage, binding: string, exp: string): string | null {
  const secret = process.env.PASSWORD_RECOVERY_SECRET?.trim();
  if (!secret) return null;
  return createHmac("sha256", secret)
    .update(`invitation-continuation:${stage}:${exp}:${binding}`)
    .digest("base64url");
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export async function clearInvitationContinuation(): Promise<void> {
  try {
    const store = await cookies();
    if (store.get(COOKIE_NAME)) store.set(COOKIE_NAME, "", cookieOptions(0));
  } catch {
    // Bound markers cannot apply to another flow or session.
  }
}

async function write(stage: ContinuationStage, binding: string): Promise<void> {
  const exp = String(Math.floor(Date.now() / 1000) + MAX_AGE[stage]);
  const signature = sign(stage, binding, exp);
  if (!signature) return;
  (await cookies()).set(COOKIE_NAME, `${stage}.${exp}.${signature}`, cookieOptions(MAX_AGE[stage]));
}

async function read(stage: ContinuationStage): Promise<{ exp: string; signature: string } | null> {
  const parts = (await cookies()).get(COOKIE_NAME)?.value.split(".");
  if (!parts || parts.length !== 3 || parts[0] !== stage) return null;
  if (!/^\d+$/.test(parts[1]) || Number(parts[1]) <= Math.floor(Date.now() / 1000)) return null;
  return { exp: parts[1], signature: parts[2] };
}

function matches(stage: ContinuationStage, binding: string, marker: { exp: string; signature: string }): boolean {
  const expected = Buffer.from(sign(stage, binding, marker.exp) ?? "");
  const actual = Buffer.from(marker.signature);
  return expected.length > 0 && expected.length === actual.length && timingSafeEqual(expected, actual);
}

// Call after the PKCE verifier for this flow has been stored.
export async function bindInvitationContinuation(
  stage: "signup" | "oauth",
  enabled: boolean
): Promise<void> {
  try {
    const binding = enabled ? await readPkceVerifierForExchange({ flowId: null }) : null;
    if (binding) await write(stage, binding.fingerprint);
    else await clearInvitationContinuation();
  } catch {
    console.error("invitation continuation error: bind failed");
  }
}

// Must run before the code exchange consumes the verifier.
export async function hasPendingInvitationContinuation(
  stage: "signup" | "oauth",
  flowId: string | null = null
): Promise<boolean> {
  try {
    const marker = await read(stage);
    if (!marker) return false;
    const binding = await readPkceVerifierForExchange({ flowId });
    return binding !== null && matches(stage, binding.fingerprint, marker);
  } catch {
    return false;
  }
}

export async function completeSignupContinuation(pending: boolean, sessionId: string): Promise<void> {
  try {
    if (pending) await write("verified", sessionId);
    else await clearInvitationContinuation();
  } catch {
    console.error("invitation continuation error: completion failed");
  }
}

export async function hasVerifiedInvitationContinuation(sessionId: string): Promise<boolean> {
  try {
    const marker = await read("verified");
    return marker !== null && matches("verified", sessionId, marker);
  } catch {
    return false;
  }
}
