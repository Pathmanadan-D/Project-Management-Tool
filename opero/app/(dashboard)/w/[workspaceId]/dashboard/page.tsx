import { requireWorkspaceAccess } from "@/services/supabase/workspaces";

export const dynamic = "force-dynamic";

interface WorkspaceDashboardPageProps {
  params: Promise<{ workspaceId: string }>;
}

export default async function WorkspaceDashboardPage({
  params,
}: WorkspaceDashboardPageProps) {
  const { workspaceId } = await params;
  const workspace = await requireWorkspaceAccess(workspaceId);

  return (
    <div className="min-h-full bg-secondary p-4 text-foreground sm:p-6 lg:p-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        </div>
        <p className="mt-4 wrap-break-word">Workspace: {workspace.workspaceName}</p>
        <p className="mt-2 text-muted-foreground">
          Dashboard features are coming in a later development priority.
        </p>
      </div>
    </div>
  );
}
