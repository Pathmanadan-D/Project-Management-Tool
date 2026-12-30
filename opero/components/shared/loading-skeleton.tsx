import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type LoadingSkeletonVariant =
  | "heading"
  | "card"
  | "list"
  | "table"
  | "avatar"
  | "content";

interface LoadingSkeletonProps {
  variant?: LoadingSkeletonVariant;
  label?: string;
  rows?: number;
  className?: string;
}

export function LoadingSkeleton({
  variant = "content",
  label = "Loading content",
  rows = 3,
  className,
}: LoadingSkeletonProps) {
  const items = Array.from({ length: Math.max(1, Math.min(rows, 20)) }, (_, index) => index);
  let content: ReactNode;

  switch (variant) {
    case "heading":
      content = (
        <>
          <Skeleton className="h-8 w-2/5" />
          <Skeleton className="h-4 w-3/5" />
        </>
      );
      break;
    case "card":
      content = (
        <div className="space-y-4 rounded-xl border border-border bg-card p-5">
          <Skeleton className="h-5 w-1/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      );
      break;
    case "list":
      content = items.map((item) => (
        <div key={item} className="flex items-center gap-3 rounded-lg border border-border p-3">
          <Skeleton className="size-5 shrink-0" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="hidden h-4 w-16 sm:block" />
        </div>
      ));
      break;
    case "table":
      content = (
        <div className="overflow-hidden rounded-lg border border-border">
          {[0, ...items].map((item, index) => (
            <div
              key={index}
              className={cn("grid grid-cols-3 gap-3 border-b border-border p-3 last:border-b-0", index === 0 && "bg-muted/50")}
            >
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-4 w-3/5" />
            </div>
          ))}
        </div>
      );
      break;
    case "avatar":
      content = (
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      );
      break;
    default:
      content = (
        <>
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-2/3" />
        </>
      );
  }

  return (
    <div role="status" aria-busy="true" aria-live="polite" className={cn("w-full space-y-3", className)}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="space-y-3">
        {content}
      </div>
    </div>
  );
}
