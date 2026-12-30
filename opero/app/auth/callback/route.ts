import { NextResponse } from "next/server";
import { INVITATIONS_PATH } from "@/constants/invitations";
import {
  clearInvitationContinuation,
  hasPendingInvitationContinuation,
} from "@/lib/auth/invitation-continuation";
import { getSafeAuthErrorLog } from "@/lib/auth/safe-auth-error-log";
import { RETURN_DESTINATION_PARAM } from "@/lib/auth/safe-return-destination";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request): Promise<NextResponse> {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const dashboardUrl = new URL("/dashboard", requestUrl.origin);
  const from = requestUrl.searchParams.get("from");
  const errorRedirectPath = from === "login" ? "/login" : "/register";
  const errorRedirectUrl = new URL(errorRedirectPath, requestUrl.origin);
  errorRedirectUrl.searchParams.set("error", "google");

  const continueToInvitations = await hasPendingInvitationContinuation("oauth");
  if (continueToInvitations) {
    await clearInvitationContinuation();
    dashboardUrl.pathname = INVITATIONS_PATH;
    errorRedirectUrl.searchParams.set(RETURN_DESTINATION_PARAM, INVITATIONS_PATH);
  }

  if (!code) {
    return NextResponse.redirect(errorRedirectUrl);
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      console.error("auth callback error:", getSafeAuthErrorLog(error));
      return NextResponse.redirect(errorRedirectUrl);
    }

    return NextResponse.redirect(dashboardUrl);
  } catch (error) {
    console.error("auth callback error:", getSafeAuthErrorLog(error));
    return NextResponse.redirect(errorRedirectUrl);
  }
}
