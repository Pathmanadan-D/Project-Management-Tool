import { redirect } from "next/navigation";
import { PasswordResetSuccessClient } from "@/app/(auth)/reset-password/success/password-reset-success-client";
import {
  establishPasswordResetCompletion,
  getPasswordResetCompletionSessionBinding,
  verifyPasswordResetCompletion,
} from "@/lib/auth/password-reset-completion";
import { getAccessTokenSessionId } from "@/lib/auth/jwt-session";
import { createClient } from "@/lib/supabase/server";

/** Completion marker must be re-evaluated on every request. */
export const dynamic = "force-dynamic";

/**
 * Dedicated success route — not gated by recovery authorization.
 * Requires a valid short-lived completion marker set only after updateUser.
 */
export default async function PasswordResetSuccessPage() {
  const verification = await verifyPasswordResetCompletion();

  if (!verification.ok) {
    if (verification.code === "MISSING" || verification.code === "MISSING_SECRET") {
      redirect("/reset-password");
    }

    redirect("/reset-password/success/clear");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const binding = getPasswordResetCompletionSessionBinding({
    markerUserId: verification.userId,
    markerSessionId: verification.sessionId,
    currentUserId: user?.id ?? null,
    currentSessionId: session?.access_token
      ? getAccessTokenSessionId(session.access_token)
      : null,
  });

  if (binding === "unrelated_user") {
    redirect("/reset-password/success/clear");
  }

  let cleanupComplete = verification.cleanupComplete;

  // Recovery session already gone, or a later login for the same user:
  // treat cleanup as complete and do not disturb the current session.
  if (
    !cleanupComplete &&
    (binding === "no_session" || binding === "same_user_other_session")
  ) {
    cleanupComplete = true;
    await establishPasswordResetCompletion({
      userId: verification.userId,
      sessionId: verification.sessionId,
      jti: verification.jti,
      cleanupComplete: true,
    });
  }

  return <PasswordResetSuccessClient cleanupComplete={cleanupComplete} />;
}
