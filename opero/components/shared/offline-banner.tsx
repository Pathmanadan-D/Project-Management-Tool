"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Wifi, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";

type ConnectionStatus = "online" | "offline" | "unavailable" | "restored";

export function OfflineBanner() {
  const [status, setStatus] = useState<ConnectionStatus>("online");
  const [checking, setChecking] = useState<boolean>(false);
  const disconnected = useRef<boolean>(false);
  const recoveryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const request = useRef<AbortController | null>(null);
  const mounted = useRef<boolean>(false);

  const clearRecovery = useCallback((): void => {
    if (recoveryTimer.current !== null) {
      clearTimeout(recoveryTimer.current);
      recoveryTimer.current = null;
    }
  }, []);

  const markOffline = useCallback((): void => {
    clearRecovery();
    disconnected.current = true;
    setStatus("offline");
  }, [clearRecovery]);

  const markOnline = useCallback((): void => {
    if (!disconnected.current) return;
    disconnected.current = false;
    clearRecovery();
    setStatus("restored");
    recoveryTimer.current = setTimeout(() => {
      recoveryTimer.current = null;
      setStatus("online");
    }, 4000);
  }, [clearRecovery]);

  useEffect(() => {
    mounted.current = true;

    function handleOffline(): void {
      request.current?.abort();
      markOffline();
    }

    function handleOnline(): void {
      if (navigator.onLine) markOnline();
    }

    // Read the browser-only connectivity state after hydration.
    const initialCheck = setTimeout(() => {
      if (!navigator.onLine) markOffline();
    }, 0);

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);

    return () => {
      mounted.current = false;
      clearTimeout(initialCheck);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
      clearRecovery();
      request.current?.abort();
      request.current = null;
    };
  }, [clearRecovery, markOffline, markOnline]);

  async function checkConnection(): Promise<void> {
    if (request.current) return;
    if (!navigator.onLine) {
      markOffline();
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    setChecking(true);
    const timeout = setTimeout(() => controller.abort(), 5000);

    try {
      const response = await fetch("/favicon.ico", {
        method: "HEAD",
        cache: "no-store",
        credentials: "same-origin",
        signal: controller.signal,
      });
      if (!mounted.current || request.current !== controller) return;
      if (!navigator.onLine) {
        markOffline();
      } else if (response.ok && !controller.signal.aborted) {
        markOnline();
      } else if (disconnected.current) {
        setStatus("unavailable");
      }
    } catch {
      if (!mounted.current || request.current !== controller) return;
      if (!navigator.onLine) markOffline();
      else if (disconnected.current) setStatus("unavailable");
    } finally {
      clearTimeout(timeout);
      if (request.current === controller) {
        request.current = null;
        if (mounted.current) setChecking(false);
      }
    }
  }

  const warning = status === "offline" || status === "unavailable";

  return (
    <div role="status" aria-live="polite" aria-atomic="true">
      {status !== "online" ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-3 text-sm text-card-foreground sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            {warning ? (
              <WifiOff className="size-4 shrink-0 text-destructive" aria-hidden="true" />
            ) : (
              <Wifi className="size-4 shrink-0 text-primary" aria-hidden="true" />
            )}
            <p>
              {status === "offline"
                ? "You're offline. Check your internet connection and try again."
                : status === "unavailable"
                  ? "Unable to verify your connection. Check your internet connection and try again."
                  : "Back online"}
            </p>
          </div>
          {warning ? (
            <Button
              type="button"
              variant="outline"
              size="lg"
              aria-disabled={checking}
              onClick={() => void checkConnection()}
            >
              {checking ? "Checking..." : "Try Again"}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
