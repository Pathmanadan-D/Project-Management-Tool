import "server-only";

import { createClient } from "@/lib/supabase/server";
import { createAuthorizedSignedUrl } from "@/services/supabase/private-images";
import {
  findAuthorizedWorkspace,
  type WorkspaceContext,
} from "@/services/supabase/workspaces";

export interface WorkspaceSettingsData {
  workspaceId: string;
  name: string;
  description: string | null;
  logoPath: string | null;
  logoUrl: string | null;
  role: "admin" | "member";
  isOwner: boolean;
}

export async function getWorkspaceSettings(
  workspace: WorkspaceContext
): Promise<
  | { success: true; data: WorkspaceSettingsData }
  | { success: false; error: string }
> {
  const supabase = await createClient();
  const result = await supabase
    .from("workspaces")
    .select("id, name, description, logo_path")
    .eq("id", workspace.workspaceId)
    .maybeSingle();

  if (result.error || !result.data || result.data.id !== workspace.workspaceId) {
    console.error("getWorkspaceSettings error: workspace unavailable");
    return {
      success: false,
      error: "Workspace settings could not be loaded. Please try again.",
    };
  }

  const logoPath = (result.data.logo_path as string | null) ?? null;

  return {
    success: true,
    data: {
      workspaceId: workspace.workspaceId,
      name: result.data.name as string,
      description: (result.data.description as string | null) ?? null,
      logoPath,
      logoUrl: await createAuthorizedSignedUrl(
        supabase,
        "workspace-logos",
        workspace.workspaceId,
        logoPath
      ),
      role: workspace.role,
      isOwner: workspace.isOwner,
    },
  };
}

export async function updateWorkspaceTextSettings(
  userId: string,
  workspaceId: string,
  name: string,
  description: string | null
): Promise<
  | { success: true }
  | { success: false; code: "forbidden" | "failed"; error: string }
> {
  try {
    const workspace = await findAuthorizedWorkspace(userId, workspaceId);
    if (!workspace || workspace.role !== "admin") {
      return {
        success: false,
        code: "forbidden",
        error: "You do not have permission to update this workspace.",
      };
    }

    const supabase = await createClient();
    const updated = await supabase
      .from("workspaces")
      .update({ name, description })
      .eq("id", workspace.workspaceId)
      .select("id, name, description, owner_id")
      .maybeSingle();

    if (
      updated.error ||
      updated.data?.id !== workspace.workspaceId ||
      updated.data.name !== name ||
      (updated.data.description ?? null) !== description
    ) {
      console.error("updateWorkspaceTextSettings error: workspace was not saved");
      return {
        success: false,
        code: "failed",
        error: "Workspace settings could not be saved. Please try again.",
      };
    }

    return { success: true };
  } catch {
    return {
      success: false,
      code: "failed",
      error: "Workspace access could not be verified. Please try again.",
    };
  }
}
