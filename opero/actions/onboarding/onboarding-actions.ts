"use server";

import { revalidatePath } from "next/cache";
import { dismissOnboarding, refreshOnboarding, restoreOnboarding } from "@/services/supabase/onboarding";
import type { OnboardingResult, OnboardingState } from "@/types/onboarding";

// Drops cached client payloads so history navigation shows the saved state.
function revalidateAfter(result: OnboardingResult<OnboardingState>): OnboardingResult<OnboardingState> {
  if (result.success) revalidatePath(`/w/${result.data.scope.workspaceId}/dashboard`);
  return result;
}

export async function getOnboardingAction(workspaceId: string): Promise<OnboardingResult<OnboardingState>> {
  return refreshOnboarding(workspaceId);
}

// expectedUserId is the account the dashboard was rendered for. It never selects the target user.
export async function dismissOnboardingAction(workspaceId: string, expectedUserId: string): Promise<OnboardingResult<OnboardingState>> {
  return revalidateAfter(await dismissOnboarding(workspaceId, expectedUserId));
}

export async function restoreOnboardingAction(workspaceId: string, expectedUserId: string): Promise<OnboardingResult<OnboardingState>> {
  return revalidateAfter(await restoreOnboarding(workspaceId, expectedUserId));
}
