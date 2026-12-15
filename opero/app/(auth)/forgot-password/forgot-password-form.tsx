"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import { resetPasswordRequest } from "@/actions/auth/reset-password-request";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const GENERIC_CLIENT_ERROR = "Something went wrong. Please try again.";

interface CheckInboxStateProps {
  email: string;
}

function CheckInboxState({ email }: CheckInboxStateProps) {
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-[#3B82F6]/10">
        <Mail className="size-6 text-[#3B82F6]" aria-hidden="true" />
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
          className="w-full bg-[#3B82F6] text-white hover:bg-[#2563EB]"
        >
          Resend Email
        </Button>
      </div>

      <Link
        href="/login"
        className="text-sm font-medium text-[#3B82F6] hover:text-[#2563EB] hover:underline"
      >
        ← Back to Login
      </Link>
    </div>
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
          className="fixed top-20 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-red-200 bg-white px-4 py-3 text-sm font-medium text-red-600 shadow-sm dark:border-red-900 dark:bg-[#1E293B] dark:text-red-400"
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
          className="w-full bg-[#3B82F6] text-white hover:bg-[#2563EB] disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"
        >
          {isSubmitting ? "Sending..." : "Send Reset Link"}
        </Button>

        <p className="text-center">
          <Link
            href="/login"
            className="text-sm font-medium text-[#3B82F6] hover:text-[#2563EB] hover:underline"
          >
            ← Back to Login
          </Link>
        </p>
      </form>
    </>
  );
}
