"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import { resetPasswordRequest } from "@/actions/auth/reset-password-request";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const GENERIC_CLIENT_ERROR = "Something went wrong. Please try again.";
const RESEND_COOLDOWN_SECONDS = 60;
const RESEND_SUCCESS_MESSAGE = "Email sent!";

interface CheckInboxStateProps {
  email: string;
}

interface ToastState {
  type: "success" | "error";
  message: string;
}

function CheckInboxState({ email }: CheckInboxStateProps) {
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(0);
  const [isResending, setIsResending] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastState | null>(null);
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

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setToast(null);
    }, 4000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [toast]);

  async function handleResendEmail(): Promise<void> {
    if (isResendInProgressRef.current || cooldownSeconds > 0) {
      return;
    }

    isResendInProgressRef.current = true;
    setIsResending(true);
    setCooldownSeconds(RESEND_COOLDOWN_SECONDS);
    setToast(null);

    try {
      const result = await resetPasswordRequest({ email });

      if (result.success) {
        setToast({ type: "success", message: RESEND_SUCCESS_MESSAGE });
        return;
      }

      setCooldownSeconds(0);
      setToast({ type: "error", message: result.error });
    } catch {
      console.error(
        "handleResendEmail forgot password error: unexpected client failure"
      );
      setCooldownSeconds(0);
      setToast({ type: "error", message: GENERIC_CLIENT_ERROR });
    } finally {
      isResendInProgressRef.current = false;
      setIsResending(false);
    }
  }

  return (
    <>
      {toast ? (
        <div
          role="status"
          className={`fixed top-20 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-border bg-card px-4 py-3 text-sm font-medium shadow-sm ${
            toast.type === "success"
              ? "text-green-600 dark:text-green-400"
              : "text-destructive"
          }`}
        >
          {toast.message}
        </div>
      ) : null}
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-primary/10">
          <Mail className="size-6 text-primary" aria-hidden="true" />
        </div>

        <div className="flex w-full flex-col gap-2">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Check your inbox!
          </h1>
          <p className="text-sm text-muted-foreground">
            We sent a password reset link to:
          </p>
          <p className="break-all text-sm font-bold text-foreground">{email}</p>
          <p className="text-xs text-muted-foreground">Link expires in 1 hour.</p>
        </div>

        <div className="flex w-full flex-col gap-1.5">
          <Button
            type="button"
            size="lg"
            disabled={isResendDisabled}
            onClick={() => {
              void handleResendEmail();
            }}
            className="w-full bg-primary text-primary-foreground hover:bg-primary-hover disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"
          >
            {cooldownSeconds > 0
              ? `Resend available in ${cooldownSeconds}s`
              : "Resend Email"}
          </Button>
        </div>

        <Link
          href="/login"
          className="text-sm font-medium text-primary hover:text-primary-hover hover:underline"
        >
          ← Back to Login
        </Link>
      </div>
    </>
  );
}

export function ForgotPasswordForm() {
  const [email, setEmail] = useState<string>("");
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorToast, setErrorToast] = useState<string | null>(null);
  const isSubmittingRef = useRef<boolean>(false);

  useEffect(() => {
    if (!errorToast) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setErrorToast(null);
    }, 4000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [errorToast]);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ): Promise<void> {
    event.preventDefault();

    if (isSubmittingRef.current) {
      return;
    }

    setErrorToast(null);

    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      const result = await resetPasswordRequest({ email: trimmedEmail });

      if (!result.success) {
        setErrorToast(result.error);
        return;
      }

      setSubmittedEmail(trimmedEmail);
    } catch {
      console.error("handleSubmit forgot password error: unexpected client failure");
      setErrorToast(GENERIC_CLIENT_ERROR);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  if (submittedEmail) {
    return <CheckInboxState email={submittedEmail} />;
  }

  return (
    <>
      {errorToast ? (
        <div
          role="status"
          className="fixed top-20 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-border bg-card px-4 py-3 text-sm font-medium text-destructive shadow-sm"
        >
          {errorToast}
        </div>
      ) : null}
      <form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
        <div className="flex flex-col gap-2 text-center">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Forgot password?
          </h1>
          <p className="text-sm text-muted-foreground">
            No worries! Enter your email and we&apos;ll send you a reset link.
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
              setEmail(event.target.value);
            }}
            className="h-10"
          />
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          className="w-full bg-primary text-primary-foreground hover:bg-primary-hover disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"
        >
          {isSubmitting ? "Sending..." : "Send Reset Link"}
        </Button>

        <p className="text-center">
          <Link
            href="/login"
            className="text-sm font-medium text-primary hover:text-primary-hover hover:underline"
          >
            ← Back to Login
          </Link>
        </p>
      </form>
    </>
  );
}
