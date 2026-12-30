"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CircleHelp } from "lucide-react";
import { dismissOnboardingAction, getOnboardingAction, restoreOnboardingAction } from "@/actions/onboarding/onboarding-actions";
import { Button } from "@/components/ui/button";
import { ONBOARDING_DISMISS_ERROR, ONBOARDING_LOAD_ERROR, ONBOARDING_RESTORE_ERROR } from "@/constants/dashboard";
import { useWorkspaceAccessLoss } from "@/features/app-shell/components/workspace-access-loss";
import { DashboardHeader } from "@/features/dashboard/components/dashboard-header";
import { OnboardingSkeleton } from "@/features/dashboard/components/dashboard-skeleton";
import { OnboardingChecklist } from "@/features/dashboard/components/onboarding-checklist";
import { InvitationNoticeMessage } from "@/features/invitations/components/invitation-feedback";
import type { DashboardData, OnboardingResult, OnboardingState } from "@/types/onboarding";
import { isSameOnboardingScope } from "@/utils/onboarding";

type Result = OnboardingResult<OnboardingState>;
type Operation = "dismiss" | "restore";

const OPERATIONS: Record<Operation, { run: (workspaceId: string, expectedUserId: string) => Promise<Result>; error: string }> = {
  dismiss: { run: dismissOnboardingAction, error: ONBOARDING_DISMISS_ERROR },
  restore: { run: restoreOnboardingAction, error: ONBOARDING_RESTORE_ERROR },
};

async function safely(request: () => Promise<Result>, error: string): Promise<Result> {
  try {
    return await request();
  } catch {
    return { success: false, code: "failed", error };
  }
}

// Remembers only which payloads were shown, to spot ones restored by history navigation.
const shownPayloads = new WeakSet<DashboardData>();

interface DashboardOverviewProps {
  workspaceName: string;
  initial: DashboardData;
}

// Mount with a key per workspace and user.
export function DashboardOverview({ workspaceName, initial }: DashboardOverviewProps) {
  const router = useRouter();
  const reportAccessLoss = useWorkspaceAccessLoss();
  const { scope } = initial;
  const [source, setSource] = useState(initial);
  const [result, setResult] = useState<Result>(initial.onboarding);
  const [stale, setStale] = useState(() => shownPayloads.has(initial));
  const [pending, setPending] = useState<Operation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ended, setEnded] = useState(false);
  const [retrying, startRetry] = useTransition();
  const epoch = useRef(0);
  const lock = useRef(false);
  const focusNext = useRef<Operation | null>(null);
  const helpRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  if (source !== initial) {
    setSource(initial);
    setResult(initial.onboarding);
    setStale(false);
    setError(null);
  }

  useEffect(() => {
    const guard = epoch;
    const busy = lock;
    return () => {
      guard.current++;
      busy.current = false;
    };
  }, []);

  const leave = useCallback(
    (next: Result): boolean => {
      let destination: string | null = null;
      if (next.success) {
        // Another account signed in from a different tab.
        if (!isSameOnboardingScope(scope, next.data.scope)) destination = "/dashboard";
      } else if (next.code === "stale_account") {
        destination = "/dashboard";
      } else if (next.code === "unauthenticated") {
        destination = "/login";
      } else if (next.code === "access_lost") {
        if (reportAccessLoss) {
          setEnded(true);
          reportAccessLoss();
          return true;
        }
        destination = "/dashboard";
      }
      if (!destination) return false;
      setEnded(true);
      window.location.replace(destination);
      return true;
    },
    [scope, reportAccessLoss]
  );

  async function run(operation: Operation): Promise<void> {
    if (lock.current) return;
    lock.current = true;
    const started = epoch.current;
    const { run: request, error: fallback } = OPERATIONS[operation];
    setPending(operation);
    setError(null);
    const next = await safely(() => request(scope.workspaceId, scope.userId), fallback);
    if (started !== epoch.current) return;
    lock.current = false;
    setPending(null);
    if (leave(next)) return;
    if (next.success) {
      focusNext.current = operation;
      setResult(next);
    } else {
      setError(next.error);
    }
  }

  useEffect(() => {
    if (!stale) {
      // Deferred so a Strict Mode remount is not mistaken for a restored payload.
      const timer = window.setTimeout(() => shownPayloads.add(initial), 0);
      return () => window.clearTimeout(timer);
    }
    let current = true;
    void safely(() => getOnboardingAction(initial.scope.workspaceId), ONBOARDING_LOAD_ERROR).then((next) => {
      if (!current) return;
      setStale(false);
      if (!leave(next)) setResult(next);
    });
    return () => {
      current = false;
    };
  }, [initial, stale, leave]);

  useEffect(() => {
    const operation = focusNext.current;
    if (!operation) return;
    focusNext.current = null;
    (operation === "dismiss" ? helpRef.current : headingRef.current)?.focus();
  }, [result]);

  if (ended) return null;

  const state = !stale && result.success && isSameOnboardingScope(scope, result.data.scope) ? result.data : null;
  const canRestore = Boolean(state && state.dismissed && !state.allComplete);

  return (
    <>
      <DashboardHeader
        name={source.greetingName}
        workspaceName={workspaceName}
        action={
          canRestore ? (
            <Button ref={helpRef} type="button" variant="outline" disabled={pending !== null} onClick={() => void run("restore")}>
              <CircleHelp aria-hidden="true" />
              {pending === "restore" ? "Restoring..." : "Setup Guide"}
            </Button>
          ) : null
        }
      />
      {stale ? (
        <div role="status" aria-busy="true">
          <span className="sr-only">Loading setup guide</span>
          <OnboardingSkeleton />
        </div>
      ) : !result.success ? (
        <div role="alert" data-state="error" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-card p-4">
          <p className="text-sm text-destructive">{result.error}</p>
          <Button type="button" variant="outline" disabled={retrying} onClick={() => startRetry(() => router.refresh())}>
            {retrying ? "Retrying..." : "Retry"}
          </Button>
        </div>
      ) : state?.visible ? (
        <OnboardingChecklist state={state} pending={pending !== null} error={error} onDismiss={() => void run("dismiss")} headingRef={headingRef} />
      ) : (
        <InvitationNoticeMessage notice={error ? { tone: "error", message: error } : null} />
      )}
    </>
  );
}
