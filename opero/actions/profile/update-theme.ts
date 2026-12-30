"use server";

import { getWorkspaceActionUser } from "@/services/supabase/workspace-creation";
import { createClient } from "@/lib/supabase/server";
import { isAccountTheme, PROFILE_VALIDATION_MESSAGES } from "@/utils/profile-validation";

export type UpdateThemeResult =
  | { success: true; data: { theme: "light" | "dark" } }
  | {
      success: false;
      code: "validation" | "unauthenticated" | "stale_account" | "failed";
      error: string;
    };

// expectedUserId is the account the page was rendered for. It never selects the target user.
export async function updateThemeAction(theme: unknown, expectedUserId: unknown): Promise<UpdateThemeResult> {
  const authentication = await getWorkspaceActionUser();
  if (!authentication.success) {
    return {
      success: false,
      code: authentication.code,
      error: authentication.error,
    };
  }

  if (expectedUserId !== authentication.user.id) {
    return {
      success: false,
      code: "stale_account",
      error: "Your signed-in account has changed. Reloading your dashboard.",
    };
  }

  if (!isAccountTheme(theme)) {
    return {
      success: false,
      code: "validation",
      error: PROFILE_VALIDATION_MESSAGES.themeInvalid,
    };
  }

  try {
    const supabase = await createClient();
    const updated = await supabase
      .from("profiles")
      .update({ theme })
      .eq("id", authentication.user.id)
      .select("id, theme")
      .maybeSingle();

    if (
      updated.error ||
      updated.data?.id !== authentication.user.id ||
      updated.data.theme !== theme
    ) {
      console.error("updateThemeAction error: theme was not saved");
      return {
        success: false,
        code: "failed",
        error: "Your theme preference could not be saved to your account. Please try again.",
      };
    }

    return { success: true, data: { theme } };
  } catch {
    return {
      success: false,
      code: "failed",
      error: "Your theme preference could not be saved to your account. Please try again.",
    };
  }
}
