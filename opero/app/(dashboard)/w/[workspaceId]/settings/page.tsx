import { Suspense } from "react";
import { AccessDenied, ErrorState } from "@/components/shared/error-state";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { WORKSPACE_NAVIGATION } from "@/constants/workspace-navigation";
import { CommandVisit } from "@/features/command-palette/components/command-visit";
import { WorkspaceInvitations } from "@/features/invitations/components/workspace-invitations";
import { getWorkspaceInvitations } from "@/services/supabase/invitations";
import { WorkspaceAccessLost } from "@/features/app-shell/components/workspace-access-loss";
import { WorkspaceMembers } from "@/features/workspace/components/workspace-members";
import { getMemberDirectory } from "@/services/supabase/workspace-members";
import { WorkspaceSettings } from "@/features/workspace/components/workspace-settings";
import { getWorkspaceSettings } from "@/services/supabase/workspace-settings";
import { requireWorkspaceAccess, type WorkspaceContext } from "@/services/supabase/workspaces";

export const dynamic = "force-dynamic";

interface WorkspaceSettingsPageProps {
  params: Promise<{ workspaceId: string }>;
  searchParams: Promise<{ section?: string }>;
}

function resolveSection(
  requested: string | undefined,
  role: "admin" | "member"
): "general" | "members" | "invitations" {
  if (requested === "members") return "members";
  if (requested === "invitations" && role === "admin" && WORKSPACE_NAVIGATION.invite.enabled) return "invitations";
  return "general";
}

async function InvitationsSection({ workspace }: { workspace: WorkspaceContext }) {
  return (
    <WorkspaceInvitations workspaceId={workspace.workspaceId} result={await getWorkspaceInvitations(workspace)} />
  );
}

async function MembersSection({ workspace }: { workspace: WorkspaceContext }) {
  const result = await getMemberDirectory(workspace);
  if (!result.success && result.code === "access_lost") return <WorkspaceAccessLost />;
  return <WorkspaceMembers key={workspace.workspaceId} result={result} />;
}

export default async function WorkspaceSettingsPage({
  params,
  searchParams,
}: WorkspaceSettingsPageProps) {
  const { workspaceId } = await params;
  const { section } = await searchParams;
  const workspace = await requireWorkspaceAccess(workspaceId);
  if (section === "invitations" && workspace.role !== "admin") return <AccessDenied />;
  const settings = await getWorkspaceSettings(workspace);

  if (!settings.success) {
    return (
      <div className="min-h-full bg-secondary p-4 sm:p-6 lg:p-8">
        <ErrorState
          code="500"
          title="Workspace settings unavailable"
          description={settings.error}
        />
      </div>
    );
  }

  const activeSection = resolveSection(section, workspace.role);

  return (
    <div className="min-h-full bg-secondary p-4 text-foreground sm:p-6 lg:p-8">
      {activeSection === "general" ? (
        <CommandVisit userId={workspace.userId} workspaceId={workspace.workspaceId} destination="settings" />
      ) : null}
      <WorkspaceSettings
        settings={settings.data}
        section={activeSection}
        members={
          activeSection === "members" && WORKSPACE_NAVIGATION.members.enabled ? (
            <Suspense fallback={<LoadingSkeleton variant="list" label="Loading members" />}>
              <MembersSection workspace={workspace} />
            </Suspense>
          ) : null
        }
        invitations={
          activeSection === "invitations" ? (
            <Suspense fallback={<LoadingSkeleton variant="list" label="Loading invitations" />}>
              <InvitationsSection workspace={workspace} />
            </Suspense>
          ) : null
        }
      />
    </div>
  );
}
