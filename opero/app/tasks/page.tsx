import { requireAuthenticatedUser } from "@/lib/supabase/auth-helpers";

export default async function TasksPage() {
    await requireAuthenticatedUser();

    return (
      <div className="p-8">
        <h1 className="text-3xl font-bold">Tasks</h1>
        <p className="mt-2 text-muted-foreground">View and track your tasks.</p>
      </div>
    );
  }