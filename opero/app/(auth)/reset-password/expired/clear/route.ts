import { NextResponse } from "next/server";
import {
  clearPasswordResetExpiredView,
  verifyPasswordResetExpiredView,
} from "@/lib/auth/password-reset-expired-view";

export const dynamic = "force-dynamic";

/**
 * Clears an invalid or expired expired-view marker.
 * A still-valid marker is left intact and returned to the expired page.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const requestUrl = new URL(request.url);
  const expiredUrl = new URL("/reset-password/expired", requestUrl.origin);
  const resetUrl = new URL("/reset-password", requestUrl.origin);

  const verification = await verifyPasswordResetExpiredView();

  if (verification.ok) {
    return NextResponse.redirect(expiredUrl);
  }

  if (verification.code !== "MISSING") {
    await clearPasswordResetExpiredView();
  }

  return NextResponse.redirect(resetUrl);
}
