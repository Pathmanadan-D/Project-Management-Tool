"use client";

import "./globals.css";
import { ErrorState } from "@/components/shared/error-state";

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground antialiased">
        <title>Something went wrong | Opero</title>
        <main>
          <ErrorState
            code="500"
            title="Something went wrong"
            description="An unexpected error occurred. Please try again."
            onRetry={retry}
          />
        </main>
      </body>
    </html>
  );
}
