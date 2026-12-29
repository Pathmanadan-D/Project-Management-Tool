import type { WorkspaceRole } from "@/constants/workspace-navigation";

export const WORKSPACE_ROLE_LABELS: Record<WorkspaceRole, string> = {
  admin: "Admin",
  member: "Member",
};

export function isWorkspaceRole(value: unknown): value is WorkspaceRole {
  return value === "admin" || value === "member";
}

// Mirrors the rules enforced by the role-change and removal RPCs.
export function canManageMember(
  viewer: { userId: string; role: WorkspaceRole },
  targetUserId: string,
  ownerId: string
): boolean {
  return viewer.role === "admin" && targetUserId !== ownerId && targetUserId !== viewer.userId;
}
