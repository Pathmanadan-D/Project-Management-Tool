"use server";

import { revalidatePath } from "next/cache";
import { saveWorkspaceLogo } from "@/services/supabase/workspace-logos";
import { updateWorkspaceTextSettings } from "@/services/supabase/workspace-settings";
import { getWorkspaceActionUser } from "@/services/supabase/workspace-creation";
import { findAuthorizedWorkspace } from "@/services/supabase/workspaces";
import { validateWorkspaceCreation } from "@/services/workspace-validation";
import type { WorkspaceFormErrors } from "@/utils/workspace-validation";

export type UpdateWorkspaceSettingsResult =
  | {
      success: true;
      data: {
        workspaceId: string;
        name: string;
        description: string | null;
        logoPath: string | null;
        signedUrl: string | null;
        logoUpdated: boolean;
      };
    }
  | {
      success: false;
      code: "validation" | "unauthenticated" | "forbidden" | "failed" | "partial";
      error: string;
      fieldErrors?: WorkspaceFormErrors;
      savedText?: boolean;
    };

export async function updateWorkspaceSettingsAction(
  formData: FormData
): Promise<UpdateWorkspaceSettingsResult> {
  const authentication = await getWorkspaceActionUser();
  if (!authentication.success) {
    return {
      success: false,
      code: authentication.code,
      error: authentication.error,
    };
  }

  if (!(formData instanceof FormData)) {
    return { success: false, code: "validation", error: "Invalid workspace settings data." };
  }

  const workspaceId = formData.get("workspaceId");
  if (typeof workspaceId !== "string" || formData.getAll("workspaceId").length !== 1) {
    return { success: false, code: "validation", error: "Invalid workspace." };
  }

  try {
    const workspace = await findAuthorizedWorkspace(authentication.user.id, workspaceId);
    if (!workspace || workspace.role !== "admin") {
      return {
        success: false,
        code: "forbidden",
        error: "You do not have permission to update this workspace.",
      };
    }

    const validation = await validateWorkspaceCreation(formData);
    if (!validation.success) {
      return {
        success: false,
        code: "validation",
        error: "Please correct the highlighted fields.",
        fieldErrors: validation.fieldErrors,
      };
    }

    const textResult = await updateWorkspaceTextSettings(
      authentication.user.id,
      workspace.workspaceId,
      validation.data.name,
      validation.data.description
    );

    if (!textResult.success) {
      return textResult;
    }

    let logoPath: string | null = null;
    let signedUrl: string | null = null;
    let logoUpdated = false;

    if (validation.data.logo) {
      const logoResult = await saveWorkspaceLogo(
        authentication.user.id,
        workspace.workspaceId,
        validation.data.logo
      );
      if (!logoResult.success) {
        return {
          success: false,
          code: logoResult.code === "forbidden" ? "forbidden" : "partial",
          error:
            logoResult.code === "forbidden"
              ? logoResult.error
              : "Workspace name and description were saved, but the logo could not be replaced.",
          savedText: true,
        };
      }
      logoPath = logoResult.data.logoPath;
      signedUrl = logoResult.data.signedUrl;
      logoUpdated = true;
    }

    revalidatePath(`/w/${workspace.workspaceId}`, "layout");
    revalidatePath(`/w/${workspace.workspaceId}/settings`);

    return {
      success: true,
      data: {
        workspaceId: workspace.workspaceId,
        name: validation.data.name,
        description: validation.data.description,
        logoPath,
        signedUrl,
        logoUpdated,
      },
    };
  } catch {
    return {
      success: false,
      code: "failed",
      error: "Workspace settings could not be saved. Please try again.",
    };
  }
}
