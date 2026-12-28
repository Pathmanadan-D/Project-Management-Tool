import { ErrorState } from "@/components/shared/error-state";

export default function WorkspaceNotFound() {
  return (
    <ErrorState
      code="404"
      title="Workspace unavailable"
      description="This workspace does not exist or you do not have access to it."
    />
  );
}
