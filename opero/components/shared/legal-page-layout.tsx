import type { ReactNode } from "react";
import { OperoLogo } from "@/components/shared/opero-logo";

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
          <OperoLogo href="/" />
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
