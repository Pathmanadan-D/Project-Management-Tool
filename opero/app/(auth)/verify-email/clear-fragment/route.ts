import { NextResponse } from "next/server";
import { clearEmailVerificationSuccess } from "@/lib/auth/email-verification-result";

export const dynamic = "force-dynamic";

/**
 * Clears a previous Verify Email success marker after an untrusted URL
 * fragment is detected. Does not sign out or replace the current session.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const requestUrl = new URL(request.url);

  await clearEmailVerificationSuccess();

  const response = NextResponse.redirect(new URL("/verify-email", requestUrl.origin));
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
