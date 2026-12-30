import "server-only";

import { notFound } from "next/navigation";
import { requireWorkspaceUser } from "@/lib/supabase/auth-helpers";
import { createClient } from "@/lib/supabase/server";

export interface WorkspaceContext {
  userId: string;
  workspaceId: string;
  workspaceName: string;
  role: "admin" | "member";
  isOwner: boolean;
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidWorkspaceId(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

export async function findAuthorizedWorkspace(
  userId: string,
  workspaceId: unknown
): Promise<WorkspaceContext | null> {
  if (!isValidWorkspaceId(workspaceId)) {
    return null;
  }

  const id = workspaceId.toLowerCase();
  const supabase = await createClient();

  const membership = await supabase
    .from("workspace_members")
    .select("workspace_id, user_id, role")
    .eq("workspace_id", id)
    .eq("user_id", userId)
    .maybeSingle();

  if (membership.error) {
    throw new Error("Workspace access could not be verified. Please try again.");
  }

  if (!membership.data) {
    return null;
  }

  const role: unknown = membership.data.role;
  if (
    membership.data.workspace_id !== id ||
    membership.data.user_id !== userId ||
    (role !== "admin" && role !== "member")
  ) {
    return null;
  }

  const workspace = await supabase
    .from("workspaces")
    .select("id, name, owner_id")
    .eq("id", id)
    .maybeSingle();

  if (workspace.error) {
    throw new Error("Workspace access could not be verified. Please try again.");
  }

  if (!workspace.data || workspace.data.id !== id) {
    return null;
  }

  return {
    userId,
    workspaceId: id,
    workspaceName: workspace.data.name as string,
    role,
    isOwner: workspace.data.owner_id === userId,
  };
}

// Always verify the current user and membership; never cache authorization.
export async function requireWorkspaceAccess(
  workspaceId: string
): Promise<WorkspaceContext> {
  const user = await requireWorkspaceUser();
  const context = await findAuthorizedWorkspace(user.id, workspaceId);

  if (!context) {
    notFound();
  }

  return context;
}

export type WorkspaceResolution =
  | { status: "resolved"; workspaceId: string }
  | { status: "none" }
  | { status: "preference_failed"; workspaceId: string };

const MEMBERSHIP_PAGE_SIZE = 100;

export async function resolveWorkspaceEntry(): Promise<WorkspaceResolution> {
  const user = await requireWorkspaceUser();
  const supabase = await createClient();

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("last_workspace_id")
    .eq("id", user.id)
    .maybeSingle();

  if (error || !profile) {
    throw new Error("Workspace preferences could not be loaded. Please try again.");
  }

  const savedWorkspaceId: unknown = profile.last_workspace_id;
  if (isValidWorkspaceId(savedWorkspaceId)) {
    const saved = await findAuthorizedWorkspace(user.id, savedWorkspaceId);
    if (saved) {
      return { status: "resolved", workspaceId: saved.workspaceId };
    }
  }

  for (let offset = 0; ; offset += MEMBERSHIP_PAGE_SIZE) {
    const { data: memberships, error: membershipError } = await supabase
      .from("workspace_members")
      .select("workspace_id, joined_at")
      .eq("user_id", user.id)
      .order("joined_at", { ascending: true })
      .order("workspace_id", { ascending: true })
      .range(offset, offset + MEMBERSHIP_PAGE_SIZE - 1);

    if (membershipError || !memberships) {
      throw new Error("Workspace memberships could not be loaded. Please try again.");
    }

    for (const membership of memberships) {
      const candidate = await findAuthorizedWorkspace(user.id, membership.workspace_id);
      if (!candidate) {
        continue;
      }

      let saved = false;
      try {
        const result = await supabase.rpc("set_last_workspace_id", {
          p_workspace_id: candidate.workspaceId,
        });
        saved = !result.error && result.data === candidate.workspaceId;
      } catch {
        saved = false;
      }

      if (!saved) {
        const current = await findAuthorizedWorkspace(user.id, candidate.workspaceId);
        if (!current) {
          continue;
        }
        return { status: "preference_failed", workspaceId: current.workspaceId };
      }

      return { status: "resolved", workspaceId: candidate.workspaceId };
    }

    if (memberships.length < MEMBERSHIP_PAGE_SIZE) {
      return { status: "none" };
    }
  }
}