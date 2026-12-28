"use client";

interface WorkspaceErrorProps {
  retry: () => void;
}

export function WorkspaceError({ retry }: WorkspaceErrorProps) {
  return (
    <div className="min-h-full bg-background p-8 text-foreground" role="alert">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="mt-2 text-muted-foreground">
        We could not load your workspace information. Please try again.
      </p>
      <button
        type="button"
        onClick={retry}
        className="mt-4 rounded-md bg-primary px-4 py-2 text-primary-foreground"
      >
        Try again
      </button>
    </div>
  );
}
