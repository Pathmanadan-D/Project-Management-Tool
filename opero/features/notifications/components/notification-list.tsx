"use client";

import { Bell, CheckCheck, LoaderCircle, ShieldCheck, UserPlus } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { NOTIFICATION_LOAD_ERROR, NOTIFICATION_TARGET_UNAVAILABLE } from "@/constants/notifications";
import { ShellImage } from "@/features/app-shell/components/shell-image";
import { InvitationNoticeMessage } from "@/features/invitations/components/invitation-feedback";
import {
  useNotifications,
  type NotificationListState,
  type NotificationView,
} from "@/features/notifications/components/notification-provider";
import { cn } from "@/lib/utils";
import type { WorkspaceNotification } from "@/types/notification";
import { formatInvitationDate } from "@/utils/invitation";
import { notificationMessage, unreadSummary } from "@/utils/notification";

export function UnreadSummary({ value }: { value?: number | null }) {
  const { count } = useNotifications();
  const current = value === undefined ? count.value : value;
  if (value === undefined && count.status === "loading") return null;
  const text = current === null ? "Unread count unavailable" : unreadSummary(current);
  return (
    <p className="text-xs text-muted-foreground" aria-live="polite">
      {text.charAt(0).toUpperCase() + text.slice(1)}
    </p>
  );
}

export function MarkAllReadButton({ view }: { view: NotificationView }) {
  const { count, pending, lists, markAll } = useNotifications();
  const running = pending === "all";
  const disabled = count.value === 0 || pending !== null || lists.all.loadingMore || lists[view].status === "loading";
  return (
    <Button
      type="button"
      variant="outline"
      size={view === "recent" ? "sm" : "lg"}
      disabled={disabled}
      aria-busy={running}
      onClick={() => void markAll(view)}
    >
      {running ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <CheckCheck aria-hidden="true" />}
      {running ? "Marking as read..." : "Mark all as read"}
    </Button>
  );
}

interface NotificationItemProps {
  item: WorkspaceNotification;
  busy: boolean;
  running: boolean;
  onSelect: () => void;
}

function NotificationItem({ item, busy, running, onSelect }: NotificationItemProps) {
  const unread = item.readAt === null;
  const Icon = item.type === "invitation_accepted" ? UserPlus : ShieldCheck;
  return (
    <li>
      <button
        type="button"
        data-notification-id={item.id}
        data-read={unread ? "false" : "true"}
        aria-disabled={busy}
        aria-busy={running}
        onClick={() => {
          if (!busy) onSelect();
        }}
        className={cn(
          "flex w-full min-w-0 items-start gap-3 px-4 py-3 text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset aria-disabled:cursor-wait",
          unread && "bg-primary/5"
        )}
      >
        {item.actor ? (
          <ShellImage src={item.actor.avatarUrl} fallbackSrcs={[item.actor.avatarFallbackUrl]} name={item.actor.name} />
        ) : (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground" aria-hidden="true">
            <Icon className="size-4" />
          </span>
        )}
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className={cn("text-sm break-words", unread ? "font-semibold text-foreground" : "text-muted-foreground")}>
            {unread ? <span className="sr-only">Unread: </span> : null}
            {notificationMessage(item)}
          </span>
          <time dateTime={item.createdAt} className="text-xs text-muted-foreground">
            {formatInvitationDate(item.createdAt)}
          </time>
        </span>
        {running ? (
          <LoaderCircle className="mt-1 size-4 shrink-0 animate-spin text-muted-foreground" aria-hidden="true" />
        ) : unread ? (
          <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-hidden="true" />
        ) : null}
      </button>
    </li>
  );
}

interface NotificationListProps {
  view: NotificationView;
  list: NotificationListState;
  onNavigated?: () => void;
}

export function NotificationList({ view, list, onNavigated }: NotificationListProps) {
  const { pending, notice, lists, load, loadMore, open } = useNotifications();
  const compact = view === "recent";
  const busy = pending !== null || lists.all.loadingMore;

  if (list.status === "idle" || list.status === "loading") {
    return <LoadingSkeleton variant="list" rows={compact ? 3 : 5} label="Loading notifications" className="p-4" />;
  }

  if (list.status === "error") {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 p-4">
        <p className="text-sm text-muted-foreground">{list.error ?? NOTIFICATION_LOAD_ERROR}</p>
        <Button type="button" variant="outline" onClick={() => void load(view)}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col">
      {notice?.view === view ? (
        <div className="p-3">
          <InvitationNoticeMessage
            notice={{ tone: notice.message === NOTIFICATION_TARGET_UNAVAILABLE ? "warning" : "error", message: notice.message }}
          />
        </div>
      ) : null}
      {list.items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up!"
          description="Workspace notifications will appear here when someone accepts your invitation or your workspace role changes."
          className="rounded-none border-0 bg-transparent py-8"
        />
      ) : (
        <ul className="divide-y divide-border" aria-label="Notifications">
          {list.items.map((item) => (
            <NotificationItem
              key={item.id}
              item={item}
              busy={busy}
              running={pending === item.id}
              onSelect={() =>
                void open(view, item.id).then((navigated) => {
                  if (navigated) onNavigated?.();
                })
              }
            />
          ))}
        </ul>
      )}
      {!compact && list.nextCursor ? (
        <div className="flex justify-center border-t border-border p-3">
          <Button type="button" variant="outline" size="lg" disabled={busy} onClick={() => void loadMore()}>
            {list.loadingMore ? "Loading..." : "Load more"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
