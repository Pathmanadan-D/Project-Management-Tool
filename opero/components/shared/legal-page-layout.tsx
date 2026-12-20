import type { ReactNode } from "react";
import Link from "next/link";

interface LegalPageLayoutProps {
  title: string;
  children: ReactNode;
}

/**
 * Standalone legal placeholder layout for Privacy Policy and Terms of Service.
 * Does not use the Auth or Dashboard layouts.
 */
export function LegalPageLayout({ title, children }: LegalPageLayoutProps) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex w-full max-w-3xl items-center px-4 py-4 sm:px-6">
          <Link
            href="/"
            aria-label="Opero home"
            className="flex items-center gap-2 rounded-md text-foreground transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground">
              O
            </span>
            <span className="text-lg font-semibold tracking-tight">Opero</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-10 sm:px-6 sm:py-12">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          {title}
        </h1>
        <div className="mt-4 text-base leading-7 text-muted-foreground">
          {children}
        </div>
      </main>
    </div>
  );
}
