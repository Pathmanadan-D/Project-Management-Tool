import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

interface NavbarProps {
  showThemeToggle?: boolean;
  workspaceId?: string | null;
  logoHref?: string;
}

export default function Navbar({
  showThemeToggle = true,
  workspaceId = null,
  logoHref = "/",
}: NavbarProps) {
  return (
    <nav className="flex items-center justify-between border-b border-border bg-background p-4">
      <Link
        href={logoHref}
        aria-label="Opero home"
        className="rounded-sm text-xl font-bold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Opero
      </Link>
      <div className="flex items-center gap-2 sm:gap-4">
        <Link href={workspaceId ? `/w/${workspaceId}/dashboard` : "/dashboard"}>
          <Button variant="ghost">Dashboard</Button>
        </Link>
        {workspaceId ? (
          <>
            <Link href={`/w/${workspaceId}/projects`}>
              <Button variant="ghost">Projects</Button>
            </Link>
            <Link href={`/w/${workspaceId}/my-tasks`}>
              <Button variant="ghost">My Tasks</Button>
            </Link>
          </>
        ) : null}
        {showThemeToggle ? <ThemeToggle /> : null}
      </div>
    </nav>
  );
}
