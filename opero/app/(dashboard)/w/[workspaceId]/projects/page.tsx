import { FolderKanban } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { CommandVisit } from "@/features/command-palette/components/command-visit";
import { ProjectsCreateEntry } from "@/features/projects/components/projects-create-entry";
import { requireWorkspaceAccess } from "@/services/supabase/workspaces";

export const dynamic = "force-dynamic";

interface ProjectsPageProps {
  params: Promise<{ workspaceId: string }>;
}

export default async function ProjectsPage({ params }: ProjectsPageProps) {
  const { workspaceId } = await params;
  const workspace = await requireWorkspaceAccess(workspaceId);

  return (
    <>
      <CommandVisit
        userId={workspace.userId}
        workspaceId={workspace.workspaceId}
        destination="projects"
      />
      <div className="min-h-full bg-secondary p-4 text-foreground sm:p-6 lg:p-8">
        <div className="mx-auto w-full max-w-5xl">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Workspace Admins can create projects. The full project list will be added next.
              </p>
            </div>
            {workspace.role === "admin" ? (
              <ProjectsCreateEntry workspaceId={workspace.workspaceId} />
            ) : null}
          </div>
          <EmptyState
            className="mt-6"
            icon={FolderKanban}
            title="Project list coming next"
            description="Workspace Admins and Members can open this page. The project list will be added in a later development phase."
          />
        </div>
      </div>
    </>
  );
}
