import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { INVITATIONS_PATH } from "@/constants/invitations";

interface VerifyEmailSuccessStateProps {
  continueToInvitations?: boolean;
}

/**
 * Success confirmation UI.
 *
 * Render this only after trusted verification handling.
 * Query parameters and authorization codes must never select this state.
 */
export function VerifyEmailSuccessState({
  continueToInvitations = false,
}: VerifyEmailSuccessStateProps) {
  return (
    <div className="flex flex-col gap-4 text-center">
      <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-400">
        <Check className="size-6" aria-hidden="true" strokeWidth={2.5} />
      </div>

      <div className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Email verified!
        </h1>
        <p className="text-sm text-muted-foreground">Your account is ready.</p>
      </div>

      <Button
        asChild
        size="lg"
        className="w-full bg-primary text-primary-foreground hover:bg-primary-hover"
      >
        {continueToInvitations ? (
          <Link href={INVITATIONS_PATH}>Review Invitations</Link>
        ) : (
          <Link href="/dashboard">Go to Dashboard</Link>
        )}
      </Button>
    </div>
  );
}
