import { useId, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

// "unavailable": the module does not exist. "empty": a real query found nothing.
export type DashboardCardBody =
  | { unavailable: string; empty?: never; children?: never }
  | { empty: { title: string; description: string }; unavailable?: never; children?: never }
  | { children: ReactNode; unavailable?: never; empty?: never };

export type DashboardScaffoldProps = DashboardCardBody & {
  title: string;
  icon?: LucideIcon;
};

type DashboardCardProps = DashboardScaffoldProps & {
  compact?: boolean;
  bodyClassName?: string;
};

export function DashboardCard({ title, icon: Icon, compact = false, bodyClassName, unavailable, empty, children }: DashboardCardProps) {
  const headingId = useId();
  const state = unavailable !== undefined ? "unavailable" : empty ? "empty" : "ready";

  return (
    <Card role="region" aria-labelledby={headingId} data-dashboard-card={title} data-state={state} className="min-w-0 shadow-xs">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {Icon ? <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" /> : null}
          <h2 id={headingId} className={cn("min-w-0 wrap-break-word", compact ? "text-sm" : "font-semibold")}>
            {title}
          </h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        {unavailable !== undefined ? (
          <div
            className={cn(
              "flex flex-1 text-sm text-muted-foreground",
              !compact && "items-center justify-center rounded-lg border border-dashed border-border p-4 text-center",
              bodyClassName
            )}
          >
            <p className="max-w-sm wrap-break-word">{unavailable}</p>
          </div>
        ) : empty ? (
          <EmptyState title={empty.title} description={empty.description} icon={Icon} className={cn("flex-1", bodyClassName)} />
        ) : (
          <div className={cn("flex-1", bodyClassName)}>{children}</div>
        )}
      </CardContent>
    </Card>
  );
}
