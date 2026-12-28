"use client";

import Link from "next/link";
import { Tooltip } from "radix-ui";
import type { ReactNode } from "react";
import { OperoLogo } from "@/components/shared/opero-logo";
import {
  BOTTOM_NAVIGATION,
  canShowNavigationItem,
  isNavigationItemActive,
  MAIN_NAVIGATION,
  UNAVAILABLE_HINT,
  workspaceRoute,
  type WorkspaceNavigationItem,
} from "@/constants/workspace-navigation";
import { ShellImage } from "@/features/app-shell/components/shell-image";
import { cn } from "@/lib/utils";
import type { WorkspaceShellData } from "@/services/supabase/workspace-shell";

interface WorkspaceSidebarProps {
  shell: WorkspaceShellData;
  pathname: string;
  collapsed?: boolean;
  onNavigate?: () => void;
}

interface SidebarTooltipProps {
  collapsed: boolean;
  label: string;
  children: ReactNode;
}

function SidebarTooltip({ collapsed, label, children }: SidebarTooltipProps) {
  if (!collapsed) return children;
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="right"
          sideOffset={8}
          className="z-50 max-w-64 rounded-md border border-border bg-popover px-3 py-1.5 text-xs text-popover-foreground shadow-md"
        >
          {label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

interface NavigationListProps extends WorkspaceSidebarProps {
  items: readonly WorkspaceNavigationItem[];
}

function NavigationList({
  items,
  shell,
  pathname,
  collapsed = false,
  onNavigate,
}: NavigationListProps) {
  return (
    <ul className="flex flex-col gap-1">
      {items
        .filter((item) => canShowNavigationItem(item, shell.role))
        .map((item) => {
          const Icon = item.icon;
          const active = isNavigationItemActive(pathname, shell.workspaceId, item);
          const available = item.enabled && item.route !== null;
          const classes = cn(
            "relative flex min-h-9 w-full items-center gap-2 rounded-lg border-l-2 border-transparent px-2 py-1.5 text-left text-sm text-sidebar-foreground outline-none transition-colors motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-inset",
            collapsed && "justify-center px-0",
            available && !active && "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            active && "border-l-primary bg-primary/10 font-semibold text-primary",
            !available && "cursor-not-allowed",
            !available && !active && "text-muted-foreground"
          );
          const content = (
            <>
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              <span className={cn("min-w-0 flex-1 wrap-break-word", collapsed && "sr-only")}>
                {item.label}
              </span>
              {!available ? (
                <span className={cn("shrink-0 text-[10px] font-normal text-muted-foreground", collapsed && "sr-only")}>
                  {UNAVAILABLE_HINT}
                </span>
              ) : null}
              {!available && collapsed ? (
                <span
                  aria-hidden="true"
                  className="absolute right-1 bottom-1 size-1 rounded-full bg-muted-foreground"
                />
              ) : null}
            </>
          );

          return (
            <li key={item.label}>
              <SidebarTooltip
                collapsed={collapsed}
                label={available ? item.label : `${item.label} — ${UNAVAILABLE_HINT}`}
              >
                {available && item.route ? (
                  <Link
                    href={workspaceRoute(shell.workspaceId, item.route)}
                    className={classes}
                    aria-current={active ? "page" : undefined}
                    onClick={onNavigate}
                  >
                    {content}
                  </Link>
                ) : (
                  <span
                    role="link"
                    aria-disabled="true"
                    aria-current={active ? "page" : undefined}
                    tabIndex={collapsed ? 0 : undefined}
                    className={classes}
                    title={collapsed ? undefined : `${item.label} — ${UNAVAILABLE_HINT}`}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                      }
                    }}
                  >
                    {content}
                  </span>
                )}
              </SidebarTooltip>
            </li>
          );
        })}
    </ul>
  );
}

export function RoleBadge({ role }: { role: WorkspaceShellData["role"] }) {
  return (
    <span className="inline-flex w-fit shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
      {role === "admin" ? "Admin" : "Member"}
    </span>
  );
}

export function WorkspaceSidebar({
  shell,
  pathname,
  collapsed = false,
  onNavigate,
}: WorkspaceSidebarProps) {
  return (
    <Tooltip.Provider delayDuration={200}>
      <div className="flex h-full min-h-0 w-full flex-col bg-sidebar text-sidebar-foreground">
        <div
          className={cn(
            "flex h-14 shrink-0 items-center border-b border-sidebar-border px-4",
            collapsed && "justify-center px-0"
          )}
        >
          <OperoLogo
            href={workspaceRoute(shell.workspaceId, "dashboard")}
            compact={collapsed}
            onNavigate={onNavigate}
          />
        </div>

        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
          <div
            data-slot="workspace-switcher-placeholder"
            className={cn("border-b border-sidebar-border p-3", collapsed && "px-2")}
          >
            <SidebarTooltip collapsed={collapsed} label={shell.workspaceName}>
              <div
                tabIndex={collapsed ? 0 : undefined}
                className={cn(
                  "flex min-w-0 items-center gap-2 rounded-lg p-1 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                  collapsed && "justify-center p-0"
                )}
              >
                <ShellImage
                  src={shell.workspaceLogoUrl}
                  name={shell.workspaceName}
                  className="rounded-lg"
                />
                <span
                  title={shell.workspaceName}
                  className={cn("min-w-0 flex-1 truncate text-sm font-medium", collapsed && "sr-only")}
                >
                  {shell.workspaceName}
                </span>
              </div>
            </SidebarTooltip>
          </div>

          <nav aria-label="Workspace navigation" className={cn("flex flex-col gap-4 p-3", collapsed && "px-2")}>
            <NavigationList
              items={MAIN_NAVIGATION}
              shell={shell}
              pathname={pathname}
              collapsed={collapsed}
              onNavigate={onNavigate}
            />
            <div className="border-t border-sidebar-border pt-3">
              <NavigationList
                items={BOTTOM_NAVIGATION}
                shell={shell}
                pathname={pathname}
                collapsed={collapsed}
                onNavigate={onNavigate}
              />
            </div>
          </nav>
        </div>

        <div className={cn("shrink-0 border-t border-sidebar-border p-3", collapsed && "px-2")}>
          <SidebarTooltip
            collapsed={collapsed}
            label={`${shell.user.name} — ${shell.role === "admin" ? "Admin" : "Member"}`}
          >
            <div
              tabIndex={collapsed ? 0 : undefined}
              className={cn(
                "flex min-w-0 items-center gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                collapsed && "justify-center"
              )}
            >
              <ShellImage src={shell.user.avatarUrl} name={shell.user.name} />
              <div className={cn("flex min-w-0 flex-1 flex-col gap-1", collapsed && "sr-only")}>
                <span title={shell.user.name} className="truncate text-sm font-medium">
                  {shell.user.name}
                </span>
                <RoleBadge role={shell.role} />
              </div>
            </div>
          </SidebarTooltip>
        </div>
      </div>
    </Tooltip.Provider>
  );
}
