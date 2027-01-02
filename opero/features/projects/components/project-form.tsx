"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PROJECT_CREATE_STATUSES, PROJECT_STATUS_LABELS } from "@/constants/projects";
import { ProjectAppearanceFields } from "@/features/projects/components/project-appearance-fields";
import { ProjectDescriptionEditor } from "@/features/projects/components/project-description-editor";
import { ProjectMemberFields } from "@/features/projects/components/project-member-fields";
import { cn } from "@/lib/utils";
import type { ProjectFormErrors, ProjectFormMember, ProjectFormValues } from "@/types/project";
import { normalizeProjectKey, suggestProjectKey } from "@/utils/project-key";

interface ProjectFormProps {
  values: ProjectFormValues;
  errors: ProjectFormErrors;
  members: ProjectFormMember[];
  membersLoading: boolean;
  membersError: string | null;
  nameWarning: string | null;
  keyHint: string | null;
  disabled?: boolean;
  keyTouched: boolean;
  onChange: (values: ProjectFormValues) => void;
  onKeyTouched: () => void;
  onNameBlur: () => void;
  onKeyBlur: () => void;
}

export function ProjectForm({
  values,
  errors,
  members,
  membersLoading,
  membersError,
  nameWarning,
  keyHint,
  disabled = false,
  keyTouched,
  onChange,
  onKeyTouched,
  onNameBlur,
  onKeyBlur,
}: ProjectFormProps) {
  function update<K extends keyof ProjectFormValues>(key: K, value: ProjectFormValues[K]): void {
    const next = { ...values, [key]: value };
    if (key === "name" && !keyTouched) {
      next.key = suggestProjectKey(String(value));
    }
    if (key === "pmUserId") {
      next.memberIds = values.memberIds.filter((id) => id !== value);
    }
    onChange(next);
  }

  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="project-name">
          Project name <span className="text-destructive">*</span>
        </Label>
        <Input
          id="project-name"
          value={values.name}
          disabled={disabled}
          maxLength={100}
          placeholder="e.g. E-Commerce Platform"
          aria-invalid={!!errors.name}
          onChange={(event) => update("name", event.target.value)}
          onBlur={onNameBlur}
        />
        {errors.name ? <p className="text-xs text-destructive">{errors.name}</p> : null}
        {nameWarning ? (
          <p className="text-xs text-amber-800 dark:text-amber-300">{nameWarning}</p>
        ) : null}
      </div>

      <div className="grid gap-2">
        <Label htmlFor="project-description">Description</Label>
        <ProjectDescriptionEditor
          id="project-description"
          value={values.description}
          disabled={disabled}
          invalid={!!errors.description}
          onChange={(description) => update("description", description)}
        />
        {errors.description ? <p className="text-xs text-destructive">{errors.description}</p> : null}
      </div>

      <div className="grid gap-2">
        <Label htmlFor="project-goals">Goals</Label>
        <Textarea
          id="project-goals"
          value={values.goals}
          disabled={disabled}
          maxLength={1000}
          placeholder="What should this project achieve?"
          aria-invalid={!!errors.goals}
          onChange={(event) => update("goals", event.target.value)}
        />
        {errors.goals ? <p className="text-xs text-destructive">{errors.goals}</p> : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="project-start">
            Start date <span className="text-destructive">*</span>
          </Label>
          <Input
            id="project-start"
            type="date"
            value={values.startDate}
            disabled={disabled}
            aria-invalid={!!errors.startDate}
            onChange={(event) => update("startDate", event.target.value)}
          />
          {errors.startDate ? <p className="text-xs text-destructive">{errors.startDate}</p> : null}
        </div>
        <div className="grid gap-2">
          <Label htmlFor="project-end">End date</Label>
          <div className="flex gap-2">
            <Input
              id="project-end"
              type="date"
              value={values.endDate}
              disabled={disabled}
              aria-invalid={!!errors.endDate}
              onChange={(event) => update("endDate", event.target.value)}
            />
            {values.endDate ? (
              <button
                type="button"
                className="text-xs text-muted-foreground underline"
                disabled={disabled}
                onClick={() => update("endDate", "")}
              >
                Clear
              </button>
            ) : null}
          </div>
          {errors.endDate ? <p className="text-xs text-destructive">{errors.endDate}</p> : null}
        </div>
      </div>

      <fieldset className="grid gap-2">
        <legend className="text-sm font-medium">Status</legend>
        <div className="flex flex-wrap gap-2">
          {PROJECT_CREATE_STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              disabled={disabled}
              aria-pressed={values.status === status}
              onClick={() => update("status", status)}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-sm focus-visible:ring-3 focus-visible:ring-ring/50",
                values.status === status ? "border-primary bg-primary/10" : "border-border"
              )}
            >
              {PROJECT_STATUS_LABELS[status]}
            </button>
          ))}
        </div>
        {errors.status ? <p className="text-xs text-destructive">{errors.status}</p> : null}
      </fieldset>

      <ProjectMemberFields
        members={members}
        pmUserId={values.pmUserId}
        memberIds={values.memberIds}
        loading={membersLoading}
        error={membersError}
        disabled={disabled}
        pmError={errors.pmUserId}
        membersError={errors.memberIds}
        onPmChange={(userId) => update("pmUserId", userId)}
        onMemberIdsChange={(memberIds) => update("memberIds", memberIds)}
      />

      <ProjectAppearanceFields
        name={values.name}
        color={values.color}
        icon={values.icon}
        projectKey={values.key}
        disabled={disabled}
        colorError={errors.color}
        iconError={errors.icon}
        keyError={errors.key}
        keyHint={keyHint}
        onColorChange={(color) => update("color", color)}
        onIconChange={(icon) => update("icon", icon)}
        onKeyChange={(key) => {
          onKeyTouched();
          update("key", normalizeProjectKey(key));
        }}
        onKeyBlur={onKeyBlur}
      />
    </div>
  );
}
