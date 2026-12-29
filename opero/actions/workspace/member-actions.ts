"use server";

import { revalidatePath } from "next/cache";
import type { WorkspaceRole } from "@/constants/workspace-navigation";
import { changeMemberRole, removeMember } from "@/services/supabase/workspace-members";
import type { MemberRemoval, MemberResult, MemberRoleChange } from "@/types/member";

// Rejections can mean stale permissions or membership, so those refresh too.
function refreshAfter<T>(result: MemberResult<T>): MemberResult<T> {
  if (result.success || ["forbidden", "access_lost", "unavailable"].includes(result.code)) {
    revalidatePath("/", "layout");
  }
  return result;
}

export async function changeMemberRoleAction(
  workspaceId: string,
  targetUserId: string,
  role: WorkspaceRole
): Promise<MemberResult<MemberRoleChange>> {
  return refreshAfter(await changeMemberRole(workspaceId, targetUserId, role));
}

export async function removeMemberAction(
  workspaceId: string,
  targetUserId: string
): Promise<MemberResult<MemberRemoval>> {
  return refreshAfter(await removeMember(workspaceId, targetUserId));
}
