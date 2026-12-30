"use server";

import {
  createWorkspaceRecord,
  getWorkspaceActionUser,
  type CreateWorkspaceResult,
} from "@/services/supabase/workspace-creation";
import { validateWorkspaceCreation } from "@/services/workspace-validation";

export async function createWorkspaceAction(
  formData: FormData
): Promise<CreateWorkspaceResult> {
  const authentication = await getWorkspaceActionUser();
  if (!authentication.success) {
    return authentication;
  }

  if (!(formData instanceof FormData)) {
    return {
      success: false,
      code: "validation",
      error: "Invalid workspace form data.",
    };
  }

  const validation = await validateWorkspaceCreation(formData);
  if (!validation.success) {
    return {
      success: false,
      code: "validation",
      error: "Please correct the highlighted fields.",
      fieldErrors: validation.fieldErrors,
    };
  }

  return createWorkspaceRecord(
    validation.data.name,
    validation.data.description
  );
}
