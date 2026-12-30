"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ImageIcon, LoaderCircle } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { createWorkspaceAction } from "@/actions/workspace/create-workspace";
import { uploadWorkspaceLogoAction } from "@/actions/workspace/upload-workspace-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { JoinWorkspaceOption } from "@/features/workspace/components/join-workspace-option";
import {
  validateWorkspaceDescription,
  validateWorkspaceLogoFile,
  validateWorkspaceName,
  WORKSPACE_LOGO_TYPES,
  WORKSPACE_VALIDATION_MESSAGES,
  type WorkspaceFormErrors,
} from "@/utils/workspace-validation";

type LogoStatus = "none" | "uploading" | "saved" | "failed" | "skipped";
type CreationStatus = "idle" | "submitting" | "succeeded" | "failed" | "uncertain";

const UNCERTAIN_CREATION_MESSAGE =
  "We couldn't confirm whether your workspace was created. Open your dashboard to check your existing workspaces before creating another one.";

interface FieldErrorProps {
  id: string;
  message: string | undefined;
}

function FieldError({ id, message }: FieldErrorProps) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-xs text-destructive">
      {message}
    </p>
  );
}

export function CreateWorkspaceForm() {
  const [errors, setErrors] = useState<WorkspaceFormErrors>({});
  const [createdWorkspaceId, setCreatedWorkspaceId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [status, setStatus] = useState<CreationStatus>("idle");
  const submissionLock = useRef<boolean>(false);
  const uploadLock = useRef<boolean>(false);
  const createdWorkspaceRef = useRef<string | null>(null);
  const [logoStatus, setLogoStatus] = useState<LogoStatus>("none");
  const [logoError, setLogoError] = useState<string | null>(null);
  const [uploadedLogoUrl, setUploadedLogoUrl] = useState<string | null>(null);
  const [navigationFailed, setNavigationFailed] = useState<boolean>(false);
  const router = useRouter();
  const [name, setName] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [logo, setLogo] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const previewRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (previewRef.current) {
        URL.revokeObjectURL(previewRef.current);
        previewRef.current = null;
      }
      if (navigationTimer.current) {
        clearTimeout(navigationTimer.current);
        navigationTimer.current = null;
      }
    };
  }, []);

  function focusFirstError(nextErrors: WorkspaceFormErrors): void {
    const first = (["name", "description", "logo"] as const).find(
      (field) => nextErrors[field]
    );
    if (first) {
      // Wait until the form fields are enabled again after a server response.
      requestAnimationFrame(() => {
        document.getElementById(`workspace-${first}`)?.focus();
      });
    }
  }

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
    if (
      file &&
      file.size > 0 &&
      WORKSPACE_LOGO_TYPES.includes(file.type) &&
      !validateWorkspaceLogoFile(file)
    ) {
      const url = URL.createObjectURL(file);
      previewRef.current = url;
      setPreviewUrl(url);
    } else {
      setPreviewUrl(null);
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0];
    if (file) {
      selectLogo(file);
    }
    event.target.value = "";
  }

  function removeLogo(): void {
    selectLogo(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    fileInputRef.current?.focus();
  }

  function openCreatedWorkspace(): void {
    const workspaceId = createdWorkspaceRef.current;
    if (!workspaceId || uploadLock.current) return;

    try {
      router.replace(`/w/${workspaceId}/dashboard`);
      if (navigationTimer.current) clearTimeout(navigationTimer.current);
      navigationTimer.current = setTimeout(() => setNavigationFailed(true), 10000);
    } catch {
      setNavigationFailed(true);
    }
  }

  async function uploadLogo(): Promise<void> {
    const workspaceId = createdWorkspaceRef.current;
    if (!workspaceId || !logo || uploadLock.current) return;

    uploadLock.current = true;
    setLogoStatus("uploading");
    setLogoError(null);

    try {
      const formData = new FormData();
      formData.set("workspaceId", workspaceId);
      formData.set("logo", logo);
      const result = await uploadWorkspaceLogoAction(formData);

      if (result.success && result.data.workspaceId === workspaceId) {
        setUploadedLogoUrl(result.data.signedUrl);
        setLogoStatus("saved");
        uploadLock.current = false;
        openCreatedWorkspace();
        return;
      }

      setLogoError(
        result.success
          ? "The logo upload could not be confirmed. Please try again."
          : result.error
      );
      setLogoStatus("failed");
    } catch {
      setLogoError("The logo upload could not be confirmed. Please try again.");
      setLogoStatus("failed");
    } finally {
      uploadLock.current = false;
    }
  }

  function continueWithoutLogo(): void {
    if (!createdWorkspaceRef.current || uploadLock.current) return;
    setLogoError(null);
    setLogoStatus("skipped");
    openCreatedWorkspace();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (submissionLock.current || createdWorkspaceId) return;

    setFormError(null);
    const nextErrors: WorkspaceFormErrors = {
      name: validateWorkspaceName(name),
      description: validateWorkspaceDescription(description),
      logo: logo
        ? validateWorkspaceLogoFile(logo) ??
          (logo.type && !previewUrl ? WORKSPACE_VALIDATION_MESSAGES.logoInvalid : undefined)
        : undefined,
    };
    setErrors(nextErrors);
    if (nextErrors.name || nextErrors.description || nextErrors.logo) {
      focusFirstError(nextErrors);
      return;
    }

    const formData = new FormData();
    formData.set("name", name.trim());
    formData.set("description", description.trim());
    if (logo) formData.set("logo", logo);

    submissionLock.current = true;
    setStatus("submitting");
    try {
      const result = await createWorkspaceAction(formData);
      if (result.success) {
        createdWorkspaceRef.current = result.data.workspaceId;
        setCreatedWorkspaceId(result.data.workspaceId);
        setStatus("succeeded");
        if (logo) {
          await uploadLogo();
        } else {
          openCreatedWorkspace();
        }
        return;
      }

      setFormError(result.error);
      if (result.code === "uncertain") {
        setStatus("uncertain");
        return;
      }

      submissionLock.current = false;
      setStatus("failed");
      if (result.fieldErrors) {
        setErrors(result.fieldErrors);
        focusFirstError(result.fieldErrors);
      }
    } catch {
      if (!createdWorkspaceRef.current) {
        setFormError(UNCERTAIN_CREATION_MESSAGE);
        setStatus("uncertain");
      }
    }
  }

  if (createdWorkspaceId) {
    return (
      <div className="flex flex-col gap-4" aria-busy={logoStatus === "uploading"}>
        <div role="status" className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">Workspace created</h2>
          <p className="text-sm text-muted-foreground">
            {logoStatus === "failed"
              ? "Your workspace was created successfully, but we couldn't upload your logo."
              : "Your workspace was created successfully."}
          </p>
          {logoStatus === "uploading" ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              Uploading logo...
            </p>
          ) : null}
          {logoStatus === "saved" ? (
            <p className="text-sm text-muted-foreground">Your workspace logo was saved.</p>
          ) : null}
        </div>
        {logoStatus === "saved" && uploadedLogoUrl ? (
          <Image
            src={uploadedLogoUrl}
            alt="Workspace logo"
            width={80}
            height={80}
            unoptimized
            className="size-20 rounded-lg object-cover"
          />
        ) : null}
        {logoError ? (
          <p role="alert" className="text-sm text-destructive">
            {logoError}
          </p>
        ) : null}
        {logoStatus !== "failed" && logoStatus !== "uploading" ? (
          <div className="flex flex-col gap-2 text-sm">
            <p
              role={navigationFailed ? "alert" : "status"}
              className={navigationFailed ? "text-destructive" : "text-muted-foreground"}
            >
              {navigationFailed
                ? "Your workspace was created, but the dashboard could not be opened."
                : "Opening your workspace dashboard..."}
            </p>
            <div className="flex flex-wrap gap-4">
              <Link
                href={`/w/${createdWorkspaceId}/dashboard`}
                replace
                className="font-medium text-primary underline"
              >
                Open workspace dashboard
              </Link>
              <Link href="/dashboard" className="font-medium text-primary underline">
                Go to dashboard
              </Link>
            </div>
          </div>
        ) : null}
        {logoStatus === "failed" || logoStatus === "uploading" ? (
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              size="lg"
              className="flex-1"
              disabled={logoStatus === "uploading"}
              onClick={() => void uploadLogo()}
            >
              {logoStatus === "uploading" ? "Uploading logo..." : "Retry"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="flex-1"
              disabled={logoStatus === "uploading"}
              onClick={continueWithoutLogo}
            >
              Continue without logo
            </Button>
          </div>
        ) : null}
      </div>
    );
  }

  const locked = status === "submitting" || status === "uncertain";

  return (
    <form
      className="flex min-w-0 flex-col gap-5"
      noValidate
      onSubmit={handleSubmit}
      aria-busy={status === "submitting"}
    >
      <fieldset disabled={locked} className="flex min-w-0 flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="workspace-name">Workspace Name</Label>
        <Input
          id="workspace-name"
          name="name"
          value={name}
          onChange={(event) => {
            const value = event.target.value;
            setName(value);
            setErrors((current) =>
              current.name ? { ...current, name: validateWorkspaceName(value) } : current
            );
          }}
          placeholder="Design Team"
          required
          autoComplete="organization"
          aria-invalid={Boolean(errors.name)}
          aria-describedby={
            errors.name ? "workspace-name-help workspace-name-error" : "workspace-name-help"
          }
          className="h-10"
        />
        <FieldError id="workspace-name-error" message={errors.name} />
        <p id="workspace-name-help" className="text-xs text-muted-foreground">
          Required. Maximum 80 characters.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="workspace-description">
          Workspace Description <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <textarea
          id="workspace-description"
          name="description"
          value={description}
          onChange={(event) => {
            const value = event.target.value;
            setDescription(value);
            setErrors((current) =>
              current.description
                ? { ...current, description: validateWorkspaceDescription(value) }
                : current
            );
          }}
          placeholder="What will your team work on?"
          rows={4}
          aria-invalid={Boolean(errors.description)}
          aria-describedby={
            errors.description
              ? "workspace-description-help workspace-description-error"
              : "workspace-description-help"
          }
          className="min-h-24 w-full min-w-0 resize-y rounded-lg border border-input bg-transparent px-2.5 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30"
        />
        <FieldError id="workspace-description-error" message={errors.description} />
        <p id="workspace-description-help" className="text-xs text-muted-foreground">
          {Array.from(description.trim()).length}/500 characters
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="workspace-logo">
          Workspace Logo <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <div className="flex min-w-0 flex-col gap-4 rounded-lg border border-dashed border-border p-4 sm:flex-row sm:items-center">
          <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-muted-foreground">
            {previewUrl ? (
              <Image
                src={previewUrl}
                alt="Selected workspace logo preview"
                width={64}
                height={64}
                unoptimized
                className="size-16 object-cover"
                onError={() => {
                  setPreviewUrl(null);
                  setErrors((current) => ({
                    ...current,
                    logo: WORKSPACE_VALIDATION_MESSAGES.logoInvalid,
                  }));
                }}
              />
            ) : (
              <ImageIcon className="size-6" aria-hidden="true" />
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Input
              ref={fileInputRef}
              id="workspace-logo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              aria-invalid={Boolean(errors.logo)}
              aria-describedby={
                errors.logo ? "workspace-logo-help workspace-logo-error" : "workspace-logo-help"
              }
              className="h-auto min-h-10 py-1.5"
            />
            <p id="workspace-logo-help" className="text-xs text-muted-foreground">
              JPEG, PNG or WebP. Maximum 2 MB.
            </p>
            <FieldError id="workspace-logo-error" message={errors.logo} />
            {logo ? (
              <div className="flex min-w-0 items-center justify-between gap-2">
                <span className="truncate text-xs text-foreground" title={logo.name}>
                  {logo.name}
                </span>
                <Button type="button" variant="ghost" size="sm" onClick={removeLogo}>
                  Remove logo
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      </fieldset>

      {formError ? (
        <div role="alert" className="flex flex-col gap-2 text-sm text-destructive">
          <p>{formError}</p>
          {status === "uncertain" ? (
            <Link href="/dashboard" className="font-medium text-primary underline">
              Check existing workspaces
            </Link>
          ) : null}
        </div>
      ) : null}

      <Button type="submit" size="lg" className="h-10 w-full" disabled={locked}>
        {status === "submitting" ? (
          <>
            <LoaderCircle className="animate-spin" aria-hidden="true" />
            Creating...
          </>
        ) : (
          "Create Workspace"
        )}
      </Button>

      <JoinWorkspaceOption />
    </form>
  );
}
