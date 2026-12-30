"use server";

import { getWorkspaceActionUser } from "@/services/supabase/workspace-creation";
import {
  saveWorkspaceLogo,
  type UploadWorkspaceLogoResult,
} from "@/services/supabase/workspace-logos";
import { findAuthorizedWorkspace } from "@/services/supabase/workspaces";
import { validateWorkspaceLogo } from "@/services/workspace-validation";

export async function uploadWorkspaceLogoAction(
  formData: FormData
): Promise<UploadWorkspaceLogoResult> {
  const authentication = await getWorkspaceActionUser();
  if (!authentication.success) return authentication;

  if (!(formData instanceof FormData)) {
    return { success: false, code: "validation", error: "Invalid logo upload data." };
  }

  const workspaceId = formData.get("workspaceId");
  if (
    typeof workspaceId !== "string" ||
    formData.getAll("workspaceId").length !== 1
  ) {
    return { success: false, code: "validation", error: "Invalid workspace." };
  }

  try {
    const workspace = await findAuthorizedWorkspace(
      authentication.user.id,
      workspaceId
    );
    if (!workspace || workspace.role !== "admin") {
      return {
        success: false,
        code: "forbidden",
        error: "You do not have permission to upload a logo for this workspace.",
      };
    }

    const logos = formData.getAll("logo");
    if (logos.length !== 1) {
      return {
        success: false,
        code: "validation",
        error: "The selected image is invalid.",
      };
    }

    const validation = await validateWorkspaceLogo(logos[0]);
    if (!validation.success) {
      return { success: false, code: "validation", error: validation.error };
    }

    return saveWorkspaceLogo(
      authentication.user.id,
      workspace.workspaceId,
      validation.data
    );
  } catch {
    return {
      success: false,
      code: "failed",
      error: "The logo could not be uploaded. Please try again.",
    };
  }
}
