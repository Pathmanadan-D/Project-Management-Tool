import { NextResponse } from "next/server";
import {
  completeEmailVerification,
  readEmailVerificationRequestParams,
} from "@/lib/auth/complete-email-verification";

export const dynamic = "force-dynamic";

function redirectToVerifyEmail(origin: string): NextResponse {
  const response = NextResponse.redirect(new URL("/verify-email", origin));
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

/**
 * Dedicated signup email-verification handler.
 *
 * Google OAuth remains on /auth/callback.
 * Password recovery remains on /auth/confirm.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const requestUrl = new URL(request.url);
  const params = readEmailVerificationRequestParams(requestUrl.searchParams);

  await completeEmailVerification(params);

  return redirectToVerifyEmail(requestUrl.origin);
}
