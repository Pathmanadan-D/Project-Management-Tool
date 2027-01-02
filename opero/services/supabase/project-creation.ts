import "server-only";

import { createClient } from "@/lib/supabase/server";
import { getMemberDirectory } from "@/services/supabase/workspace-members";
import {
  findAuthorizedWorkspace,
  isValidWorkspaceId,
  type WorkspaceContext,
} from "@/services/supabase/workspaces";
import { getWorkspaceActionUser } from "@/services/supabase/workspace-creation";
import type {
  CreateProjectInput,
  CreateProjectResult,
  ProjectFormMember,
  ProjectFormValues,
} from "@/types/project";
import {
  PROJECT_VALIDATION_MESSAGES,
  hasProjectFormErrors,
  parseCreateProjectInput,
  validateCreateProjectInput,
} from "@/utils/project-validation";
import { isValidProjectKey, normalizeProjectKey } from "@/utils/project-key";

const GENERIC_ERROR = "The project could not be created. Please try again.";

function failure(
  code: Extract<CreateProjectResult, { success: false }>["code"],
  error: string,
  fieldErrors?: Extract<CreateProjectResult, { success: false }>["fieldErrors"]
): Extract<CreateProjectResult, { success: false }> {
  return fieldErrors ? { success: false, code, error, fieldErrors } : { success: false, code, error };
}

async function requireAdminWorkspace(workspaceId: unknown): Promise<
  | { success: true; workspace: WorkspaceContext }
  | Extract<CreateProjectResult, { success: false }>
> {
  const auth = await getWorkspaceActionUser();
  if (!auth.success) {
    return failure(auth.code === "unauthenticated" ? "unauthenticated" : "failed", auth.error);
  }
  if (!isValidWorkspaceId(workspaceId)) {
    return failure("access_lost", "This workspace is unavailable.");
  }

  const workspace = await findAuthorizedWorkspace(auth.user.id, workspaceId);
  if (!workspace) {
    return failure("access_lost", "This workspace is unavailable.");
  }
  if (workspace.role !== "admin") {
    return failure("forbidden", "Only workspace Admins can create projects.");
  }
  return { success: true, workspace };
}

export async function loadProjectFormMembers(
  workspaceId: unknown
): Promise<{ success: true; members: ProjectFormMember[] } | Extract<CreateProjectResult, { success: false }>> {
  const access = await requireAdminWorkspace(workspaceId);
  if (!("workspace" in access)) return access;

  const directory = await getMemberDirectory(access.workspace);
  if (!directory.success) {
    return failure("failed", directory.error);
  }

  return {
    success: true,
    members: directory.data.members.map((member) => ({
      userId: member.userId,
      name: member.name,
      avatarUrl: member.avatarUrl,
      avatarFallbackUrl: member.avatarFallbackUrl,
      role: member.role,
    })),
  };
}

export async function checkProjectNameDuplicate(
  workspaceId: unknown,
  name: unknown
): Promise<{ success: true; duplicate: boolean } | Extract<CreateProjectResult, { success: false }>> {
  const access = await requireAdminWorkspace(workspaceId);
  if (!("workspace" in access)) return access;
  if (typeof name !== "string") return { success: true, duplicate: false };

  const trimmed = name.trim();
  if (!trimmed) return { success: true, duplicate: false };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .select("id, name")
    .eq("workspace_id", access.workspace.workspaceId);

  if (error) {
    console.error("checkProjectNameDuplicate error:", { code: error.code ?? "unknown" });
    return { success: true, duplicate: false };
  }

  const duplicate = (data ?? []).some(
    (row) => typeof row.name === "string" && row.name.trim().toLowerCase() === trimmed.toLowerCase()
  );
  return { success: true, duplicate };
}

export async function checkProjectKeyAvailability(
  workspaceId: unknown,
  key: unknown
): Promise<{ success: true; available: boolean } | Extract<CreateProjectResult, { success: false }>> {
  const access = await requireAdminWorkspace(workspaceId);
  if (!("workspace" in access)) return access;

  const normalized = typeof key === "string" ? normalizeProjectKey(key) : "";
  if (!isValidProjectKey(normalized)) {
    return { success: true, available: false };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .select("id")
    .eq("workspace_id", access.workspace.workspaceId)
    .eq("key", normalized)
    .maybeSingle();

  if (error) {
    console.error("checkProjectKeyAvailability error:", { code: error.code ?? "unknown" });
    return failure("failed", "Project key availability could not be checked.");
  }

  return { success: true, available: !data };
}

function mapCreateError(message: string): CreateProjectResult {
  if (message === "workspace_admin_required") {
    return failure("forbidden", "Only workspace Admins can create projects.");
  }
  if (message === "duplicate_project_key") {
    return failure("conflict", PROJECT_VALIDATION_MESSAGES.keyTaken, {
      key: PROJECT_VALIDATION_MESSAGES.keyTaken,
    });
  }
  if (message === "invalid_project_name") {
    return failure("validation", PROJECT_VALIDATION_MESSAGES.nameRequired, {
      name: PROJECT_VALIDATION_MESSAGES.nameRequired,
    });
  }
  if (message === "invalid_project_description") {
    return failure("validation", PROJECT_VALIDATION_MESSAGES.descriptionInvalid, {
      description: PROJECT_VALIDATION_MESSAGES.descriptionInvalid,
    });
  }
  if (message === "invalid_project_goals") {
    return failure("validation", PROJECT_VALIDATION_MESSAGES.goalsTooLong, {
      goals: PROJECT_VALIDATION_MESSAGES.goalsTooLong,
    });
  }
  if (message === "invalid_project_dates") {
    return failure("validation", PROJECT_VALIDATION_MESSAGES.endBeforeStart, {
      endDate: PROJECT_VALIDATION_MESSAGES.endBeforeStart,
    });
  }
  if (message === "invalid_project_status") {
    return failure("validation", PROJECT_VALIDATION_MESSAGES.statusInvalid, {
      status: PROJECT_VALIDATION_MESSAGES.statusInvalid,
    });
  }
  if (message === "invalid_project_color") {
    return failure("validation", PROJECT_VALIDATION_MESSAGES.colorInvalid, {
      color: PROJECT_VALIDATION_MESSAGES.colorInvalid,
    });
  }
  if (message === "invalid_project_icon") {
    return failure("validation", PROJECT_VALIDATION_MESSAGES.iconInvalid, {
      icon: PROJECT_VALIDATION_MESSAGES.iconInvalid,
    });
  }
  if (message === "invalid_project_key") {
    return failure("validation", PROJECT_VALIDATION_MESSAGES.keyInvalid, {
      key: PROJECT_VALIDATION_MESSAGES.keyInvalid,
    });
  }
  if (message === "invalid_project_member") {
    return failure("validation", "One or more selected members are no longer eligible.", {
      memberIds: "One or more selected members are no longer eligible.",
    });
  }
  if (message === "transaction_conflict") {
    return failure("conflict", "Another change was in progress. Please try again.");
  }
  return failure("failed", GENERIC_ERROR);
}

export async function createProjectRecord(rawInput: unknown): Promise<CreateProjectResult> {
  const parsed = parseCreateProjectInput(rawInput);
  if (!parsed) {
    return failure("validation", "Please correct the highlighted fields.");
  }

  const access = await requireAdminWorkspace(parsed.workspaceId);
  if (!("workspace" in access)) return access;

  const { values, errors } = validateCreateProjectInput(parsed);
  if (hasProjectFormErrors(errors)) {
    return failure("validation", "Please correct the highlighted fields.", errors);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_project", {
    p_workspace_id: access.workspace.workspaceId,
    p_name: values.name.trim(),
    p_pm_user_id: values.pmUserId.toLowerCase(),
    p_start_date: values.startDate,
    p_status: values.status,
    p_color: values.color,
    p_icon: values.icon,
    p_key: values.key,
    p_description: values.description,
    p_goals: values.goals.trim() ? values.goals : null,
    p_end_date: values.endDate || null,
    p_member_ids: values.memberIds,
  });

  if (error) {
    if (typeof error.message === "string") {
      return mapCreateError(error.message);
    }
    console.error("create_project error:", { code: error.code ?? "unknown" });
    return failure("failed", GENERIC_ERROR);
  }

  const result = data && typeof data === "object" ? (data as Record<string, unknown>) : {};
  if (
    typeof result.project_id !== "string" ||
    result.workspace_id !== access.workspace.workspaceId ||
    result.created !== true
  ) {
    return failure("failed", GENERIC_ERROR);
  }

  return {
    success: true,
    data: {
      projectId: result.project_id,
      workspaceId: access.workspace.workspaceId,
      key: typeof result.key === "string" ? result.key : values.key,
      name: typeof result.name === "string" ? result.name : values.name.trim(),
    },
  };
}

export type { ProjectFormValues, CreateProjectInput };
