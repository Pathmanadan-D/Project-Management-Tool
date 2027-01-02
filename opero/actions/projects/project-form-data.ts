"use server";

import {
  checkProjectKeyAvailability,
  checkProjectNameDuplicate,
  loadProjectFormMembers,
} from "@/services/supabase/project-creation";
import type { CreateProjectResult, ProjectFormMember } from "@/types/project";

type FormActionFailure = Extract<CreateProjectResult, { success: false }>;

export async function loadProjectFormMembersAction(
  workspaceId: unknown
): Promise<{ success: true; members: ProjectFormMember[] } | FormActionFailure> {
  const result = await loadProjectFormMembers(workspaceId);
  if (result.success && "members" in result) return result;
  if (!result.success) return result;
  return { success: false, code: "failed", error: "Workspace members could not be loaded." };
}

export async function checkProjectNameDuplicateAction(
  workspaceId: unknown,
  name: unknown
): Promise<{ success: true; duplicate: boolean } | FormActionFailure> {
  const result = await checkProjectNameDuplicate(workspaceId, name);
  if (result.success && "duplicate" in result) return result;
  if (!result.success) return result;
  return { success: false, code: "failed", error: "Duplicate names could not be checked." };
}

export async function checkProjectKeyAvailabilityAction(
  workspaceId: unknown,
  key: unknown
): Promise<{ success: true; available: boolean } | FormActionFailure> {
  const result = await checkProjectKeyAvailability(workspaceId, key);
  if (result.success && "available" in result) return result;
  if (!result.success) return result;
  return { success: false, code: "failed", error: "Project key availability could not be checked." };
}
