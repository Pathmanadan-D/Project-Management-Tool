import "server-only";

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { sendInvitationEmail } from "@/services/email/invitation-email";
import { accountDisplayName } from "@/services/supabase/private-images";
import { getWorkspaceActionUser } from "@/services/supabase/workspace-creation";
import {
  findAuthorizedWorkspace,
  isValidWorkspaceId,
  type WorkspaceContext,
} from "@/services/supabase/workspaces";
import type {
  CreatedInvitation,
  InvitationEmailDelivery,
  InvitationErrorCode,
  InvitationFailure,
  InvitationResult,
  ReceivedInvitation,
  WorkspaceInvitation,
} from "@/types/invitation";
import {
  INVALID_INVITATION_EMAIL,
  normalizeInvitationEmail,
  validateInvitationEmail,
} from "@/utils/invitation";

const GENERIC_ERROR = "Something went wrong. Please try again.";
const LOAD_ERROR = "Invitations could not be loaded. Please try again.";
const FORBIDDEN_ERROR = "Only workspace Admins can manage invitations.";
const UNAVAILABLE_ERROR = "This invitation is no longer available.";

function failure(code: InvitationErrorCode, error: string): InvitationFailure {
  return { success: false, code, error };
}

const KNOWN_ERRORS: Record<string, InvitationFailure> = {
  authentication_required: failure("unauthenticated", "Your session has expired. Please sign in again."),
  workspace_admin_required: failure("forbidden", FORBIDDEN_ERROR),
  verified_email_required: failure("unverified", "Verify your email address to review invitations."),
  invalid_invitation_email: failure("validation", INVALID_INVITATION_EMAIL),
  already_workspace_member: failure("validation", "This person is already a member of the workspace."),
  invitation_already_pending: failure("validation", "A pending invitation already exists for this email address."),
  invitation_unavailable: failure("unavailable", UNAVAILABLE_ERROR),
  invitation_not_pending: failure("unavailable", UNAVAILABLE_ERROR),
  invitation_expired: failure("unavailable", "This invitation has expired."),
  invalid_invitation_role: failure("unavailable", UNAVAILABLE_ERROR),
  transaction_conflict: failure("failed", "Another change was in progress. Please try again."),
};

function mapError(operation: string, error: { code?: string; message?: string }, fallback = GENERIC_ERROR): InvitationFailure {
  const known = error.message && Object.hasOwn(KNOWN_ERRORS, error.message) ? KNOWN_ERRORS[error.message] : null;
  if (known) return known;
  console.error(`${operation} error:`, { code: error.code ?? "unknown" });
  return failure("failed", fallback);
}

type Row = Record<string, unknown>;

function asRow(value: unknown): Row {
  return value && typeof value === "object" ? (value as Row) : {};
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

function isDate(value: unknown): value is string {
  return isText(value) && !Number.isNaN(Date.parse(value));
}

function toWorkspaceInvitation(value: unknown): WorkspaceInvitation | null {
  const row = asRow(value);
  if (!isValidWorkspaceId(row.id) || !isText(row.email) || !isDate(row.created_at) || !isDate(row.expires_at)) {
    return null;
  }
  return { id: row.id, email: row.email, createdAt: row.created_at, expiresAt: row.expires_at };
}

function toReceivedInvitation(value: unknown): ReceivedInvitation | null {
  const row = asRow(value);
  if (
    !isValidWorkspaceId(row.invitation_id) ||
    !isText(row.workspace_name) ||
    row.invited_role !== "member" ||
    !isDate(row.expires_at)
  ) {
    return null;
  }
  return {
    id: row.invitation_id,
    workspaceName: row.workspace_name,
    inviterName: accountDisplayName(row.inviter_name, null),
    role: "member",
    expiresAt: row.expires_at,
  };
}

function mapRows<T>(rows: unknown, map: (row: unknown) => T | null): InvitationResult<T[]> {
  if (!Array.isArray(rows)) return failure("failed", LOAD_ERROR);
  const mapped = rows.map(map);
  if (mapped.some((row) => row === null)) return failure("failed", LOAD_ERROR);
  return { success: true, data: mapped as T[] };
}

export async function getWorkspaceInvitations(
  workspace: WorkspaceContext
): Promise<InvitationResult<WorkspaceInvitation[]>> {
  // RLS also exposes an invitee's own rows, so Admin access is required here.
  if (workspace.role !== "admin") return failure("forbidden", FORBIDDEN_ERROR);
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("invitations")
      .select("id, email, created_at, expires_at")
      .eq("workspace_id", workspace.workspaceId)
      .eq("status", "pending")
      // PostgreSQL resolves the special value "now" using database time.
      .gt("expires_at", "now")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false });
    if (error) return mapError("getWorkspaceInvitations", error, LOAD_ERROR);
    return mapRows(data, toWorkspaceInvitation);
  } catch {
    return failure("failed", LOAD_ERROR);
  }
}

// React cache is scoped to a single server request.
export const getMyPendingInvitations = cache(
  async (): Promise<InvitationResult<ReceivedInvitation[]>> => {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase.rpc("get_my_pending_invitations");
      if (error) return mapError("getMyPendingInvitations", error, LOAD_ERROR);
      return mapRows(data, toReceivedInvitation);
    } catch {
      return failure("failed", LOAD_ERROR);
    }
  }
);

export async function getMyPendingInvitationCount(): Promise<number | null> {
  const result = await getMyPendingInvitations();
  return result.success ? result.data.length : null;
}

async function deliverInvitation(
  workspace: WorkspaceContext,
  invitation: WorkspaceInvitation
): Promise<InvitationEmailDelivery> {
  try {
    const supabase = await createClient();
    const profile = await supabase
      .from("profiles")
      .select("display_name, full_name")
      .eq("id", workspace.userId)
      .maybeSingle();
    if (profile.error) {
      console.error("deliverInvitation error:", { code: "inviter_unavailable" });
      return "failed";
    }
    return await sendInvitationEmail({
      toEmail: invitation.email,
      workspaceName: workspace.workspaceName,
      inviterName: accountDisplayName(profile.data?.display_name, profile.data?.full_name),
    });
  } catch {
    return "failed";
  }
}

export async function createInvitation(
  workspaceId: unknown,
  email: unknown
): Promise<InvitationResult<CreatedInvitation>> {
  const auth = await getWorkspaceActionUser();
  if (!auth.success) return auth;

  try {
    const workspace = await findAuthorizedWorkspace(auth.user.id, workspaceId);
    if (!workspace || workspace.role !== "admin") return failure("forbidden", FORBIDDEN_ERROR);

    const emailError = validateInvitationEmail(email);
    if (emailError) return failure("validation", emailError);

    const supabase = await createClient();
    const { data, error } = await supabase.rpc("create_workspace_invitation", {
      p_workspace_id: workspace.workspaceId,
      p_email: normalizeInvitationEmail(email as string),
    });
    if (error) return mapError("createInvitation", error, "The invitation could not be created. Please try again.");

    const invitation = toWorkspaceInvitation(data);
    if (!invitation) {
      return failure("failed", "We couldn't confirm the invitation. Refresh the list before trying again.");
    }

    const delivery = await deliverInvitation(workspace, invitation);
    return { success: true, data: { invitation, delivery } };
  } catch {
    return failure("failed", "We couldn't confirm the invitation. Refresh the list before trying again.");
  }
}

async function callInvitationRpc(
  rpc: "accept_invitation" | "decline_workspace_invitation" | "revoke_workspace_invitation",
  invitationId: unknown
): Promise<InvitationResult<unknown>> {
  const auth = await getWorkspaceActionUser();
  if (!auth.success) return auth;
  if (!isValidWorkspaceId(invitationId)) return failure("unavailable", UNAVAILABLE_ERROR);

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc(rpc, { p_invitation_id: invitationId.toLowerCase() });
    if (error) {
      if (rpc === "accept_invitation" && error.message === "already_workspace_member") {
        return failure("failed", "You are already a member of this workspace.");
      }
      return mapError(rpc, error);
    }
    return { success: true, data };
  } catch {
    return failure("failed", GENERIC_ERROR);
  }
}

export async function acceptInvitation(
  invitationId: unknown
): Promise<InvitationResult<{ workspaceId: string }>> {
  const result = await callInvitationRpc("accept_invitation", invitationId);
  if (!result.success) return result;
  if (!isValidWorkspaceId(result.data)) return failure("failed", GENERIC_ERROR);
  return { success: true, data: { workspaceId: result.data.toLowerCase() } };
}

async function closeInvitation(
  rpc: "decline_workspace_invitation" | "revoke_workspace_invitation",
  status: "declined" | "revoked",
  invitationId: unknown
): Promise<InvitationResult<{ id: string }>> {
  const result = await callInvitationRpc(rpc, invitationId);
  if (!result.success) return result;
  const row = asRow(result.data);
  if (!isValidWorkspaceId(row.id) || row.status !== status) return failure("failed", GENERIC_ERROR);
  return { success: true, data: { id: row.id } };
}

export function declineInvitation(invitationId: unknown): Promise<InvitationResult<{ id: string }>> {
  return closeInvitation("decline_workspace_invitation", "declined", invitationId);
}

export function revokeInvitation(invitationId: unknown): Promise<InvitationResult<{ id: string }>> {
  return closeInvitation("revoke_workspace_invitation", "revoked", invitationId);
}
