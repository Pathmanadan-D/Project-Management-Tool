import { NextResponse } from "next/server";
import { getSafeAuthErrorLog } from "@/lib/auth/safe-auth-error-log";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request): Promise<NextResponse> {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const dashboardUrl = new URL("/dashboard", requestUrl.origin);
  const from = requestUrl.searchParams.get("from");
  const errorRedirectPath = from === "login" ? "/login" : "/register";
  const errorRedirectUrl = new URL(errorRedirectPath, requestUrl.origin);
  errorRedirectUrl.searchParams.set("error", "google");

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
