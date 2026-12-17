"use server";

import { redirect, RedirectType } from "next/navigation";
import { clearPasswordResetCompletion } from "@/lib/auth/password-reset-completion";

/**
 * Clears the completion marker and navigates to Login via replace navigation.
 * Only call after cleanup is confirmed complete on the success page.
 */
export async function finalizePasswordResetSuccess(): Promise<void> {
  await clearPasswordResetCompletion();
  redirect("/login", RedirectType.replace);
}
