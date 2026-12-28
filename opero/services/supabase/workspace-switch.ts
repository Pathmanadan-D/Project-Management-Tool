import "server-only";

import { createClient } from "@/lib/supabase/server";
import { getWorkspaceActionUser } from "@/services/supabase/workspace-creation";
import {
  findAuthorizedWorkspace,
  isValidWorkspaceId,
} from "@/services/supabase/workspaces";

export type SwitchWorkspaceResult =
  | { status: "switched"; workspaceId: string; preferenceSaved: true }
  | {
      status: "switched";
      workspaceId: string;
      preferenceSaved: false;
      error: string;
    }
  | { status: "unauthorized"; error: string }
  | { status: "unauthenticated"; error: string }
  | { status: "failed"; error: string };

const UNAUTHORIZED_MESSAGE = "You do not have access to that workspace.";
const FAILED_MESSAGE = "The workspace could not be opened. Please try again.";
const PREFERENCE_FAILED_MESSAGE =
  "Your workspace preference could not be saved. You can continue using this workspace.";

export async function switchAuthorizedWorkspace(
  workspaceId: unknown
): Promise<SwitchWorkspaceResult> {
  const authentication = await getWorkspaceActionUser();
  if (!authentication.success) {
    return {
      status: authentication.code === "unauthenticated" ? "unauthenticated" : "failed",
      error: authentication.error,
    };
  }

  if (!isValidWorkspaceId(workspaceId)) {
    return { status: "unauthorized", error: UNAUTHORIZED_MESSAGE };
  }

  const targetId = workspaceId.toLowerCase();

  try {
    const authorized = await findAuthorizedWorkspace(authentication.user.id, targetId);
    if (!authorized) {
      return { status: "unauthorized", error: UNAUTHORIZED_MESSAGE };
    }

    const supabase = await createClient();
    let preferenceSaved = false;
    try {
      const result = await supabase.rpc("set_last_workspace_id", {
        p_workspace_id: authorized.workspaceId,
      });
      preferenceSaved = !result.error && result.data === authorized.workspaceId;
    } catch {
      preferenceSaved = false;
    }

    const current = await findAuthorizedWorkspace(
      authentication.user.id,
      authorized.workspaceId
    );
    if (!current) {
      return { status: "unauthorized", error: UNAUTHORIZED_MESSAGE };
    }

    if (!preferenceSaved) {
      return {
        status: "switched",
        workspaceId: current.workspaceId,
        preferenceSaved: false,
        error: PREFERENCE_FAILED_MESSAGE,
      };
    }

    return {
      status: "switched",
      workspaceId: current.workspaceId,
      preferenceSaved: true,
    };
  } catch {
    console.error("switchAuthorizedWorkspace error: workspace switch failed");
    return { status: "failed", error: FAILED_MESSAGE };
  }
}
