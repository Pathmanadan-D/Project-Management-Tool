import "server-only";

import type { AuthError } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import {
  clearEmailVerificationSuccess,
  clearEmailVerificationSystemError,
  establishEmailVerificationSuccess,
  establishEmailVerificationSystemError,
} from "@/lib/auth/email-verification-result";
import {
  completeSignupContinuation,
  hasPendingInvitationContinuation,
} from "@/lib/auth/invitation-continuation";
import { getAccessTokenSessionId } from "@/lib/auth/jwt-session";
import {
  clearSignupVerificationBinding,
  verifySignupPkceBinding,
} from "@/lib/auth/signup-verification";
import {
  getSupabaseAuthStorageKey,
  validatePkceFlowId,
} from "@/lib/auth/pkce-verifier";
import { createClient } from "@/lib/supabase/server";

export type EmailVerificationProcessResult =
  | "success"
  | "unavailable"
  | "system-error";

const MAX_AUTH_CODE_LENGTH = 2048;
const MIN_AUTH_CODE_LENGTH = 8;
const MAX_PROVIDER_ERROR_LENGTH = 256;
const AUTH_CODE_PATTERN = /^[\x21-\x7E]+$/;

export interface EmailVerificationRequestParams {
  codes: string[];
  errors: string[];
  errorCodes: string[];
  errorDescriptions: string[];
  flowIds: string[];
  tokenHashes: string[];
  types: string[];
}

type PkceCookieSnapshot = {
  name: string;
  value: string;
};

function isPkceStorageCookieName(cookieName: string, storageKey: string): boolean {
  const legacyKey = `${storageKey}-code-verifier`;
  const flowIndexKey = `${storageKey}-flows-code-verifier`;

  if (
    cookieName === legacyKey ||
    cookieName.startsWith(`${legacyKey}.`) ||
    cookieName === flowIndexKey ||
    cookieName.startsWith(`${flowIndexKey}.`)
  ) {
    return true;
  }

  return (
    cookieName.startsWith(`${storageKey}-flow-`) &&
    cookieName.includes("-code-verifier")
  );
}

async function snapshotPkceCookies(): Promise<PkceCookieSnapshot[]> {
  const storageKey = getSupabaseAuthStorageKey();

  if (!storageKey) {
    return [];
  }

  const cookieStore = await cookies();

  return cookieStore
    .getAll()
    .filter((cookie) => isPkceStorageCookieName(cookie.name, storageKey))
    .map((cookie) => ({
      name: cookie.name,
      value: cookie.value,
    }));
}

async function restorePkceCookies(
  snapshot: readonly PkceCookieSnapshot[]
): Promise<void> {
  if (snapshot.length === 0) {
    return;
  }

  const cookieStore = await cookies();

  snapshot.forEach((cookie) => {
    if (cookieStore.get(cookie.name)?.value === cookie.value) {
      return;
    }

    cookieStore.set(cookie.name, cookie.value, {
      path: "/",
      sameSite: "lax",
      httpOnly: false,
    });
  });
}

function isExpectedAuthAbsence(error: AuthError): boolean {
  const message = error.message.toLowerCase();
  const code = error.code?.toLowerCase();

  return (
    error.name === "AuthSessionMissingError" ||
    code === "user_not_found" ||
    code === "session_not_found" ||
    code === "refresh_token_not_found" ||
    message.includes("session missing") ||
    message.includes("not authenticated") ||
    message.includes("user from sub claim in jwt does not exist")
  );
}

function collectParam(
  searchParams: URLSearchParams,
  name: string
): string[] {
  return searchParams.getAll(name);
}

export function readEmailVerificationRequestParams(
  searchParams: URLSearchParams
): EmailVerificationRequestParams {
  return {
    codes: collectParam(searchParams, "code"),
    errors: collectParam(searchParams, "error"),
    errorCodes: collectParam(searchParams, "error_code"),
    errorDescriptions: collectParam(searchParams, "error_description"),
    flowIds: collectParam(searchParams, "sb_flow_id"),
    tokenHashes: collectParam(searchParams, "token_hash"),
    types: collectParam(searchParams, "type"),
  };
}

function isReasonableProviderValue(value: string): boolean {
  return value.length > 0 && value.length <= MAX_PROVIDER_ERROR_LENGTH;
}

function isValidAuthorizationCode(code: string): boolean {
  return (
    code.length >= MIN_AUTH_CODE_LENGTH &&
    code.length <= MAX_AUTH_CODE_LENGTH &&
    AUTH_CODE_PATTERN.test(code)
  );
}

export function hasEmailVerificationCallbackParams(
  params: EmailVerificationRequestParams
): boolean {
  return (
    params.codes.length > 0 ||
    params.errors.length > 0 ||
    params.errorCodes.length > 0 ||
    params.errorDescriptions.length > 0 ||
    params.flowIds.length > 0 ||
    params.tokenHashes.length > 0 ||
    params.types.length > 0
  );
}

function classifyExchangeFailure(
  error: AuthError
): EmailVerificationProcessResult {
  if (error.name === "AuthRetryableFetchError") {
    return "system-error";
  }

  if (typeof error.status === "number" && error.status >= 500) {
    return "system-error";
  }

  return "unavailable";
}

async function failClosed(
  result: EmailVerificationProcessResult
): Promise<EmailVerificationProcessResult> {
  await clearSignupVerificationBinding();
  await clearEmailVerificationSuccess();

  if (result === "system-error") {
    const established = await establishEmailVerificationSystemError();

    if (!established.success) {
      return "unavailable";
    }

    return "system-error";
  }

  await clearEmailVerificationSystemError();
  return "unavailable";
}

/**
 * Authoritative signup verification processor.
 * Exchanges a PKCE code only after session and signup-binding checks.
 */
export async function completeEmailVerification(
  params: EmailVerificationRequestParams
): Promise<EmailVerificationProcessResult> {
  if (
    params.tokenHashes.length > 0 ||
    params.types.length > 0 ||
    params.codes.length > 1 ||
    params.flowIds.length > 1 ||
    params.errors.length > 1 ||
    params.errorCodes.length > 1 ||
    params.errorDescriptions.length > 1
  ) {
    return failClosed("unavailable");
  }

  const providerError = params.errors[0] ?? params.errorCodes[0] ?? null;
  const providerDescription = params.errorDescriptions[0] ?? null;

  if (providerError || providerDescription) {
    if (
      (providerError && !isReasonableProviderValue(providerError)) ||
      (providerDescription && !isReasonableProviderValue(providerDescription))
    ) {
      return failClosed("unavailable");
    }

    return failClosed("unavailable");
  }

  const code = params.codes[0];

  if (!code || !isValidAuthorizationCode(code)) {
    return failClosed("unavailable");
  }

  const requestFlowId = params.flowIds[0] ?? null;

  if (requestFlowId && !validatePkceFlowId(requestFlowId)) {
    return failClosed("unavailable");
  }

  let pkceCookies: PkceCookieSnapshot[] = [];

  try {
    pkceCookies = await snapshotPkceCookies();
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    // getUser() can call auth-js `_removeSession()` for a structurally invalid
    // local session or Auth `session_not_found`. That teardown also deletes
    // PKCE verifier cookies. Restore them before binding and code exchange.
    await restorePkceCookies(pkceCookies);

    if (userError && !isExpectedAuthAbsence(userError)) {
      console.error("completeEmailVerification session check error:", {
        name: userError.name,
        status: userError.status,
        code: userError.code,
      });
      return failClosed("system-error");
    }

    if (user) {
      return failClosed("unavailable");
    }

    const binding = await verifySignupPkceBinding({
      requestFlowId,
    });

    if (!binding.ok) {
      if (binding.code === "MISSING_SECRET") {
        console.error(
          "completeEmailVerification error: missing verification secret"
        );
        return failClosed("system-error");
      }

      return failClosed("unavailable");
    }

    const continueToInvitations = await hasPendingInvitationContinuation("signup", binding.flowId);

    const { data, error } = await supabase.auth.exchangeCodeForSession(
      code,
      binding.flowId ? { flowId: binding.flowId } : undefined
    );

    if (error) {
      console.error("completeEmailVerification exchange error:", {
        name: error.name,
        status: error.status,
        code: error.code,
      });
      return failClosed(classifyExchangeFailure(error));
    }

    const verifiedUser = data.user;
    const session = data.session;

    if (!verifiedUser || !session?.access_token) {
      return failClosed("unavailable");
    }

    if (!verifiedUser.email_confirmed_at) {
      return failClosed("unavailable");
    }

    const sessionId = getAccessTokenSessionId(session.access_token);

    if (!sessionId) {
      console.error(
        "completeEmailVerification error: session_id claim missing"
      );
      return failClosed("system-error");
    }

    await clearSignupVerificationBinding();
    await clearEmailVerificationSystemError();

    const established = await establishEmailVerificationSuccess({
      userId: verifiedUser.id,
      sessionId,
    });

    if (!established.success) {
      return failClosed("system-error");
    }

    await completeSignupContinuation(continueToInvitations, sessionId);

    return "success";
  } catch (error) {
    await restorePkceCookies(pkceCookies);
    console.error("completeEmailVerification unexpected error:", {
      name: error instanceof Error ? error.name : "unknown",
    });
    return failClosed("system-error");
  }
}
