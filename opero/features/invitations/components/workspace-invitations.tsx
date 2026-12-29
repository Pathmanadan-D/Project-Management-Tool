"use client";

import { useState, type FormEvent } from "react";
import { Mail } from "lucide-react";
import {
  createInvitationAction,
  revokeInvitationAction,
} from "@/actions/invitations/invitation-actions";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ConfirmInvitationAction,
  InvitationLoadError,
  InvitationNoticeMessage,
  useInvitationMutation,
  type InvitationNotice,
} from "@/features/invitations/components/invitation-feedback";
import type { InvitationEmailDelivery, InvitationResult, WorkspaceInvitation } from "@/types/invitation";
import { formatInvitationDate, validateInvitationEmail } from "@/utils/invitation";

const SIGN_IN_HINT = "The recipient can review it by signing in to Opero with the invited email address.";

const DELIVERY_NOTICES: Record<InvitationEmailDelivery, InvitationNotice> = {
  sent: { tone: "success", message: "Invitation created and email sent." },
  failed: {
    tone: "warning",
    message: `Invitation created, but the email could not be sent. The invitation is still pending. ${SIGN_IN_HINT}`,
  },
  unconfirmed: {
    tone: "warning",
    message: `Invitation created, but email delivery could not be confirmed. The invitation is still pending. ${SIGN_IN_HINT}`,
  },
};

interface WorkspaceInvitationsProps {
  workspaceId: string;
  result: InvitationResult<WorkspaceInvitation[]>;
}

export function WorkspaceInvitations({ workspaceId, result }: WorkspaceInvitationsProps) {
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>();
  const { pending, notice, setNotice, run } = useInvitationMutation();

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (pending) return;
    const error = validateInvitationEmail(email);
    setFieldError(error);
    if (error) {
      setNotice(null);
      return;
    }
    await run(
      "create",
      () => createInvitationAction(workspaceId, email),
      ({ delivery }) => {
        setEmail("");
        setNotice(DELIVERY_NOTICES[delivery]);
      },
      (failure) => {
        if (failure.code !== "validation") return false;
        setFieldError(failure.error);
        return true;
      }
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Invite Teammates</CardTitle>
          <CardDescription>
            Invited teammates join with the Member role. Invitations expire after seven days.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-2" noValidate onSubmit={(event) => void handleSubmit(event)}>
            <Label htmlFor="invitation-email">Email Address</Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="invitation-email"
                type="email"
                autoComplete="off"
                placeholder="teammate@example.com"
                value={email}
                disabled={pending === "create"}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setFieldError(undefined);
                }}
                aria-invalid={Boolean(fieldError)}
                aria-describedby={fieldError ? "invitation-email-error" : undefined}
                className="h-10"
              />
              <Button type="submit" className="h-10 px-4" disabled={pending !== null}>
                {pending === "create" ? "Sending..." : "Send Invitation"}
              </Button>
            </div>
            {fieldError ? (
              <p id="invitation-email-error" className="text-xs text-destructive" role="alert">{fieldError}</p>
            ) : null}
          </form>
        </CardContent>
      </Card>

      <InvitationNoticeMessage notice={notice} />

      <section className="flex flex-col gap-3" aria-labelledby="pending-invitations-heading">
        <h2 id="pending-invitations-heading" className="text-base font-semibold">Pending invitations</h2>
        {!result.success ? (
          <InvitationLoadError message={result.error} />
        ) : result.data.length === 0 ? (
          <EmptyState icon={Mail} title="No pending invitations." description="Invitations you send will appear here until they are answered or expire." />
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border bg-card">
            {result.data.map((invitation) => (
              <li key={invitation.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium break-all">{invitation.email}</span>
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">Pending</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Created <time dateTime={invitation.createdAt}>{formatInvitationDate(invitation.createdAt)}</time>
                    {" · "}Expires <time dateTime={invitation.expiresAt}>{formatInvitationDate(invitation.expiresAt)}</time>
                  </p>
                </div>
                <div className="shrink-0">
                  <ConfirmInvitationAction
                    label="Revoke"
                    pendingLabel="Revoking..."
                    title="Revoke this invitation?"
                    description="The recipient will no longer be able to join using it."
                    ariaLabel={`Revoke invitation for ${invitation.email}`}
                    disabled={pending !== null}
                    pending={pending === invitation.id}
                    onConfirm={() =>
                      run(invitation.id, () => revokeInvitationAction(invitation.id), () => {
                        setNotice({ tone: "success", message: "Invitation revoked." });
                      })
                    }
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
