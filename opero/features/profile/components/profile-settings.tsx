"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { updateDisplayNameAction } from "@/actions/profile/update-display-name";
import { uploadAvatarAction } from "@/actions/profile/upload-avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTheme } from "@/components/theme-provider";
import { ShellImage } from "@/features/app-shell/components/shell-image";
import type { ProfileSettingsData } from "@/services/supabase/profile";
import {
  PROFILE_AVATAR_TYPES,
  validateDisplayName,
  validateProfileAvatarFile,
} from "@/utils/profile-validation";

interface ProfileSettingsProps {
  profile: ProfileSettingsData;
}

export function ProfileSettings({ profile }: ProfileSettingsProps) {
  const router = useRouter();
  const { resolvedTheme, setTheme, themeSaveError } = useTheme();
  const [displayName, setDisplayName] = useState(profile.displayName ?? profile.shownName);
  const [nameError, setNameError] = useState<string | undefined>();
  const [nameStatus, setNameStatus] = useState<string | null>(null);
  const [nameFailed, setNameFailed] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);
  const nameLock = useRef(false);

  const [uploadedAvatarUrl, setUploadedAvatarUrl] = useState<string | null>(null);
  const avatarUrl = uploadedAvatarUrl ?? profile.avatarUrl;
  // Without an earlier upload, the initial avatar URL is the external one.
  const avatarFallbackUrl = profile.avatarPath ? profile.avatarFallbackUrl : profile.avatarUrl;
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [avatarStatus, setAvatarStatus] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const previewRef = useRef<string | null>(null);
  const avatarLock = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  async function handleNameSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (nameLock.current) return;

    const error = validateDisplayName(displayName);
    setNameError(error);
    setNameStatus(null);
    setNameFailed(null);
    if (error) return;

    nameLock.current = true;
    setSavingName(true);
    try {
      const result = await updateDisplayNameAction(displayName);
      if (!result.success) {
        setNameFailed(result.error);
        if (result.fieldError) setNameError(result.fieldError);
        return;
      }
      setDisplayName(result.data.displayName);
      setNameStatus("Display name saved.");
      router.refresh();
    } catch {
      setNameFailed("Your display name could not be saved. Please try again.");
    } finally {
      nameLock.current = false;
      setSavingName(false);
    }
  }

  function selectAvatar(file: File | null): void {
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current);
      previewRef.current = null;
    }
    setAvatarError(file ? validateProfileAvatarFile(file) ?? null : null);
    if (file && !validateProfileAvatarFile(file) && PROFILE_AVATAR_TYPES.includes(file.type)) {
      const url = URL.createObjectURL(file);
      previewRef.current = url;
      setPreviewUrl(url);
    } else {
      setPreviewUrl(null);
    }
  }

  async function handleAvatarChange(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0] ?? null;
    selectAvatar(file);
    if (!file || validateProfileAvatarFile(file) || avatarLock.current) return;

    avatarLock.current = true;
    setUploadingAvatar(true);
    setAvatarStatus(null);
    setAvatarError(null);
    try {
      const formData = new FormData();
      formData.set("avatar", file);
      const result = await uploadAvatarAction(formData);
      if (!result.success) {
        setAvatarError(result.error);
        return;
      }
      if (result.data.signedUrl) setUploadedAvatarUrl(result.data.signedUrl);
      setAvatarStatus("Avatar saved.");
      setPreviewUrl(null);
      router.refresh();
    } catch {
      setAvatarError("The avatar could not be uploaded. Please try again.");
    } finally {
      avatarLock.current = false;
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My Profile</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your account information, appearance and security.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/dashboard">Back to dashboard</Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Personal Information</CardTitle>
          <CardDescription>Your display name and avatar are visible in the workspace shell.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <ShellImage
              src={previewUrl ?? avatarUrl}
              fallbackSrcs={[avatarUrl, avatarFallbackUrl]}
              name={profile.shownName}
              alt="Profile avatar"
              className="size-16 text-base"
            />
            <div className="flex flex-col gap-2">
              <Label htmlFor="profile-avatar">{profile.avatarPath || avatarUrl ? "Change Avatar" : "Upload Avatar"}</Label>
              <Input
                ref={fileInputRef}
                id="profile-avatar"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={uploadingAvatar}
                onChange={(event) => void handleAvatarChange(event)}
              />
              <p className="text-xs text-muted-foreground">JPEG, PNG or WebP. Maximum 2 MB.</p>
              {uploadingAvatar ? (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                  Uploading avatar...
                </p>
              ) : null}
              {avatarError ? <p className="text-sm text-destructive" role="alert">{avatarError}</p> : null}
              {avatarStatus ? <p className="text-sm text-muted-foreground" role="status">{avatarStatus}</p> : null}
            </div>
          </div>

          <form className="flex flex-col gap-4" noValidate onSubmit={(event) => void handleNameSubmit(event)}>
            <div className="flex flex-col gap-2">
              <Label htmlFor="profile-display-name">Display Name</Label>
              <Input
                id="profile-display-name"
                value={displayName}
                onChange={(event) => {
                  setDisplayName(event.target.value);
                  if (nameError) setNameError(validateDisplayName(event.target.value));
                }}
                aria-invalid={Boolean(nameError)}
                disabled={savingName}
                className="h-10"
              />
              {nameError ? <p className="text-xs text-destructive" role="alert">{nameError}</p> : null}
              {!profile.displayName ? (
                <p className="text-xs text-muted-foreground">
                  Your saved display name is empty. The current fallback name is shown until you save a display name.
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="profile-email">Email Address</Label>
              <Input
                id="profile-email"
                value={profile.email}
                readOnly
                aria-readonly="true"
                className="h-10 bg-muted"
              />
              <p className="text-xs text-muted-foreground">Email cannot be changed from this page.</p>
            </div>

            {nameFailed ? <p className="text-sm text-destructive" role="alert">{nameFailed}</p> : null}
            {nameStatus ? <p className="text-sm text-muted-foreground" role="status">{nameStatus}</p> : null}

            <Button type="submit" disabled={savingName} className="w-fit">
              {savingName ? "Saving..." : "Save Changes"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>Choose light or dark mode. The preference is saved to your account.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant={resolvedTheme === "light" ? "default" : "outline"}
              onClick={() => setTheme("light")}
            >
              Light
            </Button>
            <Button
              type="button"
              variant={resolvedTheme === "dark" ? "default" : "outline"}
              onClick={() => setTheme("dark")}
            >
              Dark
            </Button>
          </div>
          {themeSaveError ? <p className="text-sm text-destructive" role="alert">{themeSaveError}</p> : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Security</CardTitle>
          <CardDescription>
            Reset your password through the existing Opero recovery flow. Recovery verification remains required.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {profile.authProvider === "google" ? (
            <p className="text-sm text-muted-foreground">
              This account uses Google sign-in. Password recovery is available only if the account already supports the existing recovery flow.
            </p>
          ) : null}
          <Button asChild variant="outline" className="w-fit">
            <Link href="/forgot-password">Reset Password</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
