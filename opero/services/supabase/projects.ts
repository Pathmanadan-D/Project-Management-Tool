import "server-only";

import { createClient } from "@/lib/supabase/server";
import {
  isValidWorkspaceId,
  requireWorkspaceAccess,
  type WorkspaceContext,
} from "@/services/supabase/workspaces";

export type ProjectRole = "pm" | "member";

export interface ProjectAccessContext {
  userId: string;
  workspaceId: string;
  workspaceName: string;
  workspaceRole: "admin" | "member";
  isOwner: boolean;
  projectId: string;
  projectName: string;
  archived: boolean;
  projectRole: ProjectRole | null;
  canManageProject: boolean;
}

export type ProjectAccessResult =
  | { status: "authorized"; context: ProjectAccessContext }
  | { status: "unavailable"; workspace: WorkspaceContext };

export function isValidProjectId(value: unknown): value is string {
  return isValidWorkspaceId(value);
}

// Always verify the current user, workspace membership and project access.
// Never cache authorization or trust client-provided roles.
export async function findAuthorizedProject(
  workspace: WorkspaceContext,
  projectId: unknown
): Promise<ProjectAccessContext | null> {
  if (!isValidProjectId(projectId)) {
    return null;
  }

  const id = projectId.toLowerCase();
  const supabase = await createClient();

  const project = await supabase
    .from("projects")
    .select("id, workspace_id, name, archived_at")
    .eq("id", id)
    .eq("workspace_id", workspace.workspaceId)
    .maybeSingle();

  if (project.error) {
    throw new Error("Project access could not be verified. Please try again.");
  }

  if (
    !project.data ||
    project.data.id !== id ||
    project.data.workspace_id !== workspace.workspaceId ||
    typeof project.data.name !== "string"
  ) {
    return null;
  }

  const membership = await supabase
    .from("project_members")
    .select("project_id, workspace_id, user_id, role")
    .eq("project_id", id)
    .eq("workspace_id", workspace.workspaceId)
    .eq("user_id", workspace.userId)
    .maybeSingle();

  if (membership.error) {
    throw new Error("Project access could not be verified. Please try again.");
  }

  let projectRole: ProjectRole | null = null;
  if (membership.data) {
    const role: unknown = membership.data.role;
    if (
      membership.data.project_id !== id ||
      membership.data.workspace_id !== workspace.workspaceId ||
      membership.data.user_id !== workspace.userId ||
      (role !== "pm" && role !== "member")
    ) {
      return null;
    }
    projectRole = role;
  }

  if (workspace.role !== "admin" && projectRole === null) {
    return null;
  }

  return {
    userId: workspace.userId,
    workspaceId: workspace.workspaceId,
    workspaceName: workspace.workspaceName,
    workspaceRole: workspace.role,
    isOwner: workspace.isOwner,
    projectId: id,
    projectName: project.data.name,
    archived: project.data.archived_at != null,
    projectRole,
    canManageProject: workspace.role === "admin" || projectRole === "pm",
  };
}

export async function loadProjectAccess(
  workspaceId: string,
  projectId: unknown
): Promise<ProjectAccessResult> {
  const workspace = await requireWorkspaceAccess(workspaceId);
  const context = await findAuthorizedProject(workspace, projectId);

  if (!context) {
    return { status: "unavailable", workspace };
  }

  return { status: "authorized", context };
}
