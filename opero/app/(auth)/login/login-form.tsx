"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signInAction } from "@/actions/auth/sign-in";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/features/auth/components/password-input";
import { authPathWithContinuation, INVITATIONS_PATH } from "@/constants/invitations";
import { startGoogleSignIn } from "@/features/auth/start-google-sign-in";

interface LoginFormValues {
  email: string;
  password: string;
}

interface LoginFormErrors {
  email?: string;
  password?: string;
}

const GENERIC_CLIENT_SIGN_IN_ERROR =
  "Something went wrong. Please try again.";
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

function getLoginFormErrors(values: LoginFormValues): LoginFormErrors {
  const errors: LoginFormErrors = {};
  const trimmedEmail = values.email.trim();

  if (!trimmedEmail) {
    errors.email = "Email address is required";
  } else if (!isValidEmailFormat(trimmedEmail)) {
    errors.email = "Enter a valid email address";
  }

  if (!values.password) {
    errors.password = "Password is required";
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

interface LoginFormProps {
  returnDestination: string;
}

export function LoginForm({ returnDestination }: LoginFormProps) {
  const router = useRouter();
  const continueToInvitations = returnDestination === INVITATIONS_PATH;
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [rememberMe, setRememberMe] = useState<boolean>(false);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState<boolean>(false);
  const [fieldErrors, setFieldErrors] = useState<LoginFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isGoogleAuthInProgress, setIsGoogleAuthInProgress] =
    useState<boolean>(false);
  const [serverError, setServerError] = useState<string | null>(null);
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
      window.history.replaceState(null, "", authPathWithContinuation("/login", continueToInvitations));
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

  function updateFieldErrors(nextValues: LoginFormValues): void {
    if (!hasAttemptedSubmit) {
      return;
    }

    setFieldErrors(getLoginFormErrors(nextValues));
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ): Promise<void> {
    event.preventDefault();

    if (isSubmittingRef.current || isGoogleAuthInProgressRef.current) {
      return;
    }

    setServerError(null);
    setHasAttemptedSubmit(true);

    const nextFieldErrors = getLoginFormErrors({ email, password });
    setFieldErrors(nextFieldErrors);

    if (Object.keys(nextFieldErrors).length > 0) {
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      const result = await signInAction({
        email,
        password,
        rememberMe,
        returnDestination,
      });

      if (!result.success) {
        setServerError(result.error);
        return;
      }

      router.push(result.redirectTo);
      router.refresh();
    } catch {
      console.error("handleSubmit login error: unexpected client failure");
      setServerError(GENERIC_CLIENT_SIGN_IN_ERROR);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  async function handleGoogleSignIn(): Promise<void> {
    if (isGoogleAuthInProgressRef.current || isSubmittingRef.current) {
      return;
    }

    isGoogleAuthInProgressRef.current = true;
    setIsGoogleAuthInProgress(true);
    setServerError(null);

    try {
      const { error } = await startGoogleSignIn(
        `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback?from=login`,
        continueToInvitations
      );

      if (error) {
        console.error("handleGoogleSignIn error");
        setGoogleErrorToast(GOOGLE_SIGN_IN_ERROR);
        isGoogleAuthInProgressRef.current = false;
        setIsGoogleAuthInProgress(false);
      }
    } catch {
      console.error("handleGoogleSignIn error: unexpected client failure");
      setGoogleErrorToast(GOOGLE_SIGN_IN_ERROR);
      isGoogleAuthInProgressRef.current = false;
      setIsGoogleAuthInProgress(false);
    }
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
      <form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
        <div className="flex flex-col gap-2 text-center">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Welcome back!
          </h1>
          <p className="text-sm text-muted-foreground">
            {continueToInvitations
              ? "Sign in with the email address that received your invitation."
              : "Sign in to your Opero account."}
          </p>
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
              updateFieldErrors({ email: nextEmail, password });
            }}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "email-error" : undefined}
            className="h-10"
          />
          <FieldErrorMessage id="email-error" message={fieldErrors.email} />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="password">Password</Label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-primary hover:text-primary-hover hover:underline"
            >
              Forgot Password?
            </Link>
          </div>
          <PasswordInput
            id="password"
            name="password"
            value={password}
            onChange={(nextPassword) => {
              setPassword(nextPassword);
              updateFieldErrors({ email, password: nextPassword });
            }}
            placeholder="Enter your password"
            autoComplete="current-password"
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={
              fieldErrors.password ? "password-error" : undefined
            }
          />
          <FieldErrorMessage
            id="password-error"
            message={fieldErrors.password}
          />
        </div>

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Checkbox
            id="remember-me"
            name="rememberMe"
            checked={rememberMe}
            onCheckedChange={(checked) => {
              setRememberMe(checked === true);
            }}
            aria-labelledby="remember-me-label"
          />
          <Label
            id="remember-me-label"
            htmlFor="remember-me"
            className="font-normal text-muted-foreground"
          >
            Remember me
          </Label>
        </div>

        <div className="mt-1 flex flex-col gap-1.5">
          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting || isGoogleAuthInProgress}
            className="w-full bg-primary text-primary-foreground hover:bg-primary-hover disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"
          >
            {isSubmitting ? "Signing in..." : "Sign In"}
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
          disabled={isGoogleAuthInProgress || isSubmitting}
          onClick={() => {
            void handleGoogleSignIn();
          }}
        >
          <GoogleIcon />
          {isGoogleAuthInProgress
            ? "Connecting to Google..."
            : "Sign in with Google"}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link
            href={authPathWithContinuation("/register", continueToInvitations)}
            className="font-medium text-primary hover:text-primary-hover hover:underline"
          >
            Sign Up
          </Link>
        </p>

        <p className="text-center text-xs text-muted-foreground">
          <Link
            href="/privacy-policy"
            className="hover:text-foreground hover:underline"
          >
            Privacy Policy
          </Link>
          <span aria-hidden="true"> · </span>
          <Link
            href="/terms-of-service"
            className="hover:text-foreground hover:underline"
          >
            Terms of Service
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
