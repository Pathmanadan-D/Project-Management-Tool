import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { RecoveryPageAuthorizationState } from "@/lib/auth/recovery-authorization";

interface RecoveryGateProps {
  state: Exclude<RecoveryPageAuthorizationState, "valid">;
}

function getGateCopy(state: RecoveryGateProps["state"]): {
  title: string;
  description: string;
} {
  switch (state) {
    case "expired":
      return {
        title: "Reset link expired",
        description:
          "Your password reset session has expired. Request a new reset link to continue.",
      };
    case "system_error":
      return {
        title: "Unable to verify reset session",
        description:
          "We could not verify your password reset session right now. Please try again later.",
      };
    case "missing":
    case "invalid":
      return {
        title: "Reset link unavailable",
        description:
          "This password reset link is invalid or can no longer be used. Request a new reset link to continue.",
      };
  }
}

/**
 * Minimal recovery gate UI for unauthorized /reset-password access.
 * Full expired/invalid designs belong to Tasks 7.6 and 7.7.
 */
export function RecoveryGate({ state }: RecoveryGateProps) {
  const copy = getGateCopy(state);

  return (
    <div className="flex flex-col gap-4 text-center">
      <div className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {copy.title}
        </h1>
        <p className="text-sm text-muted-foreground">{copy.description}</p>
      </div>

      <Button
        asChild
        size="lg"
        className="w-full bg-primary text-primary-foreground hover:bg-primary-hover"
      >
        <Link href="/forgot-password">Request a new reset link</Link>
      </Button>

      <p className="text-sm text-muted-foreground">
        <Link
          href="/login"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Back to login
        </Link>
      </p>
    </div>
  );
}
