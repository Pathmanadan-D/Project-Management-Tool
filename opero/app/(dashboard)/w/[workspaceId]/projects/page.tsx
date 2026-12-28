import { FolderKanban } from "lucide-react";
import { ComingSoonPage } from "@/components/shared/coming-soon-page";
import { requireWorkspaceAccess } from "@/services/supabase/workspaces";

export const dynamic = "force-dynamic";

interface ProjectsPageProps {
  params: Promise<{ workspaceId: string }>;
}

export default async function ProjectsPage({ params }: ProjectsPageProps) {
  const { workspaceId } = await params;
  await requireWorkspaceAccess(workspaceId);

  return (
    <ComingSoonPage
      title="Projects"
      icon={FolderKanban}
      heading="Project management is coming soon"
      description="Your workspace projects will appear here once project management is available."
    />
  );
}
