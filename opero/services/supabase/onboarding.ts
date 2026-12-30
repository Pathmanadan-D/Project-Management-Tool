import "server-only";

import {
  DASHBOARD_PROFILE_ERROR,
  ONBOARDING_DISMISS_ERROR,
  ONBOARDING_LOAD_ERROR,
  ONBOARDING_RESTORE_ERROR,
} from "@/constants/dashboard";
import { createClient } from "@/lib/supabase/server";
import { accountDisplayName } from "@/services/supabase/private-images";
import { getWorkspaceActionUser } from "@/services/supabase/workspace-creation";
import { findAuthorizedWorkspace, isValidWorkspaceId, type WorkspaceContext } from "@/services/supabase/workspaces";
import type {
  DashboardData,
  OnboardingErrorCode,
  OnboardingFailure,
  OnboardingResult,
  OnboardingScope,
  OnboardingState,
} from "@/types/onboarding";
import { deriveOnboarding, isProfileComplete, type OnboardingFacts } from "@/utils/onboarding";

type ServerClient = Awaited<ReturnType<typeof createClient>>;

interface ProfileNames {
  display_name: string | null;
  full_name: string | null;
}

interface Dismissal {
  exists: boolean;
  dismissed: boolean;
}

interface Loaded {
  facts: OnboardingFacts;
  dismissal: Dismissal;
}

const UNIQUE_VIOLATION = "23505";
const INSUFFICIENT_PRIVILEGE = "42501";
const EMAIL_LIKE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function failure(code: OnboardingErrorCode, error: string): OnboardingFailure {
  return { success: false, code, error };
}

const ACCESS_LOST = failure("access_lost", "You no longer have access to this workspace.");

class AccessChanged extends Error {
  constructor(readonly lost: boolean) {
    super("access changed");
  }
}

function dbError(operation: string, error: { code?: string } | null): Error {
  console.error(`${operation} error:`, { code: error?.code ?? "invalid_result" });
  return new Error(operation);
}

function toFailure(error: unknown, fallback: string): OnboardingFailure {
  return error instanceof AccessChanged && error.lost ? ACCESS_LOST : failure("failed", fallback);
}

function scopeOf(workspace: WorkspaceContext): OnboardingScope {
  return { workspaceId: workspace.workspaceId, userId: workspace.userId };
}

function usableName(value: unknown): string | null {
  const name = typeof value === "string" ? value.trim() : "";
  return name && !EMAIL_LIKE.test(name) ? name : null;
}

function greetingName(profile: ProfileNames): string | null {
  const display = usableName(profile.display_name);
  const full = usableName(profile.full_name);
  return display || full ? accountDisplayName(display, full) : null;
}

// RLS returns empty results when access changes mid-request, so they are rechecked.
async function confirmAccess(workspace: WorkspaceContext): Promise<void> {
  const current = await findAuthorizedWorkspace(workspace.userId, workspace.workspaceId);
  if (!current) throw new AccessChanged(true);
  if (current.role !== workspace.role) throw new AccessChanged(false);
}

async function loadProfile(supabase: ServerClient, workspace: WorkspaceContext): Promise<ProfileNames> {
  const { data, error } = await supabase
    .from("profiles")
    .select("display_name, full_name")
    .eq("id", workspace.userId)
    .maybeSingle();
  if (error || !data) throw dbError("loadOnboardingProfile", error);
  return data as ProfileNames;
}

async function loadDismissal(supabase: ServerClient, workspace: WorkspaceContext): Promise<Dismissal> {
  const { data, error } = await supabase
    .from("workspace_onboarding")
    .select("dismissed_at")
    .eq("workspace_id", workspace.workspaceId)
    .eq("user_id", workspace.userId)
    .maybeSingle();
  if (error) throw dbError("loadDismissal", error);
  return { exists: Boolean(data), dismissed: Boolean(data?.dismissed_at) };
}

// Any saved invitation counts, whatever its status or email delivery outcome.
async function hasWorkspaceInvitation(supabase: ServerClient, workspace: WorkspaceContext): Promise<boolean> {
  if (workspace.role !== "admin") throw dbError("hasWorkspaceInvitation", null);
  const { data, error } = await supabase
    .from("invitations")
    .select("id")
    .eq("workspace_id", workspace.workspaceId)
    .limit(1);
  if (error || !Array.isArray(data)) throw dbError("hasWorkspaceInvitation", error);
  return data.length > 0;
}

async function loadFacts(supabase: ServerClient, workspace: WorkspaceContext, profile: Promise<ProfileNames>): Promise<Loaded> {
  const [names, dismissal, hasInvitation] = await Promise.all([
    profile,
    loadDismissal(supabase, workspace),
    workspace.role === "admin" ? hasWorkspaceInvitation(supabase, workspace) : Promise.resolve(null),
  ]);
  if (!dismissal.exists || hasInvitation === false) await confirmAccess(workspace);

  const profileComplete = isProfileComplete(names.display_name);
  const facts: OnboardingFacts =
    hasInvitation === null
      ? { role: "member", profileComplete }
      : { role: "admin", isOwner: workspace.isOwner, profileComplete, hasInvitation };
  return { facts, dismissal };
}

function stateOf(workspace: WorkspaceContext, loaded: Loaded, dismissed = loaded.dismissal.dismissed): OnboardingResult<OnboardingState> {
  return { success: true, data: deriveOnboarding(scopeOf(workspace), loaded.facts, dismissed) };
}

export async function getOnboardingState(workspace: WorkspaceContext): Promise<OnboardingResult<OnboardingState>> {
  try {
    const supabase = await createClient();
    return stateOf(workspace, await loadFacts(supabase, workspace, loadProfile(supabase, workspace)));
  } catch (error) {
    return toFailure(error, ONBOARDING_LOAD_ERROR);
  }
}

// Shares one profile read between the greeting and onboarding.
export async function getDashboardData(workspace: WorkspaceContext): Promise<DashboardData> {
  const scope = scopeOf(workspace);
  let supabase: ServerClient;
  try {
    supabase = await createClient();
  } catch {
    return { scope, greetingName: null, onboarding: failure("failed", DASHBOARD_PROFILE_ERROR) };
  }
  const profile = loadProfile(supabase, workspace);
  const [names, loaded] = await Promise.allSettled([profile, loadFacts(supabase, workspace, profile)]);
  if (names.status === "rejected") {
    return { scope, greetingName: null, onboarding: failure("failed", DASHBOARD_PROFILE_ERROR) };
  }
  return {
    scope,
    greetingName: greetingName(names.value),
    onboarding: loaded.status === "fulfilled" ? stateOf(workspace, loaded.value) : toFailure(loaded.reason, ONBOARDING_LOAD_ERROR),
  };
}

async function withWorkspace(
  workspaceId: unknown,
  fallback: string,
  run: (supabase: ServerClient, workspace: WorkspaceContext) => Promise<OnboardingResult<OnboardingState>>,
  expected?: { userId: unknown }
): Promise<OnboardingResult<OnboardingState>> {
  const auth = await getWorkspaceActionUser();
  if (!auth.success) return auth;
  // Consistency check only: a tab rendered for another account must not act as this one.
  // Everything below uses the session user.
  if (expected && expected.userId !== auth.user.id) {
    return failure("stale_account", "Your signed-in account has changed. Reloading your dashboard.");
  }
  if (!isValidWorkspaceId(workspaceId)) return failure("validation", "This setup guide request is invalid.");
  try {
    const workspace = await findAuthorizedWorkspace(auth.user.id, workspaceId);
    if (!workspace) return ACCESS_LOST;
    return await run(await createClient(), workspace);
  } catch (error) {
    return toFailure(error, fallback);
  }
}

export function refreshOnboarding(workspaceId: unknown): Promise<OnboardingResult<OnboardingState>> {
  return withWorkspace(workspaceId, ONBOARDING_LOAD_ERROR, (_, workspace) => getOnboardingState(workspace));
}

// Only dismissed_at is updatable, so a merge upsert is not permitted.
async function writeDismissal(supabase: ServerClient, workspace: WorkspaceContext, current: Dismissal, dismiss: boolean): Promise<void> {
  const value = dismiss ? new Date().toISOString() : null;

  if (!current.exists) {
    if (!dismiss) return;
    const inserted = await supabase
      .from("workspace_onboarding")
      .insert({ workspace_id: workspace.workspaceId, user_id: workspace.userId, dismissed_at: value })
      .select("dismissed_at")
      .maybeSingle();
    if (!inserted.error) {
      if (!inserted.data?.dismissed_at) throw dbError("insertDismissal", null);
      return;
    }
    if (inserted.error.code === INSUFFICIENT_PRIVILEGE) await confirmAccess(workspace);
    if (inserted.error.code !== UNIQUE_VIOLATION) throw dbError("insertDismissal", inserted.error);
  } else if (current.dismissed === dismiss) {
    return;
  }

  let query = supabase
    .from("workspace_onboarding")
    .update({ dismissed_at: value })
    .eq("workspace_id", workspace.workspaceId)
    .eq("user_id", workspace.userId);
  // A concurrent dismissal keeps the timestamp it saved first.
  if (dismiss) query = query.is("dismissed_at", null);
  const updated = await query.select("dismissed_at").maybeSingle();
  if (updated.error) throw dbError("updateDismissal", updated.error);
  if (!updated.data) {
    if (dismiss && (await loadDismissal(supabase, workspace)).dismissed) return;
    await confirmAccess(workspace);
    throw dbError("updateDismissal", null);
  }
  if (Boolean(updated.data.dismissed_at) !== dismiss) throw dbError("updateDismissal", null);
}

function setDismissed(workspaceId: unknown, expectedUserId: unknown, dismiss: boolean): Promise<OnboardingResult<OnboardingState>> {
  return withWorkspace(workspaceId, dismiss ? ONBOARDING_DISMISS_ERROR : ONBOARDING_RESTORE_ERROR, async (supabase, workspace) => {
    // Read first so a retrieval failure cannot follow a saved change.
    const loaded = await loadFacts(supabase, workspace, loadProfile(supabase, workspace));
    await writeDismissal(supabase, workspace, loaded.dismissal, dismiss);
    return stateOf(workspace, loaded, dismiss);
  }, { userId: expectedUserId });
}

export function dismissOnboarding(workspaceId: unknown, expectedUserId: unknown): Promise<OnboardingResult<OnboardingState>> {
  return setDismissed(workspaceId, expectedUserId, true);
}

export function restoreOnboarding(workspaceId: unknown, expectedUserId: unknown): Promise<OnboardingResult<OnboardingState>> {
  return setDismissed(workspaceId, expectedUserId, false);
}
