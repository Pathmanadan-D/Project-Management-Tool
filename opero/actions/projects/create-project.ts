"use server";

import { revalidatePath } from "next/cache";
import { createProjectRecord } from "@/services/supabase/project-creation";
import type { CreateProjectResult } from "@/types/project";
import { workspaceRoute } from "@/constants/workspace-navigation";

export async function createProjectAction(input: unknown): Promise<CreateProjectResult> {
  try {
    const result = await createProjectRecord(input);
    if (result.success) {
      revalidatePath(workspaceRoute(result.data.workspaceId, "projects"));
    }
    return result;
  } catch {
    return {
      success: false,
      code: "uncertain",
      error:
        "Project creation could not be confirmed. Refresh the Projects page and check whether the project exists before trying again.",
    };
  }
}
