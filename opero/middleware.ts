import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { INVITATIONS_PATH } from "@/constants/invitations";
import { isGuestOnlyPath, isProtectedPath } from "@/lib/auth/protected-routes";
import {
  DEFAULT_RETURN_DESTINATION,
  getSafeReturnDestination,
  RETURN_DESTINATION_PARAM,
} from "@/lib/auth/safe-return-destination";
import { copySessionState, updateSession } from "@/lib/supabase/middleware";

const VERIFY_EMAIL_CALLBACK_PARAMS = [
  "code",
  "error",
  "error_code",
  "error_description",
  "sb_flow_id",
  "token_hash",
  "type",
] as const;

const AUTH_PROCESSING_PATHS = [
  "/auth/callback",
  "/auth/confirm",
  "/auth/verify-email",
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

function isAuthProcessingRequest(request: NextRequest): boolean {
  const { pathname } = request.nextUrl;

  if (
    AUTH_PROCESSING_PATHS.some(
      (path) => pathname === path || pathname.startsWith(`${path}/`)
    )
  ) {
    return true;
  }

  return pathname === "/verify-email" && hasVerifyEmailCallbackParams(request);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip session refresh on callback processing so getUser() cannot clear
  // PKCE verifier cookies before the dedicated handlers run.
  if (isAuthProcessingRequest(request)) {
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

  const session = await updateSession(request);

  if (isProtectedPath(pathname) && session.status !== "authenticated") {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    const destination = getSafeReturnDestination(pathname);
    if (destination !== DEFAULT_RETURN_DESTINATION) {
      loginUrl.searchParams.set(RETURN_DESTINATION_PARAM, destination);
    }
    const redirectResponse = copySessionState(
      session.response,
      NextResponse.redirect(loginUrl)
    );
    redirectResponse.headers.set("Cache-Control", "no-store");
    return redirectResponse;
  }

  if (isGuestOnlyPath(pathname) && session.status === "authenticated") {
    const dashboardUrl = request.nextUrl.clone();
    const destinations = request.nextUrl.searchParams.getAll(
      RETURN_DESTINATION_PARAM
    );
    dashboardUrl.pathname =
      pathname === "/login" && destinations.length === 1
        ? getSafeReturnDestination(destinations[0])
        : pathname === "/register" &&
            destinations.length === 1 &&
            destinations[0] === INVITATIONS_PATH
          ? INVITATIONS_PATH
          : DEFAULT_RETURN_DESTINATION;
    dashboardUrl.search = "";
    return copySessionState(
      session.response,
      NextResponse.redirect(dashboardUrl)
    );
  }

  if (isVerificationPath(pathname)) {
    return applyVerificationHeaders(session.response);
  }

  if (isProtectedPath(pathname)) {
    session.response.headers.set("Cache-Control", "no-store");
  }

  return session.response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
