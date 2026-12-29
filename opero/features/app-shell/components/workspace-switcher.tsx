"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronsUpDown } from "lucide-react";
import { DropdownMenu, Tooltip } from "radix-ui";
import { getInvitationCountAction } from "@/actions/invitations/invitation-actions";
import { listWorkspacesAction } from "@/actions/workspace/list-workspaces";
import { switchWorkspaceAction } from "@/actions/workspace/switch-workspace";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { INVITATIONS_PATH } from "@/constants/invitations";
import {
  UNAVAILABLE_HINT,
  WORKSPACE_NAVIGATION,
} from "@/constants/workspace-navigation";
import { ShellImage } from "@/features/app-shell/components/shell-image";
import { useWorkspaceAccessLoss } from "@/features/app-shell/components/workspace-access-loss";
import { cn } from "@/lib/utils";
import type { AuthenticatedWorkspaceListResult } from "@/services/supabase/workspace-list";
import type { WorkspaceShellData } from "@/services/supabase/workspace-shell";

interface WorkspaceSwitcherProps {
  shell: WorkspaceShellData;
  workspaceList: AuthenticatedWorkspaceListResult;
  collapsed?: boolean;
  inDrawer?: boolean;
  onNavigate?: () => void;
  onSwitchingChange?: (switching: boolean) => void;
}

const itemClass =
  "relative flex w-full cursor-default items-center gap-2 rounded-md px-2 py-2 text-sm outline-none select-none focus:bg-muted focus:text-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-60";

export function WorkspaceSwitcher({
  shell,
  workspaceList,
  collapsed = false,
  inDrawer = false,
  onNavigate,
  onSwitchingChange,
}: WorkspaceSwitcherProps) {
  const router = useRouter();
  const reportAccessLoss = useWorkspaceAccessLoss();
  const [open, setOpen] = useState<boolean>(false);
  const [listResult, setListResult] = useState<AuthenticatedWorkspaceListResult>(workspaceList);
  const [listSource, setListSource] = useState<AuthenticatedWorkspaceListResult>(workspaceList);
  const [retrying, setRetrying] = useState<boolean>(false);
  const [switching, setSwitching] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const switchLock = useRef<boolean>(false);
  const listRequestId = useRef<number>(0);
  const switchRequestId = useRef<number>(0);
  const mounted = useRef<boolean>(true);
  const [invitationCount, setInvitationCount] = useState<number | null>(shell.pendingInvitationCount ?? null);
  const [countSource, setCountSource] = useState(shell);
  const countRequestId = useRef<number>(0);

  if (countSource !== shell) {
    setCountSource(shell);
    setInvitationCount(shell.pendingInvitationCount ?? null);
  }
  const contextId = useRef<string>(shell.workspaceId);

  if (listSource !== workspaceList) {
    setListSource(workspaceList);
    setListResult(workspaceList);
  }

  useEffect(() => {
    mounted.current = true;
    contextId.current = shell.workspaceId;
    return () => {
      mounted.current = false;
    };
  }, [shell.workspaceId]);

  function setSwitchingState(next: boolean): void {
    setSwitching(next);
    onSwitchingChange?.(next);
  }

  async function refreshList(): Promise<AuthenticatedWorkspaceListResult> {
    const requestId = listRequestId.current + 1;
    listRequestId.current = requestId;
    const expectedWorkspaceId = contextId.current;
    const result = await listWorkspacesAction();
    if (
      !mounted.current ||
      requestId !== listRequestId.current ||
      expectedWorkspaceId !== contextId.current
    ) {
      return result;
    }
    if (result.status === "unauthenticated") {
      router.replace("/login");
      return result;
    }
    if (result.status === "empty") {
      if (reportAccessLoss) reportAccessLoss();
      else router.replace("/dashboard");
      return result;
    }
    setListResult(result);
    return result;
  }

  async function retryList(): Promise<void> {
    if (retrying || switching) return;
    setRetrying(true);
    setError(null);
    try {
      await refreshList();
    } finally {
      if (mounted.current) setRetrying(false);
    }
  }

  async function recoverAfterUnauthorized(): Promise<void> {
    const refreshed = await refreshList();
    if (!mounted.current || contextId.current !== shell.workspaceId) return;
    if (refreshed.status === "ok") {
      const stillAuthorized = refreshed.workspaces.some(
        (workspace) => workspace.workspaceId === shell.workspaceId
      );
      if (!stillAuthorized) {
        if (reportAccessLoss) reportAccessLoss();
        else router.replace("/dashboard");
        return;
      }
    }
    setError("You do not have access to that workspace.");
    setSwitchingState(false);
    switchLock.current = false;
  }

  async function selectWorkspace(workspaceId: string): Promise<void> {
    if (switchLock.current || switching) return;

    if (workspaceId === shell.workspaceId) {
      setOpen(false);
      setError(null);
      return;
    }

    switchLock.current = true;
    const requestId = switchRequestId.current + 1;
    switchRequestId.current = requestId;
    const expectedWorkspaceId = shell.workspaceId;
    setError(null);
    setSwitchingState(true);
    setOpen(false);

    try {
      const result = await switchWorkspaceAction(workspaceId);
      if (
        !mounted.current ||
        requestId !== switchRequestId.current ||
        expectedWorkspaceId !== contextId.current
      ) {
        return;
      }

      if (result.status === "unauthenticated") {
        router.replace("/login");
        return;
      }

      if (result.status === "unauthorized") {
        await recoverAfterUnauthorized();
        return;
      }

      if (result.status === "failed") {
        setError(result.error);
        setSwitchingState(false);
        switchLock.current = false;
        return;
      }

      onNavigate?.();
      router.push(
        result.preferenceSaved
          ? `/w/${result.workspaceId}/dashboard`
          : `/w/${result.workspaceId}/dashboard?preference=unsaved`
      );
    } catch {
      if (
        mounted.current &&
        requestId === switchRequestId.current &&
        expectedWorkspaceId === contextId.current
      ) {
        setError("The workspace could not be opened. Please try again.");
        setSwitchingState(false);
        switchLock.current = false;
      }
    }
  }

  async function refreshInvitationCount(): Promise<void> {
    const requestId = ++countRequestId.current;
    let count: number | null = null;
    try {
      count = await getInvitationCountAction();
    } catch {
      count = null;
    }
    if (mounted.current && requestId === countRequestId.current) setInvitationCount(count);
  }

  function handleOpenChange(next: boolean): void {
    setOpen(next);
    if (next && WORKSPACE_NAVIGATION.joinWorkspace.enabled) void refreshInvitationCount();
  }

  function openInvitations(): void {
    if (!WORKSPACE_NAVIGATION.joinWorkspace.enabled) return;
    setOpen(false);
    onNavigate?.();
    router.push(INVITATIONS_PATH);
  }

  function openCreateWorkspace(): void {
    setOpen(false);
    onNavigate?.();
    router.push("/create-workspace");
  }

  const triggerLabel = `Switch workspace, current workspace ${shell.workspaceName}`;
  const triggerButton = (
    <button
      type="button"
      data-slot="workspace-switcher"
      aria-label={triggerLabel}
      title={shell.workspaceName}
      disabled={switching}
      className={cn(
        "flex min-h-9 w-full min-w-0 items-center gap-2 rounded-lg p-1 text-left text-sm font-medium text-sidebar-foreground outline-none hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring disabled:cursor-wait",
        collapsed && "justify-center p-0"
      )}
    >
      <ShellImage
        src={shell.workspaceLogoUrl}
        name={shell.workspaceName}
        className="rounded-lg"
      />
      <span
        className={cn("min-w-0 flex-1 truncate", collapsed && "sr-only")}
      >
        {shell.workspaceName}
      </span>
      {collapsed ? (
        <span className="sr-only">Open workspace menu</span>
      ) : (
        <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      )}
    </button>
  );

  return (
    <div
      data-slot="workspace-switcher-placeholder"
      className={cn("border-b border-sidebar-border p-3", collapsed && "px-2")}
    >
      <DropdownMenu.Root open={open} onOpenChange={handleOpenChange} modal={!inDrawer}>
        {collapsed ? (
          <Tooltip.Root>
            <DropdownMenu.Trigger asChild>
              <Tooltip.Trigger asChild>{triggerButton}</Tooltip.Trigger>
            </DropdownMenu.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content
                side="right"
                sideOffset={8}
                className="z-50 max-w-64 rounded-md border border-border bg-popover px-3 py-1.5 text-xs text-popover-foreground shadow-md"
              >
                {shell.workspaceName}
              </Tooltip.Content>
            </Tooltip.Portal>
          </Tooltip.Root>
        ) : (
          <DropdownMenu.Trigger asChild>{triggerButton}</DropdownMenu.Trigger>
        )}
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="start"
            side={collapsed ? "right" : "bottom"}
            sideOffset={8}
            collisionPadding={8}
            className="z-[60] flex max-h-(--radix-dropdown-menu-content-available-height) w-72 max-w-[calc(100vw-1rem)] flex-col overflow-hidden rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md"
          >
            <div className="min-h-0 flex-1 overflow-y-auto">
              {retrying ? (
                <div className="flex flex-col gap-2 p-2" aria-busy="true" aria-live="polite">
                  <span className="sr-only">Loading workspaces</span>
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                </div>
              ) : null}

              {!retrying && listResult.status === "failed" ? (
                <div className="flex flex-col gap-2 p-2" role="alert">
                  <p className="text-sm text-muted-foreground">{listResult.error}</p>
                  <Button type="button" variant="outline" size="sm" onClick={() => void retryList()}>
                    Try again
                  </Button>
                </div>
              ) : null}

              {!retrying && listResult.status === "unauthenticated" ? (
                <p className="p-2 text-sm text-muted-foreground" role="alert">
                  {listResult.error}
                </p>
              ) : null}

              {!retrying && listResult.status === "empty" ? (
                <p className="p-2 text-sm text-muted-foreground">
                  No workspaces are available.
                </p>
              ) : null}

              {!retrying && listResult.status === "ok"
                ? listResult.workspaces.map((workspace) => {
                    const active = workspace.workspaceId === shell.workspaceId;
                    return (
                      <DropdownMenu.Item
                        key={workspace.workspaceId}
                        className={itemClass}
                        disabled={switching}
                        aria-current={active ? "true" : undefined}
                        onSelect={(event) => {
                          event.preventDefault();
                          void selectWorkspace(workspace.workspaceId);
                        }}
                      >
                        <ShellImage
                          src={workspace.logoUrl}
                          name={workspace.name}
                          className="rounded-lg"
                        />
                        <span className="min-w-0 flex-1 truncate" title={workspace.name}>
                          {workspace.name}
                        </span>
                        {active ? (
                          <>
                            <Check className="size-4 shrink-0 text-primary" aria-hidden="true" />
                            <span className="sr-only">Current workspace</span>
                          </>
                        ) : null}
                      </DropdownMenu.Item>
                    );
                  })
                : null}
            </div>

            <DropdownMenu.Separator className="my-1 h-px bg-border" />

            {WORKSPACE_NAVIGATION.createWorkspace.enabled ? (
              <DropdownMenu.Item
                className={itemClass}
                disabled={switching}
                onSelect={(event) => {
                  event.preventDefault();
                  openCreateWorkspace();
                }}
              >
                <WORKSPACE_NAVIGATION.createWorkspace.icon
                  className="size-4 shrink-0"
                  aria-hidden="true"
                />
                <span className="flex-1">{WORKSPACE_NAVIGATION.createWorkspace.label}</span>
              </DropdownMenu.Item>
            ) : null}

            <DropdownMenu.Item
              disabled={!WORKSPACE_NAVIGATION.joinWorkspace.enabled || switching}
              className={itemClass}
              aria-disabled={!WORKSPACE_NAVIGATION.joinWorkspace.enabled}
              onSelect={(event) => {
                event.preventDefault();
                openInvitations();
              }}
            >
              <WORKSPACE_NAVIGATION.joinWorkspace.icon
                className="size-4 shrink-0"
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1 wrap-break-word">
                {WORKSPACE_NAVIGATION.joinWorkspace.label}
              </span>
              {!WORKSPACE_NAVIGATION.joinWorkspace.enabled ? (
                <span className="shrink-0 text-xs text-muted-foreground">{UNAVAILABLE_HINT}</span>
              ) : invitationCount === null ? (
                <span className="shrink-0 text-xs text-muted-foreground" title="Invitation count unavailable">
                  <span aria-hidden="true">—</span>
                  <span className="sr-only">Invitation count unavailable</span>
                </span>
              ) : (
                <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                  {invitationCount}
                  <span className="sr-only"> pending</span>
                </span>
              )}
            </DropdownMenu.Item>

            {error ? (
              <p className="px-2 py-1 text-sm text-destructive" role="alert">
                {error}
              </p>
            ) : null}

            {switching ? (
              <p className="px-2 py-1 text-xs text-muted-foreground" aria-live="polite">
                Switching workspace...
              </p>
            ) : null}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  );
}
