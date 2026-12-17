"use client";

import { useRef, useState, type FormEvent } from "react";
import { Check, X } from "lucide-react";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import {
  updatePassword,
  type UpdatePasswordErrorCode,
} from "@/actions/auth/update-password";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { getNewPasswordValidationError } from "@/lib/auth/password-policy";
import { PasswordInput } from "@/features/auth/components/password-input";
import { PasswordStrengthBar } from "@/features/auth/components/password-strength-bar";
import { RecoveryGate } from "@/app/(auth)/reset-password/recovery-gate";

interface ResetPasswordFormValues {
  password: string;
  confirmPassword: string;
}

interface ResetPasswordFormErrors {
  password?: string;
  confirmPassword?: string;
}

type ResetPasswordViewState = "form" | "expired" | "invalid";

const GENERIC_CLIENT_ERROR =
  "Unable to update your password right now. Please try again.";

function getResetPasswordFormErrors(
  values: ResetPasswordFormValues
): ResetPasswordFormErrors {
  const errors: ResetPasswordFormErrors = {};

  // Do not trim passwords — compare and validate exact entered values.
  const passwordError = getNewPasswordValidationError(values.password);
  if (passwordError) {
    errors.password = passwordError;
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Please confirm your new password.";
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return errors;
}

function mapServerErrorToViewState(
  code: UpdatePasswordErrorCode
): ResetPasswordViewState | "stay_on_form" {
  switch (code) {
    case "RECOVERY_EXPIRED":
      return "expired";
    case "RECOVERY_REQUIRED":
    case "RECOVERY_INVALID":
      return "invalid";
    case "VALIDATION_ERROR":
    case "PASSWORD_REJECTED":
    case "RATE_LIMITED":
    case "SESSION_ERROR":
    case "SYSTEM_ERROR":
      return "stay_on_form";
  }
}

interface FieldErrorMessageProps {
  id: string;
  message: string | undefined;
}

function FieldErrorMessage({ id, message }: FieldErrorMessageProps) {
  if (!message) {
    return null;
  }

  return (
    <p id={id} className="text-xs font-medium text-destructive" role="alert">
      {message}
    </p>
  );
}

export function ResetPasswordForm() {
  const [password, setPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState<boolean>(false);
  const [fieldErrors, setFieldErrors] = useState<ResetPasswordFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [viewState, setViewState] = useState<ResetPasswordViewState>("form");
  const isSubmittingRef = useRef<boolean>(false);
  const hasStartedConfirmPassword = confirmPassword.length > 0;
  const doPasswordsMatch = password === confirmPassword;
  const fieldsDisabled = isSubmitting;

  function getCurrentValues(): ResetPasswordFormValues {
    return {
      password,
      confirmPassword,
    };
  }

  function clearPasswordFields(): void {
    setPassword("");
    setConfirmPassword("");
    setFieldErrors({});
    setHasAttemptedSubmit(false);
  }

  function updateFieldErrors(nextValues: ResetPasswordFormValues): void {
    if (!hasAttemptedSubmit) {
      return;
    }

    setFieldErrors(getResetPasswordFormErrors(nextValues));
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ): Promise<void> {
    event.preventDefault();

    if (isSubmittingRef.current || viewState !== "form") {
      return;
    }

    setServerError(null);
    setHasAttemptedSubmit(true);

    const nextFieldErrors = getResetPasswordFormErrors(getCurrentValues());
    setFieldErrors(nextFieldErrors);

    if (Object.keys(nextFieldErrors).length > 0) {
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      const result = await updatePassword({ password });

      // Successful updates redirect to /reset-password/success from the action.
      if (!result.success) {
        const nextView = mapServerErrorToViewState(result.code);

        if (nextView !== "stay_on_form") {
          clearPasswordFields();
          setViewState(nextView);
          return;
        }

        if (result.code === "VALIDATION_ERROR") {
          setFieldErrors({
            password: result.error,
          });
          return;
        }

        setServerError(result.error);
        return;
      }

      clearPasswordFields();
    } catch (error) {
      if (isRedirectError(error)) {
        clearPasswordFields();
        throw error;
      }

      console.error(
        "handleSubmit reset password error: unexpected client failure"
      );
      setServerError(GENERIC_CLIENT_ERROR);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  if (viewState === "expired") {
    return <RecoveryGate state="expired" />;
  }

  if (viewState === "invalid") {
    return <RecoveryGate state="invalid" />;
  }

  return (
    <form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Create new password
        </h1>
        <p className="text-sm text-muted-foreground">
          Enter a strong new password to secure your account.
        </p>
      </div>

      {serverError ? (
        <p className="text-sm font-medium text-destructive" role="alert">
          {serverError}
        </p>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="new-password">New Password</Label>
        <PasswordInput
          id="new-password"
          name="password"
          value={password}
          onChange={(nextPassword) => {
            setPassword(nextPassword);
            updateFieldErrors({
              password: nextPassword,
              confirmPassword,
            });
          }}
          placeholder="Enter your new password"
          autoComplete="new-password"
          showPasswordLabel="Show new password"
          hidePasswordLabel="Hide new password"
          disabled={fieldsDisabled}
          aria-invalid={Boolean(fieldErrors.password)}
          aria-describedby={
            fieldErrors.password ? "new-password-error" : undefined
          }
        />
        <PasswordStrengthBar password={password} />
        <FieldErrorMessage
          id="new-password-error"
          message={fieldErrors.password}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="confirm-new-password">Confirm New Password</Label>
        <PasswordInput
          id="confirm-new-password"
          name="confirmPassword"
          value={confirmPassword}
          onChange={(nextConfirmPassword) => {
            setConfirmPassword(nextConfirmPassword);
            updateFieldErrors({
              password,
              confirmPassword: nextConfirmPassword,
            });
          }}
          placeholder="Confirm your new password"
          autoComplete="new-password"
          showPasswordLabel="Show confirm password"
          hidePasswordLabel="Hide confirm password"
          disabled={fieldsDisabled}
          aria-invalid={Boolean(fieldErrors.confirmPassword)}
          aria-describedby={
            fieldErrors.confirmPassword
              ? "confirm-new-password-error"
              : undefined
          }
        />
        {hasStartedConfirmPassword ? (
          <p
            className={`flex min-h-4 items-center gap-1.5 text-xs font-medium ${
              doPasswordsMatch
                ? "text-green-600 dark:text-green-400"
                : "text-destructive"
            }`}
            aria-live="polite"
          >
            {doPasswordsMatch ? (
              <Check className="size-3.5" aria-hidden="true" />
            ) : (
              <X className="size-3.5" aria-hidden="true" />
            )}
            {doPasswordsMatch ? "Passwords match" : "Passwords don't match"}
          </p>
        ) : (
          <p className="min-h-4" aria-hidden="true" />
        )}
        <FieldErrorMessage
          id="confirm-new-password-error"
          message={fieldErrors.confirmPassword}
        />
      </div>

      <Button
        type="submit"
        size="lg"
        className="w-full bg-primary text-primary-foreground hover:bg-primary-hover"
        disabled={isSubmitting}
      >
        {isSubmitting ? "Resetting..." : "Reset Password"}
      </Button>
    </form>
  );
}
