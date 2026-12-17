import { redirect } from "next/navigation";
import { PasswordResetSuccessClient } from "@/app/(auth)/reset-password/success/password-reset-success-client";
import {
  establishPasswordResetCompletion,
  verifyPasswordResetCompletion,
} from "@/lib/auth/password-reset-completion";
import { createClient } from "@/lib/supabase/server";

/** Completion marker must be re-evaluated on every request. */
export const dynamic = "force-dynamic";

/**
 * Dedicated success route — not gated by recovery authorization.
 * Requires a valid short-lived completion marker set only after updateUser.
 */
export default async function PasswordResetSuccessPage() {
  const verification = await verifyPasswordResetCompletion();

  if (!verification.ok) {
    redirect("/reset-password");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let cleanupComplete = verification.cleanupComplete;

  // If the recovery Auth session is already gone, treat cleanup as complete.
  if (!cleanupComplete && !user) {
    cleanupComplete = true;
    await establishPasswordResetCompletion({
      userId: verification.userId,
      jti: verification.jti,
      cleanupComplete: true,
    });
  }

  return <PasswordResetSuccessClient cleanupComplete={cleanupComplete} />;
}
