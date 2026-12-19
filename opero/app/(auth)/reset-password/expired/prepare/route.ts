import { NextResponse } from "next/server";
import {
  clearRecoveryAuthorization,
  getRecoveryPageAuthorizationState,
  getSignedRecoveryCookieStatus,
} from "@/lib/auth/recovery-authorization";
import {
  establishPasswordResetExpiredView,
  verifyPasswordResetExpiredView,
} from "@/lib/auth/password-reset-expired-view";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Cookie mutation + redirect for trusted expiration.
 * Server Components cannot reliably set cookies; this Route Handler can.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const requestUrl = new URL(request.url);
  const expiredUrl = new URL("/reset-password/expired", requestUrl.origin);
  const resetUrl = new URL("/reset-password", requestUrl.origin);

  const existingMarker = await verifyPasswordResetExpiredView();
  const cookieStatus = await getSignedRecoveryCookieStatus();

  if (cookieStatus !== "EXPIRED") {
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

    if (gateState !== "expired") {
      if (existingMarker.ok) {
        return NextResponse.redirect(expiredUrl);
      }

      return NextResponse.redirect(resetUrl);
    }
  }

  await clearRecoveryAuthorization();

  const markerResult = await establishPasswordResetExpiredView();

  if (!markerResult.success) {
    return NextResponse.redirect(resetUrl);
  }

  return NextResponse.redirect(expiredUrl);
}
