"use client";

import { ErrorState } from "@/components/shared/error-state";

interface ProjectErrorProps {
  error: unknown;
  retry: () => void;
}

export default function ProjectError({ retry }: ProjectErrorProps) {
  return (
    <ErrorState
      code="500"
      title="Unable to load project"
      description="Something went wrong while loading this project. Please try again."
      onRetry={retry}
    />
  );
}
