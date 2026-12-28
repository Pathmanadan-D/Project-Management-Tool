export const WORKSPACE_NAME_MAX_LENGTH = 80;
export const WORKSPACE_DESCRIPTION_MAX_LENGTH = 500;
export const WORKSPACE_LOGO_MAX_BYTES = 2 * 1024 * 1024;
export const WORKSPACE_LOGO_TYPES: readonly string[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export interface WorkspaceFormErrors {
  name?: string;
  description?: string;
  logo?: string;
}

export const WORKSPACE_VALIDATION_MESSAGES = {
  nameRequired: "Workspace name is required.",
  nameTooLong: "Workspace name must be 80 characters or fewer.",
  nameInvalid: "Enter a valid workspace name.",
  descriptionTooLong: "Description must be 500 characters or fewer.",
  descriptionInvalid: "Enter a valid workspace description.",
  logoType: "Please select a JPEG, PNG or WebP image.",
  logoSize: "Logo must be 2 MB or smaller.",
  logoInvalid: "The selected image is invalid.",
} as const;

export function validateWorkspaceName(value: unknown): string | undefined {
  if (value === undefined || value === null) {
    return WORKSPACE_VALIDATION_MESSAGES.nameRequired;
  }
  if (typeof value !== "string") {
    return WORKSPACE_VALIDATION_MESSAGES.nameInvalid;
  }
  const name = value.trim();
  if (!name) return WORKSPACE_VALIDATION_MESSAGES.nameRequired;
  if (Array.from(name).length > WORKSPACE_NAME_MAX_LENGTH) {
    return WORKSPACE_VALIDATION_MESSAGES.nameTooLong;
  }
  if (name.includes("\0")) return WORKSPACE_VALIDATION_MESSAGES.nameInvalid;
  return undefined;
}

export function validateWorkspaceDescription(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") {
    return WORKSPACE_VALIDATION_MESSAGES.descriptionInvalid;
  }
  const description = value.trim();
  if (Array.from(description).length > WORKSPACE_DESCRIPTION_MAX_LENGTH) {
    return WORKSPACE_VALIDATION_MESSAGES.descriptionTooLong;
  }
  if (description.includes("\0")) {
    return WORKSPACE_VALIDATION_MESSAGES.descriptionInvalid;
  }
  return undefined;
}

export function validateWorkspaceLogoFile(value: unknown): string | undefined {
  if (!(value instanceof File)) {
    return WORKSPACE_VALIDATION_MESSAGES.logoInvalid;
  }
  if (value.size === 0) return WORKSPACE_VALIDATION_MESSAGES.logoInvalid;
  if (value.size > WORKSPACE_LOGO_MAX_BYTES) {
    return WORKSPACE_VALIDATION_MESSAGES.logoSize;
  }
  if (value.type && !WORKSPACE_LOGO_TYPES.includes(value.type)) {
    return WORKSPACE_VALIDATION_MESSAGES.logoType;
  }
  return undefined;
}
