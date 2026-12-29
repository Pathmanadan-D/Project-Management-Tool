import "server-only";

import { createClient } from "@/lib/supabase/server";
import {
  accountDisplayName,
  createAuthorizedSignedUrl,
  resolveAvatarSources,
} from "@/services/supabase/private-images";
import { isAccountTheme } from "@/utils/profile-validation";

export interface ProfileSettingsData {
  userId: string;
  email: string;
  displayName: string | null;
  fullName: string | null;
  shownName: string;
  avatarPath: string | null;
  avatarUrl: string | null;
  avatarFallbackUrl: string | null;
  theme: "light" | "dark" | null;
  authProvider: "email" | "google" | null;
}

function optionalText(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export async function getAuthenticatedAccountTheme(): Promise<{
  userId: string | null;
  theme: "light" | "dark" | null;
}> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      return { userId: null, theme: null };
    }

    const profile = await supabase
      .from("profiles")
      .select("theme")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profile.error) {
      console.error("getAuthenticatedAccountTheme error: theme unavailable");
      return { userId: data.user.id, theme: null };
    }

    return {
      userId: data.user.id,
      theme: isAccountTheme(profile.data?.theme) ? profile.data.theme : null,
    };
  } catch {
    return { userId: null, theme: null };
  }
}

export async function getOwnProfileSettings(): Promise<
  | { success: true; data: ProfileSettingsData }
  | { success: false; error: string }
> {
  const supabase = await createClient();
  const auth = await supabase.auth.getUser();
  const user = auth.data.user;

  if (auth.error || !user) {
    return { success: false, error: "Authentication could not be verified. Please try again." };
  }

  const profile = await supabase
    .from("profiles")
    .select("display_name, full_name, avatar_path, avatar_url, theme, auth_provider")
    .eq("id", user.id)
    .maybeSingle();

  if (profile.error || !profile.data) {
    console.error("getOwnProfileSettings error: profile unavailable");
    return { success: false, error: "Your profile could not be loaded. Please try again." };
  }

  const avatarPath = optionalText(profile.data.avatar_path);
  const signedAvatar = await createAuthorizedSignedUrl(
    supabase,
    "avatars",
    user.id,
    avatarPath
  );
  const provider = profile.data.auth_provider;

  return {
    success: true,
    data: {
      userId: user.id,
      email: user.email ?? "",
      displayName: optionalText(profile.data.display_name),
      fullName: optionalText(profile.data.full_name),
      shownName: accountDisplayName(profile.data.display_name, profile.data.full_name),
      avatarPath,
      ...resolveAvatarSources(signedAvatar, profile.data.avatar_url),
      theme: isAccountTheme(profile.data.theme) ? profile.data.theme : null,
      authProvider: provider === "email" || provider === "google" ? provider : null,
    },
  };
}
