import type { ReactNode } from "react";

interface DashboardLayoutProps {
  children: ReactNode;
}

// Shared by the page and its skeleton. Columns follow the space left by the sidebar.
export function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <div className="min-h-full bg-secondary p-4 text-foreground sm:p-6 lg:p-8">
      <div className="@container mx-auto flex w-full max-w-5xl flex-col gap-6">{children}</div>
    </div>
  );
}

export function DashboardMetricGrid({ children }: DashboardLayoutProps) {
  return (
    <div data-dashboard-grid="metrics" className="grid grid-cols-1 gap-4 @md:grid-cols-2 @4xl:grid-cols-4">
      {children}
    </div>
  );
}

export function DashboardSectionGrid({ children }: DashboardLayoutProps) {
  return (
    <div data-dashboard-grid="sections" className="grid grid-cols-1 gap-4 @2xl:grid-cols-2">
      {children}
    </div>
  );
}
