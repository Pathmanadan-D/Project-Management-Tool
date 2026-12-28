import { LogoutButton } from "@/app/(dashboard)/dashboard/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Card, CardContent } from "@/components/ui/card";
import { CreateWorkspaceForm } from "@/features/workspace/components/create-workspace-form";
import { requireWorkspaceUser } from "@/lib/supabase/auth-helpers";

export const dynamic = "force-dynamic";

export default async function CreateWorkspacePage() {
  await requireWorkspaceUser();

  return (
    <div className="min-h-full flex-1 bg-secondary px-4 py-6 text-foreground sm:px-6 sm:py-10">
      <div className="mx-auto w-full max-w-xl">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="flex size-8 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground"
            >
              O
            </span>
            <span className="text-lg font-semibold tracking-tight">Opero</span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LogoutButton />
          </div>
        </div>
        <Card className="border-border bg-card py-6 shadow-sm">
          <CardContent className="px-4 sm:px-6">
            <div className="mb-6">
              <h1 className="text-2xl font-semibold tracking-tight">
                Create your workspace
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Set up a workspace to organize your projects and collaborate with your team.
              </p>
            </div>
            <CreateWorkspaceForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
