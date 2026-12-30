"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { LogOut, Moon } from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { DropdownMenu } from "radix-ui";
import { useLogout } from "@/app/(dashboard)/dashboard/logout-button";
import { Button } from "@/components/ui/button";
import {
  canShowNavigationItem,
  UNAVAILABLE_HINT,
  WORKSPACE_NAVIGATION,
  workspaceRoute,
  type WorkspaceNavigationItem,
} from "@/constants/workspace-navigation";
import { useSuspendNotifications } from "@/features/notifications/components/notification-provider";
import { ShellImage } from "@/features/app-shell/components/shell-image";
import { RoleBadge } from "@/features/app-shell/components/workspace-sidebar";
import type { WorkspaceShellData } from "@/services/supabase/workspace-shell";

interface UserMenuProps {
  shell: WorkspaceShellData;
}

const itemClass =
  "relative flex w-full cursor-default items-center gap-2 rounded-md px-2 py-2 text-sm outline-none select-none focus:bg-muted focus:text-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-60";

function subscribe(): () => void {
  return () => {};
}

function MenuLogout() {
  const { handleLogout, isSubmitting, error } = useLogout(useSuspendNotifications());
  return (
    <>
      <DropdownMenu.Item
        className={itemClass}
        disabled={isSubmitting}
        onSelect={(event) => {
          event.preventDefault();
          void handleLogout();
        }}
      >
        <LogOut className="size-4 shrink-0" aria-hidden="true" />
        {isSubmitting ? "Logging out..." : "Logout"}
      </DropdownMenu.Item>
      {error ? (
        <p className="px-2 py-1 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </>
  );
}

export function UserMenu({ shell }: UserMenuProps) {
  const { resolvedTheme, setTheme, themeSaveError } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const isDark = mounted && resolvedTheme === "dark";

  const entries: { item: WorkspaceNavigationItem; label: string; href: string | null }[] = [
    {
      item: WORKSPACE_NAVIGATION.profile,
      label: WORKSPACE_NAVIGATION.profile.label,
      href: "/settings/profile",
    },
    {
      item: WORKSPACE_NAVIGATION.settings,
      label: "Workspace Settings",
      href: workspaceRoute(shell.workspaceId, "settings"),
    },
  ];

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          className="rounded-full"
          aria-label={`Open account menu for ${shell.user.name}`}
        >
          <ShellImage src={shell.user.avatarUrl} fallbackSrcs={[shell.user.avatarFallbackUrl]} name={shell.user.name} />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          collisionPadding={8}
          className="z-50 max-h-(--radix-dropdown-menu-content-available-height) w-72 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md"
        >
          <DropdownMenu.Label className="flex min-w-0 items-center gap-3 p-2">
            <ShellImage src={shell.user.avatarUrl} fallbackSrcs={[shell.user.avatarFallbackUrl]} name={shell.user.name} className="size-10" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="truncate text-sm font-medium" title={shell.user.name}>
                {shell.user.name}
              </span>
              {shell.user.email ? (
                <span className="truncate text-xs text-muted-foreground" title={shell.user.email}>
                  {shell.user.email}
                </span>
              ) : null}
              <RoleBadge role={shell.role} />
            </div>
          </DropdownMenu.Label>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />

          {entries
            .filter(({ item }) => canShowNavigationItem(item, shell.role))
            .map(({ item, label, href }) => {
              const Icon = item.icon;
              const available = item.enabled && href;
              return (
                <DropdownMenu.Item
                  key={label}
                  disabled={!available}
                  className={itemClass}
                  asChild={Boolean(available)}
                >
                  {available ? (
                    <Link href={href}>
                      <Icon className="size-4 shrink-0" aria-hidden="true" />
                      <span className="flex-1">{label}</span>
                    </Link>
                  ) : (
                    <>
                      <Icon className="size-4 shrink-0" aria-hidden="true" />
                      <span className="flex-1">{label}</span>
                      <span className="text-xs text-muted-foreground">{UNAVAILABLE_HINT}</span>
                    </>
                  )}
                </DropdownMenu.Item>
              );
            })}

          <DropdownMenu.CheckboxItem
            checked={isDark}
            disabled={!mounted}
            className={itemClass}
            onSelect={(event) => event.preventDefault()}
            onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
          >
            <Moon className="size-4 shrink-0" aria-hidden="true" />
            <span className="flex-1">Dark Mode</span>
            <span
              aria-hidden="true"
              className={`flex h-4 w-7 items-center rounded-full p-0.5 ${isDark ? "justify-end bg-primary" : "justify-start bg-muted-foreground/40"}`}
            >
              <span className="size-3 rounded-full bg-background" />
            </span>
          </DropdownMenu.CheckboxItem>
          {themeSaveError ? (
            <p className="px-2 py-1 text-xs text-destructive" role="alert">
              {themeSaveError}
            </p>
          ) : null}

          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <MenuLogout />
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
