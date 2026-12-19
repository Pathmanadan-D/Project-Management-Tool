import { NextResponse } from "next/server";
import {
  clearRecoveryAuthorization,
  getRecoveryPageAuthorizationState,
  getSignedRecoveryCookieStatus,
  hasRecoveryAuthorizationCookie,
} from "@/lib/auth/recovery-authorization";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Clears leftover invalid recovery cookies, then returns to /reset-password.
 * Does not sign out the current Auth session.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const requestUrl = new URL(request.url);
  const resetUrl = new URL("/reset-password", requestUrl.origin);
  const expiredPrepareUrl = new URL(
    "/reset-password/expired/prepare",
    requestUrl.origin
  );

  const hasCookie = await hasRecoveryAuthorizationCookie();

  if (!hasCookie) {
    return NextResponse.redirect(resetUrl);
  }

  const cookieStatus = await getSignedRecoveryCookieStatus();

  if (cookieStatus === "EXPIRED") {
    return NextResponse.redirect(expiredPrepareUrl);
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const gateState = await getRecoveryPageAuthorizationState({
    userId: user?.id ?? null,
    accessToken: session?.access_token ?? null,
  });

  if (gateState === "valid") {
    return NextResponse.redirect(resetUrl);
  }

  if (gateState === "expired") {
    return NextResponse.redirect(expiredPrepareUrl);
  }

  if (gateState === "invalid") {
    await clearRecoveryAuthorization();
  }

  return NextResponse.redirect(resetUrl);
}
