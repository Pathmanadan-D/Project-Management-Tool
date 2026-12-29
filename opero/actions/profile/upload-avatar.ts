"use server";

import { revalidatePath } from "next/cache";
import { saveOwnAvatar, type UploadAvatarResult } from "@/services/supabase/avatars";
import { getWorkspaceActionUser } from "@/services/supabase/workspace-creation";
import { validateWorkspaceLogo } from "@/services/workspace-validation";

export async function uploadAvatarAction(
  formData: FormData
): Promise<UploadAvatarResult> {
  const authentication = await getWorkspaceActionUser();
  if (!authentication.success) {
    return {
      success: false,
      code: authentication.code === "unauthenticated" ? "unauthenticated" : "failed",
      error: authentication.error,
    };
  }

  if (!(formData instanceof FormData)) {
    return { success: false, code: "validation", error: "Invalid avatar upload data." };
  }

  const avatars = formData.getAll("avatar");
  if (avatars.length !== 1) {
    return { success: false, code: "validation", error: "The selected image is invalid." };
  }

  try {
    const validation = await validateWorkspaceLogo(avatars[0]);
    if (!validation.success) {
      return {
        success: false,
        code: "validation",
        error: validation.error
          .replace("Logo must be 2 MB or smaller.", "Avatar must be 2 MB or smaller.")
          .replace("Please select a JPEG, PNG or WebP image.", "Please select a JPEG, PNG or WebP image."),
      };
    }

    const result = await saveOwnAvatar(authentication.user.id, validation.data);
    if (result.success) {
      revalidatePath("/settings/profile");
      revalidatePath("/w", "layout");
    }
    return result;
  } catch {
    return {
      success: false,
      code: "failed",
      error: "The avatar could not be uploaded. Please try again.",
    };
  }
}
