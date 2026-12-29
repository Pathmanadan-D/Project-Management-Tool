export const DISPLAY_NAME_MAX_LENGTH = 80;
export const PROFILE_AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const PROFILE_AVATAR_TYPES: readonly string[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export const PROFILE_VALIDATION_MESSAGES = {
  displayNameRequired: "Display name is required.",
  displayNameTooLong: "Display name must be 80 characters or fewer.",
  displayNameInvalid: "Enter a valid display name.",
  avatarType: "Please select a JPEG, PNG or WebP image.",
  avatarSize: "Avatar must be 2 MB or smaller.",
  avatarInvalid: "The selected image is invalid.",
  themeInvalid: "Select light or dark mode.",
} as const;

export function validateDisplayName(value: unknown): string | undefined {
  if (value === undefined || value === null) {
    return PROFILE_VALIDATION_MESSAGES.displayNameRequired;
  }
  if (typeof value !== "string") {
    return PROFILE_VALIDATION_MESSAGES.displayNameInvalid;
  }
  const name = value.trim();
  if (!name) return PROFILE_VALIDATION_MESSAGES.displayNameRequired;
  if (Array.from(name).length > DISPLAY_NAME_MAX_LENGTH) {
    return PROFILE_VALIDATION_MESSAGES.displayNameTooLong;
  }
  if (name.includes("\0")) return PROFILE_VALIDATION_MESSAGES.displayNameInvalid;
  return undefined;
}

export function validateProfileAvatarFile(value: unknown): string | undefined {
  if (!(value instanceof File)) {
    return PROFILE_VALIDATION_MESSAGES.avatarInvalid;
  }
  if (value.size === 0) return PROFILE_VALIDATION_MESSAGES.avatarInvalid;
  if (value.size > PROFILE_AVATAR_MAX_BYTES) {
    return PROFILE_VALIDATION_MESSAGES.avatarSize;
  }
  if (value.type && !PROFILE_AVATAR_TYPES.includes(value.type)) {
    return PROFILE_VALIDATION_MESSAGES.avatarType;
  }
  return undefined;
}

export function isAccountTheme(value: unknown): value is "light" | "dark" {
  return value === "light" || value === "dark";
}
