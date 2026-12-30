"use server";

import { cookies } from "next/headers";
import { redirect, RedirectType } from "next/navigation";
import {
  clearEmailVerificationSuccess,
  clearEmailVerificationSystemError,
} from "@/lib/auth/email-verification-result";
import { clearInvitationContinuation } from "@/lib/auth/invitation-continuation";
import { clearPasswordResetCompletion } from "@/lib/auth/password-reset-completion";
import { clearPasswordResetExpiredView } from "@/lib/auth/password-reset-expired-view";
import { clearRecoveryAuthorization } from "@/lib/auth/recovery-authorization";
import { clearSignupVerificationBinding } from "@/lib/auth/signup-verification";
import { getUser } from "@/lib/supabase/auth-helpers";
import {
  getClearedRememberMePreferenceCookieOptions,
  REMEMBER_ME_COOKIE_NAME,
} from "@/lib/supabase/remember-me";
import { createClient } from "@/lib/supabase/server";

export type SignOutActionResult = {
  success: false;
  error: string;
};

const LOGOUT_FAILED_ERROR =
  "Unable to log out right now. Please try again.";

async function clearLogoutAuthMarkers(): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(
    REMEMBER_ME_COOKIE_NAME,
    "",
    getClearedRememberMePreferenceCookieOptions()
  );

  await clearRecoveryAuthorization();
  await clearPasswordResetCompletion();
  await clearPasswordResetExpiredView();
  await clearSignupVerificationBinding();
  await clearInvitationContinuation();
  await clearEmailVerificationSuccess();
  await clearEmailVerificationSystemError();
}

/**
 * Signs out the current browser session only.
 *
 * Local logout does not revoke other devices and does not instantly
 * invalidate already-issued access tokens.
 */
export async function signOutAction(): Promise<SignOutActionResult> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut({ scope: "local" });

    if (error) {
      console.error("signOutAction error:", {
        name: error.name,
        status: error.status,
        code: error.code,
      });

      const remainingUser = await getUser();

      if (remainingUser) {
        return {
          success: false,
          error: LOGOUT_FAILED_ERROR,
        };
      }
    }

    await clearLogoutAuthMarkers();
  } catch (error) {
    console.error("signOutAction error: unexpected failure", {
      name: error instanceof Error ? error.name : "unknown",
    });

    const remainingUser = await getUser();

    if (remainingUser) {
      return {
        success: false,
        error: LOGOUT_FAILED_ERROR,
      };
    }

    try {
      await clearLogoutAuthMarkers();
    } catch (cleanupError) {
      console.error("signOutAction cleanup error:", {
        name: cleanupError instanceof Error ? cleanupError.name : "unknown",
      });
    }
  }

  redirect("/login", RedirectType.replace);
}
