import { LogoutButton } from "@/app/(dashboard)/dashboard/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";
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
    <div className="min-h-full bg-secondary p-8 text-foreground">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LogoutButton />
          </div>
        </div>
        <p className="mt-4 break-words">Workspace: {workspace.workspaceName}</p>
        <p className="mt-2 text-muted-foreground">
          Dashboard features are coming in a later development priority.
        </p>
      </div>
    </div>
  );
}
