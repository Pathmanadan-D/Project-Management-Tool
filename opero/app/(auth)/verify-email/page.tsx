import { redirect } from "next/navigation";
import type { AuthError } from "@supabase/supabase-js";
import { VerifyEmailFragmentGate } from "@/app/(auth)/verify-email/verify-email-fragment-gate";
import { VerifyEmailStateView } from "@/app/(auth)/verify-email/verify-email-state-view";
import {
  hasEmailVerificationCallbackParams,
  readEmailVerificationRequestParams,
} from "@/lib/auth/complete-email-verification";
import {
  verifyEmailVerificationSuccess,
  verifyEmailVerificationSystemError,
} from "@/lib/auth/email-verification-result";
import { hasVerifiedInvitationContinuation } from "@/lib/auth/invitation-continuation";
import { getAccessTokenSessionId } from "@/lib/auth/jwt-session";
import { createClient } from "@/lib/supabase/server";

/** Verification result markers must be re-evaluated on every request. */
export const dynamic = "force-dynamic";

interface VerifyEmailPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const FORWARDED_PARAM_NAMES = [
  "code",
  "error",
  "error_code",
  "error_description",
  "sb_flow_id",
  "token_hash",
  "type",
] as const;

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

function toUrlSearchParams(
  searchParams: Record<string, string | string[] | undefined>
): URLSearchParams {
  const params = new URLSearchParams();

  for (const name of FORWARDED_PARAM_NAMES) {
    const value = searchParams[name];

    if (Array.isArray(value)) {
      for (const entry of value) {
        params.append(name, entry);
      }
      continue;
    }

    if (typeof value === "string") {
      params.append(name, value);
    }
  }

  return params;
}

function buildHandlerPath(params: URLSearchParams): string {
  const query = params.toString();
  return query.length > 0
    ? `/auth/verify-email?${query}`
    : "/auth/verify-email";
}

/**
 * Verify Email interface and trusted result presentation.
 *
 * Authorization codes are forwarded to the dedicated Route Handler.
 * Success is shown only when a server-issued marker matches the current
 * authenticated user and session. Query flags and URL fragments cannot
 * display success.
 */
export default async function VerifyEmailPage({
  searchParams,
}: VerifyEmailPageProps) {
  const incomingParams = toUrlSearchParams(await searchParams);
  const callbackParams = readEmailVerificationRequestParams(incomingParams);

  if (hasEmailVerificationCallbackParams(callbackParams)) {
    redirect(buildHandlerPath(incomingParams));
  }

  const success = await verifyEmailVerificationSuccess();

  if (!success.ok) {
    if (success.code === "INVALID" || success.code === "EXPIRED") {
      redirect("/verify-email/clear");
    }
  } else {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (userError && !isExpectedAuthAbsence(userError)) {
      return (
        <VerifyEmailFragmentGate>
          <VerifyEmailStateView state={{ status: "system-error" }} />
        </VerifyEmailFragmentGate>
      );
    }

    const sessionId = session?.access_token
      ? getAccessTokenSessionId(session.access_token)
      : null;

    if (
      user &&
      user.id === success.userId &&
      sessionId === success.sessionId &&
      user.email_confirmed_at
    ) {
      return (
        <VerifyEmailFragmentGate>
          <VerifyEmailStateView
            state={{
              status: "success",
              continueToInvitations: await hasVerifiedInvitationContinuation(success.sessionId),
            }}
          />
        </VerifyEmailFragmentGate>
      );
    }

    redirect("/verify-email/clear");
  }

  const systemError = await verifyEmailVerificationSystemError();

  if (!systemError.ok) {
    if (systemError.code === "INVALID" || systemError.code === "EXPIRED") {
      redirect("/verify-email/clear");
    }

    return (
      <VerifyEmailFragmentGate>
        <VerifyEmailStateView state={{ status: "unavailable" }} />
      </VerifyEmailFragmentGate>
    );
  }

  return (
    <VerifyEmailFragmentGate>
      <VerifyEmailStateView state={{ status: "system-error" }} />
    </VerifyEmailFragmentGate>
  );
}
