import { workspaceRoute, WORKSPACE_NAVIGATION } from "@/constants/workspace-navigation";
import type { OnboardingScope, OnboardingState, OnboardingStep } from "@/types/onboarding";
import { validateDisplayName } from "@/utils/profile-validation";

// The Member variant has no invitation field, so none can be derived or returned.
export type OnboardingFacts =
  | { role: "admin"; isOwner: boolean; profileComplete: boolean; hasInvitation: boolean }
  | { role: "member"; profileComplete: boolean };

export function isProfileComplete(displayName: unknown): boolean {
  return validateDisplayName(displayName) === undefined;
}

export function isSameOnboardingScope(a: OnboardingScope, b: OnboardingScope): boolean {
  return a.workspaceId === b.workspaceId && a.userId === b.userId;
}

export function onboardingProgressLabel(state: Pick<OnboardingState, "completedCount" | "totalCount">): string {
  return `${state.completedCount} of ${state.totalCount} steps completed`;
}

function step(
  id: OnboardingStep["id"],
  title: string,
  description: string,
  completed: boolean,
  action: OnboardingStep["action"] = null
): OnboardingStep {
  return { id, title, description, completed, action: completed ? null : action };
}

export function deriveOnboarding(scope: OnboardingScope, facts: OnboardingFacts, dismissed: boolean): OnboardingState {
  const profile = step(
    "profile",
    "Complete Your Profile",
    facts.profileComplete ? "Your display name is saved." : "Save a display name so teammates recognize you.",
    facts.profileComplete,
    { label: "Open profile", href: "/settings/profile" }
  );

  const steps: OnboardingStep[] =
    facts.role === "admin"
      ? [
          step(
            "workspace",
            "Create Workspace",
            // Promoted and invited Admins did not create the workspace themselves.
            facts.isOwner ? "Your workspace is ready." : "This workspace is set up and you are an Admin.",
            true
          ),
          profile,
          step(
            "invite",
            "Invite a Teammate",
            facts.hasInvitation ? "An invitation has been created for this workspace." : "Bring someone into this workspace.",
            facts.hasInvitation,
            { label: "Open invitations", href: workspaceRoute(scope.workspaceId, WORKSPACE_NAVIGATION.invite.route) }
          ),
        ]
      : [step("join", "Join Workspace", "You are a member of this workspace.", true), profile];

  const completedCount = steps.filter((item) => item.completed).length;
  const totalCount = steps.length;
  const allComplete = completedCount === totalCount;
  return {
    scope,
    role: facts.role,
    steps,
    completedCount,
    totalCount,
    percent: Math.round((completedCount / totalCount) * 100),
    allComplete,
    dismissed,
    visible: !allComplete && !dismissed,
  };
}

export function greetingFor(hour: number | null, name: string | null): string {
  const greeting =
    hour === null ? "Welcome" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  return name ? `${greeting}, ${name}!` : `${greeting}!`;
}

export function formatLocalDate(date: Date): string {
  return new Intl.DateTimeFormat(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" }).format(date);
}
