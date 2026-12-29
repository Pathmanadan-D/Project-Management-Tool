"use server";

import { revalidatePath } from "next/cache";
import { getWorkspaceActionUser } from "@/services/supabase/workspace-creation";
import { createClient } from "@/lib/supabase/server";
import { validateDisplayName } from "@/utils/profile-validation";

export type UpdateDisplayNameResult =
  | { success: true; data: { displayName: string } }
  | {
      success: false;
      code: "validation" | "unauthenticated" | "failed";
      error: string;
      fieldError?: string;
    };

export async function updateDisplayNameAction(
  displayName: unknown
): Promise<UpdateDisplayNameResult> {
  const authentication = await getWorkspaceActionUser();
  if (!authentication.success) {
    return {
      success: false,
      code: authentication.code,
      error: authentication.error,
    };
  }

  const fieldError = validateDisplayName(displayName);
  if (fieldError) {
    return {
      success: false,
      code: "validation",
      error: "Please correct the highlighted fields.",
      fieldError,
    };
  }

  const nextName = (displayName as string).trim();

  try {
    const supabase = await createClient();
    const updated = await supabase
      .from("profiles")
      .update({ display_name: nextName })
      .eq("id", authentication.user.id)
      .select("id, display_name")
      .maybeSingle();

    if (
      updated.error ||
      updated.data?.id !== authentication.user.id ||
      updated.data.display_name !== nextName
    ) {
      console.error("updateDisplayNameAction error: display name was not saved");
      return {
        success: false,
        code: "failed",
        error: "Your display name could not be saved. Please try again.",
      };
    }

    revalidatePath("/settings/profile");
    revalidatePath("/w", "layout");
    return { success: true, data: { displayName: nextName } };
  } catch {
    return {
      success: false,
      code: "failed",
      error: "Your display name could not be saved. Please try again.",
    };
  }
}
