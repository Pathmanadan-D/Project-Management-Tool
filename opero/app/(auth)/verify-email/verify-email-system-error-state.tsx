import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Safe system-error UI for identifiable temporary failures.
 * Does not retry a potentially consumed authorization code.
 */
export function VerifyEmailSystemErrorState() {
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
          Unable to complete verification
        </h1>
        <p className="text-sm text-muted-foreground">
          Something went wrong while completing your verification. Your email may
          already be verified.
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
