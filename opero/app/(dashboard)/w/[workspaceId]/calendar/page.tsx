import { CalendarDays } from "lucide-react";
import { ComingSoonPage } from "@/components/shared/coming-soon-page";
import { requireWorkspaceAccess } from "@/services/supabase/workspaces";

export const dynamic = "force-dynamic";

interface CalendarPageProps {
  params: Promise<{ workspaceId: string }>;
}

export default async function CalendarPage({ params }: CalendarPageProps) {
  const { workspaceId } = await params;
  await requireWorkspaceAccess(workspaceId);

  return (
    <ComingSoonPage
      title="Calendar"
      icon={CalendarDays}
      heading="Calendar is coming soon"
      description="Workspace schedules and deadlines will appear here once calendar functionality is available."
    />
  );
}
