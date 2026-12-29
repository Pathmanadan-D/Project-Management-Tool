import { ErrorState } from "@/components/shared/error-state";
import { WorkspaceSettings } from "@/features/workspace/components/workspace-settings";
import { getWorkspaceSettings } from "@/services/supabase/workspace-settings";
import { requireWorkspaceAccess } from "@/services/supabase/workspaces";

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
  if (requested === "invitations" && role === "admin") return "invitations";
  return "general";
}

export default async function WorkspaceSettingsPage({
  params,
  searchParams,
}: WorkspaceSettingsPageProps) {
  const { workspaceId } = await params;
  const { section } = await searchParams;
  const workspace = await requireWorkspaceAccess(workspaceId);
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

  return (
    <div className="min-h-full bg-secondary p-4 text-foreground sm:p-6 lg:p-8">
      <WorkspaceSettings
        settings={settings.data}
        section={resolveSection(section, workspace.role)}
      />
    </div>
  );
}
