import "server-only";

import { randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import {
  createAuthorizedSignedUrl,
  isSafeObjectPath,
} from "@/services/supabase/private-images";
import type { ValidatedLogo } from "@/services/workspace-validation";

const BUCKET = "avatars";

export type UploadAvatarResult =
  | {
      success: true;
      data: {
        avatarPath: string;
        signedUrl: string | null;
      };
    }
  | {
      success: false;
      code: "validation" | "unauthenticated" | "failed";
      error: string;
      cleanupFailed?: boolean;
    };

type ServerClient = Awaited<ReturnType<typeof createClient>>;

async function readAvatarPath(
  supabase: ServerClient,
  userId: string
): Promise<{ success: true; avatarPath: string | null } | { success: false }> {
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, avatar_path")
      .eq("id", userId)
      .maybeSingle();

    if (error || !data || data.id !== userId) return { success: false };
    return { success: true, avatarPath: (data.avatar_path as string | null) ?? null };
  } catch {
    return { success: false };
  }
}

async function removeUnreferencedAvatar(
  supabase: ServerClient,
  userId: string,
  path: string
): Promise<boolean> {
  try {
    if (!isSafeObjectPath(userId, path)) return false;

    const current = await readAvatarPath(supabase, userId);
    if (!current.success) return false;
    if (current.avatarPath === path) return false;

    const references = await supabase
      .from("profiles")
      .select("id")
      .eq("avatar_path", path)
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

export async function saveOwnAvatar(
  userId: string,
  avatar: ValidatedLogo
): Promise<UploadAvatarResult> {
  const supabase = await createClient();
  const previous = await readAvatarPath(supabase, userId);
  if (!previous.success) {
    return {
      success: false,
      code: "failed",
      error: "Your profile could not be loaded. Please try again.",
    };
  }

  const path = `${userId}/${randomUUID()}.${avatar.extension}`;

  try {
    const uploaded = await supabase.storage.from(BUCKET).upload(path, avatar.bytes, {
      contentType: avatar.contentType,
      upsert: false,
    });
    if (uploaded.error || !uploaded.data || uploaded.data.path !== path) {
      throw new Error("Avatar upload failed");
    }
  } catch {
    console.error("saveOwnAvatar error: Storage upload failed");
    return {
      success: false,
      code: "failed",
      error: "The avatar could not be uploaded. Please try again.",
    };
  }

  let saved = false;
  try {
    let update = supabase
      .from("profiles")
      .update({ avatar_path: path })
      .eq("id", userId);

    update =
      previous.avatarPath === null
        ? update.is("avatar_path", null)
        : update.eq("avatar_path", previous.avatarPath);

    const result = await update.select("id, avatar_path").maybeSingle();
    saved =
      !result.error &&
      result.data?.id === userId &&
      result.data?.avatar_path === path;
  } catch {
    saved = false;
  }

  if (!saved) {
    const current = await readAvatarPath(supabase, userId);
    if (current.success && current.avatarPath === path) {
      saved = true;
    } else {
      const cleaned = await removeUnreferencedAvatar(supabase, userId, path);
      console.error("saveOwnAvatar error: avatar path was not saved", {
        cleanupFailed: !cleaned,
      });
      return {
        success: false,
        code: "failed",
        error: cleaned
          ? "The avatar could not be saved. Please try again."
          : "The avatar could not be saved, and the unused upload could not be cleaned up. Please try again.",
        cleanupFailed: !cleaned,
      };
    }
  }

  if (previous.avatarPath && previous.avatarPath !== path) {
    const cleaned = await removeUnreferencedAvatar(supabase, userId, previous.avatarPath);
    if (!cleaned) {
      console.error("saveOwnAvatar error: previous avatar cleanup failed");
    }
  }

  return {
    success: true,
    data: {
      avatarPath: path,
      signedUrl: await createAuthorizedSignedUrl(supabase, BUCKET, userId, path),
    },
  };
}
