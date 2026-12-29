import Link from "next/link";
import { Button } from "@/components/ui/button";
import { INVITATIONS_PATH } from "@/constants/invitations";
import { WORKSPACE_NAVIGATION } from "@/constants/workspace-navigation";

export function JoinWorkspaceOption() {
  if (!WORKSPACE_NAVIGATION.joinWorkspace.enabled) return null;
  return (
    <div className="flex flex-col items-center gap-2 border-t border-border pt-5">
      <Button asChild variant="outline" size="lg" className="h-10 w-full">
        <Link href={INVITATIONS_PATH}>Join Workspace</Link>
      </Button>
    </div>
  );
}
