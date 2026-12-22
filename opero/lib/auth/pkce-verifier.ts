import "server-only";

import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

/**
 * Read and fingerprint the current Supabase SSR PKCE verifier.
 *
 * The raw verifier is never logged or returned to callers outside this
 * module except as an HMAC fingerprint. Recovery verifiers are stored as
 * `verifier/recovery` and are rejected for signup binding.
 */

const PKCE_FLOW_ID_PATTERN = /^[a-zA-Z0-9_-]{8,64}$/;
const BASE64_PREFIX = "base64-";
const MAX_COOKIE_CHUNKS = 8;
const MIN_SIGNUP_VERIFIER_LENGTH = 43;
const MAX_SIGNUP_VERIFIER_LENGTH = 128;

export interface PkceVerifierContext {
  flowId: string | null;
  fingerprint: string;
}

function getBindingSecret(): string | null {
  const secret = process.env.PASSWORD_RECOVERY_SECRET?.trim();
  return secret && secret.length > 0 ? secret : null;
}

function toBase64Url(value: Buffer): string {
  return value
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

export function getSupabaseAuthStorageKey(): string | null {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();

  if (!supabaseUrl) {
    return null;
  }

  try {
    const projectRef = new URL(supabaseUrl).hostname.split(".")[0];

    if (!projectRef) {
      return null;
    }

    return `sb-${projectRef}-auth-token`;
  } catch {
    return null;
  }
}

export function validatePkceFlowId(flowId: unknown): string | null {
  return typeof flowId === "string" && PKCE_FLOW_ID_PATTERN.test(flowId)
    ? flowId
    : null;
}

async function readRawCookieValue(cookieName: string): Promise<string | null> {
  const cookieStore = await cookies();
  const directValue = cookieStore.get(cookieName)?.value;

  if (directValue) {
    return directValue;
  }

  const chunks: string[] = [];

  for (let index = 0; index < MAX_COOKIE_CHUNKS; index += 1) {
    const chunk = cookieStore.get(`${cookieName}.${index}`)?.value;

    if (!chunk) {
      break;
    }

    chunks.push(chunk);
  }

  return chunks.length > 0 ? chunks.join("") : null;
}

function decodeAuthStorageValue(rawValue: string): unknown {
  let payload = rawValue;

  if (payload.startsWith(BASE64_PREFIX)) {
    try {
      payload = Buffer.from(
        payload.slice(BASE64_PREFIX.length),
        "base64url"
      ).toString("utf8");
    } catch {
      return null;
    }
  }

  try {
    return JSON.parse(payload) as unknown;
  } catch {
    return null;
  }
}

async function readAuthStorageItem(storageKey: string): Promise<unknown> {
  const rawValue = await readRawCookieValue(storageKey);

  if (!rawValue) {
    return null;
  }

  return decodeAuthStorageValue(rawValue);
}

function isSignupPkceVerifier(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length >= MIN_SIGNUP_VERIFIER_LENGTH &&
    value.length <= MAX_SIGNUP_VERIFIER_LENGTH &&
    !value.includes("/")
  );
}

function fingerprintSignupVerifier(verifier: string, secret: string): string {
  return toBase64Url(
    createHmac("sha256", secret)
      .update(`signup-pkce-fingerprint:${verifier}`)
      .digest()
  );
}

export function fingerprintsMatch(left: string, right: string): boolean {
  try {
    const leftBuffer = fromBase64Url(left);
    const rightBuffer = fromBase64Url(right);

    if (leftBuffer.length === 0 || leftBuffer.length !== rightBuffer.length) {
      return false;
    }

    return timingSafeEqual(leftBuffer, rightBuffer);
  } catch {
    return false;
  }
}

async function readFlowIndex(storageKey: string): Promise<string[]> {
  const index = await readAuthStorageItem(`${storageKey}-flows-code-verifier`);

  if (!Array.isArray(index)) {
    return [];
  }

  return index.filter(
    (flowId): flowId is string => validatePkceFlowId(flowId) !== null
  );
}

async function readSlotVerifier(
  storageKey: string,
  flowId: string
): Promise<string | null> {
  const value = await readAuthStorageItem(
    `${storageKey}-flow-${flowId}-code-verifier`
  );

  return isSignupPkceVerifier(value) ? value : null;
}

async function findFlowIdForVerifier(
  storageKey: string,
  verifier: string
): Promise<string | null> {
  const flowIds = await readFlowIndex(storageKey);

  for (const flowId of flowIds) {
    const slotVerifier = await readSlotVerifier(storageKey, flowId);

    if (slotVerifier === verifier) {
      return flowId;
    }
  }

  return null;
}

/**
 * Read the verifier that `exchangeCodeForSession` would use for this request.
 * A flow id selects only that slot. Without a flow id, the legacy latest-flow
 * cookie is used — the same lookup auth-js performs.
 */
export async function readPkceVerifierForExchange(input: {
  flowId: string | null;
}): Promise<PkceVerifierContext | null> {
  const secret = getBindingSecret();
  const storageKey = getSupabaseAuthStorageKey();

  if (!secret || !storageKey) {
    return null;
  }

  const requestedFlowId = validatePkceFlowId(input.flowId);
  const storedVerifier = requestedFlowId
    ? await readSlotVerifier(storageKey, requestedFlowId)
    : await readAuthStorageItem(`${storageKey}-code-verifier`);

  if (!isSignupPkceVerifier(storedVerifier)) {
    return null;
  }

  const flowId =
    requestedFlowId ?? (await findFlowIdForVerifier(storageKey, storedVerifier));

  return {
    flowId,
    fingerprint: fingerprintSignupVerifier(storedVerifier, secret),
  };
}

/**
 * Snapshot the signup PKCE verifier written by the current server-side
 * signUp/resend call. Returns null when the verifier cannot be bound.
 */
export async function readCurrentSignupPkceBinding(): Promise<PkceVerifierContext | null> {
  return readPkceVerifierForExchange({ flowId: null });
}
