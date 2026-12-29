export type NotificationType = "invitation_accepted" | "role_changed";

// Identifies the context a response belongs to. Never used for authorization.
export interface NotificationScope {
  workspaceId: string;
  recipientId: string;
}

export interface NotificationActor {
  name: string;
  avatarUrl: string | null;
  avatarFallbackUrl: string | null;
}

export interface WorkspaceNotification {
  id: string;
  type: NotificationType;
  actor: NotificationActor | null;
  createdAt: string;
  readAt: string | null;
}

export interface NotificationCursor {
  createdAt: string;
  id: string;
}

export interface NotificationCount {
  scope: NotificationScope;
  unreadCount: number;
}

export interface NotificationPage {
  scope: NotificationScope;
  items: WorkspaceNotification[];
  nextCursor: NotificationCursor | null;
  // null when the count could not be retrieved.
  unreadCount: number | null;
}

export interface NotificationRead {
  scope: NotificationScope;
  id: string;
  readAt: string;
  unreadCount: number | null;
  // null when the referenced target is no longer available.
  destination: string | null;
}

export interface NotificationBulkRead {
  scope: NotificationScope;
  updatedCount: number;
  unreadCount: number | null;
}

export type NotificationErrorCode = "validation" | "unauthenticated" | "access_lost" | "unavailable" | "failed";

export interface NotificationFailure {
  success: false;
  code: NotificationErrorCode;
  error: string;
}

export type NotificationResult<T> = { success: true; data: T } | NotificationFailure;
