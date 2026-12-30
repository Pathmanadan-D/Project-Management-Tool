import { LoadingSkeleton } from "@/components/shared/loading-skeleton";

interface PageShellLoadingProps {
  label: string;
}

export function PageShellLoading({ label }: PageShellLoadingProps) {
  return (
    <div className="min-h-full bg-secondary p-4 text-foreground sm:p-6 lg:p-8">
      <div className="mx-auto w-full max-w-5xl">
        <LoadingSkeleton variant="heading" label={label} />
        <div className="mt-6 rounded-xl border border-dashed border-border bg-card px-4 py-10 sm:px-8">
          <LoadingSkeleton variant="content" label={label} />
        </div>
      </div>
    </div>
  );
}
