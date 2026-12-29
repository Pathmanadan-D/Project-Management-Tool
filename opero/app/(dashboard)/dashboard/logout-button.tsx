"use client";

import { useRef, useState } from "react";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { signOutAction } from "@/actions/auth/sign-out";
import { Button } from "@/components/ui/button";

const LOGOUT_FAILED_ERROR =
  "Unable to log out right now. Please try again.";

// onSessionEnd(true) runs before sign-out and onSessionEnd(false) if it fails.
export function useLogout(onSessionEnd?: ((ending: boolean) => void) | null) {
  const isSubmittingRef = useRef<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogout(): Promise<void> {
    if (isSubmittingRef.current) {
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setError(null);
    onSessionEnd?.(true);

    try {
      const result = await signOutAction();

      if (result && !result.success) {
        setError(result.error);
        onSessionEnd?.(false);
      }
    } catch (error) {
      // redirect() in the server action throws a control-flow exception that
      // must reach Next.js so successful logout can navigate to /login.
      if (isRedirectError(error)) {
        throw error;
      }

      console.error("handleLogout error: unexpected client failure");
      setError(LOGOUT_FAILED_ERROR);
      onSessionEnd?.(false);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return { handleLogout, isSubmitting, error };
}

export function LogoutButton() {
  const { handleLogout, isSubmitting, error } = useLogout();

  return (
    <div className="flex flex-col items-end gap-2">
      <Button
        type="button"
        variant="outline"
        disabled={isSubmitting}
        onClick={() => {
          void handleLogout();
        }}
      >
        {isSubmitting ? "Logging out..." : "Logout"}
      </Button>
      {error ? (
        <p className="max-w-xs text-right text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
