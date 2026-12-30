"use client";

import { createContext, useContext, useEffect } from "react";
import { isCurrentCommandDestination, type CommandDestinationId, type PaletteCommand } from "@/constants/command-palette";
import { isSameCommandScope, recordRecentCommand, type CommandScope } from "@/utils/command-palette";

export interface CommandContextValue {
  scope: CommandScope;
  commands: PaletteCommand[];
  active: boolean;
}

export const CommandContext = createContext<CommandContextValue | null>(null);

interface CommandVisitProps {
  userId: string;
  workspaceId: string;
  destination: CommandDestinationId;
}

// Rendered only by a page that the server authorized and loaded successfully,
// so loading, error, denied and redirected states never reach recent history.
export function CommandVisit({ userId, workspaceId, destination }: CommandVisitProps) {
  const context = useContext(CommandContext);

  useEffect(() => {
    if (!context?.active) return;
    const { scope, commands } = context;
    if (!isSameCommandScope(scope, { userId, workspaceId })) {
      // The layout still belongs to the account that was signed in earlier.
      if (scope.workspaceId === workspaceId) window.location.replace("/dashboard");
      return;
    }
    const href = commands.find((command) => command.group === "navigation" && command.id === destination)?.href;
    if (!href || !isCurrentCommandDestination(href, window.location.pathname, window.location.search)) return;
    recordRecentCommand(scope, destination, (id) => commands.some((command) => command.group === "navigation" && command.id === id));
  }, [context, userId, workspaceId, destination]);

  return null;
}
