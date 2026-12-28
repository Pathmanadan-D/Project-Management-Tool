import "server-only";

import type { User } from "@supabase/supabase-js";
import { classifySessionError } from "@/lib/supabase/session-error-classification";
import { createClient } from "@/lib/supabase/server";
import { isValidWorkspaceId } from "@/services/supabase/workspaces";
import type { WorkspaceFormErrors } from "@/utils/workspace-validation";

export type WorkspaceActionUser =
  | { success: true; user: User }
  | { success: false; code: "unauthenticated" | "failed"; error: string };

export async function getWorkspaceActionUser(): Promise<WorkspaceActionUser> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();

    if (error && classifySessionError(error) === "unavailable") {
      return {
        success: false,
        code: "failed",
        error: "Authentication could not be verified. Please try again.",
      };
    }

    if (error || !data.user) {
      return {
        success: false,
        code: "unauthenticated",
        error: "Your session has expired. Please sign in again.",
      };
    }

    return { success: true, user: data.user };
  } catch {
    return {
      success: false,
      code: "failed",
      error: "Authentication could not be verified. Please try again.",
    };
  }
}

export type CreateWorkspaceResult =
  | { success: true; data: { workspaceId: string } }
  | {
      success: false;
      code: "validation" | "unauthenticated" | "failed" | "uncertain";
      error: string;
      fieldErrors?: WorkspaceFormErrors;
    };

const UNCERTAIN_MESSAGE =
  "We couldn't confirm whether your workspace was created. Open your dashboard to check your existing workspaces before creating another one.";

export async function createWorkspaceRecord(
  name: string,
  description: string | null
): Promise<CreateWorkspaceResult> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("create_workspace", {
      p_name: name,
      p_description: description,
    });

    if (error) {
      console.error("createWorkspaceRecord error:", { code: error.code });

      switch (error.message) {
        case "authentication_required":
          return {
            success: false,
            code: "unauthenticated",
            error: "Your session has expired. Please sign in again.",
          };
        case "invalid_workspace_name":
          return {
            success: false,
            code: "validation",
            error: "Please correct the highlighted fields.",
            fieldErrors: { name: "Enter a workspace name between 1 and 80 characters." },
          };
        case "invalid_workspace_description":
          return {
            success: false,
            code: "validation",
            error: "Please correct the highlighted fields.",
            fieldErrors: { description: "Description must be 500 characters or fewer." },
          };
        case "profile_required":
        case "transaction_conflict":
        case "create_workspace_failed":
          return {
            success: false,
            code: "failed",
            error: "Your workspace could not be created. Please try again.",
          };
      }

      if (error.code === "42501" || error.code === "PGRST202") {
        return {
          success: false,
          code: "failed",
          error: "Your workspace could not be created. Please try again.",
        };
      }

      return { success: false, code: "uncertain", error: UNCERTAIN_MESSAGE };
    }

    if (!isValidWorkspaceId(data)) {
      return { success: false, code: "uncertain", error: UNCERTAIN_MESSAGE };
    }

    return { success: true, data: { workspaceId: data.toLowerCase() } };
  } catch {
    console.error("createWorkspaceRecord error: creation result unavailable");
    return { success: false, code: "uncertain", error: UNCERTAIN_MESSAGE };
  }
}
