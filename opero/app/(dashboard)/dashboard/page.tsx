import Link from "next/link";
import { redirect } from "next/navigation";
import { resolveWorkspaceEntry } from "@/services/supabase/workspaces";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const resolution = await resolveWorkspaceEntry();

  if (resolution.status === "resolved") {
    redirect(`/w/${resolution.workspaceId}/dashboard`);
  }

  if (resolution.status === "preference_failed") {
    return (
      <div className="p-8 text-foreground" role="alert">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="mt-2 text-muted-foreground">
          Your workspace preference could not be saved. You can still open your workspace.
        </p>
        <Link
          href={`/w/${resolution.workspaceId}/dashboard`}
          className="mt-4 inline-block text-primary underline"
        >
          Open workspace
        </Link>
      </div>
    );
  }

  redirect("/create-workspace");
}
