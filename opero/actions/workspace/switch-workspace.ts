"use server";

import {
  switchAuthorizedWorkspace,
  type SwitchWorkspaceResult,
} from "@/services/supabase/workspace-switch";

export async function switchWorkspaceAction(
  workspaceId: unknown
): Promise<SwitchWorkspaceResult> {
  return switchAuthorizedWorkspace(workspaceId);
}
