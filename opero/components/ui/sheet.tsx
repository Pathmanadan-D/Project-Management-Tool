"use client";

import type { ComponentProps } from "react";
import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import { cn } from "@/lib/utils";

function Sheet(props: ComponentProps<typeof Dialog.Root>) {
  return <Dialog.Root data-slot="sheet" {...props} />;
}

function SheetTrigger(props: ComponentProps<typeof Dialog.Trigger>) {
  return <Dialog.Trigger data-slot="sheet-trigger" {...props} />;
}

function SheetContent({
  className,
  children,
  ...props
}: ComponentProps<typeof Dialog.Content>) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
      <Dialog.Content
        data-slot="sheet-content"
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex h-dvh w-70 max-w-[calc(100vw-3rem)] flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground shadow-lg outline-none",
          className
        )}
        {...props}
      >
        {children}
        <Dialog.Close
          aria-label="Close navigation menu"
          className="absolute top-3 right-3 flex size-8 items-center justify-center rounded-md text-sidebar-foreground hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <X className="size-4" aria-hidden="true" />
        </Dialog.Close>
      </Dialog.Content>
    </Dialog.Portal>
  );
}

function SheetTitle(props: ComponentProps<typeof Dialog.Title>) {
  return <Dialog.Title data-slot="sheet-title" {...props} />;
}

export { Sheet, SheetContent, SheetTitle, SheetTrigger };
