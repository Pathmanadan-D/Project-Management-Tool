import { FolderKanban } from "lucide-react";
import { ComingSoonPage } from "@/components/shared/coming-soon-page";
import { CommandVisit } from "@/features/command-palette/components/command-visit";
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
      <CommandVisit userId={workspace.userId} workspaceId={workspace.workspaceId} destination="projects" />
    <ComingSoonPage
      title="Projects"
      icon={FolderKanban}
      heading="Project management is coming soon"
      description="Your workspace projects will appear here once project management is available."
    />
    </>
  );
}
