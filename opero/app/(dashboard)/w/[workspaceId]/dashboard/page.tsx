import { DASHBOARD_METRICS, PROJECT_PROGRESS, RECENT_ACTIVITY, TASK_OVERVIEW, UPCOMING_DEADLINES } from "@/constants/dashboard";
import { CommandVisit } from "@/features/command-palette/components/command-visit";
import { WorkspaceAccessLost } from "@/features/app-shell/components/workspace-access-loss";
import { DashboardLayout, DashboardMetricGrid, DashboardSectionGrid } from "@/features/dashboard/components/dashboard-layout";
import { DashboardOverview } from "@/features/dashboard/components/dashboard-overview";
import { ChartContainer, DashboardListSection, MetricCard } from "@/features/dashboard/components/dashboard-scaffolds";
import { getDashboardData } from "@/services/supabase/onboarding";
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
  const dashboard = await getDashboardData(workspace);
  if (!dashboard.onboarding.success && dashboard.onboarding.code === "access_lost") return <WorkspaceAccessLost />;

  return (
    <DashboardLayout>
      {dashboard.onboarding.success ? (
        <CommandVisit userId={workspace.userId} workspaceId={workspace.workspaceId} destination="dashboard" />
      ) : null}
      <DashboardOverview
        key={`${workspace.workspaceId}:${workspace.userId}`}
        workspaceName={workspace.workspaceName}
        initial={dashboard}
      />
      <DashboardMetricGrid>
        {DASHBOARD_METRICS.map((metric) => (
          <MetricCard key={metric.title} title={metric.title} icon={metric.icon} unavailable={metric.message} />
        ))}
      </DashboardMetricGrid>
      <DashboardSectionGrid>
        <ChartContainer title={TASK_OVERVIEW.title} icon={TASK_OVERVIEW.icon} unavailable={TASK_OVERVIEW.message} />
        <DashboardListSection title={PROJECT_PROGRESS.title} icon={PROJECT_PROGRESS.icon} unavailable={PROJECT_PROGRESS.message} />
      </DashboardSectionGrid>
      <DashboardSectionGrid>
        {[UPCOMING_DEADLINES, RECENT_ACTIVITY].map((section) => (
          <DashboardListSection key={section.title} title={section.title} icon={section.icon} unavailable={section.message} />
        ))}
      </DashboardSectionGrid>
    </DashboardLayout>
  );
}
