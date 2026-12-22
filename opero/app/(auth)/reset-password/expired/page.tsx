import { redirect } from "next/navigation";
import { ExpiredRecoveryState } from "@/app/(auth)/reset-password/expired-recovery-state";
import { verifyPasswordResetExpiredView } from "@/lib/auth/password-reset-expired-view";

/** Expired-view marker must be re-evaluated on every request. */
export const dynamic = "force-dynamic";

/**
 * Dedicated expired-link route — not gated by recovery authorization.
 * Requires a valid short-lived display-only expired-view marker.
 */
export default async function PasswordResetExpiredPage() {
  const verification = await verifyPasswordResetExpiredView();

  if (!verification.ok) {
    if (verification.code === "MISSING" || verification.code === "MISSING_SECRET") {
      redirect("/reset-password");
    }

    redirect("/reset-password/expired/clear");
  }

  return <ExpiredRecoveryState />;
}
