"use client";

import { ErrorState } from "@/components/shared/error-state";

export default function AppError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <ErrorState
      code="500"
      title="Something went wrong"
      description="An unexpected error occurred. Please try again."
      onRetry={retry}
    />
  );
}
