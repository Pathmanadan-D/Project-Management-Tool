"use server";

import { redirect, RedirectType } from "next/navigation";
import {
  clearPasswordResetCompletion,
  verifyPasswordResetCompletion,
} from "@/lib/auth/password-reset-completion";

/**
 * Clears the completion marker and navigates to Login via replace navigation.
 * Requires a valid completion marker. Does not update the password or sign out.
 */
export async function finalizePasswordResetSuccess(): Promise<void> {
  const verification = await verifyPasswordResetCompletion();

  if (!verification.ok) {
    if (verification.code !== "MISSING") {
      await clearPasswordResetCompletion();
    }

    redirect("/reset-password", RedirectType.replace);
  }

  await clearPasswordResetCompletion();
  redirect("/login", RedirectType.replace);
}
