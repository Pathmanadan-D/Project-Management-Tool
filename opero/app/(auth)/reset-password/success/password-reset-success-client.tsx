"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Check } from "lucide-react";
import { finalizePasswordResetSuccess } from "@/actions/auth/finalize-password-reset-success";
import { retryPasswordResetCleanup } from "@/actions/auth/retry-password-reset-cleanup";
import { Button } from "@/components/ui/button";

interface PasswordResetSuccessClientProps {
  cleanupComplete: boolean;
}

const REDIRECT_DELAY_MS = 2000;

export function PasswordResetSuccessClient({
  cleanupComplete: initialCleanupComplete,
}: PasswordResetSuccessClientProps) {
  const [cleanupComplete, setCleanupComplete] = useState<boolean>(
    initialCleanupComplete
  );
  const [cleanupError, setCleanupError] = useState<string | null>(null);
  const [isRetrying, startRetryTransition] = useTransition();
  const hasStartedRedirectRef = useRef<boolean>(false);
  const isMountedRef = useRef<boolean>(true);

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!cleanupComplete || hasStartedRedirectRef.current) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      if (!isMountedRef.current || hasStartedRedirectRef.current) {
        return;
      }

      hasStartedRedirectRef.current = true;
      void finalizePasswordResetSuccess();
    }, REDIRECT_DELAY_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [cleanupComplete]);

  function handleRetryCleanup(): void {
    if (isRetrying || cleanupComplete) {
      return;
    }

    setCleanupError(null);

    startRetryTransition(() => {
      void (async () => {
        const result = await retryPasswordResetCleanup();

        if (!isMountedRef.current) {
          return;
        }

        if (!result.success) {
          setCleanupError(result.error);
          return;
        }

        setCleanupComplete(true);
      })();
    });
  }

  return (
    <div className="flex flex-col gap-4 text-center">
      <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-400">
        <Check className="size-6" aria-hidden="true" strokeWidth={2.5} />
      </div>

      <div className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Password updated!
        </h1>
        <p className="text-sm text-muted-foreground">
          Please login with your new password.
        </p>
      </div>

      {cleanupComplete ? (
        <p
          className="text-sm font-medium text-green-700 dark:text-green-400"
          aria-live="polite"
        >
          Redirecting to login...
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground" role="status">
            Your password was updated, but we could not finish signing out this
            reset session. Retry cleanup before continuing to login.
          </p>

          {cleanupError ? (
            <p className="text-sm font-medium text-destructive" role="alert">
              {cleanupError}
            </p>
          ) : null}

          <Button
            type="button"
            size="lg"
            className="w-full bg-primary text-primary-foreground hover:bg-primary-hover"
            disabled={isRetrying}
            onClick={handleRetryCleanup}
          >
            {isRetrying ? "Finishing..." : "Finish sign-out and continue"}
          </Button>
        </div>
      )}
    </div>
  );
}
