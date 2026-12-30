"use client";

import { useState, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { AuthorizedDashboardContext } from "@/components/shared/error-state";
import { OfflineBanner } from "@/components/shared/offline-banner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  getCurrentNavigationItem,
  UNAVAILABLE_HINT,
  WORKSPACE_NAVIGATION,
  workspaceRoute,
} from "@/constants/workspace-navigation";
import { UserMenu } from "@/features/app-shell/components/user-menu";
import { WorkspaceBreadcrumb } from "@/features/app-shell/components/workspace-breadcrumb";
import { WorkspaceSidebar } from "@/features/app-shell/components/workspace-sidebar";
import { useSidebar } from "@/features/app-shell/hooks/use-sidebar";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import {
  CommandPaletteNotice,
  CommandPaletteProvider,
  CommandPaletteTrigger,
} from "@/features/command-palette/components/command-palette";
import { useNotifications, useSuspendNotifications } from "@/features/notifications/components/notification-provider";
import { cn } from "@/lib/utils";
import type { AuthenticatedWorkspaceListResult } from "@/services/supabase/workspace-list";
import type { WorkspaceShellData } from "@/services/supabase/workspace-shell";

interface WorkspaceShellProps {
  shell: WorkspaceShellData;
  workspaceList: AuthenticatedWorkspaceListResult;
  initialCollapsed: boolean;
  children: ReactNode;
}

export function WorkspaceShell({
  shell,
  workspaceList,
  initialCollapsed,
  children,
}: WorkspaceShellProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { collapsed, toggle, viewport } = useSidebar(initialCollapsed);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [switching, setSwitchingState] = useState<boolean>(false);
  const suspendNotifications = useSuspendNotifications();
  // Server-authorized account for this shell; cleared on logout, switching or lost access.
  const { scope, cleared } = useNotifications();
  function setSwitching(next: boolean): void {
    setSwitchingState(next);
    suspendNotifications?.(next);
  }
  const preferenceNotice = searchParams.get("preference") === "unsaved";
  const [drawerLocation, setDrawerLocation] = useState<string>(
    `${pathname}:${viewport}`,
  );
  const location = `${pathname}:${viewport}`;

  if (drawerLocation !== location) {
    setDrawerLocation(location);
    setDrawerOpen(false);
  }
  const pageName =
    getCurrentNavigationItem(pathname, shell.workspaceId)?.label ?? "Workspace";
  const SearchIcon = WORKSPACE_NAVIGATION.search.icon;
  const BellIcon = WORKSPACE_NAVIGATION.notifications.icon;

  return (
    <AuthorizedDashboardContext.Provider
      value={workspaceRoute(shell.workspaceId, "dashboard")}
    >
      <CommandPaletteProvider
        key={`${scope.recipientId}:${shell.workspaceId}`}
        userId={scope.recipientId}
        workspaceId={shell.workspaceId}
        role={shell.role}
        disabled={switching || cleared || scope.workspaceId !== shell.workspaceId}
        mobile={viewport === "mobile"}
        onBeforeNavigate={() => setDrawerOpen(false)}
      >
      <div className="min-h-screen bg-secondary text-foreground">
        <a
          href="#workspace-content"
          className="sr-only z-50 rounded-md bg-background px-3 py-2 text-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:ring-2 focus:ring-ring"
        >
          Skip to main content
        </a>

        <aside
          id="workspace-sidebar"
          aria-label="Workspace sidebar"
          className={cn(
            "fixed inset-y-0 left-0 z-30 hidden border-r border-sidebar-border bg-sidebar transition-[width] duration-200 motion-reduce:transition-none md:block",
            collapsed ? "w-15" : "w-60",
          )}
        >
          <WorkspaceSidebar
            shell={shell}
            workspaceList={workspaceList}
            pathname={pathname}
            collapsed={collapsed}
            onSwitchingChange={setSwitching}
          />
        </aside>

        <header
          className={cn(
            "fixed top-0 right-0 left-0 z-20 flex h-14 items-center gap-2 border-b border-border bg-background px-3 transition-[left] duration-200 motion-reduce:transition-none sm:px-4 lg:px-6",
            collapsed ? "md:left-15" : "md:left-60",
          )}
        >
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon-lg"
              className="hidden md:inline-flex"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!collapsed}
              aria-controls="workspace-sidebar"
              onClick={toggle}
            >
              {collapsed ? (
                <PanelLeftOpen aria-hidden="true" />
              ) : (
                <PanelLeftClose aria-hidden="true" />
              )}
            </Button>
            <Sheet
              open={drawerOpen && viewport === "mobile"}
              onOpenChange={setDrawerOpen}
            >
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-lg"
                  className="md:hidden"
                  aria-label="Open navigation menu"
                >
                  <Menu aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent aria-describedby={undefined}>
                <SheetTitle className="sr-only">
                  Workspace navigation
                </SheetTitle>
                <WorkspaceSidebar
                  shell={shell}
                  workspaceList={workspaceList}
                  pathname={pathname}
                  inDrawer
                  onNavigate={() => setDrawerOpen(false)}
                  onSwitchingChange={setSwitching}
                />
              </SheetContent>
            </Sheet>
            <span
              className="truncate text-sm font-semibold sm:text-base"
              title={pageName}
            >
              {pageName}
            </span>
          </div>

          <div className="flex shrink-0 items-center md:w-full md:max-w-xs md:shrink lg:max-w-sm">
            {WORKSPACE_NAVIGATION.search.enabled ? (
              <CommandPaletteTrigger mobile={viewport === "mobile"} />
            ) : (
            <button
              type="button"
              disabled
              aria-label={`Search — ${UNAVAILABLE_HINT}`}
              title={`Search — ${UNAVAILABLE_HINT}`}
              className="flex size-9 cursor-not-allowed items-center justify-center gap-2 rounded-lg text-sm text-muted-foreground opacity-70 md:w-full md:justify-start md:border md:border-border md:bg-secondary md:px-3"
            >
              <SearchIcon className="size-4 shrink-0" aria-hidden="true" />
              <span className="hidden truncate md:inline">
                Search — {UNAVAILABLE_HINT}
              </span>
            </button>
            )}
          </div>

          <div className="flex shrink-0 items-center justify-end gap-1 sm:gap-2 md:flex-1">
            {WORKSPACE_NAVIGATION.notifications.enabled ? (
              <NotificationBell />
            ) : (
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                disabled
                aria-label={`Notifications — ${UNAVAILABLE_HINT}`}
                title={`Notifications — ${UNAVAILABLE_HINT}`}
              >
                <BellIcon aria-hidden="true" />
              </Button>
            )}
            <UserMenu shell={shell} />
          </div>
        </header>

        <div
          className={cn(
            "min-w-0 pt-14 transition-[padding] duration-200 motion-reduce:transition-none",
            collapsed ? "md:pl-15" : "md:pl-60",
          )}
        >
          <WorkspaceBreadcrumb
            workspaceId={shell.workspaceId}
            pathname={pathname}
          />
          <OfflineBanner />
          <CommandPaletteNotice />
          {preferenceNotice ? (
            <p className="border-b border-border bg-background px-4 py-3 text-sm text-muted-foreground sm:px-6" role="status">
              Your workspace preference could not be saved. You can continue using this workspace.
            </p>
          ) : null}
          <main
            id="workspace-content"
            tabIndex={-1}
            className="min-w-0 outline-none"
          >
            {switching ? (
              <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-8" aria-busy="true" aria-live="polite">
                <span className="sr-only">Switching workspace</span>
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-4 w-full max-w-xl" />
                <Skeleton className="h-4 w-full max-w-lg" />
              </div>
            ) : (
              children
            )}
          </main>
        </div>
      </div>
      </CommandPaletteProvider>
    </AuthorizedDashboardContext.Provider>
  );
}
