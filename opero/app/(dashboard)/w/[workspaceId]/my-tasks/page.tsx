import { requireWorkspaceAccess } from "@/services/supabase/workspaces";

export const dynamic = "force-dynamic";

interface MyTasksPageProps {
  params: Promise<{ workspaceId: string }>;
}

export default async function MyTasksPage({ params }: MyTasksPageProps) {
  const { workspaceId } = await params;
  await requireWorkspaceAccess(workspaceId);

  return (
    <div className="p-8 text-foreground">
      <h1 className="text-3xl font-bold">My Tasks</h1>
      <p className="mt-2 text-muted-foreground">
        Assigned tasks will become available when task management is implemented.
      </p>
    </div>
  );
}
