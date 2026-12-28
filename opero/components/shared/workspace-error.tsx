"use client";

import { ErrorState } from "@/components/shared/error-state";

interface WorkspaceErrorProps {
  error: unknown;
  retry: () => void;
}

export function WorkspaceError({ retry }: WorkspaceErrorProps) {
  return (
    <ErrorState
      code="500"
      title="Unable to load workspace"
      description="Something went wrong while loading this workspace. Please try again."
      onRetry={retry}
    />
  );
}
