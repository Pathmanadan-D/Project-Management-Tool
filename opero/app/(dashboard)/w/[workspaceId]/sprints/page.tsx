import { Zap } from "lucide-react";
import { ComingSoonPage } from "@/components/shared/coming-soon-page";
import { requireWorkspaceAccess } from "@/services/supabase/workspaces";

export const dynamic = "force-dynamic";

interface SprintsPageProps {
  params: Promise<{ workspaceId: string }>;
}

export default async function SprintsPage({ params }: SprintsPageProps) {
  const { workspaceId } = await params;
  await requireWorkspaceAccess(workspaceId);

  return (
    <ComingSoonPage
      title="Sprints"
      icon={Zap}
      heading="Sprint management is coming soon"
      description="Workspace sprints will appear here once sprint management is available."
    />
  );
}
