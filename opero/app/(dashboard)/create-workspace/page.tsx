import { LogoutButton } from "@/app/(dashboard)/dashboard/logout-button";
import { requireWorkspaceUser } from "@/lib/supabase/auth-helpers";

export const dynamic = "force-dynamic";

export default async function CreateWorkspacePage() {
  await requireWorkspaceUser();

  return (
    <div className="min-h-full bg-secondary p-8 text-foreground">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold tracking-tight">
            Welcome to Opero
          </h1>
          <LogoutButton />
        </div>
        <p className="mt-4 text-muted-foreground">
          You need a workspace to get started.
        </p>
        <p className="mt-2 text-muted-foreground">
          Workspace creation will be available in the next development priority.
        </p>
      </div>
    </div>
  );
}
