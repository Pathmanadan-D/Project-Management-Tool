import { CheckSquare } from "lucide-react";
import { ComingSoonPage } from "@/components/shared/coming-soon-page";
import { requireWorkspaceAccess } from "@/services/supabase/workspaces";

export const dynamic = "force-dynamic";

interface MyTasksPageProps {
  params: Promise<{ workspaceId: string }>;
}

export default async function MyTasksPage({ params }: MyTasksPageProps) {
  const { workspaceId } = await params;
  await requireWorkspaceAccess(workspaceId);

  return (
    <ComingSoonPage
      title="My Tasks"
      icon={CheckSquare}
      heading="Task management is coming soon"
      description="Your assigned tasks will appear here once task management is available."
    />
  );
}
