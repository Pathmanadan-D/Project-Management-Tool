import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Shared fallback for missing, invalid, expired, used, or malformed
 * verification information. Does not claim a specific failure reason.
 */
export function VerifyEmailUnavailableState() {
  return (
    <div className="flex flex-col gap-4 text-center">
      <div
        className="mx-auto flex size-12 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400"
        aria-hidden="true"
      >
        <TriangleAlert className="size-6" strokeWidth={2.25} />
      </div>

      <div className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Verification link unavailable
        </h1>
        <p className="text-sm text-muted-foreground">
          This verification link may have expired, already been used, or become
          invalid.
        </p>
        <p className="text-sm text-muted-foreground">
          If you have already verified your email, you can sign in to your
          account.
        </p>
      </div>

      <Button
        asChild
        size="lg"
        className="w-full bg-primary text-primary-foreground hover:bg-primary-hover"
      >
        <Link href="/login">Go to Login</Link>
      </Button>

      <p className="text-sm text-muted-foreground">
        <Link
          href="/register"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Go to Register
        </Link>
      </p>
    </div>
  );
}
