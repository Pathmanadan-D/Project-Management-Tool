"use client";

import {
  PROJECT_COLORS,
  PROJECT_COLOR_LABELS,
  PROJECT_COLOR_SWATCHES,
  PROJECT_ICONS,
} from "@/constants/projects";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProjectGlyph, projectIconLabel } from "@/features/projects/components/project-icon";
import { cn } from "@/lib/utils";
import type { ProjectColor, ProjectIcon } from "@/types/project";

interface ProjectAppearanceFieldsProps {
  name: string;
  color: ProjectColor;
  icon: ProjectIcon;
  projectKey: string;
  disabled?: boolean;
  colorError?: string;
  iconError?: string;
  keyError?: string;
  keyHint?: string | null;
  onColorChange: (color: ProjectColor) => void;
  onIconChange: (icon: ProjectIcon) => void;
  onKeyChange: (key: string) => void;
  onKeyBlur: () => void;
}

export function ProjectAppearanceFields({
  name,
  color,
  icon,
  projectKey,
  disabled = false,
  colorError,
  iconError,
  keyError,
  keyHint,
  onColorChange,
  onIconChange,
  onKeyChange,
  onKeyBlur,
}: ProjectAppearanceFieldsProps) {
  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
        <ProjectGlyph icon={icon} color={color} />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{name.trim() || "Untitled project"}</p>
          <p className="text-xs text-muted-foreground">{projectKey || "KEY"}</p>
        </div>
      </div>

      <div className="grid gap-2">
        <Label>Color</Label>
        <div className="flex flex-wrap gap-2">
          {PROJECT_COLORS.map((value) => (
            <button
              key={value}
              type="button"
              disabled={disabled}
              aria-label={PROJECT_COLOR_LABELS[value]}
              aria-pressed={color === value}
              onClick={() => onColorChange(value)}
              className={cn(
                "size-7 rounded-full border border-border focus-visible:ring-3 focus-visible:ring-ring/50",
                color === value && "ring-2 ring-ring ring-offset-2 ring-offset-background"
              )}
            >
              <span className={cn("block size-full rounded-full", PROJECT_COLOR_SWATCHES[value])} />
            </button>
          ))}
        </div>
        {colorError ? <p className="text-xs text-destructive">{colorError}</p> : null}
      </div>

      <div className="grid gap-2">
        <Label>Icon</Label>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {PROJECT_ICONS.map((value) => (
            <button
              key={value}
              type="button"
              disabled={disabled}
              aria-label={projectIconLabel(value)}
              aria-pressed={icon === value}
              onClick={() => onIconChange(value)}
              className={cn(
                "flex items-center justify-center rounded-lg border border-border p-1 focus-visible:ring-3 focus-visible:ring-ring/50",
                icon === value && "border-primary bg-primary/10"
              )}
            >
              <ProjectGlyph icon={value} color={color} className="size-8" />
            </button>
          ))}
        </div>
        {iconError ? <p className="text-xs text-destructive">{iconError}</p> : null}
      </div>

      <div className="grid gap-2">
        <Label htmlFor="project-key">
          Project key <span className="text-destructive">*</span>
        </Label>
        <Input
          id="project-key"
          value={projectKey}
          disabled={disabled}
          maxLength={10}
          aria-invalid={!!keyError}
          onChange={(event) => onKeyChange(event.target.value)}
          onBlur={onKeyBlur}
        />
        {keyHint ? <p className="text-xs text-muted-foreground">{keyHint}</p> : null}
        {keyError ? <p className="text-xs text-destructive">{keyError}</p> : null}
      </div>
    </div>
  );
}
