import "server-only";

import { randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { findAuthorizedWorkspace, isValidWorkspaceId } from "@/services/supabase/workspaces";
import type { ValidatedLogo } from "@/services/workspace-validation";

const BUCKET = "workspace-logos";
const SIGNED_URL_SECONDS = 300;

export type UploadWorkspaceLogoResult =
  | {
      success: true;
      data: {
        workspaceId: string;
        logoPath: string;
        signedUrl: string | null;
      };
    }
  | {
      success: false;
      code: "validation" | "unauthenticated" | "forbidden" | "failed";
      error: string;
      cleanupFailed?: boolean;
    };

type ServerClient = Awaited<ReturnType<typeof createClient>>;

async function readLogoPath(
  supabase: ServerClient,
  workspaceId: string
): Promise<{ success: true; logoPath: string | null } | { success: false }> {
  try {
    const { data, error } = await supabase
      .from("workspaces")
      .select("id, logo_path")
      .eq("id", workspaceId)
      .maybeSingle();

    if (error || !data || data.id !== workspaceId) return { success: false };
    return { success: true, logoPath: (data.logo_path as string | null) ?? null };
  } catch {
    return { success: false };
  }
}

async function removeUnreferencedLogo(
  supabase: ServerClient,
  workspaceId: string,
  path: string
): Promise<boolean> {
  try {
    if (!path.startsWith(`${workspaceId}/`)) return false;

    const current = await readLogoPath(supabase, workspaceId);
    if (!current.success) return false;
    if (current.logoPath === path) return false;

    const references = await supabase
      .from("workspaces")
      .select("id")
      .eq("logo_path", path)
      .limit(1);
    if (references.error || !references.data || references.data.length > 0) {
      return false;
    }

    const removed = await supabase.storage.from(BUCKET).remove([path]);
    return !removed.error && removed.data.some((object) => object.name === path);
  } catch {
    return false;
  }
}

async function signedLogoResult(
  supabase: ServerClient,
  workspaceId: string,
  userId: string,
  logoPath: string
): Promise<UploadWorkspaceLogoResult> {
  let signedUrl: string | null = null;
  try {
    const workspace = await findAuthorizedWorkspace(userId, workspaceId);
    if (workspace) {
      const signed = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(logoPath, SIGNED_URL_SECONDS);
      if (!signed.error && signed.data) signedUrl = signed.data.signedUrl;
    }
  } catch {
    // The logo remains saved even when a preview URL cannot be generated.
  }

  return {
    success: true,
    data: { workspaceId, logoPath, signedUrl },
  };
}

export async function saveWorkspaceLogo(
  userId: string,
  workspaceId: string,
  logo: ValidatedLogo
): Promise<UploadWorkspaceLogoResult> {
  if (!isValidWorkspaceId(workspaceId)) {
    return { success: false, code: "forbidden", error: "You do not have permission to upload a logo for this workspace." };
  }

  let supabase: ServerClient;
  let id: string;
  try {
    const workspace = await findAuthorizedWorkspace(userId, workspaceId);
    if (!workspace || workspace.role !== "admin") {
      return {
        success: false,
        code: "forbidden",
        error: "You do not have permission to upload a logo for this workspace.",
      };
    }
    id = workspace.workspaceId;
    supabase = await createClient();
  } catch {
    return {
      success: false,
      code: "failed",
      error: "Workspace access could not be verified. Please try again.",
    };
  }

  const previous = await readLogoPath(supabase, id);
  if (!previous.success) {
    return {
      success: false,
      code: "failed",
      error: "Workspace information could not be loaded. Please try again.",
    };
  }

  const path = `${id}/${randomUUID()}.${logo.extension}`;

  try {
    const uploaded = await supabase.storage.from(BUCKET).upload(path, logo.bytes, {
      contentType: logo.contentType,
      upsert: false,
    });
    if (uploaded.error || !uploaded.data || uploaded.data.path !== path) {
      throw new Error("Logo upload failed");
    }
  } catch {
    console.error("saveWorkspaceLogo error: Storage upload failed");
    return {
      success: false,
      code: "failed",
      error: "The logo could not be uploaded. Please try again.",
    };
  }

  let saved = false;
  try {
    let update = supabase
      .from("workspaces")
      .update({ logo_path: path })
      .eq("id", id);

    update =
      previous.logoPath === null
        ? update.is("logo_path", null)
        : update.eq("logo_path", previous.logoPath);

    const result = await update.select("id, logo_path").maybeSingle();
    saved =
      !result.error &&
      result.data?.id === id &&
      result.data?.logo_path === path;
  } catch {
    saved = false;
  }

  if (!saved) {
    // The update may have committed even if its response was lost.
    const current = await readLogoPath(supabase, id);
    if (current.success && current.logoPath === path) {
      saved = true;
    } else {
      const cleaned = await removeUnreferencedLogo(supabase, id, path);
      console.error("saveWorkspaceLogo error: logo path was not saved", {
        cleanupFailed: !cleaned,
      });
      return {
        success: false,
        code: "failed",
        error: cleaned
          ? "The logo could not be saved. Please try again."
          : "The logo could not be saved, and the unused upload could not be cleaned up. Please try again.",
        cleanupFailed: !cleaned,
      };
    }
  }

  if (previous.logoPath && previous.logoPath !== path) {
    const cleaned = await removeUnreferencedLogo(supabase, id, previous.logoPath);
    if (!cleaned) {
      console.error("saveWorkspaceLogo error: previous logo cleanup failed");
    }
  }

  return signedLogoResult(supabase, id, userId, path);
}
