import { notFound } from "next/navigation";
import { WORKSPACE_NAVIGATION } from "@/constants/workspace-navigation";
import { WorkspaceAccessLost } from "@/features/app-shell/components/workspace-access-loss";
import { CommandVisit } from "@/features/command-palette/components/command-visit";
import { NotificationsPage } from "@/features/notifications/components/notifications-page";
import { getNotificationPage } from "@/services/supabase/notifications";
import { requireWorkspaceAccess } from "@/services/supabase/workspaces";

export const dynamic = "force-dynamic";

interface WorkspaceNotificationsPageProps {
  params: Promise<{ workspaceId: string }>;
}

export default async function WorkspaceNotificationsPage({ params }: WorkspaceNotificationsPageProps) {
  const { workspaceId } = await params;
  const workspace = await requireWorkspaceAccess(workspaceId);
  if (!WORKSPACE_NAVIGATION.notifications.enabled) notFound();

  const result = await getNotificationPage(workspace);
  if (!result.success && result.code === "access_lost") return <WorkspaceAccessLost />;

  return (
    <div className="min-h-full bg-secondary p-4 text-foreground sm:p-6 lg:p-8">
      {result.success ? (
        <CommandVisit userId={workspace.userId} workspaceId={workspace.workspaceId} destination="notifications" />
      ) : null}
      <NotificationsPage initial={result} />
    </div>
  );
}
