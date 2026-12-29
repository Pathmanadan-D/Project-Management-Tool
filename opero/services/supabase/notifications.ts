import "server-only";

import {
  NOTIFICATION_LOAD_ERROR,
  NOTIFICATION_PAGE_SIZE,
  NOTIFICATION_TARGET_UNAVAILABLE,
  NOTIFICATION_TYPES,
  NOTIFICATION_UPDATE_ERROR,
  RECENT_NOTIFICATION_LIMIT,
} from "@/constants/notifications";
import { createClient } from "@/lib/supabase/server";
import { createAuthorizedSignedUrl, resolveAvatarSources } from "@/services/supabase/private-images";
import { getWorkspaceActionUser } from "@/services/supabase/workspace-creation";
import { findAuthorizedWorkspace, isValidWorkspaceId, type WorkspaceContext } from "@/services/supabase/workspaces";
import type {
  NotificationActor,
  NotificationBulkRead,
  NotificationCount,
  NotificationCursor,
  NotificationErrorCode,
  NotificationFailure,
  NotificationPage,
  NotificationRead,
  NotificationResult,
  NotificationScope,
  NotificationType,
  WorkspaceNotification,
} from "@/types/notification";
import { isNotificationType, notificationDestination } from "@/utils/notification";

type ServerClient = Awaited<ReturnType<typeof createClient>>;

interface NotificationRow {
  id: string;
  actor_id: string | null;
  type: NotificationType;
  entity_type: string | null;
  entity_id: string | null;
  read_at: string | null;
  created_at: string;
}

const COLUMNS = "id, actor_id, type, entity_type, entity_id, read_at, created_at";
// The cursor is embedded in a filter expression, so only a strict timestamp is accepted.
const TIMESTAMP = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(\.\d{1,6})?(Z|[+-]\d{2}(:?\d{2})?)$/;

function failure(code: NotificationErrorCode, error: string): NotificationFailure {
  return { success: false, code, error };
}

const ACCESS_LOST = failure("access_lost", "You no longer have access to this workspace.");
const INVALID = failure("validation", "This notification request is invalid.");

function dbError(operation: string, error: { code?: string } | null): Error {
  console.error(`${operation} error:`, { code: error?.code ?? "invalid_result" });
  return new Error(operation);
}

function scopeOf(workspace: WorkspaceContext): NotificationScope {
  return { workspaceId: workspace.workspaceId, recipientId: workspace.userId };
}

async function withWorkspace<T>(
  workspaceId: unknown,
  fallback: string,
  run: (supabase: ServerClient, workspace: WorkspaceContext) => Promise<NotificationResult<T>>
): Promise<NotificationResult<T>> {
  const auth = await getWorkspaceActionUser();
  if (!auth.success) return auth;
  if (!isValidWorkspaceId(workspaceId)) return INVALID;
  try {
    const workspace = await findAuthorizedWorkspace(auth.user.id, workspaceId);
    if (!workspace) return ACCESS_LOST;
    return await run(await createClient(), workspace);
  } catch {
    return failure("failed", fallback);
  }
}

// RLS hides rows when membership ends mid-request, so empty results are rechecked.
async function stillMember(workspace: WorkspaceContext): Promise<boolean> {
  return (await findAuthorizedWorkspace(workspace.userId, workspace.workspaceId)) !== null;
}

async function countUnread(supabase: ServerClient, workspace: WorkspaceContext): Promise<number> {
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("recipient_id", workspace.userId)
    .eq("workspace_id", workspace.workspaceId)
    .in("type", NOTIFICATION_TYPES)
    .is("read_at", null);
  if (error || typeof count !== "number") throw dbError("countUnread", error);
  return count;
}

function countOrNull(supabase: ServerClient, workspace: WorkspaceContext): Promise<number | null> {
  return countUnread(supabase, workspace).catch(() => null);
}

export async function getUnreadNotificationCount(workspace: WorkspaceContext): Promise<NotificationResult<NotificationCount>> {
  try {
    const unreadCount = await countUnread(await createClient(), workspace);
    return { success: true, data: { scope: scopeOf(workspace), unreadCount } };
  } catch {
    return failure("failed", NOTIFICATION_LOAD_ERROR);
  }
}

// Only current coworkers from the safe directory are shown. Failures fall back to neutral text.
async function loadActors(supabase: ServerClient, workspace: WorkspaceContext, rows: NotificationRow[]): Promise<Map<string, NotificationActor>> {
  const actors = new Map<string, NotificationActor>();
  const wanted = new Set(rows.map((row) => row.actor_id).filter(Boolean));
  if (!wanted.size) return actors;
  try {
    const { data, error } = await supabase.rpc("get_workspace_member_directory", { p_workspace_id: workspace.workspaceId });
    if (error || !Array.isArray(data)) throw dbError("loadActors", error);
    await Promise.all(
      (data as Record<string, unknown>[])
        .filter((member) => wanted.has(member.user_id as string))
        .map(async (member) => {
          const userId = member.user_id as string;
          const name = typeof member.display_name === "string" ? member.display_name.trim() : "";
          if (!name || /[^\s@]+@[^\s@]+\.[^\s@]+/.test(name)) return;
          const signed = await createAuthorizedSignedUrl(supabase, "avatars", userId, member.avatar_path);
          actors.set(userId, { name, ...resolveAvatarSources(signed, member.avatar_url) });
        })
    );
  } catch {
    actors.clear();
  }
  return actors;
}

function isCursor(value: unknown): value is NotificationCursor {
  if (!value || typeof value !== "object") return false;
  const { createdAt, id } = value as NotificationCursor;
  return typeof createdAt === "string" && TIMESTAMP.test(createdAt) && !Number.isNaN(Date.parse(createdAt)) && isValidWorkspaceId(id);
}

export async function getNotificationPage(
  workspace: WorkspaceContext,
  limit: number = NOTIFICATION_PAGE_SIZE,
  cursor: NotificationCursor | null = null
): Promise<NotificationResult<NotificationPage>> {
  try {
    const supabase = await createClient();
    let query = supabase
      .from("notifications")
      .select(COLUMNS)
      .eq("recipient_id", workspace.userId)
      .eq("workspace_id", workspace.workspaceId)
      .in("type", NOTIFICATION_TYPES);
    if (cursor) {
      query = query.or(`created_at.lt."${cursor.createdAt}",and(created_at.eq."${cursor.createdAt}",id.lt.${cursor.id})`);
    }
    const [{ data, error }, unreadCount] = await Promise.all([
      query.order("created_at", { ascending: false }).order("id", { ascending: false }).limit(limit + 1),
      countOrNull(supabase, workspace),
    ]);
    if (error || !Array.isArray(data)) throw dbError("getNotificationPage", error);
    if (!data.length && !(await stillMember(workspace))) return ACCESS_LOST;

    const rows = (data as NotificationRow[]).slice(0, limit).filter((row) => isNotificationType(row.type));
    const actors = await loadActors(supabase, workspace, rows);
    const items: WorkspaceNotification[] = rows.map((row) => ({
      id: row.id,
      type: row.type,
      actor: (row.actor_id && actors.get(row.actor_id)) || null,
      createdAt: row.created_at,
      readAt: row.read_at,
    }));
    const last = rows.at(-1);
    return {
      success: true,
      data: {
        scope: scopeOf(workspace),
        items,
        nextCursor: data.length > limit && last ? { createdAt: last.created_at, id: last.id } : null,
        unreadCount,
      },
    };
  } catch {
    return failure("failed", NOTIFICATION_LOAD_ERROR);
  }
}

export async function listNotifications(workspaceId: unknown, view: unknown, cursor: unknown = null): Promise<NotificationResult<NotificationPage>> {
  if ((view !== "recent" && view !== "all") || (cursor !== null && !isCursor(cursor))) return INVALID;
  const limit = view === "recent" ? RECENT_NOTIFICATION_LIMIT : NOTIFICATION_PAGE_SIZE;
  return withWorkspace(workspaceId, NOTIFICATION_LOAD_ERROR, (_, workspace) => getNotificationPage(workspace, limit, cursor));
}

async function findNotification(supabase: ServerClient, workspace: WorkspaceContext, id: string): Promise<NotificationRow | null> {
  const { data, error } = await supabase
    .from("notifications")
    .select(COLUMNS)
    .eq("id", id)
    .eq("recipient_id", workspace.userId)
    .eq("workspace_id", workspace.workspaceId)
    .in("type", NOTIFICATION_TYPES)
    .maybeSingle();
  if (error) throw dbError("findNotification", error);
  return data as NotificationRow | null;
}

async function membershipExists(supabase: ServerClient, workspace: WorkspaceContext, userId: string, membershipId?: string): Promise<boolean> {
  let query = supabase.from("workspace_members").select("id").eq("workspace_id", workspace.workspaceId).eq("user_id", userId);
  if (membershipId) query = query.eq("id", membershipId);
  const { data, error } = await query.maybeSingle();
  if (error) throw dbError("membershipExists", error);
  return data !== null;
}

// Confirms the membership shown at the Members destination is still visible under RLS.
// invitation_accepted relies on the actor's membership: the database validated the
// invitation when creating the notification, and Members cannot read invitation rows.
async function targetAvailable(supabase: ServerClient, workspace: WorkspaceContext, row: NotificationRow): Promise<boolean> {
  if (!isValidWorkspaceId(row.entity_id)) return false;
  if (row.type === "role_changed") {
    return row.entity_type === "workspace_member" && membershipExists(supabase, workspace, workspace.userId, row.entity_id);
  }
  if (row.entity_type !== "invitation" || !isValidWorkspaceId(row.actor_id)) return false;
  return membershipExists(supabase, workspace, row.actor_id);
}

export async function markNotificationRead(workspaceId: unknown, notificationId: unknown): Promise<NotificationResult<NotificationRead>> {
  if (!isValidWorkspaceId(notificationId)) return INVALID;
  const id = notificationId.toLowerCase();
  return withWorkspace(workspaceId, NOTIFICATION_UPDATE_ERROR, async (supabase, workspace) => {
    const row = await findNotification(supabase, workspace, id);
    if (!row) return (await stillMember(workspace)) ? failure("unavailable", NOTIFICATION_TARGET_UNAVAILABLE) : ACCESS_LOST;

    // Resolved first so an unexpected lookup failure leaves the item unread.
    const target = notificationDestination(row.type, workspace.workspaceId, workspace.role);
    const destination = target && (await targetAvailable(supabase, workspace, row)) ? target : null;

    let readAt = row.read_at;
    if (!readAt) {
      const { data, error } = await supabase
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("id", id)
        .eq("recipient_id", workspace.userId)
        .eq("workspace_id", workspace.workspaceId)
        .is("read_at", null)
        .select("read_at")
        .maybeSingle();
      if (error) throw dbError("markNotificationRead", error);
      // A concurrent request may have set the timestamp first.
      readAt = (data?.read_at as string | undefined) ?? (await findNotification(supabase, workspace, id))?.read_at ?? null;
      if (!readAt) {
        if (!(await stillMember(workspace))) return ACCESS_LOST;
        throw dbError("markNotificationRead", null);
      }
    }
    if (!destination && !(await stillMember(workspace))) return ACCESS_LOST;
    return {
      success: true,
      data: { scope: scopeOf(workspace), id, readAt, unreadCount: await countOrNull(supabase, workspace), destination },
    };
  });
}

export async function markAllNotificationsRead(workspaceId: unknown): Promise<NotificationResult<NotificationBulkRead>> {
  return withWorkspace(workspaceId, NOTIFICATION_UPDATE_ERROR, async (supabase, workspace) => {
    const { count, error } = await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() }, { count: "exact" })
      .eq("recipient_id", workspace.userId)
      .eq("workspace_id", workspace.workspaceId)
      .in("type", NOTIFICATION_TYPES)
      .is("read_at", null);
    if (error || typeof count !== "number") throw dbError("markAllNotificationsRead", error);
    if (count === 0 && !(await stillMember(workspace))) return ACCESS_LOST;
    return { success: true, data: { scope: scopeOf(workspace), updatedCount: count, unreadCount: await countOrNull(supabase, workspace) } };
  });
}
