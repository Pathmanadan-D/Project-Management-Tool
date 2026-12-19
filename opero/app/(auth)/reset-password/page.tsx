import { redirect } from "next/navigation";
import { ResetPasswordForm } from "@/app/(auth)/reset-password/reset-password-form";
import { RecoveryGate } from "@/app/(auth)/reset-password/recovery-gate";
import {
  getRecoveryPageAuthorizationState,
  hasRecoveryAuthorizationCookie,
} from "@/lib/auth/recovery-authorization";
import { createClient } from "@/lib/supabase/server";

/** Recovery authorization must be re-evaluated on every request. */
export const dynamic = "force-dynamic";

export default async function ResetPasswordPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const {
    data: { session },
  } = await supabase.auth.getSession();

  const gateState = await getRecoveryPageAuthorizationState({
    userId: user?.id ?? null,
    accessToken: session?.access_token ?? null,
  });

  if (gateState === "expired") {
    redirect("/reset-password/expired/prepare");
  }

  if (gateState === "invalid" && (await hasRecoveryAuthorizationCookie())) {
    redirect("/reset-password/invalid/prepare");
  }

  if (gateState !== "valid") {
    return <RecoveryGate state={gateState} />;
  }

  // Gate requires ACTIVE grant via inspect_password_recovery_grant.
  // Atomic consume-before-update remains the submission authority.
  return <ResetPasswordForm />;
}
