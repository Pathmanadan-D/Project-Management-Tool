"use client";

import { useEffect, useRef } from "react";
import { MarkAllReadButton, NotificationList, UnreadSummary } from "@/features/notifications/components/notification-list";
import { toNotificationList, useNotifications } from "@/features/notifications/components/notification-provider";
import type { NotificationPage, NotificationResult } from "@/types/notification";
import { isSameScope } from "@/utils/notification";

export function NotificationsPage({ initial }: { initial: NotificationResult<NotificationPage> }) {
  const { scope, lists, adopted, adopt, cleared } = useNotifications();

  const handed = useRef<typeof initial | null>(null);

  useEffect(() => {
    if (cleared) {
      handed.current = null;
    } else if (handed.current !== initial) {
      handed.current = initial;
      adopt(initial);
    }
  }, [adopt, initial, cleared]);

  if (cleared || (initial.success && !isSameScope(scope, initial.data.scope))) return null;
  // Show the server payload until the shared store has taken it over.
  const fresh = adopted !== initial;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">Notifications</h1>
          <p className="mt-1 mb-2 text-sm text-muted-foreground">Updates about invitations and role changes in this workspace.</p>
          <UnreadSummary value={fresh && initial.success ? initial.data.unreadCount : undefined} />
        </div>
        <MarkAllReadButton view="all" />
      </div>
      <section aria-label="Notification history" className="min-w-0 overflow-hidden rounded-xl border border-border bg-card text-card-foreground">
        <NotificationList view="all" list={fresh ? toNotificationList(initial) : lists.all} />
      </section>
    </div>
  );
}
