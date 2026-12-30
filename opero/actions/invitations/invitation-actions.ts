"use server";

import { revalidatePath } from "next/cache";
import {
  acceptInvitation,
  createInvitation,
  declineInvitation,
  getMyPendingInvitationCount,
  revokeInvitation,
} from "@/services/supabase/invitations";
import type { CreatedInvitation, InvitationResult } from "@/types/invitation";

// Revalidating the root layout refreshes lists, memberships and counts together.
function refreshAfter<T>(result: InvitationResult<T>): InvitationResult<T> {
  if (result.success || result.code === "unavailable") revalidatePath("/", "layout");
  return result;
}

export async function createInvitationAction(
  workspaceId: string,
  email: string
): Promise<InvitationResult<CreatedInvitation>> {
  return refreshAfter(await createInvitation(workspaceId, email));
}

export async function revokeInvitationAction(
  invitationId: string
): Promise<InvitationResult<{ id: string }>> {
  return refreshAfter(await revokeInvitation(invitationId));
}

export async function acceptInvitationAction(
  invitationId: string
): Promise<InvitationResult<{ workspaceId: string }>> {
  return refreshAfter(await acceptInvitation(invitationId));
}

export async function declineInvitationAction(
  invitationId: string
): Promise<InvitationResult<{ id: string }>> {
  return refreshAfter(await declineInvitation(invitationId));
}

export async function getInvitationCountAction(): Promise<number | null> {
  return getMyPendingInvitationCount();
}
