import { FolderKanban } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { requireWorkspaceAccess } from "@/services/supabase/workspaces";

export const dynamic = "force-dynamic";

interface ProjectsPageProps {
  params: Promise<{ workspaceId: string }>;
}

export default async function ProjectsPage({ params }: ProjectsPageProps) {
  const { workspaceId } = await params;
  await requireWorkspaceAccess(workspaceId);

  return (
    <div className="p-4 text-foreground sm:p-6 lg:p-8">
      <h1 className="text-2xl font-bold">Projects</h1>
      <EmptyState
        className="mt-6"
        icon={FolderKanban}
        title="Projects unavailable"
        description="Project management is not available yet."
      />
    </div>
  );
}
