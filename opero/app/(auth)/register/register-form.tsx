"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import Link from "next/link";
import { Check, Mail, X } from "lucide-react";
import { resendSignupEmailAction } from "@/actions/auth/resend-signup-email";
import { signUpAction } from "@/actions/auth/sign-up";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/features/auth/components/password-input";
import {
  getPasswordStrength,
  PasswordStrengthBar,
} from "@/features/auth/components/password-strength-bar";
import { getSafeAuthErrorLog } from "@/lib/auth/safe-auth-error-log";
import { authPathWithContinuation, INVITATIONS_PATH } from "@/constants/invitations";
import { startGoogleSignIn } from "@/features/auth/start-google-sign-in";

interface RegisterFormValues {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  hasAcceptedTerms: boolean;
}

interface RegisterFormErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  terms?: string;
}

const GOOGLE_SIGN_IN_ERROR = "Google sign-in failed. Please try again.";
const GOOGLE_AUTH_ERROR_STORAGE_KEY = "opero-google-auth-error";

function subscribeToGoogleAuthError(): () => void {
  return () => {};
}

function getGoogleAuthErrorSnapshot(): boolean {
  return (
    new URLSearchParams(window.location.search).get("error") === "google" ||
    window.sessionStorage.getItem(GOOGLE_AUTH_ERROR_STORAGE_KEY) === "1"
  );
}

function getGoogleAuthErrorServerSnapshot(): boolean {
  return false;
}

function isValidEmailFormat(email: string): boolean {
  const atIndex = email.indexOf("@");
  if (atIndex <= 0) {
    return false;
  }

  const domain = email.slice(atIndex + 1);
  const domainParts = domain.split(".");

  return domainParts.length >= 2 && domainParts.every((part) => part.length > 0);
}

function getRegisterFormErrors(values: RegisterFormValues): RegisterFormErrors {
  const errors: RegisterFormErrors = {};
  const trimmedFullName = values.fullName.trim();
  const trimmedEmail = values.email.trim();

  if (!trimmedFullName) {
    errors.fullName = "Full name is required";
  }

  if (!trimmedEmail) {
    errors.email = "Email address is required";
  } else if (!isValidEmailFormat(trimmedEmail)) {
    errors.email = "Enter a valid email address";
  }

  if (!values.password) {
    errors.password = "Password is required";
  } else if (getPasswordStrength(values.password) === "weak") {
    errors.password = "Password must be medium strength or stronger";
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Please confirm your password";
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Passwords don't match";
  }

  if (!values.hasAcceptedTerms) {
    errors.terms = "You must agree to the Terms of Service";
  }

  return errors;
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

interface CheckInboxStateProps {
  email: string;
  onUseDifferentEmail: () => void;
}

const RESEND_COOLDOWN_SECONDS = 60;

function CheckInboxState({ email, onUseDifferentEmail }: CheckInboxStateProps) {
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(0);
  const [isResending, setIsResending] = useState<boolean>(false);
  const [resendFeedback, setResendFeedback] = useState<
    { type: "success" | "error"; message: string } | null
  >(null);
  const isResendInProgressRef = useRef<boolean>(false);
  const isResendDisabled = isResending || cooldownSeconds > 0;

  useEffect(() => {
    if (cooldownSeconds <= 0) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setCooldownSeconds((currentSeconds) => currentSeconds - 1);
    }, 1000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [cooldownSeconds]);

  async function handleResendEmail(): Promise<void> {
    if (isResendInProgressRef.current || cooldownSeconds > 0) {
      return;
    }

    isResendInProgressRef.current = true;
    setIsResending(true);
    setCooldownSeconds(RESEND_COOLDOWN_SECONDS);
    setResendFeedback(null);

    try {
      const result = await resendSignupEmailAction({ email });

      if (result.success) {
        setResendFeedback({ type: "success", message: "Email sent!" });
        return;
      }

      setResendFeedback({ type: "error", message: result.error });
    } finally {
      isResendInProgressRef.current = false;
      setIsResending(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-primary/10">
        <Mail className="size-6 text-primary" aria-hidden="true" />
      </div>

      <div className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Check your inbox!
        </h1>
        <p className="text-sm text-muted-foreground">
          We sent a verification link to:
        </p>
        <p className="text-sm font-bold text-foreground">{email}</p>
        <p className="text-sm text-muted-foreground">
          Click the link in the email to continue setting up your account.
        </p>
        <p className="text-xs text-muted-foreground">Link expires in 1 hour.</p>
        <p className="text-xs text-muted-foreground">
          Open the verification link in the same browser you used to register.
        </p>
      </div>

      <div className="flex w-full flex-col gap-1.5">
        <Button
          type="button"
          size="lg"
          disabled={isResendDisabled}
          onClick={handleResendEmail}
          className="w-full bg-primary text-primary-foreground hover:bg-primary-hover disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"
        >
          {cooldownSeconds > 0
            ? `Resend available in ${cooldownSeconds}s`
            : "Resend Email"}
        </Button>
        {resendFeedback ? (
          <p
            className={`text-xs font-medium ${
              resendFeedback.type === "success"
                ? "text-green-600 dark:text-green-400"
                : "text-destructive"
            }`}
            role="status"
          >
            {resendFeedback.message}
          </p>
        ) : null}
      </div>

      <button
        type="button"
        onClick={onUseDifferentEmail}
        className="text-sm font-medium text-primary hover:text-primary-hover hover:underline"
      >
        ← Use a different email
      </button>
    </div>
  );
}

interface RegisterFormProps {
  continueToInvitations?: boolean;
}

export function RegisterForm({ continueToInvitations = false }: RegisterFormProps) {
  const [fullName, setFullName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [passwordFieldsKey, setPasswordFieldsKey] = useState<number>(0);
  const [hasAcceptedTerms, setHasAcceptedTerms] = useState<boolean>(false);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState<boolean>(false);
  const [fieldErrors, setFieldErrors] = useState<RegisterFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isGoogleAuthInProgress, setIsGoogleAuthInProgress] =
    useState<boolean>(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState<string>("");
  const [googleErrorToast, setGoogleErrorToast] = useState<string | null>(null);
  const [googleCallbackErrorDismissed, setGoogleCallbackErrorDismissed] =
    useState<boolean>(false);
  const [googleCallbackErrorLatched, setGoogleCallbackErrorLatched] =
    useState<boolean>(false);
  const isSubmittingRef = useRef<boolean>(false);
  const isGoogleAuthInProgressRef = useRef<boolean>(false);
  const hasGoogleCallbackError = useSyncExternalStore(
    subscribeToGoogleAuthError,
    getGoogleAuthErrorSnapshot,
    getGoogleAuthErrorServerSnapshot
  );
  const hasStartedConfirmPassword = confirmPassword.length > 0;
  const doPasswordsMatch = password === confirmPassword;

  if (hasGoogleCallbackError && !googleCallbackErrorLatched) {
    setGoogleCallbackErrorLatched(true);
  }

  const visibleGoogleErrorToast =
    googleErrorToast ??
    (!googleCallbackErrorDismissed && googleCallbackErrorLatched
      ? GOOGLE_SIGN_IN_ERROR
      : null);

  useEffect(() => {
    if (!googleCallbackErrorLatched) {
      return;
    }

    window.sessionStorage.setItem(GOOGLE_AUTH_ERROR_STORAGE_KEY, "1");

    const timeoutId = window.setTimeout(() => {
      window.sessionStorage.removeItem(GOOGLE_AUTH_ERROR_STORAGE_KEY);
      window.history.replaceState(null, "", authPathWithContinuation("/register", continueToInvitations));
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [googleCallbackErrorLatched, continueToInvitations]);

  useEffect(() => {
    if (!visibleGoogleErrorToast) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setGoogleErrorToast(null);
      setGoogleCallbackErrorDismissed(true);
    }, 4000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [visibleGoogleErrorToast]);

  function getCurrentValues(): RegisterFormValues {
    return {
      fullName,
      email,
      password,
      confirmPassword,
      hasAcceptedTerms,
    };
  }

  function updateFieldErrors(nextValues: RegisterFormValues): void {
    if (!hasAttemptedSubmit) {
      return;
    }

    setFieldErrors(getRegisterFormErrors(nextValues));
  }

  function handleUseDifferentEmail(): void {
    setFullName("");
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setPasswordFieldsKey((currentKey) => currentKey + 1);
    setHasAcceptedTerms(false);
    setHasAttemptedSubmit(false);
    setFieldErrors({});
    setIsSubmitting(false);
    setServerError(null);
    setSubmittedEmail("");
    isSubmittingRef.current = false;
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ): Promise<void> {
    event.preventDefault();

    if (isSubmittingRef.current) {
      return;
    }

    setServerError(null);

    setHasAttemptedSubmit(true);
    const nextFieldErrors = getRegisterFormErrors(getCurrentValues());
    setFieldErrors(nextFieldErrors);

    if (Object.keys(nextFieldErrors).length > 0) {
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      const result = await signUpAction({
        full_name: fullName,
        email,
        password,
        ...(continueToInvitations ? { returnDestination: INVITATIONS_PATH } : {}),
      });

      if (!result.success) {
        setServerError(result.error);
        return;
      }

      setSubmittedEmail(email.trim());
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  async function handleGoogleSignUp(): Promise<void> {
    if (isGoogleAuthInProgressRef.current) {
      return;
    }

    isGoogleAuthInProgressRef.current = true;
    setIsGoogleAuthInProgress(true);

    try {
      const { error } = await startGoogleSignIn(
        `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
        continueToInvitations
      );

      if (error) {
        console.error("handleGoogleSignUp error:", getSafeAuthErrorLog(error));
        setGoogleErrorToast("Google sign-in failed. Please try again.");
        isGoogleAuthInProgressRef.current = false;
        setIsGoogleAuthInProgress(false);
      }
    } catch (error) {
      console.error("handleGoogleSignUp error:", getSafeAuthErrorLog(error));
      setGoogleErrorToast("Google sign-in failed. Please try again.");
      isGoogleAuthInProgressRef.current = false;
      setIsGoogleAuthInProgress(false);
    }
  }

  if (submittedEmail) {
    return (
      <CheckInboxState
        email={submittedEmail}
        onUseDifferentEmail={handleUseDifferentEmail}
      />
    );
  }

  return (
    <>
    {visibleGoogleErrorToast ? (
      <div
        role="status"
        className="fixed top-20 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-border bg-card px-4 py-3 text-sm font-medium text-destructive shadow-sm"
      >
        {visibleGoogleErrorToast}
      </div>
    ) : null}
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={handleSubmit}
    >
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Create your account
        </h1>
        <p className="text-sm text-muted-foreground">
          {continueToInvitations
            ? "Use the email address that received your invitation."
            : "Get started with Opero today."}
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="full-name">Full Name</Label>
        <Input
          id="full-name"
          name="fullName"
          type="text"
          placeholder="Jane Smith"
          autoComplete="name"
          value={fullName}
          onChange={(event) => {
            const nextFullName = event.target.value;
            setFullName(nextFullName);
            updateFieldErrors({
              ...getCurrentValues(),
              fullName: nextFullName,
            });
          }}
          aria-invalid={Boolean(fieldErrors.fullName)}
          aria-describedby={
            fieldErrors.fullName ? "full-name-error" : undefined
          }
          className="h-10"
        />
        <FieldErrorMessage id="full-name-error" message={fieldErrors.fullName} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Email Address</Label>
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          value={email}
          onChange={(event) => {
            const nextEmail = event.target.value;
            setEmail(nextEmail);
            updateFieldErrors({
              ...getCurrentValues(),
              email: nextEmail,
            });
          }}
          aria-invalid={Boolean(fieldErrors.email)}
          aria-describedby={fieldErrors.email ? "email-error" : undefined}
          className="h-10"
        />
        <FieldErrorMessage id="email-error" message={fieldErrors.email} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">Password</Label>
        <PasswordInput
          key={`password-${passwordFieldsKey}`}
          id="password"
          name="password"
          value={password}
          onChange={(nextPassword) => {
            setPassword(nextPassword);
            updateFieldErrors({
              ...getCurrentValues(),
              password: nextPassword,
            });
          }}
          placeholder="Enter your password"
          autoComplete="new-password"
          aria-invalid={Boolean(fieldErrors.password)}
          aria-describedby={
            fieldErrors.password ? "password-error" : undefined
          }
        />
        <PasswordStrengthBar password={password} />
        <FieldErrorMessage id="password-error" message={fieldErrors.password} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="confirm-password">Confirm Password</Label>
        <PasswordInput
          key={`confirm-password-${passwordFieldsKey}`}
          id="confirm-password"
          name="confirmPassword"
          value={confirmPassword}
          onChange={(nextConfirmPassword) => {
            setConfirmPassword(nextConfirmPassword);
            updateFieldErrors({
              ...getCurrentValues(),
              confirmPassword: nextConfirmPassword,
            });
          }}
          placeholder="Confirm your password"
          autoComplete="new-password"
          showPasswordLabel="Show confirm password"
          hidePasswordLabel="Hide confirm password"
          aria-invalid={Boolean(fieldErrors.confirmPassword)}
          aria-describedby={
            fieldErrors.confirmPassword ? "confirm-password-error" : undefined
          }
        />
        {hasStartedConfirmPassword ? (
          <p
            className={`flex items-center gap-1.5 text-xs font-medium ${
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
        ) : null}
        <FieldErrorMessage
          id="confirm-password-error"
          message={fieldErrors.confirmPassword}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-start gap-2 text-sm text-muted-foreground">
          <Checkbox
            id="accept-terms"
            name="acceptTerms"
            checked={hasAcceptedTerms}
            onCheckedChange={(checked) => {
              const nextHasAcceptedTerms = checked === true;
              setHasAcceptedTerms(nextHasAcceptedTerms);
              updateFieldErrors({
                ...getCurrentValues(),
                hasAcceptedTerms: nextHasAcceptedTerms,
              });
            }}
            className="mt-0.5"
            aria-labelledby="accept-terms-label"
            aria-invalid={Boolean(fieldErrors.terms)}
            aria-describedby={fieldErrors.terms ? "terms-error" : undefined}
          />
          <Label
            id="accept-terms-label"
            htmlFor="accept-terms"
            className="font-normal text-muted-foreground"
          >
            I agree to the{" "}
            <Link
              href="/terms-of-service"
              className="font-medium text-primary hover:text-primary-hover hover:underline"
            >
              Terms of Service
            </Link>
          </Label>
        </div>
        <FieldErrorMessage id="terms-error" message={fieldErrors.terms} />
      </div>

      <div className="mt-1 flex flex-col gap-1.5">
        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          className="w-full bg-primary text-primary-foreground hover:bg-primary-hover disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"
        >
          {isSubmitting ? "Creating account..." : "Create Account"}
        </Button>
        {serverError ? (
          <p className="text-xs font-medium text-destructive" role="alert">
            {serverError}
          </p>
        ) : null}
      </div>

      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-border" />
        <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          OR
        </span>
        <div className="h-px flex-1 bg-border" />
      </div>

      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full"
        disabled={isGoogleAuthInProgress}
        onClick={() => {
          void handleGoogleSignUp();
        }}
      >
        <GoogleIcon />
        Continue with Google
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href={authPathWithContinuation("/login", continueToInvitations)}
          className="font-medium text-primary hover:text-primary-hover hover:underline"
        >
          Sign In
        </Link>
      </p>
    </form>
    </>
  );
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.82-.07-1.64-.23-2.43H12v4.6h6.46a5.52 5.52 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.55-5.17 3.55-8.8Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.97-1.07 7.96-2.93l-3.88-3c-1.08.72-2.47 1.13-4.08 1.13-3.13 0-5.78-2.11-6.73-4.96H1.27v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.24A7.2 7.2 0 0 1 4.89 12c0-.78.14-1.53.38-2.24V6.67H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.33l4-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.35.6 4.6 1.79l3.44-3.44C17.96 1.19 15.24 0 12 0 7.31 0 3.2 2.69 1.27 6.67l4 3.09C6.22 6.86 8.87 4.75 12 4.75Z"
      />
    </svg>
  );
}
