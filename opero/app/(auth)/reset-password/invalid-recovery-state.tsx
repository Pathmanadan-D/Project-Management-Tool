import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Task 7.7 — Invalid / missing / unusable recovery UI.
 *
 * Presentational only. Does not sign out an unrelated authenticated session.
 */
export function InvalidRecoveryState() {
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
          This link is broken or invalid
        </h1>
        <p className="text-sm text-muted-foreground">
          This password reset link is invalid or can no longer be used.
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
