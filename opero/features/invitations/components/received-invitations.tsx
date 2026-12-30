"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, ShieldAlert } from "lucide-react";
import {
  acceptInvitationAction,
  declineInvitationAction,
} from "@/actions/invitations/invitation-actions";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { workspaceRoute } from "@/constants/workspace-navigation";
import { RoleBadge } from "@/features/app-shell/components/workspace-sidebar";
import {
  ConfirmInvitationAction,
  InvitationLoadError,
  InvitationNoticeMessage,
  useInvitationMutation,
} from "@/features/invitations/components/invitation-feedback";
import type { InvitationResult, ReceivedInvitation } from "@/types/invitation";
import { formatInvitationDate } from "@/utils/invitation";

interface ReceivedInvitationsProps {
  result: InvitationResult<ReceivedInvitation[]>;
  variant?: "page" | "setup";
}

export function ReceivedInvitations({ result, variant = "page" }: ReceivedInvitationsProps) {
  const router = useRouter();
  const { pending, notice, setNotice, run } = useInvitationMutation();
  const [declined, setDeclined] = useState<readonly string[]>([]);
  const setup = variant === "setup";
  const invitations = result.success ? result.data.filter((item) => !declined.includes(item.id)) : [];

  function accept(id: string): Promise<void> {
    return run(
      `accept:${id}`,
      () => acceptInvitationAction(id),
      ({ workspaceId }) => {
        router.replace(workspaceRoute(workspaceId, "dashboard"));
        return true;
      }
    );
  }

  function decline(id: string): Promise<void> {
    return run(
      `decline:${id}`,
      () => declineInvitationAction(id),
      () => {
        setDeclined((current) => [...current, id]);
        setNotice({ tone: "success", message: "Invitation declined." });
      }
    );
  }

  if (setup && !notice && (result.success ? invitations.length === 0 : result.code === "unverified")) {
    return null;
  }

  return (
    <section className={setup ? "mb-6 flex flex-col gap-3" : "flex flex-col gap-4"} aria-label="Pending invitations">
      {setup && invitations.length > 0 ? (
        <h2 className="text-lg font-semibold tracking-tight">You have workspace invitations</h2>
      ) : null}
      <InvitationNoticeMessage notice={notice} />

      {!result.success ? (
        result.code === "unverified" ? (
          <EmptyState
            icon={ShieldAlert}
            title="Email verification required"
            description={result.error}
            action={{ label: "Continue to Opero", href: "/dashboard" }}
          />
        ) : (
          <InvitationLoadError message={result.error} />
        )
      ) : invitations.length === 0 ? (
        setup ? null : (
          <EmptyState
            icon={Mail}
            title="No pending invitations."
            description="Workspace invitations sent to your email address will appear here."
            action={{ label: "Continue to Opero", href: "/dashboard" }}
          />
        )
      ) : (
        <ul className="flex flex-col gap-3">
          {invitations.map((invitation) => (
            <li key={invitation.id}>
              <Card className="border-border bg-card shadow-sm">
                <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold wrap-anywhere">{invitation.workspaceName}</h3>
                      <RoleBadge role={invitation.role} />
                    </div>
                    <p className="text-sm wrap-anywhere text-muted-foreground">
                      Invited by {invitation.inviterName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Expires <time dateTime={invitation.expiresAt}>{formatInvitationDate(invitation.expiresAt)}</time>
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <ConfirmInvitationAction
                      label="Decline"
                      pendingLabel="Declining..."
                      title="Decline this workspace invitation?"
                      description={`You won't join ${invitation.workspaceName}. An Admin would need to invite you again.`}
                      ariaLabel={`Decline invitation to ${invitation.workspaceName}`}
                      disabled={pending !== null}
                      pending={pending === `decline:${invitation.id}`}
                      onConfirm={() => decline(invitation.id)}
                    />
                    <Button
                      type="button"
                      disabled={pending !== null}
                      aria-label={pending === `accept:${invitation.id}` ? undefined : `Accept invitation to ${invitation.workspaceName}`}
                      onClick={() => void accept(invitation.id)}
                    >
                      {pending === `accept:${invitation.id}` ? "Accepting..." : "Accept"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
