import { NOTIFICATION_DESTINATIONS, NOTIFICATION_TYPES } from "@/constants/notifications";
import {
  canShowNavigationItem,
  WORKSPACE_NAVIGATION,
  workspaceRoute,
  type WorkspaceNavigationItem,
  type WorkspaceRole,
} from "@/constants/workspace-navigation";
import type { NotificationScope, NotificationType, WorkspaceNotification } from "@/types/notification";

export function isNotificationType(value: unknown): value is NotificationType {
  return NOTIFICATION_TYPES.includes(value as NotificationType);
}

export function notificationBadge(count: number | null): string | null {
  if (!count || count < 1) return null;
  return count > 9 ? "9+" : String(count);
}

export function unreadSummary(count: number): string {
  if (count === 0) return "no unread notifications";
  return `${count} unread notification${count === 1 ? "" : "s"}`;
}

export function notificationMessage({ type, actor }: Pick<WorkspaceNotification, "type" | "actor">): string {
  if (type === "invitation_accepted") {
    return actor ? `${actor.name} accepted your workspace invitation.` : "A workspace invitation was accepted.";
  }
  return actor ? `${actor.name} changed your workspace role.` : "Your workspace role was changed.";
}

export function notificationDestination(type: NotificationType, workspaceId: string, role: WorkspaceRole): string | null {
  const target: WorkspaceNavigationItem = WORKSPACE_NAVIGATION[NOTIFICATION_DESTINATIONS[type]];
  if (!target.enabled || !target.route || !canShowNavigationItem(target, role)) return null;
  return workspaceRoute(workspaceId, target.route);
}

export function isSameScope(a: NotificationScope, b: NotificationScope | undefined): boolean {
  return !!b && a.workspaceId === b.workspaceId && a.recipientId === b.recipientId;
}
