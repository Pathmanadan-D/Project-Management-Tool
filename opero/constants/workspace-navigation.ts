import {
  Bell,
  CalendarDays,
  ChartColumn,
  CheckSquare,
  Clock,
  FolderKanban,
  LayoutDashboard,
  Mail,
  Plus,
  Search,
  Settings,
  UserRound,
  UserPlus,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { INVITATION_SETTINGS_ROUTE } from "@/constants/invitations";

export type WorkspaceRole = "admin" | "member";

export interface WorkspaceNavigationItem {
  label: string;
  icon: LucideIcon;
  route: string | null;
  enabled: boolean;
  requiredRole?: WorkspaceRole;
}

export const WORKSPACE_NAVIGATION = {
  dashboard: { label: "Dashboard", icon: LayoutDashboard, route: "dashboard", enabled: true },
  myTasks: { label: "My Tasks", icon: CheckSquare, route: "my-tasks", enabled: true },
  projects: { label: "Projects", icon: FolderKanban, route: "projects", enabled: true },
  calendar: { label: "Calendar", icon: CalendarDays, route: "calendar", enabled: true },
  sprints: { label: "Sprints", icon: Zap, route: "sprints", enabled: true },
  timeTracking: { label: "Time Tracking", icon: Clock, route: "time-tracking", enabled: true },
  reports: { label: "Reports", icon: ChartColumn, route: "reports", enabled: true },
  notifications: { label: "Notifications", icon: Bell, route: "notifications", enabled: false },
  settings: { label: "Settings", icon: Settings, route: "settings", enabled: true },
  members: { label: "Members", icon: Users, route: "settings?section=members", enabled: true },
  invite: { label: "Invite Teammates", icon: UserPlus, route: INVITATION_SETTINGS_ROUTE, enabled: true, requiredRole: "admin" },
  profile: { label: "My Profile", icon: UserRound, route: null, enabled: true },
  search: { label: "Search", icon: Search, route: null, enabled: false },
  createWorkspace: { label: "Create New Workspace", icon: Plus, route: null, enabled: true },
  joinWorkspace: { label: "Join a Workspace / Invitations", icon: Mail, route: null, enabled: true },
} as const satisfies Record<string, WorkspaceNavigationItem>;

export const MAIN_NAVIGATION: readonly WorkspaceNavigationItem[] = [
  WORKSPACE_NAVIGATION.dashboard,
  WORKSPACE_NAVIGATION.myTasks,
  WORKSPACE_NAVIGATION.projects,
  WORKSPACE_NAVIGATION.calendar,
  WORKSPACE_NAVIGATION.sprints,
  WORKSPACE_NAVIGATION.timeTracking,
  WORKSPACE_NAVIGATION.reports,
  WORKSPACE_NAVIGATION.notifications,
];

export const BOTTOM_NAVIGATION: readonly WorkspaceNavigationItem[] = [
  WORKSPACE_NAVIGATION.settings,
  WORKSPACE_NAVIGATION.invite,
];

export const UNAVAILABLE_HINT = "Available soon";

export function canShowNavigationItem(
  item: WorkspaceNavigationItem,
  role: WorkspaceRole
): boolean {
  return !item.requiredRole || item.requiredRole === role;
}

export function workspaceRoute(workspaceId: string, route: string): string {
  return `/w/${workspaceId}/${route}`;
}

export function isNavigationItemActive(
  pathname: string,
  workspaceId: string,
  item: WorkspaceNavigationItem
): boolean {
  if (!item.route) return false;
  const normalized = pathname.toLowerCase().replace(/\/+$/, "");
  const target = workspaceRoute(workspaceId, item.route).toLowerCase();
  return normalized === target || normalized.startsWith(`${target}/`);
}

export function getCurrentNavigationItem(
  pathname: string,
  workspaceId: string
): WorkspaceNavigationItem | undefined {
  return [...MAIN_NAVIGATION, ...BOTTOM_NAVIGATION].find((item) =>
    isNavigationItemActive(pathname, workspaceId, item)
  );
}
