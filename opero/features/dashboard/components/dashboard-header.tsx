"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { Building2, CalendarDays } from "lucide-react";
import { formatLocalDate, greetingFor } from "@/utils/onboarding";

const subscribe = () => () => {};
const serverSnapshot = () => null;
const hourSnapshot = () => new Date().getHours();
const dateSnapshot = () => formatLocalDate(new Date());

interface DashboardHeaderProps {
  name: string | null;
  workspaceName: string;
  action?: ReactNode;
}

export function DashboardHeader({ name, workspaceName, action }: DashboardHeaderProps) {
  // Local time is known only in the browser; the server renders a neutral greeting.
  const hour = useSyncExternalStore<number | null>(subscribe, hourSnapshot, serverSnapshot);
  const date = useSyncExternalStore<string | null>(subscribe, dateSnapshot, serverSnapshot);

  return (
    <header data-dashboard-header className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0 flex-1 basis-64">
        <h1 className="text-2xl font-semibold tracking-tight">My Work</h1>
        <p data-greeting className="mt-1 text-base wrap-break-word">{greetingFor(hour, name)}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="flex min-h-5 min-w-0 items-center gap-1.5">
            <Building2 className="size-4 shrink-0" aria-hidden="true" />
            <span className="sr-only">Workspace:</span>
            <span data-workspace-name className="min-w-0 wrap-break-word">{workspaceName}</span>
          </span>
          <span className="flex min-h-5 min-w-0 items-center gap-1.5">
            <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
            <span data-local-date>{date}</span>
          </span>
        </div>
      </div>
      {action}
    </header>
  );
}
