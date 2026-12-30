import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { DASHBOARD_METRICS } from "@/constants/dashboard";
import { DashboardLayout, DashboardMetricGrid, DashboardSectionGrid } from "@/features/dashboard/components/dashboard-layout";

export function OnboardingSkeleton() {
  return (
    <Card data-skeleton="onboarding">
      <CardContent className="space-y-4">
        <Skeleton className="h-5 w-48 max-w-full" />
        <Skeleton className="h-4 w-72 max-w-full" />
        <Skeleton className="h-1.5 w-full rounded-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </CardContent>
    </Card>
  );
}

function CardSkeleton({ name, height }: { name: string; height: string }) {
  return (
    <Card data-skeleton={name}>
      <CardContent className="space-y-4">
        <Skeleton className="h-5 w-32 max-w-full" />
        <Skeleton className={`w-full ${height}`} />
      </CardContent>
    </Card>
  );
}

export function DashboardSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className="min-h-full bg-secondary">
      <span className="sr-only">Loading dashboard</span>
      <div aria-hidden="true">
        <DashboardLayout>
          <div data-skeleton="header" className="space-y-2">
            <Skeleton className="h-8 w-36" />
            <Skeleton className="h-6 w-64 max-w-full" />
            <Skeleton className="h-5 w-80 max-w-full" />
          </div>
          <OnboardingSkeleton />
          <DashboardMetricGrid>
            {DASHBOARD_METRICS.map((metric) => (
              <CardSkeleton key={metric.title} name="metric" height="h-10" />
            ))}
          </DashboardMetricGrid>
          <DashboardSectionGrid>
            <CardSkeleton name="chart" height="h-48" />
            <CardSkeleton name="progress" height="h-48" />
          </DashboardSectionGrid>
          <DashboardSectionGrid>
            <CardSkeleton name="deadlines" height="h-36" />
            <CardSkeleton name="activity" height="h-36" />
          </DashboardSectionGrid>
        </DashboardLayout>
      </div>
    </div>
  );
}
