"use server";

import { listNotifications, markAllNotificationsRead, markNotificationRead } from "@/services/supabase/notifications";
import type { NotificationBulkRead, NotificationCursor, NotificationPage, NotificationRead, NotificationResult } from "@/types/notification";

// Mutations return confirmed state, which the shared client provider applies to
// the bell, panel and page without reloading the whole shell.

export async function getNotificationsAction(
  workspaceId: string,
  view: "recent" | "all",
  cursor: NotificationCursor | null = null
): Promise<NotificationResult<NotificationPage>> {
  return listNotifications(workspaceId, view, cursor);
}

export async function markNotificationReadAction(workspaceId: string, notificationId: string): Promise<NotificationResult<NotificationRead>> {
  return markNotificationRead(workspaceId, notificationId);
}

export async function markAllNotificationsReadAction(workspaceId: string): Promise<NotificationResult<NotificationBulkRead>> {
  return markAllNotificationsRead(workspaceId);
}
