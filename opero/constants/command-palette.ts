import { SunMoon, type LucideIcon } from "lucide-react";
import { INVITATIONS_PATH } from "@/constants/invitations";
import {
  canShowNavigationItem,
  WORKSPACE_NAVIGATION,
  workspaceRoute,
  type WorkspaceNavigationItem,
  type WorkspaceRole,
} from "@/constants/workspace-navigation";

export const COMMAND_PLACEHOLDER = "Search pages and actions...";
export const COMMAND_EMPTY_MESSAGE = "No matching commands found.";
export const COMMAND_RECENT_LIMIT = 5;

export type CommandDestinationId = "dashboard" | "my-tasks" | "projects" | "notifications" | "settings";
export type CommandActionId = "toggle-theme" | "create-workspace" | "invitations" | "invite-teammate";
export type CommandId = CommandDestinationId | CommandActionId;
export type CommandGroupId = "navigation" | "actions";

export const COMMAND_GROUP_LABELS = {
  recent: "Recent",
  navigation: "Navigation",
  actions: "Quick Actions",
} as const;

type CommandTarget =
  | { kind: "workspace"; route: string }
  | { kind: "account"; path: string }
  | { kind: "theme" };

interface CommandDefinition {
  id: CommandId;
  group: CommandGroupId;
  label: string;
  icon: LucideIcon;
  keywords: readonly string[];
  // Availability and role come from the centralized navigation configuration.
  source: WorkspaceNavigationItem | null;
  target: CommandTarget;
}

export interface PaletteCommand {
  id: CommandId;
  group: CommandGroupId;
  label: string;
  icon: LucideIcon;
  keywords: readonly string[];
  // null only for the theme action.
  href: string | null;
}

function workspaceCommand(
  id: CommandId,
  group: CommandGroupId,
  source: WorkspaceNavigationItem & { route: string },
  keywords: readonly string[],
  label: string = source.label
): CommandDefinition {
  return { id, group, label, icon: source.icon, keywords, source, target: { kind: "workspace", route: source.route } };
}

function accountCommand(
  id: CommandActionId,
  source: WorkspaceNavigationItem,
  label: string,
  path: string,
  keywords: readonly string[]
): CommandDefinition {
  return { id, group: "actions", label, icon: source.icon, keywords, source, target: { kind: "account", path } };
}

const COMMANDS: readonly CommandDefinition[] = [
  workspaceCommand("dashboard", "navigation", WORKSPACE_NAVIGATION.dashboard, ["home", "overview"]),
  workspaceCommand("my-tasks", "navigation", WORKSPACE_NAVIGATION.myTasks, ["todo", "assigned"]),
  workspaceCommand("projects", "navigation", WORKSPACE_NAVIGATION.projects, ["project"]),
  workspaceCommand("notifications", "navigation", WORKSPACE_NAVIGATION.notifications, ["alerts", "inbox"]),
  workspaceCommand("settings", "navigation", WORKSPACE_NAVIGATION.settings, ["preferences", "workspace settings"]),
  {
    id: "toggle-theme",
    group: "actions",
    label: "Toggle Theme",
    icon: SunMoon,
    keywords: ["dark mode", "light mode", "appearance"],
    source: null,
    target: { kind: "theme" },
  },
  accountCommand("create-workspace", WORKSPACE_NAVIGATION.createWorkspace, "Create Workspace", "/create-workspace", ["new workspace"]),
  accountCommand("invitations", WORKSPACE_NAVIGATION.joinWorkspace, "Invitations", INVITATIONS_PATH, ["join workspace", "invites"]),
  workspaceCommand("invite-teammate", "actions", WORKSPACE_NAVIGATION.invite, ["add member", "invite teammates"], "Invite a Teammate"),
];

function isAvailable({ source }: CommandDefinition, role: WorkspaceRole): boolean {
  return !source || (source.enabled && canShowNavigationItem(source, role));
}

// Unavailable and unauthorized commands are removed here, before any filtering.
export function getAvailableCommands(workspaceId: string, role: WorkspaceRole): PaletteCommand[] {
  return COMMANDS.filter((command) => isAvailable(command, role)).map(({ id, group, label, icon, keywords, target }) => ({
    id,
    group,
    label,
    icon,
    keywords,
    href: target.kind === "workspace" ? workspaceRoute(workspaceId, target.route) : target.kind === "account" ? target.path : null,
  }));
}

export function isCommandDestination(value: unknown): value is CommandDestinationId {
  return COMMANDS.some((command) => command.group === "navigation" && command.id === value);
}

function normalizePath(path: string): string {
  return path.toLowerCase().replace(/\/+$/, "");
}

// Only the settings section distinguishes destinations; other query values are incidental.
export function isCurrentCommandDestination(href: string, pathname: string, search: string): boolean {
  const [path, query = ""] = href.split("?");
  if (normalizePath(path) !== normalizePath(pathname)) return false;
  const section = (params: string) => {
    const value = new URLSearchParams(params).get("section");
    return value === "members" || value === "invitations" ? value : null;
  };
  return section(query) === section(search);
}

export function matchesCommand(command: Pick<PaletteCommand, "label" | "keywords">, query: string): boolean {
  const needle = query.trim().toLowerCase().replace(/\s+/g, " ");
  if (!needle) return true;
  return [command.label, ...command.keywords].some((text) => text.toLowerCase().includes(needle));
}
