"use server";

import { redirect, RedirectType } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { meetsOperoPasswordPolicy } from "@/lib/auth/password-policy";
import {
  clearRecoveryAuthorization,
  getSignedRecoveryCookieStatus,
  verifyRecoveryAuthorization,
} from "@/lib/auth/recovery-authorization";
import { consumeRecoveryGrant } from "@/lib/auth/recovery-grants";
import { establishPasswordResetCompletion } from "@/lib/auth/password-reset-completion";
import { establishPasswordResetExpiredView } from "@/lib/auth/password-reset-expired-view";
import { getAccessTokenSessionId } from "@/lib/auth/jwt-session";
import { isRedirectError } from "next/dist/client/components/redirect-error";

export type UpdatePasswordErrorCode =
  | "VALIDATION_ERROR"
  | "RECOVERY_REQUIRED"
  | "RECOVERY_EXPIRED"
  | "RECOVERY_INVALID"
  | "PASSWORD_REJECTED"
  | "RATE_LIMITED"
  | "SESSION_ERROR"
  | "SYSTEM_ERROR";

interface UpdatePasswordInput {
  password: string;
}

type UpdatePasswordResult =
  | { success: true }
  | { success: false; error: string; code: UpdatePasswordErrorCode };

const VALIDATION_ERROR_MESSAGE =
  "Please enter a strong password that meets the password requirements.";
const RECOVERY_REQUIRED_MESSAGE =
  "Please request a new password reset link.";
const RECOVERY_EXPIRED_MESSAGE =
  "Your password reset session has expired.";
const RECOVERY_INVALID_MESSAGE =
  "This password reset link is invalid or can no longer be used.";
const SESSION_ERROR_MESSAGE =
  "Unable to update your password right now. Please try again.";
const SYSTEM_ERROR_MESSAGE =
  "Unable to update your password right now. Please try again.";

function mapRecoveryVerificationCode(
  code:
    | "MISSING_SECRET"
    | "MISSING"
    | "INVALID"
    | "EXPIRED"
    | "USER_MISMATCH"
    | "SESSION_MISMATCH"
): Pick<Extract<UpdatePasswordResult, { success: false }>, "code" | "error"> {
  switch (code) {
    case "EXPIRED":
      return {
        code: "RECOVERY_EXPIRED",
        error: RECOVERY_EXPIRED_MESSAGE,
      };
    case "INVALID":
    case "USER_MISMATCH":
    case "SESSION_MISMATCH":
      return {
        code: "RECOVERY_INVALID",
        error: RECOVERY_INVALID_MESSAGE,
      };
    case "MISSING":
      return {
        code: "RECOVERY_REQUIRED",
        error: RECOVERY_REQUIRED_MESSAGE,
      };
    case "MISSING_SECRET":
      return {
        code: "SYSTEM_ERROR",
        error: SYSTEM_ERROR_MESSAGE,
      };
  }
}

function mapConsumeFailureCode(
  code: string
): Pick<Extract<UpdatePasswordResult, { success: false }>, "code" | "error"> {
  switch (code) {
    case "EXPIRED":
      return {
        code: "RECOVERY_EXPIRED",
        error: RECOVERY_EXPIRED_MESSAGE,
      };
    case "NOT_FOUND":
    case "ALREADY_CONSUMED":
    case "USER_MISMATCH":
    case "SESSION_MISMATCH":
    case "INVALID_INPUT":
      return {
        code: "RECOVERY_INVALID",
        error: RECOVERY_INVALID_MESSAGE,
      };
    default:
      return {
        code: "SYSTEM_ERROR",
        error: SYSTEM_ERROR_MESSAGE,
      };
  }
}

/**
 * Updates the authenticated recovery user's password.
 *
 * On confirmed success: clears recovery authorization, sets a short-lived
 * completion marker, signs out the current recovery session when possible,
 * then redirects to /reset-password/success (avoids gated-page remount).
 *
 * Password updates use the user session client — never the service role.
 */
export async function updatePassword(
  input: UpdatePasswordInput
): Promise<UpdatePasswordResult> {
  const password = input.password;

  if (!meetsOperoPasswordPolicy(password)) {
    return {
      success: false,
      error: VALIDATION_ERROR_MESSAGE,
      code: "VALIDATION_ERROR",
    };
  }

  let completedUserId: string | null = null;
  let completedSessionId: string | null = null;
  let completedJti: string | null = null;
  let expiredDetected = false;

  try {
    const cookieStatus = await getSignedRecoveryCookieStatus();

    if (cookieStatus === "EXPIRED") {
      expiredDetected = true;
    } else if (cookieStatus === "INVALID") {
      await clearRecoveryAuthorization();
      return {
        success: false,
        error: RECOVERY_INVALID_MESSAGE,
        code: "RECOVERY_INVALID",
      };
    } else {
      const supabase = await createClient();
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        console.error("updatePassword error: session/user unavailable");
        return {
          success: false,
          error: SESSION_ERROR_MESSAGE,
          code: "SESSION_ERROR",
        };
      }

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.access_token) {
        console.error("updatePassword error: session unavailable");
        return {
          success: false,
          error: SESSION_ERROR_MESSAGE,
          code: "SESSION_ERROR",
        };
      }

      const recoveryVerification = await verifyRecoveryAuthorization({
        userId: user.id,
        accessToken: session.access_token,
      });

      if (!recoveryVerification.ok) {
        if (recoveryVerification.code === "EXPIRED") {
          expiredDetected = true;
        } else {
          if (
            recoveryVerification.code === "INVALID" ||
            recoveryVerification.code === "USER_MISMATCH" ||
            recoveryVerification.code === "SESSION_MISMATCH"
          ) {
            await clearRecoveryAuthorization();
          }

          const mapped = mapRecoveryVerificationCode(recoveryVerification.code);
          return {
            success: false,
            error: mapped.error,
            code: mapped.code,
          };
        }
      } else {
        const consumeResult = await consumeRecoveryGrant({
          jti: recoveryVerification.jti,
          userId: user.id,
          sessionId: recoveryVerification.sessionId,
        });

        if (!consumeResult.ok || consumeResult.code !== "CONSUMED") {
          if (consumeResult.code === "EXPIRED") {
            expiredDetected = true;
          } else {
            await clearRecoveryAuthorization();
            const mapped = mapConsumeFailureCode(consumeResult.code);
            return {
              success: false,
              error: mapped.error,
              code: mapped.code,
            };
          }
        } else {
          // User-scoped Auth client only — never service role for password updates.
          const { error: updateError } = await supabase.auth.updateUser({
            password,
          });

          if (updateError) {
            console.error("updatePassword error:", {
              code: updateError.code,
              status: updateError.status,
              name: updateError.name,
            });

            // Grant already consumed — fail closed; require a new recovery link.
            await clearRecoveryAuthorization();

            return {
              success: false,
              error: RECOVERY_INVALID_MESSAGE,
              code: "RECOVERY_INVALID",
            };
          }

          completedUserId = user.id;
          completedSessionId = recoveryVerification.sessionId;
          completedJti = recoveryVerification.jti;
        }
      }
    }

  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    console.error("updatePassword error: unexpected failure", {
      name: error instanceof Error ? error.name : "unknown",
    });

    return {
      success: false,
      error: SYSTEM_ERROR_MESSAGE,
      code: "SYSTEM_ERROR",
    };
  }

  if (expiredDetected) {
    await clearRecoveryAuthorization();
    const expiredMarker = await establishPasswordResetExpiredView();

    if (!expiredMarker.success) {
      return {
        success: false,
        error: SYSTEM_ERROR_MESSAGE,
        code: "SYSTEM_ERROR",
      };
    }

    redirect("/reset-password/expired", RedirectType.replace);
  }

  if (!completedUserId || !completedSessionId || !completedJti) {
    return {
      success: false,
      error: SYSTEM_ERROR_MESSAGE,
      code: "SYSTEM_ERROR",
    };
  }

  await clearRecoveryAuthorization();

  let cleanupComplete = false;

  try {
    const supabase = await createClient();
    const {
      data: { user: cleanupUser },
    } = await supabase.auth.getUser();
    const {
      data: { session: cleanupSession },
    } = await supabase.auth.getSession();
    const cleanupSessionId = cleanupSession?.access_token
      ? getAccessTokenSessionId(cleanupSession.access_token)
      : null;

    const isRecoverySession =
      cleanupUser?.id === completedUserId &&
      cleanupSessionId === completedSessionId;

    if (!cleanupUser) {
      cleanupComplete = true;
    } else if (!isRecoverySession) {
      // Password is already updated. Do not sign out an unrelated or later session.
      cleanupComplete = true;
    } else {
      const { error: signOutError } = await supabase.auth.signOut({
        scope: "local",
      });

      if (signOutError) {
        console.error("updatePassword cleanup error:", {
          name: signOutError.name,
          status: signOutError.status,
        });
      } else {
        cleanupComplete = true;
      }
    }
  } catch (error) {
    console.error("updatePassword cleanup error: unexpected failure", {
      name: error instanceof Error ? error.name : "unknown",
    });
  }

  const markerResult = await establishPasswordResetCompletion({
    userId: completedUserId,
    sessionId: completedSessionId,
    jti: completedJti,
    cleanupComplete,
  });

  if (!markerResult.success) {
    console.error("updatePassword error: completion marker failed");
    // Password already updated; still send user to success path is impossible
    // without marker. Fail closed on UI by returning system error — user can
    // sign in with the new password.
    return {
      success: false,
      error: SYSTEM_ERROR_MESSAGE,
      code: "SYSTEM_ERROR",
    };
  }

  redirect("/reset-password/success", RedirectType.replace);
}
