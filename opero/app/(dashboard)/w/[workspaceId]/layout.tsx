import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { WorkspaceShell } from "@/features/app-shell/components/workspace-shell";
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
  const [shell, cookieStore] = await Promise.all([
    getWorkspaceShellData(workspace),
    cookies(),
  ]);

  return (
    <WorkspaceShell
      key={workspace.workspaceId}
      shell={shell}
      initialCollapsed={cookieStore.get("opero-sidebar-collapsed")?.value === "true"}
    >
      {children}
    </WorkspaceShell>
  );
}
