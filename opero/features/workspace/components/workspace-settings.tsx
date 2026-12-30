"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, LoaderCircle, Users } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import { updateWorkspaceSettingsAction } from "@/actions/workspace/update-workspace-settings";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { WORKSPACE_NAVIGATION } from "@/constants/workspace-navigation";
import { ShellImage } from "@/features/app-shell/components/shell-image";
import type { WorkspaceSettingsData } from "@/services/supabase/workspace-settings";
import {
  validateWorkspaceDescription,
  validateWorkspaceLogoFile,
  validateWorkspaceName,
  WORKSPACE_LOGO_TYPES,
  type WorkspaceFormErrors,
} from "@/utils/workspace-validation";

type SettingsSection = "general" | "members" | "invitations";

interface WorkspaceSettingsProps {
  settings: WorkspaceSettingsData;
  section: SettingsSection;
  invitations?: ReactNode;
  members?: ReactNode;
}

export function WorkspaceSettings({ settings, section, invitations, members }: WorkspaceSettingsProps) {
  const router = useRouter();
  const canEdit = settings.role === "admin";
  const [name, setName] = useState(settings.name);
  const [description, setDescription] = useState(settings.description ?? "");
  const [logo, setLogo] = useState<File | null>(null);
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl);
  const [errors, setErrors] = useState<WorkspaceFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const previewRef = useRef<string | null>(null);
  const saveLock = useRef(false);

  useEffect(() => {
    return () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  const sections: { id: SettingsSection; label: string }[] = [
    { id: "general", label: "General" },
    { id: "members", label: "Members" },
    ...(canEdit && WORKSPACE_NAVIGATION.invite.enabled ? [{ id: "invitations" as const, label: "Invitations" }] : []),
  ];

  function selectLogo(file: File | null): void {
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current);
      previewRef.current = null;
    }
    setLogo(file);
    setErrors((current) => ({
      ...current,
      logo: file ? validateWorkspaceLogoFile(file) : undefined,
    }));
    if (file && !validateWorkspaceLogoFile(file) && WORKSPACE_LOGO_TYPES.includes(file.type)) {
      const url = URL.createObjectURL(file);
      previewRef.current = url;
      setPreviewUrl(url);
    } else {
      setPreviewUrl(null);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!canEdit || saveLock.current) return;

    const nextErrors: WorkspaceFormErrors = {
      name: validateWorkspaceName(name),
      description: validateWorkspaceDescription(description),
      logo: logo ? validateWorkspaceLogoFile(logo) : undefined,
    };
    setErrors(nextErrors);
    setFormError(null);
    setStatus(null);
    if (nextErrors.name || nextErrors.description || nextErrors.logo) return;

    saveLock.current = true;
    setSaving(true);
    try {
      const formData = new FormData();
      formData.set("workspaceId", settings.workspaceId);
      formData.set("name", name);
      formData.set("description", description);
      if (logo) formData.set("logo", logo);

      const result = await updateWorkspaceSettingsAction(formData);
      if (!result.success) {
        setFormError(result.error);
        if (result.fieldErrors) setErrors(result.fieldErrors);
        // A rejection may mean the viewer's role or membership changed.
        if (result.savedText || result.code === "forbidden") router.refresh();
        return;
      }

      setName(result.data.name);
      setDescription(result.data.description ?? "");
      if (result.data.signedUrl) setLogoUrl(result.data.signedUrl);
      setLogo(null);
      setPreviewUrl(null);
      setStatus(
        result.data.logoUpdated
          ? "Workspace settings and logo saved."
          : "Workspace settings saved."
      );
      router.refresh();
    } catch {
      setFormError("Workspace settings could not be saved. Please try again.");
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Workspace Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review workspace information and manage available settings.
        </p>
      </div>

      <nav aria-label="Workspace settings sections" className="flex flex-wrap gap-2">
        {sections.map((item) => (
          <Button key={item.id} asChild variant={section === item.id ? "default" : "outline"}>
            <Link href={item.id === "general" ? `/w/${settings.workspaceId}/settings` : `/w/${settings.workspaceId}/settings?section=${item.id}`}>
              {item.label}
            </Link>
          </Button>
        ))}
      </nav>

      {section === "members" && WORKSPACE_NAVIGATION.members.enabled ? members : null}

      {section === "members" && !WORKSPACE_NAVIGATION.members.enabled ? (
        <EmptyState
          icon={Users}
          title="Members management is coming soon"
          description="Workspace member lists and role management will appear here in a later development priority."
        />
      ) : null}

      {section === "invitations" && canEdit ? invitations : null}

      {section === "general" ? (
        <Card>
          <CardHeader>
            <CardTitle>General</CardTitle>
            <CardDescription>
              {canEdit
                ? "Update the workspace name, description and logo."
                : "Workspace information is view-only for members."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {canEdit ? (
              <form className="flex flex-col gap-5" noValidate onSubmit={(event) => void handleSubmit(event)}>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  {previewUrl || logoUrl ? (
                    <Image
                      src={previewUrl ?? logoUrl ?? ""}
                      alt={`${settings.name} logo`}
                      width={72}
                      height={72}
                      unoptimized
                      className="size-16 rounded-lg object-cover"
                    />
                  ) : (
                    <span className="flex size-16 items-center justify-center rounded-lg bg-muted">
                      <Building2 className="size-6 text-muted-foreground" aria-hidden="true" />
                    </span>
                  )}
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="workspace-logo">Workspace Logo</Label>
                    <Input
                      id="workspace-logo"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={saving}
                      onChange={(event: ChangeEvent<HTMLInputElement>) =>
                        selectLogo(event.target.files?.[0] ?? null)
                      }
                    />
                    {errors.logo ? <p className="text-xs text-destructive" role="alert">{errors.logo}</p> : null}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="workspace-settings-name">Workspace Name</Label>
                  <Input
                    id="workspace-settings-name"
                    value={name}
                    disabled={saving}
                    onChange={(event) => setName(event.target.value)}
                    aria-invalid={Boolean(errors.name)}
                    className="h-10"
                  />
                  {errors.name ? <p className="text-xs text-destructive" role="alert">{errors.name}</p> : null}
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="workspace-settings-description">Description</Label>
                  <textarea
                    id="workspace-settings-description"
                    value={description}
                    disabled={saving}
                    onChange={(event) => setDescription(event.target.value)}
                    aria-invalid={Boolean(errors.description)}
                    className="min-h-24 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  />
                  {errors.description ? (
                    <p className="text-xs text-destructive" role="alert">{errors.description}</p>
                  ) : null}
                </div>

                {formError ? <p className="text-sm text-destructive" role="alert">{formError}</p> : null}
                {status ? <p className="text-sm text-muted-foreground" role="status">{status}</p> : null}
                {saving ? (
                  <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                    Saving workspace settings...
                  </p>
                ) : null}

                <Button type="submit" disabled={saving} className="w-fit">
                  {saving ? "Saving..." : "Save Changes"}
                </Button>
              </form>
            ) : (
              <div className="flex flex-col gap-5">
                <div className="flex items-center gap-4">
                  {logoUrl ? (
                    <Image
                      src={logoUrl}
                      alt={`${settings.name} logo`}
                      width={72}
                      height={72}
                      unoptimized
                      className="size-16 rounded-lg object-cover"
                    />
                  ) : (
                    <ShellImage src={null} name={settings.name} className="size-16 rounded-lg" />
                  )}
                  <div>
                    <p className="text-xs text-muted-foreground">Workspace Name</p>
                    <p className="font-medium">{settings.name}</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Description</p>
                  <p className="mt-1 text-sm">{settings.description || "No description provided."}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
