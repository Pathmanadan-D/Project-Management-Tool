import { Button } from "@/components/ui/button";

export function JoinWorkspaceOption() {
  return (
    <div className="flex flex-col items-center gap-2 border-t border-border pt-5">
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="h-10 w-full"
        disabled
        aria-describedby="join-workspace-availability"
      >
        Join Workspace
      </Button>
      <p id="join-workspace-availability" className="text-sm text-muted-foreground">
        Available soon
      </p>
    </div>
  );
}
