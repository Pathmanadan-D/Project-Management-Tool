import "server-only";

import { createClient } from "@/lib/supabase/server";
import {
  accountDisplayName,
  createAuthorizedSignedUrl,
  resolveAvatarSources,
} from "@/services/supabase/private-images";
import type { WorkspaceContext } from "@/services/supabase/workspaces";

export interface WorkspaceShellData {
  workspaceId: string;
  workspaceName: string;
  workspaceLogoUrl: string | null;
  role: "admin" | "member";
  // Account-level count; null when unavailable.
  pendingInvitationCount?: number | null;
  user: {
    name: string;
    email: string;
    avatarUrl: string | null;
    avatarFallbackUrl: string | null;
  };
}

export async function getWorkspaceShellData(
  workspace: WorkspaceContext
): Promise<WorkspaceShellData> {
  const supabase = await createClient();
  const [workspaceResult, profileResult, authResult] = await Promise.all([
    supabase
      .from("workspaces")
      .select("logo_path")
      .eq("id", workspace.workspaceId)
      .maybeSingle(),
    supabase
      .from("profiles")
      .select("display_name, full_name, avatar_path, avatar_url")
      .eq("id", workspace.userId)
      .maybeSingle(),
    supabase.auth.getUser(),
  ]);

  const user = authResult.data.user;
  if (authResult.error || !user || user.id !== workspace.userId) {
    throw new Error("Authentication could not be verified. Please try again.");
  }

  if (workspaceResult.error) {
    console.error("getWorkspaceShellData error: workspace logo unavailable");
  }
  if (profileResult.error) {
    console.error("getWorkspaceShellData error: profile unavailable");
  }

  const profile = profileResult.data;
  const [workspaceLogoUrl, storedAvatarUrl] = await Promise.all([
    createAuthorizedSignedUrl(
      supabase,
      "workspace-logos",
      workspace.workspaceId,
      workspaceResult.data?.logo_path
    ),
    createAuthorizedSignedUrl(supabase, "avatars", workspace.userId, profile?.avatar_path),
  ]);

  return {
    workspaceId: workspace.workspaceId,
    workspaceName: workspace.workspaceName,
    workspaceLogoUrl,
    role: workspace.role,
    user: {
      name: accountDisplayName(profile?.display_name, profile?.full_name),
      email: user.email ?? "",
      ...resolveAvatarSources(storedAvatarUrl, profile?.avatar_url),
    },
  };
}
