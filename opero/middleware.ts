import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const VERIFY_EMAIL_CALLBACK_PARAMS = [
  "code",
  "error",
  "error_code",
  "error_description",
  "sb_flow_id",
  "token_hash",
  "type",
] as const;

function applyVerificationHeaders(response: NextResponse): NextResponse {
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

function hasVerifyEmailCallbackParams(request: NextRequest): boolean {
  return VERIFY_EMAIL_CALLBACK_PARAMS.some((name) =>
    request.nextUrl.searchParams.has(name)
  );
}

function isVerificationPath(pathname: string): boolean {
  return (
    pathname === "/verify-email" ||
    pathname.startsWith("/verify-email/") ||
    pathname === "/auth/verify-email"
  );
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // The email callback lands on /verify-email. Forward processing to the
  // dedicated handler here so the first response can set no-store headers.
  // Auth redirects remain scheduled for Priority 10.
  if (pathname === "/verify-email" && hasVerifyEmailCallbackParams(request)) {
    const handlerUrl = request.nextUrl.clone();
    handlerUrl.pathname = "/auth/verify-email";
    return applyVerificationHeaders(NextResponse.redirect(handlerUrl));
  }

  const response = NextResponse.next();

  if (isVerificationPath(pathname)) {
    return applyVerificationHeaders(response);
  }

  return response;
}

export const config = {
  matcher: "/:path*",
};
