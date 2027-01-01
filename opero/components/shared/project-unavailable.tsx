import Link from "next/link";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { workspaceRoute } from "@/constants/workspace-navigation";

interface ProjectUnavailableProps {
  workspaceId: string;
}

export function ProjectUnavailable({ workspaceId }: ProjectUnavailableProps) {
  return (
    <ErrorState
      code="404"
      title="Project not available"
      description="This project could not be found or you do not have permission to access it."
    >
      <div className="mt-6">
        <Button asChild size="lg">
          <Link href={workspaceRoute(workspaceId, "projects")}>Back to Projects</Link>
        </Button>
      </div>
    </ErrorState>
  );
}
