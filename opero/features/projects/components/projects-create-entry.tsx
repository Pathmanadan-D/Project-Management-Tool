"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CreateProjectDialog } from "@/features/projects/components/create-project-dialog";

interface ProjectsCreateEntryProps {
  workspaceId: string;
}

export function ProjectsCreateEntry({ workspaceId }: ProjectsCreateEntryProps) {
  const [open, setOpen] = useState(false);
  const [dialogKey, setDialogKey] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  return (
    <>
      <Button
        type="button"
        onClick={() => {
          setDialogKey((current) => current + 1);
          setOpen(true);
        }}
      >
        New Project
      </Button>
      {open ? (
        <CreateProjectDialog
          key={`${workspaceId}-${dialogKey}`}
          workspaceId={workspaceId}
          onOpenChange={setOpen}
          onCreated={() => {
            setToast("Project created successfully");
          }}
        />
      ) : null}
      {toast ? (
        <p
          role="status"
          className="fixed right-4 bottom-4 z-50 rounded-lg border border-border bg-card px-3 py-2 text-sm shadow-md"
        >
          {toast}
        </p>
      ) : null}
    </>
  );
}
