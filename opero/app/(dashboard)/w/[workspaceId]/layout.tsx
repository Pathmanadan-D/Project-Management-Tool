import { Suspense, type ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { WorkspaceAccessBoundary } from "@/features/app-shell/components/workspace-access-loss";
import { WorkspaceShell } from "@/features/app-shell/components/workspace-shell";
import { NotificationProvider } from "@/features/notifications/components/notification-provider";
import { getUnreadNotificationCount } from "@/services/supabase/notifications";
import { getMyPendingInvitationCount } from "@/services/supabase/invitations";
import { getAuthenticatedWorkspaceList } from "@/services/supabase/workspace-list";
import { getWorkspaceShellData } from "@/services/supabase/workspace-shell";
import { requireWorkspaceAccess } from "@/services/supabase/workspaces";

export const dynamic = "force-dynamic";

interface WorkspaceLayoutProps {
  children: ReactNode;
  params: Promise<{ workspaceId: string }>;
}

export default async function WorkspaceLayout({
  children,
  params,
}: WorkspaceLayoutProps) {
  const { workspaceId } = await params;
  const workspace = await requireWorkspaceAccess(workspaceId);
  // Streamed so the shell does not wait for the unread count.
  const notificationCount = getUnreadNotificationCount(workspace);
  const [shell, cookieStore, workspaceList, pendingInvitationCount] = await Promise.all([
    getWorkspaceShellData(workspace),
    cookies(),
    getAuthenticatedWorkspaceList(),
    getMyPendingInvitationCount(),
  ]);

  if (workspaceList.status === "unauthenticated") {
    redirect("/login");
  }

  if (workspaceList.status === "empty") {
    redirect("/dashboard");
  }

  if (
    workspaceList.status === "ok" &&
    !workspaceList.workspaces.some((item) => item.workspaceId === workspace.workspaceId)
  ) {
    redirect("/dashboard");
  }

  return (
    <Suspense fallback={null}>
      <WorkspaceAccessBoundary key={workspace.workspaceId} workspaceId={workspace.workspaceId}>
        <NotificationProvider
          key={`${workspace.workspaceId}:${workspace.userId}`}
          workspaceId={workspace.workspaceId}
          recipientId={workspace.userId}
          initialCount={notificationCount}
        >
          <WorkspaceShell
            shell={{ ...shell, pendingInvitationCount }}
            workspaceList={workspaceList}
            initialCollapsed={cookieStore.get("opero-sidebar-collapsed")?.value === "true"}
          >
            {children}
          </WorkspaceShell>
        </NotificationProvider>
      </WorkspaceAccessBoundary>
    </Suspense>
  );
}
