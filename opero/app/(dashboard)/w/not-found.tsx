import { ErrorState } from "@/components/shared/error-state";
import { WorkspaceUnavailable } from "@/features/app-shell/components/workspace-access-loss";

export default function WorkspaceNotFound() {
  return (
    <WorkspaceUnavailable>
      <ErrorState
        code="404"
        title="Workspace unavailable"
        description="This workspace does not exist or you do not have access to it."
      />
    </WorkspaceUnavailable>
  );
}
