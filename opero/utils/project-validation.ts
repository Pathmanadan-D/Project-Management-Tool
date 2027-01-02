import {
  DEFAULT_PROJECT_COLOR,
  DEFAULT_PROJECT_ICON,
  DEFAULT_PROJECT_STATUS,
  PROJECT_COLORS,
  PROJECT_CREATE_STATUSES,
  PROJECT_GOALS_MAX_LENGTH,
  PROJECT_ICONS,
  PROJECT_NAME_MAX_LENGTH,
} from "@/constants/projects";
import type {
  CreateProjectInput,
  ProjectColor,
  ProjectCreateStatus,
  ProjectFormErrors,
  ProjectFormValues,
  ProjectIcon,
} from "@/types/project";
import { isCalendarDate, todayInColombo } from "@/utils/project-dates";
import {
  isValidProjectDescription,
  sanitizeProjectDescription,
  tiptapPlainText,
} from "@/utils/project-description";
import { isValidProjectKey, normalizeProjectKey } from "@/utils/project-key";

const WORKSPACE_UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const PROJECT_VALIDATION_MESSAGES = {
  nameRequired: "Project name is required.",
  nameTooLong: "Project name must be 100 characters or fewer.",
  descriptionInvalid: "Enter a valid project description.",
  descriptionTooLong: "Description must be 5,000 characters or fewer.",
  goalsTooLong: "Goals must be 1,000 characters or fewer.",
  startRequired: "Start date is required.",
  startInvalid: "Enter a valid start date.",
  endInvalid: "Enter a valid end date.",
  endBeforeStart: "End date cannot be before the start date.",
  statusInvalid: "Choose Planned or Active.",
  pmRequired: "Select a project manager.",
  pmInvalid: "Select a valid project manager.",
  membersInvalid: "Select valid team members.",
  colorInvalid: "Choose an approved project color.",
  iconInvalid: "Choose an approved project icon.",
  keyRequired: "Project key is required.",
  keyInvalid: "Use 2–10 uppercase letters or numbers, starting with a letter.",
  keyTaken: "This project key is already used in this workspace.",
  duplicateName:
    "A project with this name already exists. You can continue using this name or choose a different one to avoid confusion.",
} as const;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isProjectColor(value: unknown): value is ProjectColor {
  return typeof value === "string" && (PROJECT_COLORS as readonly string[]).includes(value);
}

export function isProjectIcon(value: unknown): value is ProjectIcon {
  return typeof value === "string" && (PROJECT_ICONS as readonly string[]).includes(value);
}

export function isProjectCreateStatus(value: unknown): value is ProjectCreateStatus {
  return typeof value === "string" && (PROJECT_CREATE_STATUSES as readonly string[]).includes(value);
}

export function createDefaultProjectFormValues(today: string = todayInColombo()): ProjectFormValues {
  return {
    name: "",
    description: null,
    goals: "",
    startDate: today,
    endDate: "",
    status: DEFAULT_PROJECT_STATUS,
    pmUserId: "",
    memberIds: [],
    color: DEFAULT_PROJECT_COLOR,
    icon: DEFAULT_PROJECT_ICON,
    key: "",
  };
}

export function projectFormsEqual(left: ProjectFormValues, right: ProjectFormValues): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

function uniqueIds(values: string[]): string[] {
  return [...new Set(values.map((value) => value.toLowerCase()))];
}

export function validateProjectForm(values: ProjectFormValues): ProjectFormErrors {
  const errors: ProjectFormErrors = {};
  const name = values.name.trim();

  if (!name) errors.name = PROJECT_VALIDATION_MESSAGES.nameRequired;
  else if (name.length > PROJECT_NAME_MAX_LENGTH) errors.name = PROJECT_VALIDATION_MESSAGES.nameTooLong;

  const description = sanitizeProjectDescription(values.description);
  if (values.description != null && !isValidProjectDescription(description) && description != null) {
    errors.description = PROJECT_VALIDATION_MESSAGES.descriptionInvalid;
  } else if (tiptapPlainText(description).length > 5000) {
    errors.description = PROJECT_VALIDATION_MESSAGES.descriptionTooLong;
  }

  if (values.goals.length > PROJECT_GOALS_MAX_LENGTH) {
    errors.goals = PROJECT_VALIDATION_MESSAGES.goalsTooLong;
  }

  if (!values.startDate) errors.startDate = PROJECT_VALIDATION_MESSAGES.startRequired;
  else if (!isCalendarDate(values.startDate)) errors.startDate = PROJECT_VALIDATION_MESSAGES.startInvalid;

  if (values.endDate) {
    if (!isCalendarDate(values.endDate)) errors.endDate = PROJECT_VALIDATION_MESSAGES.endInvalid;
    else if (values.startDate && values.endDate < values.startDate) {
      errors.endDate = PROJECT_VALIDATION_MESSAGES.endBeforeStart;
    }
  }

  if (!isProjectCreateStatus(values.status)) errors.status = PROJECT_VALIDATION_MESSAGES.statusInvalid;
  if (!values.pmUserId) errors.pmUserId = PROJECT_VALIDATION_MESSAGES.pmRequired;
  else if (!UUID_PATTERN.test(values.pmUserId)) errors.pmUserId = PROJECT_VALIDATION_MESSAGES.pmInvalid;

  if (values.memberIds.some((id) => !UUID_PATTERN.test(id))) {
    errors.memberIds = PROJECT_VALIDATION_MESSAGES.membersInvalid;
  }

  if (!isProjectColor(values.color)) errors.color = PROJECT_VALIDATION_MESSAGES.colorInvalid;
  if (!isProjectIcon(values.icon)) errors.icon = PROJECT_VALIDATION_MESSAGES.iconInvalid;

  const key = normalizeProjectKey(values.key);
  if (!key) errors.key = PROJECT_VALIDATION_MESSAGES.keyRequired;
  else if (!isValidProjectKey(key)) errors.key = PROJECT_VALIDATION_MESSAGES.keyInvalid;

  return errors;
}

export function hasProjectFormErrors(errors: ProjectFormErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function parseCreateProjectInput(input: unknown): CreateProjectInput | null {
  if (!input || typeof input !== "object") return null;
  const value = input as Record<string, unknown>;
  const allowed = [
    "workspaceId",
    "name",
    "description",
    "goals",
    "startDate",
    "endDate",
    "status",
    "pmUserId",
    "memberIds",
    "color",
    "icon",
    "key",
  ];
  if (Object.keys(value).some((key) => !allowed.includes(key))) return null;
  if (typeof value.workspaceId !== "string" || !WORKSPACE_UUID_PATTERN.test(value.workspaceId) || typeof value.name !== "string") return null;
  if (value.goals != null && typeof value.goals !== "string") return null;
  if (typeof value.startDate !== "string") return null;
  if (value.endDate != null && typeof value.endDate !== "string") return null;
  if (typeof value.status !== "string" || typeof value.pmUserId !== "string") return null;
  if (!Array.isArray(value.memberIds) || value.memberIds.some((id) => typeof id !== "string")) {
    return null;
  }
  if (typeof value.color !== "string" || typeof value.icon !== "string" || typeof value.key !== "string") {
    return null;
  }

  return {
    workspaceId: value.workspaceId.toLowerCase(),
    name: value.name,
    description: value.description ?? null,
    goals: typeof value.goals === "string" ? value.goals : null,
    startDate: value.startDate,
    endDate: typeof value.endDate === "string" && value.endDate ? value.endDate : null,
    status: value.status,
    pmUserId: value.pmUserId,
    memberIds: uniqueIds(value.memberIds as string[]),
    color: value.color,
    icon: value.icon,
    key: value.key,
  };
}

export function validateCreateProjectInput(input: CreateProjectInput): {
  values: ProjectFormValues;
  errors: ProjectFormErrors;
} {
  const description = sanitizeProjectDescription(input.description);
  const values: ProjectFormValues = {
    name: input.name,
    description,
    goals: input.goals ?? "",
    startDate: input.startDate,
    endDate: input.endDate ?? "",
    status: isProjectCreateStatus(input.status) ? input.status : DEFAULT_PROJECT_STATUS,
    pmUserId: input.pmUserId,
    memberIds: input.memberIds.filter((id) => id.toLowerCase() !== input.pmUserId.toLowerCase()),
    color: isProjectColor(input.color) ? input.color : DEFAULT_PROJECT_COLOR,
    icon: isProjectIcon(input.icon) ? input.icon : DEFAULT_PROJECT_ICON,
    key: normalizeProjectKey(input.key),
  };

  const errors = validateProjectForm(values);
  if (!isProjectCreateStatus(input.status)) errors.status = PROJECT_VALIDATION_MESSAGES.statusInvalid;
  if (!isProjectColor(input.color)) errors.color = PROJECT_VALIDATION_MESSAGES.colorInvalid;
  if (!isProjectIcon(input.icon)) errors.icon = PROJECT_VALIDATION_MESSAGES.iconInvalid;
  if (input.description != null && description == null && tiptapPlainText(input.description).length > 0) {
    errors.description = PROJECT_VALIDATION_MESSAGES.descriptionInvalid;
  }
  if (description != null && !isValidProjectDescription(description)) {
    errors.description = PROJECT_VALIDATION_MESSAGES.descriptionInvalid;
  }

  return { values, errors };
}
