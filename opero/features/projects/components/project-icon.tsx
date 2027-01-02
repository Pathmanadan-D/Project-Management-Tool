import {
  BookOpen,
  Box,
  Briefcase,
  ChartColumn,
  Code,
  Folder,
  Globe,
  Layers,
  Lightbulb,
  Palette,
  Rocket,
  Settings,
  ShoppingCart,
  Target,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";
import {
  PROJECT_COLOR_SWATCHES,
  PROJECT_ICON_LABELS,
} from "@/constants/projects";
import { cn } from "@/lib/utils";
import type { ProjectColor, ProjectIcon } from "@/types/project";

const PROJECT_ICON_MAP: Record<ProjectIcon, LucideIcon> = {
  folder: Folder,
  briefcase: Briefcase,
  rocket: Rocket,
  code: Code,
  globe: Globe,
  layers: Layers,
  target: Target,
  zap: Zap,
  palette: Palette,
  "book-open": BookOpen,
  "shopping-cart": ShoppingCart,
  settings: Settings,
  users: Users,
  "chart-bar": ChartColumn,
  lightbulb: Lightbulb,
  box: Box,
};

interface ProjectIconProps {
  icon: ProjectIcon;
  color: ProjectColor;
  className?: string;
}

export function ProjectGlyph({ icon, color, className }: ProjectIconProps) {
  const Icon = PROJECT_ICON_MAP[icon];
  return (
    <span
      className={cn(
        "inline-flex size-9 items-center justify-center rounded-lg text-white",
        PROJECT_COLOR_SWATCHES[color],
        className
      )}
      aria-hidden="true"
    >
      <Icon className="size-4" />
    </span>
  );
}

export function projectIconLabel(icon: ProjectIcon): string {
  return PROJECT_ICON_LABELS[icon];
}
