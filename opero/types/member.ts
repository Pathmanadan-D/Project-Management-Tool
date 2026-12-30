import type { WorkspaceRole } from "@/constants/workspace-navigation";

export interface WorkspaceMember {
  userId: string;
  name: string;
  avatarUrl: string | null;
  avatarFallbackUrl: string | null;
  role: WorkspaceRole;
  isOwner: boolean;
  isCurrentUser: boolean;
  // Presentation only. Every mutation rechecks permission on the server.
  canManage: boolean;
}

export interface MemberDirectory {
  workspaceId: string;
  viewerRole: WorkspaceRole;
  members: WorkspaceMember[];
}

export type MemberErrorCode =
  | "validation"
  | "unauthenticated"
  | "forbidden"
  | "access_lost"
  | "protected"
  | "unavailable"
  | "integrity"
  | "failed";

export interface MemberFailure {
  success: false;
  code: MemberErrorCode;
  error: string;
}

export type MemberResult<T> = { success: true; data: T } | MemberFailure;

export interface MemberRoleChange {
  userId: string;
  role: WorkspaceRole;
  changed: boolean;
}

export interface MemberRemoval {
  userId: string;
}
