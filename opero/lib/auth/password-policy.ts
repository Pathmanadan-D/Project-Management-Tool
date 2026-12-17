/**
 * Shared Opero password policy used by Reset Password client validation
 * and the updatePassword Server Action.
 *
 * Criteria match PasswordStrengthBar "strong":
 * at least 8 characters, one uppercase letter, one number, one special character.
 */

export function hasRequiredPasswordComplexity(password: string): boolean {
  return (
    /[A-Z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  );
}

/**
 * Returns a field-level validation message, or null when the password is valid.
 * Does not trim or modify the password.
 */
export function getNewPasswordValidationError(
  password: unknown
): string | null {
  if (typeof password !== "string" || password.length === 0) {
    return "New password is required.";
  }

  if (password.length < 8) {
    return "Password must contain at least 8 characters.";
  }

  if (!hasRequiredPasswordComplexity(password)) {
    return "Password must include an uppercase letter, a number, and a special character.";
  }

  return null;
}

export function meetsOperoPasswordPolicy(password: unknown): boolean {
  return getNewPasswordValidationError(password) === null;
}
