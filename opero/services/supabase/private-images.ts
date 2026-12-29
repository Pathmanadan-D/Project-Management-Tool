import "server-only";

import { createClient } from "@/lib/supabase/server";

const SIGNED_URL_SECONDS = 300;

type ServerClient = Awaited<ReturnType<typeof createClient>>;

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function isSafeObjectPath(folder: string, path: unknown): path is string {
  if (typeof path !== "string" || !path.startsWith(`${folder}/`)) return false;
  const filename = path.slice(folder.length + 1);
  return Boolean(filename) && !filename.includes("/") && filename !== "." && filename !== "..";
}

export async function createAuthorizedSignedUrl(
  supabase: ServerClient,
  bucket: "workspace-logos" | "avatars",
  folder: string,
  path: unknown
): Promise<string | null> {
  if (!isSafeObjectPath(folder, path)) return null;

  try {
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(path, SIGNED_URL_SECONDS);
    if (error) {
      console.error("createAuthorizedSignedUrl error: image URL unavailable", { bucket });
      return null;
    }
    return data?.signedUrl ?? null;
  } catch {
    console.error("createAuthorizedSignedUrl error: image URL unavailable", { bucket });
    return null;
  }
}

function resolveLegacyAvatarUrl(avatarUrl: unknown): string | null {
  const legacyAvatar = text(avatarUrl);
  try {
    if (legacyAvatar && new URL(legacyAvatar).protocol === "https:") {
      return legacyAvatar;
    }
  } catch {
    return null;
  }
  return null;
}

// Order: authorized private upload, then external (Google) avatar, then initials.
export function resolveAvatarSources(
  signedAvatarUrl: string | null,
  externalAvatarUrl: unknown
): { avatarUrl: string | null; avatarFallbackUrl: string | null } {
  const external = resolveLegacyAvatarUrl(externalAvatarUrl);
  if (!signedAvatarUrl) return { avatarUrl: external, avatarFallbackUrl: null };
  return {
    avatarUrl: signedAvatarUrl,
    avatarFallbackUrl: external === signedAvatarUrl ? null : external,
  };
}

export function accountDisplayName(
  displayName: unknown,
  fullName: unknown
): string {
  return text(displayName) || text(fullName) || "Opero user";
}
