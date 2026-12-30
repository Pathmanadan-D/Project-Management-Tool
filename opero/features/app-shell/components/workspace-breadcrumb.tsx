import Link from "next/link";
import { ChevronRight } from "lucide-react";
import {
  getCurrentNavigationItem,
  WORKSPACE_NAVIGATION,
  workspaceRoute,
} from "@/constants/workspace-navigation";

interface WorkspaceBreadcrumbProps {
  workspaceId: string;
  pathname: string;
}

export function WorkspaceBreadcrumb({ workspaceId, pathname }: WorkspaceBreadcrumbProps) {
  const current = getCurrentNavigationItem(pathname, workspaceId);
  const isDashboard = current === WORKSPACE_NAVIGATION.dashboard;

  return (
    <nav aria-label="Breadcrumb" className="min-w-0 border-b border-border bg-background px-4 py-3 sm:px-6">
      <ol className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
        <li className="min-w-0">
          {isDashboard ? (
            <span aria-current="page" className="font-medium text-foreground">
              Dashboard
            </span>
          ) : (
            <Link
              href={workspaceRoute(workspaceId, "dashboard")}
              className="rounded-sm hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Dashboard
            </Link>
          )}
        </li>
        {!isDashboard ? (
          <>
            <li aria-hidden="true">
              <ChevronRight className="size-4" />
            </li>
            <li className="min-w-0">
              <span aria-current="page" className="block truncate font-medium text-foreground">
                {current?.label ?? "Workspace"}
              </span>
            </li>
          </>
        ) : null}
      </ol>
    </nav>
  );
}
