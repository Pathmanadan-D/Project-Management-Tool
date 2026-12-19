import { NextResponse } from "next/server";
import {
  clearPasswordResetCompletion,
  getPasswordResetCompletionSessionBinding,
  verifyPasswordResetCompletion,
} from "@/lib/auth/password-reset-completion";
import { getAccessTokenSessionId } from "@/lib/auth/jwt-session";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Clears an invalid, expired, or user-mismatched completion marker.
 * A still-valid marker for the recovery user is left intact.
 * Does not sign out the current Auth session.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const requestUrl = new URL(request.url);
  const successUrl = new URL("/reset-password/success", requestUrl.origin);
  const resetUrl = new URL("/reset-password", requestUrl.origin);

  const verification = await verifyPasswordResetCompletion();

  if (!verification.ok) {
    if (verification.code !== "MISSING") {
      await clearPasswordResetCompletion();
    }

    return NextResponse.redirect(resetUrl);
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
    await clearPasswordResetCompletion();
    return NextResponse.redirect(resetUrl);
  }

  return NextResponse.redirect(successUrl);
}
