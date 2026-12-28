import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { WorkspaceContext } from "@/services/supabase/workspaces";

export interface WorkspaceShellData {
  workspaceId: string;
  workspaceName: string;
  workspaceLogoUrl: string | null;
  role: "admin" | "member";
  user: {
    name: string;
    email: string;
    avatarUrl: string | null;
  };
}

const SIGNED_URL_SECONDS = 300;

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

async function signedImage(
  supabase: Awaited<ReturnType<typeof createClient>>,
  bucket: "workspace-logos" | "avatars",
  folder: string,
  path: unknown
): Promise<string | null> {
  if (typeof path !== "string" || !path.startsWith(`${folder}/`)) return null;
  const filename = path.slice(folder.length + 1);
  if (!filename || filename.includes("/") || filename === "." || filename === "..") return null;

  try {
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(path, SIGNED_URL_SECONDS);
    if (error) {
      console.error("getWorkspaceShellData error: image URL unavailable", { bucket });
      return null;
    }
    return data?.signedUrl ?? null;
  } catch {
    console.error("getWorkspaceShellData error: image URL unavailable", { bucket });
    return null;
  }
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
    signedImage(supabase, "workspace-logos", workspace.workspaceId, workspaceResult.data?.logo_path),
    signedImage(supabase, "avatars", workspace.userId, profile?.avatar_path),
  ]);

  let avatarUrl = storedAvatarUrl;
  if (!avatarUrl && !profile?.avatar_path) {
    const legacyAvatar = text(profile?.avatar_url);
    try {
      if (legacyAvatar && new URL(legacyAvatar).protocol === "https:") {
        avatarUrl = legacyAvatar;
      }
    } catch {
      // Use initials when the stored avatar URL is invalid.
    }
  }

  return {
    workspaceId: workspace.workspaceId,
    workspaceName: workspace.workspaceName,
    workspaceLogoUrl,
    role: workspace.role,
    user: {
      name: text(profile?.display_name) || text(profile?.full_name) || "Opero user",
      email: user.email ?? "",
      avatarUrl,
    },
  };
}
