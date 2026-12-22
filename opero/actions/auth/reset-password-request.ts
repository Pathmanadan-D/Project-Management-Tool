"use server";

import { getSafeAuthErrorLog } from "@/lib/auth/safe-auth-error-log";
import { createClient } from "@/lib/supabase/server";

interface ResetPasswordRequestInput {
  email: string;
}

type ResetPasswordRequestResult =
  | { success: true }
  | { success: false; error: string };

const GENERIC_RESET_REQUEST_ERROR =
  "Unable to process your request right now. Please try again later.";

function buildResetPasswordRedirectUrl(siteUrl: string): string {
  const normalizedBase = siteUrl.replace(/\/+$/, "");
  return `${normalizedBase}/reset-password`;
}

export async function resetPasswordRequest(
  input: ResetPasswordRequestInput
): Promise<ResetPasswordRequestResult> {
  const email =
    typeof input.email === "string" ? input.email.trim() : "";

  if (!email) {
    return {
      success: false,
      error: GENERIC_RESET_REQUEST_ERROR,
    };
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

  if (!siteUrl) {
    console.error("resetPasswordRequest error: missing NEXT_PUBLIC_SITE_URL");
    return {
      success: false,
      error: GENERIC_RESET_REQUEST_ERROR,
    };
  }

  try {
    const supabase = await createClient();
    const redirectTo = buildResetPasswordRedirectUrl(siteUrl);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo,
    });

    if (error) {
      console.error("resetPasswordRequest error:", getSafeAuthErrorLog(error));
      return {
        success: false,
        error: GENERIC_RESET_REQUEST_ERROR,
      };
    }

    return { success: true };
  } catch (error) {
    console.error("resetPasswordRequest error:", getSafeAuthErrorLog(error));
    return {
      success: false,
      error: GENERIC_RESET_REQUEST_ERROR,
    };
  }
}
