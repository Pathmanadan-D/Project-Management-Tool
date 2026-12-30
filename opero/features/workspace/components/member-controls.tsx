"use client";

import { useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { WorkspaceRole } from "@/constants/workspace-navigation";
import type { WorkspaceMember } from "@/types/member";
import { isWorkspaceRole, WORKSPACE_ROLE_LABELS } from "@/utils/member";

export type MemberOperation = "role" | "remove";

interface MemberControlsProps {
  member: WorkspaceMember;
  pending: MemberOperation | undefined;
  onRoleChange: (role: WorkspaceRole) => void;
  onRemove: () => Promise<void>;
}

const ROLES: readonly WorkspaceRole[] = ["admin", "member"];

export function MemberControls({ member, pending, onRoleChange, onRemove }: MemberControlsProps) {
  const [confirming, setConfirming] = useState(false);
  const removing = useRef(false);
  const busy = pending !== undefined;

  async function confirmRemoval(): Promise<void> {
    if (removing.current) return;
    removing.current = true;
    try {
      await onRemove();
    } finally {
      removing.current = false;
      setConfirming(false);
    }
  }

  return (
    <div className="flex shrink-0 flex-wrap gap-2">
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <Button type="button" variant="outline" disabled={busy} aria-label={`Change role for ${member.name}, currently ${WORKSPACE_ROLE_LABELS[member.role]}`}>
            {pending === "role" ? "Updating..." : "Change Role"}
            <ChevronDown aria-hidden="true" />
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={6}
            className="z-50 min-w-36 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md"
          >
            <DropdownMenu.RadioGroup
              value={member.role}
              onValueChange={(value) => {
                if (isWorkspaceRole(value) && value !== member.role) onRoleChange(value);
              }}
            >
              {ROLES.map((role) => (
                <DropdownMenu.RadioItem
                  key={role}
                  value={role}
                  className="flex cursor-default items-center justify-between gap-3 rounded-md px-2 py-2 text-sm outline-none select-none focus:bg-muted focus:text-foreground"
                >
                  {WORKSPACE_ROLE_LABELS[role]}
                  <DropdownMenu.ItemIndicator>
                    <Check className="size-4" aria-hidden="true" />
                  </DropdownMenu.ItemIndicator>
                </DropdownMenu.RadioItem>
              ))}
            </DropdownMenu.RadioGroup>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      <AlertDialog open={confirming} onOpenChange={(next) => !busy && !removing.current && setConfirming(next)}>
        <AlertDialogTrigger asChild>
          <Button type="button" variant="outline" disabled={busy} aria-label={`Remove ${member.name}`}>
            Remove
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogTitle className="wrap-anywhere">Remove {member.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            This person will lose access to this workspace. Their Opero account and membership in other
            workspaces will not be affected.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel asChild>
              <Button type="button" variant="outline" disabled={busy}>Cancel</Button>
            </AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              disabled={busy}
              onClick={() => void confirmRemoval()}
            >
              {pending === "remove" ? "Removing..." : "Remove Member"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
