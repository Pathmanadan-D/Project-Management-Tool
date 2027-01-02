"use client";

import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Label } from "@/components/ui/label";
import { RoleBadge } from "@/features/app-shell/components/workspace-sidebar";
import { ShellImage } from "@/features/app-shell/components/shell-image";
import type { ProjectFormMember } from "@/types/project";

interface ProjectMemberFieldsProps {
  members: ProjectFormMember[];
  pmUserId: string;
  memberIds: string[];
  loading: boolean;
  error: string | null;
  disabled?: boolean;
  pmError?: string;
  membersError?: string;
  onPmChange: (userId: string) => void;
  onMemberIdsChange: (userIds: string[]) => void;
}

export function ProjectMemberFields({
  members,
  pmUserId,
  memberIds,
  loading,
  error,
  disabled = false,
  pmError,
  membersError,
  onPmChange,
  onMemberIdsChange,
}: ProjectMemberFieldsProps) {
  const [pmQuery, setPmQuery] = useState("");
  const [teamQuery, setTeamQuery] = useState("");
  const selectedPm = members.find((member) => member.userId === pmUserId) ?? null;
  const selectedMembers = members.filter((member) => memberIds.includes(member.userId));
  const uniqueCount = new Set([pmUserId, ...memberIds].filter(Boolean)).size;

  const filteredPm = useMemo(
    () => members.filter((member) => member.name.toLowerCase().includes(pmQuery.toLowerCase())),
    [members, pmQuery]
  );
  const filteredTeam = useMemo(
    () =>
      members.filter(
        (member) =>
          member.userId !== pmUserId &&
          member.name.toLowerCase().includes(teamQuery.toLowerCase())
      ),
    [members, pmUserId, teamQuery]
  );

  function toggleMember(userId: string): void {
    if (userId === pmUserId) return;
    onMemberIdsChange(
      memberIds.includes(userId)
        ? memberIds.filter((id) => id !== userId)
        : [...memberIds, userId]
    );
  }

  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="project-pm">
          Project Manager <span className="text-destructive">*</span>
        </Label>
        {selectedPm ? (
          <MemberChip member={selectedPm} caption="Included as PM" />
        ) : null}
        <Command className="rounded-lg border border-input">
          <CommandInput
            id="project-pm"
            value={pmQuery}
            onValueChange={setPmQuery}
            placeholder="Search members"
            disabled={disabled || loading || !!error}
          />
          <CommandList>
            <CommandEmpty>{loading ? "Loading members..." : "No members found."}</CommandEmpty>
            {filteredPm.map((member) => (
              <CommandItem
                key={member.userId}
                value={member.name}
                disabled={disabled}
                onSelect={() => onPmChange(member.userId)}
              >
                <MemberOption member={member} />
              </CommandItem>
            ))}
          </CommandList>
        </Command>
        {error ? <p className="text-xs text-destructive">{error}</p> : null}
        {pmError ? <p className="text-xs text-destructive">{pmError}</p> : null}
      </div>

      <div className="grid gap-2">
        <Label htmlFor="project-team">Team members</Label>
        <div className="flex flex-wrap gap-2">
          {selectedPm ? <MemberChip member={selectedPm} caption="Included as PM" /> : null}
          {selectedMembers.map((member) => (
            <MemberChip
              key={member.userId}
              member={member}
              onRemove={disabled ? undefined : () => toggleMember(member.userId)}
            />
          ))}
        </div>
        <Command className="rounded-lg border border-input">
          <CommandInput
            id="project-team"
            value={teamQuery}
            onValueChange={setTeamQuery}
            placeholder="Search members"
            disabled={disabled || loading || !!error}
          />
          <CommandList>
            <CommandEmpty>{loading ? "Loading members..." : "No members found."}</CommandEmpty>
            {filteredTeam.map((member) => (
              <CommandItem
                key={member.userId}
                value={member.name}
                disabled={disabled}
                onSelect={() => toggleMember(member.userId)}
              >
                <MemberOption member={member} />
              </CommandItem>
            ))}
          </CommandList>
        </Command>
        <p className="text-xs text-muted-foreground">Project team: {uniqueCount} people</p>
        {membersError ? <p className="text-xs text-destructive">{membersError}</p> : null}
      </div>
    </div>
  );
}

function MemberOption({ member }: { member: ProjectFormMember }) {
  return (
    <>
      <ShellImage
        src={member.avatarUrl}
        fallbackSrcs={[member.avatarFallbackUrl]}
        name={member.name}
        className="size-6"
      />
      <span className="min-w-0 flex-1 truncate">{member.name}</span>
      <RoleBadge role={member.role} />
    </>
  );
}

function MemberChip({
  member,
  caption,
  onRemove,
}: {
  member: ProjectFormMember;
  caption?: string;
  onRemove?: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2 py-1 text-xs">
      <ShellImage
        src={member.avatarUrl}
        fallbackSrcs={[member.avatarFallbackUrl]}
        name={member.name}
        className="size-5"
      />
      <span>{member.name}</span>
      {caption ? <span className="text-muted-foreground">{caption}</span> : null}
      {onRemove ? (
        <Button type="button" size="icon-xs" variant="ghost" aria-label={`Remove ${member.name}`} onClick={onRemove}>
          <X />
        </Button>
      ) : null}
    </span>
  );
}
