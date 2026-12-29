import type { WORKSPACE_NAVIGATION } from "@/constants/workspace-navigation";
import type { NotificationType } from "@/types/notification";

export const NOTIFICATION_TYPES: readonly NotificationType[] = ["invitation_accepted", "role_changed"];
export const RECENT_NOTIFICATION_LIMIT = 6;
export const NOTIFICATION_PAGE_SIZE = 15;

export const NOTIFICATION_DESTINATIONS: Record<NotificationType, keyof typeof WORKSPACE_NAVIGATION> = {
  invitation_accepted: "members",
  role_changed: "members",
};

export const NOTIFICATION_TARGET_UNAVAILABLE = "This item is no longer available.";
export const NOTIFICATION_LOAD_ERROR = "Notifications could not be loaded. Please try again.";
export const NOTIFICATION_UPDATE_ERROR = "Notifications could not be updated. Please try again.";
