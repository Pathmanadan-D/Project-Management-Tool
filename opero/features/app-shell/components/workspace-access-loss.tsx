"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

// Per-tab memory of the workspace this tab is showing. It only chooses where
// to navigate after the server has denied access and never grants access.
const STORAGE_KEY = "opero-active-workspace";
let memoryWorkspaceId: string | null = null;

function remember(workspaceId: string | null): void {
  memoryWorkspaceId = workspaceId;
  try {
    if (workspaceId) window.sessionStorage.setItem(STORAGE_KEY, workspaceId);
    else window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // In-memory tracking still covers client-side navigation.
  }
}

function remembered(): string | null {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) ?? memoryWorkspaceId;
  } catch {
    return memoryWorkspaceId;
  }
}

function routeWorkspaceId(pathname: string): string | null {
  return pathname.toLowerCase().match(/^\/w\/([^/]+)/)?.[1] ?? null;
}

export function forgetWorkspaceOutsideRoute(pathname: string): void {
  if (!routeWorkspaceId(pathname)) remember(null);
}

const AccessLossContext = createContext<(() => void) | null>(null);

export function useWorkspaceAccessLoss(): (() => void) | null {
  return useContext(AccessLossContext);
}

function leaveWorkspace(): void {
  remember(null);
  // A full navigation discards every cached client payload for this tab.
  window.location.replace("/dashboard");
}

function LeavingWorkspace() {
  return (
    <p role="status" className="p-8 text-center text-sm text-muted-foreground">
      You no longer have access to this workspace. Redirecting...
    </p>
  );
}

interface WorkspaceAccessBoundaryProps {
  workspaceId: string;
  children: ReactNode;
}

export function WorkspaceAccessBoundary({ workspaceId, children }: WorkspaceAccessBoundaryProps) {
  const [lost, setLost] = useState(false);
  const reportLoss = useCallback(() => {
    setLost(true);
    leaveWorkspace();
  }, []);

  useEffect(() => {
    if (!lost) remember(workspaceId);
  }, [workspaceId, lost]);

  if (lost) return <LeavingWorkspace />;
  return <AccessLossContext.Provider value={reportLoss}>{children}</AccessLossContext.Provider>;
}

interface WorkspaceUnavailableProps {
  children: ReactNode;
}

export function WorkspaceUnavailable({ children }: WorkspaceUnavailableProps) {
  const pathname = usePathname();
  const reportLoss = useWorkspaceAccessLoss();
  useEffect(() => {
    if (reportLoss) {
      reportLoss();
      return;
    }
    const id = routeWorkspaceId(pathname);
    if (id && remembered() === id) leaveWorkspace();
    else remember(null);
  }, [pathname, reportLoss]);

  return reportLoss ? <LeavingWorkspace /> : children;
}

export function WorkspaceAccessLost() {
  const reportLoss = useWorkspaceAccessLoss();
  useEffect(() => {
    if (reportLoss) reportLoss();
    else leaveWorkspace();
  }, [reportLoss]);
  return <LeavingWorkspace />;
}
