"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { Popover } from "radix-ui";
import { Button } from "@/components/ui/button";
import { WORKSPACE_NAVIGATION, workspaceRoute } from "@/constants/workspace-navigation";
import { MarkAllReadButton, NotificationList, UnreadSummary } from "@/features/notifications/components/notification-list";
import { useNotifications } from "@/features/notifications/components/notification-provider";
import { notificationBadge, unreadSummary } from "@/utils/notification";

const { icon: BellIcon, route, enabled } = WORKSPACE_NAVIGATION.notifications;

export function NotificationBell() {
  const { scope, count, lists, cleared, load, dismiss } = useNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const titleId = useId();
  if (cleared && isOpen) setIsOpen(false);

  const badge = notificationBadge(count.value);
  const label =
    count.value !== null
      ? `Notifications, ${unreadSummary(count.value)}`
      : count.status === "loading"
        ? "Notifications, loading unread count"
        : "Notifications, unread count unavailable";

  function handleOpenChange(next: boolean) {
    setIsOpen(next);
    if (next) void load("recent");
    else dismiss();
  }

  return (
    <Popover.Root open={isOpen && !cleared} onOpenChange={handleOpenChange}>
      <Popover.Trigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          className="relative"
          disabled={cleared}
          aria-label={label}
          title={label}
          data-notification-count={count.status}
        >
          <BellIcon aria-hidden="true" />
          {badge ? (
            <span
              aria-hidden="true"
              data-notification-badge=""
              className="absolute top-0 right-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-none font-semibold text-primary-foreground"
            >
              {badge}
            </span>
          ) : null}
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          collisionPadding={8}
          aria-labelledby={titleId}
          className="z-50 flex max-h-[min(32rem,var(--radix-popover-content-available-height))] w-96 max-w-[calc(100vw-1rem)] flex-col overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-md outline-none"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div className="min-w-0">
              <h2 id={titleId} className="text-sm font-semibold">
                Notifications
              </h2>
              <UnreadSummary />
            </div>
            <MarkAllReadButton view="recent" />
          </div>
          <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
            <NotificationList view="recent" list={lists.recent} onNavigated={() => setIsOpen(false)} />
          </div>
          {enabled ? (
            <div className="border-t border-border p-2">
              <Button asChild variant="ghost" size="lg" className="w-full">
                <Link href={workspaceRoute(scope.workspaceId, route)} onClick={() => handleOpenChange(false)}>
                  View all notifications
                </Link>
              </Button>
            </div>
          ) : null}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
