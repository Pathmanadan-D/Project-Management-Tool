import { VerifyEmailSuccessState } from "@/app/(auth)/verify-email/verify-email-success-state";
import { VerifyEmailSystemErrorState } from "@/app/(auth)/verify-email/verify-email-system-error-state";
import { VerifyEmailUnavailableState } from "@/app/(auth)/verify-email/verify-email-unavailable-state";
import { VerifyEmailVerifyingState } from "@/app/(auth)/verify-email/verify-email-verifying-state";
import type { VerifyEmailUiState } from "@/app/(auth)/verify-email/verify-email-state";

interface VerifyEmailStateViewProps {
  state: VerifyEmailUiState;
}

/**
 * Renders exactly one Verify Email UI state.
 */
export function VerifyEmailStateView({ state }: VerifyEmailStateViewProps) {
  switch (state.status) {
    case "verifying":
      return <VerifyEmailVerifyingState />;
    case "success":
      return <VerifyEmailSuccessState continueToInvitations={state.continueToInvitations} />;
    case "system-error":
      return <VerifyEmailSystemErrorState />;
    case "unavailable":
      return <VerifyEmailUnavailableState />;
  }
}
