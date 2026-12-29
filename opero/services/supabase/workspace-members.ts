import "server-only";

import type { WorkspaceRole } from "@/constants/workspace-navigation";
import { createClient } from "@/lib/supabase/server";
import {
  accountDisplayName,
  createAuthorizedSignedUrl,
  resolveAvatarSources,
} from "@/services/supabase/private-images";
import { getWorkspaceActionUser } from "@/services/supabase/workspace-creation";
import {
  findAuthorizedWorkspace,
  isValidWorkspaceId,
  type WorkspaceContext,
} from "@/services/supabase/workspaces";
import type {
  MemberDirectory,
  MemberErrorCode,
  MemberFailure,
  MemberRemoval,
  MemberResult,
  MemberRoleChange,
  WorkspaceMember,
} from "@/types/member";
import { canManageMember, isWorkspaceRole } from "@/utils/member";

const GENERIC_ERROR = "Something went wrong. Please try again.";
const LOAD_ERROR = "Members could not be loaded. Please try again.";
const INTEGRITY_ERROR = "The member list is unavailable because this workspace's membership data looks inconsistent.";

function failure(code: MemberErrorCode, error: string): MemberFailure {
  return { success: false, code, error };
}

const ACCESS_LOST = failure("access_lost", "You no longer have access to this workspace.");
const FORBIDDEN = failure("forbidden", "Only workspace Admins can manage members.");
const OWNER_PROTECTED = failure("protected", "The workspace owner's membership can't be changed.");
const SELF_PROTECTED = failure("protected", "You can't change your own membership.");

const KNOWN_ERRORS: Record<string, MemberFailure> = {
  authentication_required: failure("unauthenticated", "Your session has expired. Please sign in again."),
  workspace_admin_required: FORBIDDEN,
  invalid_workspace_role: failure("validation", "Choose either Admin or Member."),
  workspace_member_not_found: failure("unavailable", "This person is no longer a member of the workspace."),
  workspace_owner_protected: OWNER_PROTECTED,
  self_role_change_forbidden: SELF_PROTECTED,
  self_removal_forbidden: SELF_PROTECTED,
  transaction_conflict: failure("failed", "Another change was in progress. Please try again."),
};

type Row = Record<string, unknown>;
type ServerClient = Awaited<ReturnType<typeof createClient>>;

function asRow(value: unknown): Row {
  return value && typeof value === "object" ? (value as Row) : {};
}

function integrityFailure(reason: string): MemberFailure {
  console.error("getMemberDirectory critical data-integrity issue:", { reason });
  return failure("integrity", INTEGRITY_ERROR);
}

async function readOwnerId(supabase: ServerClient, workspaceId: string): Promise<MemberResult<string>> {
  const { data, error } = await supabase.from("workspaces").select("owner_id").eq("id", workspaceId).maybeSingle();
  if (error) {
    console.error("readOwnerId error:", { code: error.code ?? "unknown" });
    return failure("failed", GENERIC_ERROR);
  }
  if (!data) return ACCESS_LOST;
  if (!isValidWorkspaceId(data.owner_id)) return integrityFailure("missing_owner");
  return { success: true, data: data.owner_id.toLowerCase() };
}

// A stored name that is itself an email address is not shown to coworkers.
function memberName(value: unknown): string {
  const name = accountDisplayName(value, null);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(name) ? accountDisplayName(null, null) : name;
}

export async function getMemberDirectory(workspace: WorkspaceContext): Promise<MemberResult<MemberDirectory>> {
  try {
    const supabase = await createClient();
    const [owner, directory] = await Promise.all([
      readOwnerId(supabase, workspace.workspaceId),
      supabase.rpc("get_workspace_member_directory", { p_workspace_id: workspace.workspaceId }),
    ]);
    if (!owner.success) return owner.code === "failed" ? failure("failed", LOAD_ERROR) : owner;
    if (directory.error || !Array.isArray(directory.data)) {
      console.error("getMemberDirectory error:", { code: directory.error?.code ?? "invalid_result" });
      return failure("failed", LOAD_ERROR);
    }

    const rows = (directory.data as unknown[]).map(asRow);
    if (rows.some((row) => !isValidWorkspaceId(row.user_id) || !isWorkspaceRole(row.workspace_role))) {
      return integrityFailure("invalid_member");
    }
    const entries = rows.map((row) => ({
      row,
      userId: (row.user_id as string).toLowerCase(),
      role: row.workspace_role as WorkspaceRole,
    }));

    const viewer = entries.find((entry) => entry.userId === workspace.userId);
    if (!viewer) {
      // The RPC returns no rows when membership ended after the route check.
      const current = await findAuthorizedWorkspace(workspace.userId, workspace.workspaceId);
      if (!current) return ACCESS_LOST;
      return integrityFailure(entries.length ? "missing_viewer" : "empty_directory");
    }
    const ownerEntry = entries.find((entry) => entry.userId === owner.data);
    if (!ownerEntry) return integrityFailure("owner_not_member");
    if (ownerEntry.role !== "admin") return integrityFailure("owner_not_admin");

    const members: WorkspaceMember[] = await Promise.all(
      entries.map(async ({ row, userId, role }) => ({
        userId,
        name: memberName(row.display_name),
        ...resolveAvatarSources(
          await createAuthorizedSignedUrl(supabase, "avatars", userId, row.avatar_path),
          row.avatar_url
        ),
        role,
        isOwner: userId === owner.data,
        isCurrentUser: userId === workspace.userId,
        canManage: canManageMember(viewer, userId, owner.data),
      }))
    );
    members.sort(
      (a, b) =>
        Number(b.isOwner) - Number(a.isOwner) ||
        a.role.localeCompare(b.role) ||
        a.name.localeCompare(b.name) ||
        a.userId.localeCompare(b.userId)
    );
    return { success: true, data: { workspaceId: workspace.workspaceId, viewerRole: viewer.role, members } };
  } catch {
    return failure("failed", LOAD_ERROR);
  }
}

async function deniedFailure(userId: string, workspaceId: string): Promise<MemberFailure> {
  return (await findAuthorizedWorkspace(userId, workspaceId)) ? FORBIDDEN : ACCESS_LOST;
}

async function runMemberRpc(
  rpc: "change_workspace_member_role" | "remove_workspace_member",
  workspaceId: unknown,
  targetUserId: unknown,
  role?: unknown
): Promise<MemberResult<Row>> {
  const auth = await getWorkspaceActionUser();
  if (!auth.success) return auth;
  if (!isValidWorkspaceId(workspaceId) || !isValidWorkspaceId(targetUserId)) {
    return failure("validation", "This member could not be identified.");
  }
  if (rpc === "change_workspace_member_role" && !isWorkspaceRole(role)) return KNOWN_ERRORS.invalid_workspace_role;

  const target = targetUserId.toLowerCase();
  try {
    const workspace = await findAuthorizedWorkspace(auth.user.id, workspaceId);
    if (!workspace) return ACCESS_LOST;
    if (workspace.role !== "admin") return FORBIDDEN;

    const supabase = await createClient();
    const owner = await readOwnerId(supabase, workspace.workspaceId);
    if (!owner.success) return owner;
    if (target === owner.data) return OWNER_PROTECTED;
    if (target === workspace.userId) return SELF_PROTECTED;

    const args = { p_workspace_id: workspace.workspaceId, p_target_user_id: target };
    const { data, error } = await supabase.rpc(rpc, rpc === "change_workspace_member_role" ? { ...args, p_role: role } : args);
    if (error) {
      if (error.message === "workspace_admin_required") return await deniedFailure(workspace.userId, workspace.workspaceId);
      if (Object.hasOwn(KNOWN_ERRORS, error.message)) return KNOWN_ERRORS[error.message];
      console.error(`${rpc} error:`, { code: error.code ?? "unknown" });
      return failure("failed", GENERIC_ERROR);
    }
    const result = asRow(data);
    if (result.workspace_id !== workspace.workspaceId || result.user_id !== target) return failure("failed", GENERIC_ERROR);
    return { success: true, data: result };
  } catch {
    return failure("failed", GENERIC_ERROR);
  }
}

export async function changeMemberRole(
  workspaceId: unknown,
  targetUserId: unknown,
  role: unknown
): Promise<MemberResult<MemberRoleChange>> {
  const result = await runMemberRpc("change_workspace_member_role", workspaceId, targetUserId, role);
  if (!result.success) return result;
  const { user_id, role: savedRole, changed } = result.data;
  if (!isWorkspaceRole(savedRole) || savedRole !== role || typeof changed !== "boolean") return failure("failed", GENERIC_ERROR);
  return { success: true, data: { userId: user_id as string, role: savedRole, changed } };
}

export async function removeMember(workspaceId: unknown, targetUserId: unknown): Promise<MemberResult<MemberRemoval>> {
  const result = await runMemberRpc("remove_workspace_member", workspaceId, targetUserId);
  if (!result.success) return result;
  if (result.data.removed !== true) return failure("failed", GENERIC_ERROR);
  return { success: true, data: { userId: result.data.user_id as string } };
}
