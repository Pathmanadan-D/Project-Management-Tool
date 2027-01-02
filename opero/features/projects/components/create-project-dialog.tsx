"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { createProjectAction } from "@/actions/projects/create-project";
import {
  checkProjectKeyAvailabilityAction,
  checkProjectNameDuplicateAction,
  loadProjectFormMembersAction,
} from "@/actions/projects/project-form-data";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ProjectForm } from "@/features/projects/components/project-form";
import type { ProjectFormErrors, ProjectFormMember, ProjectFormValues } from "@/types/project";
import { todayInColombo } from "@/utils/project-dates";
import { isValidProjectKey } from "@/utils/project-key";
import {
  PROJECT_VALIDATION_MESSAGES,
  createDefaultProjectFormValues,
  hasProjectFormErrors,
  projectFormsEqual,
  validateProjectForm,
} from "@/utils/project-validation";

interface CreateProjectDialogProps {
  workspaceId: string;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
}

export function CreateProjectDialog({
  workspaceId,
  onOpenChange,
  onCreated,
}: CreateProjectDialogProps) {
  const router = useRouter();
  const [initialValues] = useState<ProjectFormValues>(() =>
    createDefaultProjectFormValues(todayInColombo())
  );
  const [values, setValues] = useState<ProjectFormValues>(initialValues);
  const [errors, setErrors] = useState<ProjectFormErrors>({});
  const [members, setMembers] = useState<ProjectFormMember[]>([]);
  const [membersLoading, setMembersLoading] = useState(true);
  const [membersError, setMembersError] = useState<string | null>(null);
  const [nameWarning, setNameWarning] = useState<string | null>(null);
  const [keyHint, setKeyHint] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [keyTouched, setKeyTouched] = useState(false);
  const submitLock = useRef(false);

  const dirty = !projectFormsEqual(values, initialValues);

  useEffect(() => {
    let cancelled = false;
    void loadProjectFormMembersAction(workspaceId).then((result) => {
      if (cancelled) return;
      setMembersLoading(false);
      if (!result.success) {
        setMembers([]);
        setMembersError(result.error);
        return;
      }
      setMembers(result.members);
    });
    return () => {
      cancelled = true;
    };
  }, [workspaceId]);

  function requestClose(): void {
    if (submitting) return;
    if (dirty) {
      setConfirmDiscard(true);
      return;
    }
    onOpenChange(false);
  }

  async function handleNameBlur(): Promise<void> {
    const result = await checkProjectNameDuplicateAction(workspaceId, values.name);
    if (result.success && result.duplicate) {
      setNameWarning(PROJECT_VALIDATION_MESSAGES.duplicateName);
      return;
    }
    setNameWarning(null);
  }

  async function handleKeyBlur(): Promise<void> {
    if (!isValidProjectKey(values.key)) {
      setKeyHint(null);
      return;
    }
    const result = await checkProjectKeyAvailabilityAction(workspaceId, values.key);
    if (result.success && !result.available) {
      setErrors((current) => ({ ...current, key: PROJECT_VALIDATION_MESSAGES.keyTaken }));
      setKeyHint(null);
      return;
    }
    setKeyHint(result.success ? "This key is available." : null);
  }

  async function handleSubmit(): Promise<void> {
    if (submitLock.current || submitting) return;
    const nextErrors = validateProjectForm(values);
    if (membersError || membersLoading) {
      nextErrors.pmUserId = membersError ?? "Wait for workspace members to load.";
    }
    setErrors(nextErrors);
    if (hasProjectFormErrors(nextErrors)) return;

    submitLock.current = true;
    setSubmitting(true);
    setFormError(null);
    try {
      const result = await createProjectAction({
        workspaceId,
        name: values.name,
        description: values.description,
        goals: values.goals,
        startDate: values.startDate,
        endDate: values.endDate || null,
        status: values.status,
        pmUserId: values.pmUserId,
        memberIds: values.memberIds,
        color: values.color,
        icon: values.icon,
        key: values.key,
      });

      if (!result.success) {
        setFormError(result.error);
        if (result.fieldErrors) setErrors(result.fieldErrors);
        return;
      }

      onOpenChange(false);
      onCreated();
      router.refresh();
    } catch {
      setFormError(
        "Project creation could not be confirmed. Refresh the Projects page and check whether the project exists before trying again."
      );
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  }

  return (
    <>
      <Dialog
        open
        onOpenChange={(nextOpen) => {
          if (!nextOpen) requestClose();
        }}
      >
        <DialogContent
          className="flex max-h-[90vh] w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl"
          showCloseButton={!submitting}
          onPointerDownOutside={(event) => {
            if (submitting || dirty) {
              event.preventDefault();
              requestClose();
            }
          }}
          onEscapeKeyDown={(event) => {
            if (submitting || dirty) {
              event.preventDefault();
              requestClose();
            }
          }}
        >
          <DialogHeader className="border-b border-border px-4 py-3">
            <DialogTitle>Create Project</DialogTitle>
            <DialogDescription>
              Add the project details, project manager and optional team members.
            </DialogDescription>
          </DialogHeader>
          <form
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={(event) => {
              event.preventDefault();
              void handleSubmit();
            }}
          >
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
              <ProjectForm
                values={values}
                errors={errors}
                members={members}
                membersLoading={membersLoading}
                membersError={membersError}
                nameWarning={nameWarning}
                keyHint={keyHint}
                disabled={submitting}
                keyTouched={keyTouched}
                onChange={setValues}
                onKeyTouched={() => setKeyTouched(true)}
                onNameBlur={() => {
                  void handleNameBlur();
                }}
                onKeyBlur={() => {
                  void handleKeyBlur();
                }}
              />
              {formError ? <p className="mt-4 text-sm text-destructive">{formError}</p> : null}
            </div>
            <DialogFooter className="mx-0 mb-0">
              <Button type="button" variant="outline" disabled={submitting} onClick={requestClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting || membersLoading || !!membersError}>
                {submitting ? <LoaderCircle className="animate-spin" /> : null}
                {submitting ? "Creating..." : "Create Project"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmDiscard} onOpenChange={setConfirmDiscard}>
        <AlertDialogContent>
          <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>
          <AlertDialogDescription>
            Your project has not been created. Any information you entered will be lost if you leave this form.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                setConfirmDiscard(false);
                onOpenChange(false);
              }}
            >
              Discard changes
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
