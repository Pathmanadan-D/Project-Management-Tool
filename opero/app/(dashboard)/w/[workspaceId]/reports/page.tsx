import { ChartColumn } from "lucide-react";
import { ComingSoonPage } from "@/components/shared/coming-soon-page";
import { requireWorkspaceAccess } from "@/services/supabase/workspaces";

export const dynamic = "force-dynamic";

interface ReportsPageProps {
  params: Promise<{ workspaceId: string }>;
}

export default async function ReportsPage({ params }: ReportsPageProps) {
  const { workspaceId } = await params;
  await requireWorkspaceAccess(workspaceId);

  return (
    <ComingSoonPage
      title="Reports"
      icon={ChartColumn}
      heading="Reports are coming soon"
      description="Workspace reports and analytics will appear here once reporting functionality is available."
    />
  );
}
