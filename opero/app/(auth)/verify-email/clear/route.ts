import { NextResponse } from "next/server";
import {
  clearEmailVerificationSuccess,
  clearEmailVerificationSystemError,
  verifyEmailVerificationSuccess,
  verifyEmailVerificationSystemError,
} from "@/lib/auth/email-verification-result";
import {
  clearSignupVerificationBinding,
  verifySignupVerificationMarker,
} from "@/lib/auth/signup-verification";

export const dynamic = "force-dynamic";

function redirectToVerifyEmail(origin: string): NextResponse {
  const response = NextResponse.redirect(new URL("/verify-email", origin));
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

/**
 * Clears invalid or expired Verify Email markers.
 * Valid markers are left intact. Does not sign out any Auth session.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const requestUrl = new URL(request.url);

  const success = await verifyEmailVerificationSuccess();

  if (!success.ok && success.code !== "MISSING") {
    await clearEmailVerificationSuccess();
  }

  const systemError = await verifyEmailVerificationSystemError();

  if (!systemError.ok && systemError.code !== "MISSING") {
    await clearEmailVerificationSystemError();
  }

  const signupMarker = await verifySignupVerificationMarker();

  if (
    !signupMarker.ok &&
    signupMarker.code !== "MISSING" &&
    signupMarker.code !== "MISSING_SECRET"
  ) {
    await clearSignupVerificationBinding();
  }

  return redirectToVerifyEmail(requestUrl.origin);
}
