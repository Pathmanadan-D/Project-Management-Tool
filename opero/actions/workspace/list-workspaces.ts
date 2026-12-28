"use server";

import {
  getAuthenticatedWorkspaceList,
  type AuthenticatedWorkspaceListResult,
} from "@/services/supabase/workspace-list";

export async function listWorkspacesAction(): Promise<AuthenticatedWorkspaceListResult> {
  return getAuthenticatedWorkspaceList();
}
