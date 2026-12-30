import Link from "next/link";
import { cn } from "@/lib/utils";

interface OperoLogoProps {
  href: string;
  compact?: boolean;
  className?: string;
  onNavigate?: () => void;
}

export function OperoLogo({
  href,
  compact = false,
  className,
  onNavigate,
}: OperoLogoProps) {
  return (
    <Link
      href={href}
      aria-label="Opero home"
      onClick={onNavigate}
      className={cn(
        "flex w-fit items-center gap-2 rounded-md text-foreground transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className
      )}
    >
      <span
        aria-hidden="true"
        className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground"
      >
        O
      </span>
      <span className={cn("text-lg font-semibold tracking-tight", compact && "sr-only")}>
        Opero
      </span>
    </Link>
  );
}
