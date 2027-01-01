import type { Metadata } from "next";
import { ProjectUnavailable } from "@/components/shared/project-unavailable";
import { loadProjectAccess } from "@/services/supabase/projects";

export const dynamic = "force-dynamic";

interface ProjectOverviewPageProps {
  params: Promise<{ workspaceId: string; projectId: string }>;
}

export async function generateMetadata({
  params,
}: ProjectOverviewPageProps): Promise<Metadata> {
  const { workspaceId, projectId } = await params;
  const access = await loadProjectAccess(workspaceId, projectId);

  if (access.status !== "authorized") {
    return { title: "Project not available" };
  }

  return { title: access.context.projectName };
}

export default async function ProjectOverviewPage({
  params,
}: ProjectOverviewPageProps) {
  const { workspaceId, projectId } = await params;
  const access = await loadProjectAccess(workspaceId, projectId);

  if (access.status !== "authorized") {
    return <ProjectUnavailable workspaceId={access.workspace.workspaceId} />;
  }

  const project = access.context;

  return (
    <div className="min-h-full bg-secondary p-4 text-foreground sm:p-6 lg:p-8">
      <div className="mx-auto w-full max-w-5xl">
        <h1 className="text-2xl font-semibold tracking-tight">{project.projectName}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Overview</p>
        {project.archived ? (
          <p className="mt-4 text-sm text-muted-foreground">This project is archived.</p>
        ) : null}
        <p className="mt-6 text-sm text-muted-foreground">
          Project overview content will be added in a later development phase.
        </p>
      </div>
    </div>
  );
}
