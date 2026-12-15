import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

interface NavbarProps {
  showThemeToggle?: boolean;
}

export default function Navbar({ showThemeToggle = true }: NavbarProps) {
  return (
    <nav className="flex items-center justify-between border-b border-border bg-background p-4">
      <div className="text-xl font-bold text-foreground">Opero</div>
      <div className="flex items-center gap-2 sm:gap-4">
        <Link href="/dashboard">
          <Button variant="ghost">Dashboard</Button>
        </Link>
        <Link href="/projects">
          <Button variant="ghost">Projects</Button>
        </Link>
        <Link href="/tasks">
          <Button variant="ghost">Tasks</Button>
        </Link>
        {showThemeToggle ? <ThemeToggle /> : null}
      </div>
    </nav>
  );
}
