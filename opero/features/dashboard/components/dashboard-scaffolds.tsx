import { DashboardCard, type DashboardScaffoldProps } from "@/features/dashboard/components/dashboard-card";

export function MetricCard(props: DashboardScaffoldProps) {
  return <DashboardCard {...props} compact />;
}

export function ChartContainer(props: DashboardScaffoldProps) {
  return <DashboardCard {...props} bodyClassName="min-h-48" />;
}

export function DashboardListSection(props: DashboardScaffoldProps) {
  return <DashboardCard {...props} bodyClassName="min-h-36" />;
}
