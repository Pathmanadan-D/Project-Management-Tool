"use client";

import { useRef, useState } from "react";
import { Crown, Users } from "lucide-react";
import { changeMemberRoleAction, removeMemberAction } from "@/actions/workspace/member-actions";
import { EmptyState } from "@/components/shared/empty-state";
import type { WorkspaceRole } from "@/constants/workspace-navigation";
import { ShellImage } from "@/features/app-shell/components/shell-image";
import { useWorkspaceAccessLoss } from "@/features/app-shell/components/workspace-access-loss";
import { RoleBadge } from "@/features/app-shell/components/workspace-sidebar";
import {
  InvitationLoadError,
  InvitationNoticeMessage,
  type InvitationNotice,
} from "@/features/invitations/components/invitation-feedback";
import { MemberControls, type MemberOperation } from "@/features/workspace/components/member-controls";
import type { MemberDirectory, MemberResult, WorkspaceMember } from "@/types/member";
import { WORKSPACE_ROLE_LABELS } from "@/utils/member";

interface WorkspaceMembersProps {
  result: MemberResult<MemberDirectory>;
}

// Confirmed outcomes shown until the refreshed server directory arrives.
type ConfirmedChange = WorkspaceRole | "removed";

export function WorkspaceMembers({ result }: WorkspaceMembersProps) {
  const reportAccessLoss = useWorkspaceAccessLoss();
  const locks = useRef(new Set<string>());
  const [pending, setPending] = useState<Record<string, MemberOperation>>({});
  const [notice, setNotice] = useState<InvitationNotice | null>(null);
  const [confirmed, setConfirmed] = useState<{ source: typeof result; changes: Record<string, ConfirmedChange> }>({
    source: result,
    changes: {},
  });
  const changes = confirmed.source === result ? confirmed.changes : {};

  async function run<T>(
    member: WorkspaceMember,
    operation: MemberOperation,
    action: () => Promise<MemberResult<T>>,
    onSuccess: (data: T) => { change: ConfirmedChange; message: string }
  ): Promise<void> {
    const id = member.userId;
    if (locks.current.has(id)) return;
    locks.current.add(id);
    setPending((current) => ({ ...current, [id]: operation }));
    setNotice(null);
    try {
      const outcome = await action();
      if (outcome.success) {
        const { change, message } = onSuccess(outcome.data);
        setConfirmed((current) => ({
          source: result,
          changes: { ...(current.source === result ? current.changes : {}), [id]: change },
        }));
        setNotice({ tone: "success", message });
      } else if (outcome.code === "access_lost" && reportAccessLoss) {
        reportAccessLoss();
      } else {
        setNotice({ tone: "error", message: outcome.error });
      }
    } catch {
      setNotice({ tone: "error", message: "Something went wrong. Please try again." });
    } finally {
      locks.current.delete(id);
      setPending((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
    }
  }

  if (!result.success) {
    return result.code === "integrity" ? (
      <EmptyState icon={Users} title="Members unavailable" description={result.error} />
    ) : (
      <InvitationLoadError message={result.error} />
    );
  }

  const { workspaceId, viewerRole } = result.data;
  const isAdmin = viewerRole === "admin";
  const members = result.data.members.flatMap((member) => {
    const change = changes[member.userId];
    if (change === "removed") return [];
    return [change ? { ...member, role: change } : member];
  });

  return (
    <section className="flex flex-col gap-3" aria-labelledby="workspace-members-heading">
      <div>
        <h2 id="workspace-members-heading" className="text-base font-semibold">
          Members ({members.length})
        </h2>
        <p className="text-sm text-muted-foreground">
          {isAdmin ? "Manage roles and remove members from this workspace." : "People in this workspace. Only Admins can manage members."}
        </p>
      </div>
      <InvitationNoticeMessage notice={notice} />
      <ul className="divide-y divide-border rounded-xl border border-border bg-card">
        {members.map((member) => (
          <li key={member.userId} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <ShellImage src={member.avatarUrl} fallbackSrcs={[member.avatarFallbackUrl]} name={member.name} className="size-10 text-sm" />
              <div className="flex min-w-0 flex-col gap-1">
                <span className="text-sm font-medium wrap-anywhere">
                  {member.name}
                  {member.isCurrentUser ? <span className="font-normal text-muted-foreground"> (You)</span> : null}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <RoleBadge role={member.role} />
                  {member.isOwner ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-xs font-medium text-foreground">
                      <Crown className="size-3" aria-hidden="true" />
                      Owner
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
            {isAdmin && member.canManage && !member.isOwner && !member.isCurrentUser ? (
              <MemberControls
                member={member}
                pending={pending[member.userId]}
                onRoleChange={(role) =>
                  void run(member, "role", () => changeMemberRoleAction(workspaceId, member.userId, role), (saved) => ({
                    change: saved.role,
                    message: saved.changed
                      ? `${member.name} is now ${saved.role === "admin" ? "an Admin" : "a Member"}.`
                      : `${member.name} already has the ${WORKSPACE_ROLE_LABELS[saved.role]} role.`,
                  }))
                }
                onRemove={() =>
                  run(member, "remove", () => removeMemberAction(workspaceId, member.userId), () => ({
                    change: "removed",
                    message: `${member.name} was removed from this workspace.`,
                  }))
                }
              />
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
