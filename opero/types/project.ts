import type {
  PROJECT_COLORS,
  PROJECT_CREATE_STATUSES,
  PROJECT_ICONS,
} from "@/constants/projects";
import type { WorkspaceRole } from "@/constants/workspace-navigation";

export type ProjectColor = (typeof PROJECT_COLORS)[number];
export type ProjectIcon = (typeof PROJECT_ICONS)[number];
export type ProjectCreateStatus = (typeof PROJECT_CREATE_STATUSES)[number];

export interface ProjectDescriptionMark {
  type: "bold" | "link";
  attrs?: {
    href?: string;
    target?: string | null;
    rel?: string | null;
    class?: string | null;
  };
}

export interface ProjectDescriptionText {
  type: "text";
  text: string;
  marks?: ProjectDescriptionMark[];
}

export interface ProjectDescriptionParagraph {
  type: "paragraph";
  content?: ProjectDescriptionText[];
}

export interface ProjectDescriptionHeading {
  type: "heading";
  attrs: { level: 1 | 2 | 3 };
  content?: ProjectDescriptionText[];
}

export interface ProjectDescriptionListItem {
  type: "listItem";
  content: Array<ProjectDescriptionParagraph | ProjectDescriptionBulletList | ProjectDescriptionOrderedList>;
}

export interface ProjectDescriptionBulletList {
  type: "bulletList";
  content: ProjectDescriptionListItem[];
}

export interface ProjectDescriptionOrderedList {
  type: "orderedList";
  attrs?: { start?: number; type?: string | null };
  content: ProjectDescriptionListItem[];
}

export type ProjectDescriptionBlock =
  | ProjectDescriptionParagraph
  | ProjectDescriptionHeading
  | ProjectDescriptionBulletList
  | ProjectDescriptionOrderedList;

export interface ProjectDescriptionDoc {
  type: "doc";
  content: ProjectDescriptionBlock[];
}

export interface ProjectFormMember {
  userId: string;
  name: string;
  avatarUrl: string | null;
  avatarFallbackUrl: string | null;
  role: WorkspaceRole;
}

export interface ProjectFormValues {
  name: string;
  description: ProjectDescriptionDoc | null;
  goals: string;
  startDate: string;
  endDate: string;
  status: ProjectCreateStatus;
  pmUserId: string;
  memberIds: string[];
  color: ProjectColor;
  icon: ProjectIcon;
  key: string;
}

export interface ProjectFormErrors {
  name?: string;
  description?: string;
  goals?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  pmUserId?: string;
  memberIds?: string;
  color?: string;
  icon?: string;
  key?: string;
}

export interface CreateProjectInput {
  workspaceId: string;
  name: string;
  description: unknown;
  goals: string | null;
  startDate: string;
  endDate: string | null;
  status: string;
  pmUserId: string;
  memberIds: string[];
  color: string;
  icon: string;
  key: string;
}

export type CreateProjectErrorCode =
  | "validation"
  | "unauthenticated"
  | "forbidden"
  | "access_lost"
  | "conflict"
  | "failed"
  | "uncertain";

export type CreateProjectResult =
  | {
      success: true;
      data: { projectId: string; workspaceId: string; key: string; name: string };
    }
  | {
      success: false;
      code: CreateProjectErrorCode;
      error: string;
      fieldErrors?: ProjectFormErrors;
    };
