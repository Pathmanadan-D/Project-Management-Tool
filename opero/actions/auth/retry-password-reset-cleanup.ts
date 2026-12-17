"use server";

import { createClient } from "@/lib/supabase/server";
import { clearRecoveryAuthorization } from "@/lib/auth/recovery-authorization";
import {
  establishPasswordResetCompletion,
  verifyPasswordResetCompletion,
} from "@/lib/auth/password-reset-completion";

export type RetryPasswordResetCleanupResult =
  | { success: true }
  | {
      success: false;
      error: string;
      code: "INVALID_MARKER" | "CLEANUP_FAILED" | "SYSTEM_ERROR";
    };

const INVALID_MARKER_MESSAGE =
  "This password reset confirmation is no longer valid. Please sign in with your new password.";
const CLEANUP_FAILED_MESSAGE =
  "Your password was updated, but we still could not finish signing out this reset session. Please try again.";
const SYSTEM_ERROR_MESSAGE =
  "Unable to finish session cleanup right now. Please try again.";

/**
 * Retries recovery-session sign-out after a successful password update.
 * Does not update the password again.
 */
export async function retryPasswordResetCleanup(): Promise<RetryPasswordResetCleanupResult> {
  try {
    const verification = await verifyPasswordResetCompletion();

    if (!verification.ok) {
      return {
        success: false,
        error: INVALID_MARKER_MESSAGE,
        code: "INVALID_MARKER",
      };
    }

    await clearRecoveryAuthorization();

    const supabase = await createClient();
    const { error: signOutError } = await supabase.auth.signOut({
      scope: "local",
    });

    if (signOutError) {
      console.error("retryPasswordResetCleanup error:", {
        name: signOutError.name,
        status: signOutError.status,
      });
      return {
        success: false,
        error: CLEANUP_FAILED_MESSAGE,
        code: "CLEANUP_FAILED",
      };
    }

    const markerResult = await establishPasswordResetCompletion({
      userId: verification.userId,
      jti: verification.jti,
      cleanupComplete: true,
    });

    if (!markerResult.success) {
      return {
        success: false,
        error: SYSTEM_ERROR_MESSAGE,
        code: "SYSTEM_ERROR",
      };
    }

    return { success: true };
  } catch (error) {
    console.error("retryPasswordResetCleanup error: unexpected failure", {
      name: error instanceof Error ? error.name : "unknown",
    });
    return {
      success: false,
      error: SYSTEM_ERROR_MESSAGE,
      code: "SYSTEM_ERROR",
    };
  }
}
