import { Clock } from "lucide-react";
import { ComingSoonPage } from "@/components/shared/coming-soon-page";
import { requireWorkspaceAccess } from "@/services/supabase/workspaces";

export const dynamic = "force-dynamic";

interface TimeTrackingPageProps {
  params: Promise<{ workspaceId: string }>;
}

export default async function TimeTrackingPage({
  params,
}: TimeTrackingPageProps) {
  const { workspaceId } = await params;
  await requireWorkspaceAccess(workspaceId);

  return (
    <ComingSoonPage
      title="Time Tracking"
      icon={Clock}
      heading="Time tracking is coming soon"
      description="Time tracking information will appear here once time tracking functionality is available."
    />
  );
}
