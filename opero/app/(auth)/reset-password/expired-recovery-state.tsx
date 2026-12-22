import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Task 7.6 — Expired recovery / reset-link UI.
 *
 * Presentational only. Recovery authorization is cleared before this screen
 * is shown. Duration copy stays neutral because Supabase OTP expiry is not
 * verified in this codebase.
 */
export function ExpiredRecoveryState() {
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
          This link has expired
        </h1>
        <p className="text-sm text-muted-foreground">
          This password reset link is no longer valid.
        </p>
        <p className="text-sm text-muted-foreground">
          Request a new password reset link to continue.
        </p>
      </div>

      <Button
        asChild
        size="lg"
        className="w-full bg-primary text-primary-foreground hover:bg-primary-hover"
      >
        <Link href="/forgot-password">Request New Reset Link</Link>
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
