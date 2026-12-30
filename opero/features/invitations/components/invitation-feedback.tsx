"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import type { InvitationFailure, InvitationResult } from "@/types/invitation";

export interface InvitationNotice {
  tone: "success" | "warning" | "error";
  message: string;
}

interface InvitationNoticeProps {
  notice: InvitationNotice | null;
}

export function InvitationNoticeMessage({ notice }: InvitationNoticeProps) {
  if (!notice) return null;
  return (
    <p
      role={notice.tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-lg border border-border bg-card px-3 py-2 text-sm",
        notice.tone === "error" && "text-destructive",
        notice.tone === "warning" && "border-amber-500/50 text-amber-800 dark:text-amber-300",
        notice.tone === "success" && "text-foreground"
      )}
    >
      {notice.message}
    </p>
  );
}

// One mutation at a time per list. Successful mutations revalidate on the server.
export function useInvitationMutation() {
  const [pending, setPending] = useState<string | null>(null);
  const [notice, setNotice] = useState<InvitationNotice | null>(null);
  const lock = useRef(false);

  async function run<T>(
    key: string,
    action: () => Promise<InvitationResult<T>>,
    onSuccess: (result: T) => boolean | void,
    onFailure?: (result: InvitationFailure) => boolean
  ): Promise<void> {
    if (lock.current) return;
    lock.current = true;
    setPending(key);
    setNotice(null);
    let keepLocked = false;
    try {
      const result = await action();
      if (result.success) {
        keepLocked = onSuccess(result.data) === true;
      } else if (!onFailure?.(result)) {
        setNotice({ tone: "error", message: result.error });
      }
    } catch {
      setNotice({ tone: "error", message: "Something went wrong. Please try again." });
    } finally {
      if (!keepLocked) {
        lock.current = false;
        setPending(null);
      }
    }
  }

  return { pending, notice, setNotice, run };
}

interface InvitationLoadErrorProps {
  message: string;
}

export function InvitationLoadError({ message }: InvitationLoadErrorProps) {
  const router = useRouter();
  const [retrying, startRetry] = useTransition();
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
      <p className="text-sm text-muted-foreground">{message}</p>
      <Button type="button" variant="outline" disabled={retrying} onClick={() => startRetry(() => router.refresh())}>
        {retrying ? "Retrying..." : "Retry"}
      </Button>
    </div>
  );
}

interface ConfirmInvitationActionProps {
  label: string;
  pendingLabel: string;
  title: string;
  description: string;
  ariaLabel: string;
  disabled: boolean;
  pending: boolean;
  onConfirm: () => Promise<void>;
}

export function ConfirmInvitationAction({
  label,
  pendingLabel,
  title,
  description,
  ariaLabel,
  disabled,
  pending,
  onConfirm,
}: ConfirmInvitationActionProps) {
  const [open, setOpen] = useState(false);
  return (
    <AlertDialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="outline" disabled={disabled} aria-label={ariaLabel}>
          {label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel asChild>
            <Button type="button" variant="outline" disabled={pending}>Cancel</Button>
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={pending}
            onClick={() => void onConfirm().finally(() => setOpen(false))}
          >
            {pending ? pendingLabel : label}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
