import Link from "next/link";
import { LogoutButton } from "@/app/(dashboard)/dashboard/logout-button";
import { OperoLogo } from "@/components/shared/opero-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { ReceivedInvitations } from "@/features/invitations/components/received-invitations";
import { requireWorkspaceUser } from "@/lib/supabase/auth-helpers";
import { getMyPendingInvitations } from "@/services/supabase/invitations";

export const dynamic = "force-dynamic";

export default async function InvitationsPage() {
  // requireWorkspaceUser checks the session only; membership is not needed.
  const user = await requireWorkspaceUser();
  const result = await getMyPendingInvitations();

  return (
    <div className="min-h-full flex-1 bg-secondary px-4 py-6 text-foreground sm:px-6 sm:py-10">
      <div className="mx-auto w-full max-w-2xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <OperoLogo href="/dashboard" />
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost">
              <Link href="/dashboard">Dashboard</Link>
            </Button>
            <ThemeToggle />
            <LogoutButton />
          </div>
        </div>
        <div className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight">Your Invitations</h1>
          <p className="mt-2 text-sm wrap-anywhere text-muted-foreground">
            Review workspace invitations sent to {user.email ?? "your account"}. Invitations must be
            reviewed using the email address that received them.
          </p>
        </div>
        <ReceivedInvitations result={result} />
      </div>
    </div>
  );
}
