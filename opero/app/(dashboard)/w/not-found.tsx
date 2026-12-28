import Link from "next/link";

export default function WorkspaceNotFound() {
  return (
    <div className="min-h-full bg-background p-8 text-foreground">
      <h1 className="text-2xl font-semibold">Workspace unavailable</h1>
      <p className="mt-2 text-muted-foreground">
        This workspace does not exist or you do not have access to it.
      </p>
      <Link href="/dashboard" className="mt-4 inline-block text-primary underline">
        Go to your dashboard
      </Link>
    </div>
  );
}
