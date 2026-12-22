import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { RecoveryPageAuthorizationState } from "@/lib/auth/recovery-authorization";
import { InvalidRecoveryState } from "@/app/(auth)/reset-password/invalid-recovery-state";

interface RecoveryGateProps {
  state: Exclude<RecoveryPageAuthorizationState, "valid" | "expired">;
}

/**
 * Recovery gate for unauthorized /reset-password access.
 * Expired recovery uses /reset-password/expired.
 * Invalid/missing recovery uses the Task 7.7 UI.
 * System errors stay separate from invalid-link classification.
 */
export function RecoveryGate({ state }: RecoveryGateProps) {
  if (state === "missing" || state === "invalid") {
    return <InvalidRecoveryState />;
  }

  return (
    <div className="flex flex-col gap-4 text-center">
      <div className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Unable to verify reset session
        </h1>
        <p className="text-sm text-muted-foreground">
          We could not verify your password reset session right now. Please try
          again later.
        </p>
      </div>

      <Button
        asChild
        size="lg"
        className="w-full bg-primary text-primary-foreground hover:bg-primary-hover"
      >
        <Link href="/login">Go to Login</Link>
      </Button>
    </div>
  );
}
