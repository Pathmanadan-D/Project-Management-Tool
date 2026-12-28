import "server-only";

import { classifySessionError } from "@/lib/supabase/session-error-classification";
import { createClient } from "@/lib/supabase/server";
import { isValidWorkspaceId } from "@/services/supabase/workspaces";

export interface WorkspaceSwitcherItem {
  workspaceId: string;
  name: string;
  logoUrl: string | null;
  role: "admin" | "member";
  joinedAt: string;
}

export type AuthenticatedWorkspaceListResult =
  | { status: "ok"; workspaces: WorkspaceSwitcherItem[] }
  | { status: "empty" }
  | { status: "unauthenticated"; error: string }
  | { status: "failed"; error: string };

const MEMBERSHIP_PAGE_SIZE = 100;
const SIGNED_URL_SECONDS = 300;
const UNAUTHENTICATED_MESSAGE = "Your session has expired. Please sign in again.";
const QUERY_FAILED_MESSAGE = "Your workspaces could not be loaded. Please try again.";

interface MembershipRow {
  workspaceId: string;
  name: string;
  logoPath: unknown;
  role: "admin" | "member";
  joinedAt: string;
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function nestedWorkspace(value: unknown): { id: string; name: string; logoPath: unknown } | null {
  const record = Array.isArray(value) ? value[0] : value;
  if (!record || typeof record !== "object") return null;
  const workspace = record as { id?: unknown; name?: unknown; logo_path?: unknown };
  if (!isValidWorkspaceId(workspace.id)) return null;
  const name = text(workspace.name);
  if (!name) return null;
  return {
    id: workspace.id.toLowerCase(),
    name,
    logoPath: workspace.logo_path,
  };
}

async function signedWorkspaceLogo(
  supabase: Awaited<ReturnType<typeof createClient>>,
  workspaceId: string,
  path: unknown
): Promise<string | null> {
  if (typeof path !== "string" || !path.startsWith(`${workspaceId}/`)) return null;
  const filename = path.slice(workspaceId.length + 1);
  if (!filename || filename.includes("/") || filename === "." || filename === "..") return null;

  try {
    const { data, error } = await supabase.storage
      .from("workspace-logos")
      .createSignedUrl(path, SIGNED_URL_SECONDS);
    if (error) {
      console.error("getAuthenticatedWorkspaceList error: image URL unavailable", {
        bucket: "workspace-logos",
      });
      return null;
    }
    return data?.signedUrl ?? null;
  } catch {
    console.error("getAuthenticatedWorkspaceList error: image URL unavailable", {
      bucket: "workspace-logos",
    });
    return null;
  }
}

async function getAuthenticatedUserId(): Promise<
  | { status: "ok"; userId: string }
  | { status: "unauthenticated"; error: string }
  | { status: "failed"; error: string }
> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();

    if (error && classifySessionError(error) === "unavailable") {
      return {
        status: "failed",
        error: "Authentication could not be verified. Please try again.",
      };
    }

    if (error || !data.user) {
      return { status: "unauthenticated", error: UNAUTHENTICATED_MESSAGE };
    }

    return { status: "ok", userId: data.user.id };
  } catch {
    return {
      status: "failed",
      error: "Authentication could not be verified. Please try again.",
    };
  }
}

export async function getAuthenticatedWorkspaceList(): Promise<AuthenticatedWorkspaceListResult> {
  const authentication = await getAuthenticatedUserId();
  if (authentication.status !== "ok") {
    return authentication;
  }

  const userId = authentication.userId;
  const supabase = await createClient();
  const memberships: MembershipRow[] = [];

  for (let offset = 0; ; offset += MEMBERSHIP_PAGE_SIZE) {
    const { data, error } = await supabase
      .from("workspace_members")
      .select("workspace_id, user_id, role, joined_at, workspaces!inner(id, name, logo_path)")
      .eq("user_id", userId)
      .order("joined_at", { ascending: true })
      .order("workspace_id", { ascending: true })
      .range(offset, offset + MEMBERSHIP_PAGE_SIZE - 1);

    if (error || !data) {
      console.error("getAuthenticatedWorkspaceList error: membership query failed");
      return { status: "failed", error: QUERY_FAILED_MESSAGE };
    }

    for (const row of data) {
      const workspaceId = isValidWorkspaceId(row.workspace_id)
        ? row.workspace_id.toLowerCase()
        : null;
      const role = row.role;
      const workspace = nestedWorkspace(row.workspaces);

      if (
        !workspaceId ||
        row.user_id !== userId ||
        (role !== "admin" && role !== "member") ||
        !workspace ||
        workspace.id !== workspaceId
      ) {
        continue;
      }

      memberships.push({
        workspaceId,
        name: workspace.name,
        logoPath: workspace.logoPath,
        role,
        joinedAt: typeof row.joined_at === "string" ? row.joined_at : "",
      });
    }

    if (data.length < MEMBERSHIP_PAGE_SIZE) {
      break;
    }
  }

  if (memberships.length === 0) {
    return { status: "empty" };
  }

  const workspaces = await Promise.all(
    memberships.map(async (membership) => ({
      workspaceId: membership.workspaceId,
      name: membership.name,
      logoUrl: await signedWorkspaceLogo(supabase, membership.workspaceId, membership.logoPath),
      role: membership.role,
      joinedAt: membership.joinedAt,
    }))
  );

  return { status: "ok", workspaces };
}
