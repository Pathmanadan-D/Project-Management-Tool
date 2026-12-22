import { requireAuthenticatedUser } from "@/lib/supabase/auth-helpers";

export default async function ProjectsPage() {
  await requireAuthenticatedUser();

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold">Projects</h1>
      <p className="text-muted-foreground mt-2">
        Project management placeholder.
      </p>
    </div>
  );
}