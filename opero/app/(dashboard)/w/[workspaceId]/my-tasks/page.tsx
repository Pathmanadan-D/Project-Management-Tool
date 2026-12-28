import { CheckSquare } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { requireWorkspaceAccess } from "@/services/supabase/workspaces";

export const dynamic = "force-dynamic";

interface MyTasksPageProps {
  params: Promise<{ workspaceId: string }>;
}

export default async function MyTasksPage({ params }: MyTasksPageProps) {
  const { workspaceId } = await params;
  await requireWorkspaceAccess(workspaceId);

  return (
    <div className="p-4 text-foreground sm:p-6 lg:p-8">
      <h1 className="text-3xl font-bold">My Tasks</h1>
      <EmptyState
        className="mt-6"
        icon={CheckSquare}
        title="My Tasks unavailable"
        description="Assigned tasks will become available when task management is implemented."
      />
    </div>
  );
}
