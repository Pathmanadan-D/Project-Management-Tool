export type OnboardingRole = "admin" | "member";

export type OnboardingStepId = "workspace" | "join" | "profile" | "invite";

export interface OnboardingScope {
  workspaceId: string;
  userId: string;
}

export interface OnboardingStep {
  id: OnboardingStepId;
  title: string;
  description: string;
  completed: boolean;
  // Only incomplete steps carry an action.
  action: { label: string; href: string } | null;
}

// Derived on every request. Only dismissal is persisted.
export interface OnboardingState {
  scope: OnboardingScope;
  role: OnboardingRole;
  steps: OnboardingStep[];
  completedCount: number;
  totalCount: number;
  percent: number;
  allComplete: boolean;
  dismissed: boolean;
  visible: boolean;
}

export interface DashboardData {
  scope: OnboardingScope;
  // null when the account has no usable name or the profile is unavailable.
  greetingName: string | null;
  onboarding: OnboardingResult<OnboardingState>;
}

export type OnboardingErrorCode = "validation" | "unauthenticated" | "access_lost" | "stale_account" | "failed";

export interface OnboardingFailure {
  success: false;
  code: OnboardingErrorCode;
  error: string;
}

export type OnboardingResult<T> = { success: true; data: T } | OnboardingFailure;
