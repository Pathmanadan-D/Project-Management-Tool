import { requireWorkspaceAccess } from "@/services/supabase/workspaces";

export const dynamic = "force-dynamic";

interface ProjectsPageProps {
  params: Promise<{ workspaceId: string }>;
}

export default async function ProjectsPage({ params }: ProjectsPageProps) {
  const { workspaceId } = await params;
  await requireWorkspaceAccess(workspaceId);

  return (
    <div className="p-8 text-foreground">
      <h1 className="text-2xl font-bold">Projects</h1>
      <p className="text-muted-foreground mt-2">
        Project management is not available yet.
      </p>
    </div>
  );
}
