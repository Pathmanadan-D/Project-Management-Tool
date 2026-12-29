"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { forgetWorkspaceOutsideRoute } from "@/features/app-shell/components/workspace-access-loss";

export const AuthorizedDashboardContext = createContext<string | null>(null);

let currentPath: string | null = null;
let previousInternalPath: string | null = null;

export function NavigationTracker() {
  const pathname = usePathname();

  useEffect(() => {
    forgetWorkspaceOutsideRoute(pathname);
    if (currentPath === pathname) return;
    if (currentPath !== null) {
      previousInternalPath =
        currentPath.startsWith("/") &&
        !currentPath.startsWith("//") &&
        !currentPath.startsWith("/auth/")
          ? currentPath
          : null;
    }
    currentPath = pathname;
  }, [pathname]);

  return null;
}

interface ErrorStateProps {
  code: string;
  title: string;
  description: string;
  children?: ReactNode;
  onRetry?: () => void;
}

export function ErrorState({ code, title, description, children, onRetry }: ErrorStateProps) {
  const router = useRouter();
  const pathname = usePathname();
  const authorizedDashboard = useContext(AuthorizedDashboardContext);
  const dashboard = authorizedDashboard ?? "/dashboard";

  function goBack(): void {
    const previous = previousInternalPath;
    if (previous && previous !== pathname) {
      router.push(previous);
      return;
    }
    if (pathname !== dashboard) {
      router.push(dashboard);
    } else {
      router.push("/");
    }
  }

  return (
    <div
      className="flex min-h-[60vh] w-full flex-1 items-center justify-center bg-background px-4 py-10 text-foreground"
      role={onRetry ? "alert" : undefined}
    >
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-center text-card-foreground shadow-sm sm:p-8">
        <p className="text-sm font-semibold text-primary">{code}</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-3 text-sm text-muted-foreground">{description}</p>
        {children}
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row sm:flex-wrap">
          {onRetry ? (
            <Button type="button" size="lg" onClick={onRetry}>
              Try again
            </Button>
          ) : null}
          <Button type="button" variant="outline" size="lg" onClick={goBack}>
            Go Back
          </Button>
          <Button asChild variant={onRetry ? "outline" : "default"} size="lg">
            <Link href={dashboard}>Go to Dashboard</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

export function AccessDenied() {
  return (
    <ErrorState
      code="403"
      title="Access denied"
      description="You do not have permission to view this content. If you need access, contact your workspace Admin."
    />
  );
}
