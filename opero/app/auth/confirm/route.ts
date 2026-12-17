import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { establishRecoveryAuthorization } from "@/lib/auth/recovery-authorization";

/**
 * Password-recovery confirmation endpoint.
 *
 * Expects Supabase recovery email links of the form:
 *   /auth/confirm?token_hash=...&type=recovery
 *
 * OAuth remains on /auth/callback and is intentionally separate.
 * Always redirects to the fixed internal path /reset-password.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const requestUrl = new URL(request.url);
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const type = requestUrl.searchParams.get("type");
  const resetPasswordUrl = new URL("/reset-password", requestUrl.origin);

  if (!tokenHash || type !== "recovery") {
    return NextResponse.redirect(resetPasswordUrl);
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.verifyOtp({
      type: "recovery",
      token_hash: tokenHash,
    });

    if (error || !data.user || !data.session?.access_token) {
      console.error("auth confirm recovery error:", {
        name: error?.name,
        status: error?.status,
        code: error?.code,
      });
      return NextResponse.redirect(resetPasswordUrl);
    }

    const established = await establishRecoveryAuthorization({
      userId: data.user.id,
      accessToken: data.session.access_token,
    });

    if (!established.success) {
      console.error("auth confirm recovery authorization failed:", {
        reason: established.reason,
      });
      return NextResponse.redirect(resetPasswordUrl);
    }

    return NextResponse.redirect(resetPasswordUrl);
  } catch (error) {
    console.error("auth confirm recovery unexpected error:", {
      name: error instanceof Error ? error.name : "unknown",
    });
    return NextResponse.redirect(resetPasswordUrl);
  }
}
