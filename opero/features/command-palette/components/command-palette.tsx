"use client";

import {
  createContext,
  Fragment,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, X } from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  COMMAND_EMPTY_MESSAGE,
  COMMAND_GROUP_LABELS,
  COMMAND_PLACEHOLDER,
  getAvailableCommands,
  isCurrentCommandDestination,
  matchesCommand,
  type CommandDestinationId,
  type PaletteCommand,
} from "@/constants/command-palette";
import { WORKSPACE_NAVIGATION, type WorkspaceRole } from "@/constants/workspace-navigation";
import { CommandContext } from "@/features/command-palette/components/command-visit";
import { cn } from "@/lib/utils";
import {
  detectShortcutPlatform,
  hasActiveOverlay,
  isComposingKey,
  isEditableTarget,
  isPaletteShortcut,
  readRecentCommands,
  shortcutHint,
  type ShortcutPlatform,
} from "@/utils/command-palette";

const { icon: SearchIcon, enabled: SEARCH_ENABLED } = WORKSPACE_NAVIGATION.search;
// Marks programmatic focus restoration so it does not reopen the tooltip.
const RESTORING = "data-restoring-focus";
const OPEN_LABEL = "Open command palette";

interface PaletteControls {
  open: boolean;
  disabled: boolean;
  openFrom: (trigger: HTMLElement) => void;
  themeError: string | null;
}

const ControlsContext = createContext<PaletteControls | null>(null);

function subscribeNever(): () => void {
  return () => {};
}

function readPlatform(): ShortcutPlatform {
  const agent = navigator as Navigator & { userAgentData?: { platform?: string } };
  return detectShortcutPlatform(agent.userAgentData?.platform || navigator.platform, navigator.userAgent);
}

function canFocus(element: HTMLElement | null): element is HTMLElement {
  return Boolean(
    element &&
      element !== document.body &&
      element.isConnected &&
      !element.matches(":disabled") &&
      !element.closest("[inert]") &&
      element.getClientRects().length > 0
  );
}

interface ViewportBox {
  height: number;
  top: number;
}

// iOS keeps the layout viewport tall behind the on-screen keyboard.
function useVisualViewport(enabled: boolean): ViewportBox | null {
  const [box, setBox] = useState<ViewportBox | null>(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!enabled || !viewport) return;
    const update = () => setBox(viewport.scale > 1.01 ? null : { height: viewport.height, top: viewport.offsetTop });
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, [enabled]);
  return enabled ? box : null;
}

interface CommandPaletteProviderProps {
  userId: string;
  workspaceId: string;
  role: WorkspaceRole;
  disabled: boolean;
  mobile: boolean;
  onBeforeNavigate: () => void;
  children: ReactNode;
}

// Mount with a key of user and workspace so no state survives a context change.
export function CommandPaletteProvider({
  userId,
  workspaceId,
  role,
  disabled,
  mobile,
  onBeforeNavigate,
  children,
}: CommandPaletteProviderProps) {
  const router = useRouter();
  const { resolvedTheme, setTheme, themeSaveError, themeSaving } = useTheme();
  const active = SEARCH_ENABLED && !disabled;
  const [open, setOpen] = useState(false);
  const [recent, setRecent] = useState<CommandDestinationId[]>([]);
  const [themeRequested, setThemeRequested] = useState(false);
  const returnFocus = useRef<HTMLElement | null>(null);
  const input = useRef<HTMLInputElement | null>(null);
  const executed = useRef(false);
  const navigating = useRef(false);
  const mounted = useRef(false);
  const viewport = useVisualViewport(open && mobile);

  const scope = useMemo(() => ({ userId, workspaceId }), [userId, workspaceId]);
  const commands = useMemo(() => getAvailableCommands(workspaceId, role), [workspaceId, role]);
  const context = useMemo(() => ({ scope, commands, active }), [scope, commands, active]);

  if (!active && open) setOpen(false);
  if (!active && recent.length) setRecent([]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const openFrom = useCallback(
    (origin: HTMLElement | null) => {
      if (!active || hasActiveOverlay()) return;
      returnFocus.current = origin;
      executed.current = false;
      navigating.current = false;
      setRecent(readRecentCommands(scope, (id) => commands.some((command) => command.group === "navigation" && command.id === id)));
      setOpen(true);
    },
    [active, scope, commands]
  );

  useEffect(() => {
    if (!active) return;
    function onKeyDown(event: KeyboardEvent) {
      if (!isPaletteShortcut(event)) return;
      if (isEditableTarget(event.target) || isEditableTarget(document.activeElement) || hasActiveOverlay()) return;
      event.preventDefault();
      openFrom(document.activeElement instanceof HTMLElement ? document.activeElement : null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [active, openFrom]);

  const isDark = resolvedTheme === "dark";

  function execute(id: PaletteCommand["id"]) {
    if (!mounted.current || !active || !open || executed.current) return;
    // Re-resolve against the current context; rendered items carry only an identifier.
    const command = commands.find((candidate) => candidate.id === id);
    if (!command) return;
    if (!window.location.pathname.toLowerCase().startsWith(`/w/${workspaceId.toLowerCase()}/`)) return;

    if (command.href === null) {
      if (themeSaving) return;
      executed.current = true;
      const dark = document.documentElement.classList.contains("dark");
      setThemeRequested(true);
      setOpen(false);
      setTheme(dark ? "light" : "dark", userId);
      return;
    }

    executed.current = true;
    setOpen(false);
    if (isCurrentCommandDestination(command.href, window.location.pathname, window.location.search)) return;
    navigating.current = true;
    onBeforeNavigate();
    router.push(command.href);
  }

  function handleCloseFocus(event: Event) {
    event.preventDefault();
    const origin = returnFocus.current;
    returnFocus.current = null;
    if (navigating.current || !mounted.current) return;
    const trigger = document.querySelector<HTMLElement>("[data-command-trigger]");
    const target = [origin, trigger, document.getElementById("workspace-content")].find(canFocus);
    if (!target) return;
    target.setAttribute(RESTORING, "");
    target.focus({ preventScroll: true });
    target.removeAttribute(RESTORING);
  }

  const themeError = themeRequested ? themeSaveError : null;
  const controls = useMemo<PaletteControls>(
    () => ({ open, disabled: !active, openFrom, themeError }),
    [open, active, openFrom, themeError]
  );

  const groups: { id: keyof typeof COMMAND_GROUP_LABELS; items: PaletteCommand[] }[] = [
    {
      id: "recent",
      items: recent.flatMap((id) => commands.filter((command) => command.group === "navigation" && command.id === id)),
    },
    { id: "navigation", items: commands.filter((command) => command.group === "navigation") },
    { id: "actions", items: commands.filter((command) => command.group === "actions") },
  ];
  const visibleGroups = groups.filter((group) => group.items.length > 0);

  function filter(_value: string, query: string, keywords?: string[]): number {
    return keywords && matchesCommand({ label: keywords[0] ?? "", keywords: keywords.slice(1) }, query) ? 1 : 0;
  }

  function guardKeys(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Enter" && !isComposingKey(event.nativeEvent)) return;
    // Leave IME confirmation to the input method and ignore a held Enter key.
    if (isComposingKey(event.nativeEvent)) {
      event.stopPropagation();
      return;
    }
    if (event.target !== input.current) {
      event.stopPropagation();
      return;
    }
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) event.preventDefault();
  }

  const viewportStyle = viewport
    ? ({ "--palette-height": `${viewport.height}px`, "--palette-top": `${viewport.top}px` } as CSSProperties)
    : undefined;

  return (
    <CommandContext.Provider value={context}>
      <ControlsContext.Provider value={controls}>
        {children}
        <Dialog open={open && active} onOpenChange={setOpen}>
          <DialogContent
            data-command-palette=""
            showCloseButton={false}
            style={viewportStyle}
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              input.current?.focus();
            }}
            onCloseAutoFocus={handleCloseFocus}
            className={cn(
              "flex flex-col gap-0 overflow-hidden p-0",
              "max-md:top-(--palette-top,0px) max-md:left-0 max-md:h-(--palette-height,100dvh) max-md:max-w-none max-md:translate-x-0 max-md:translate-y-0 max-md:rounded-none max-md:ring-0",
              "max-md:pt-[env(safe-area-inset-top)] max-md:pr-[env(safe-area-inset-right)] max-md:pb-[env(safe-area-inset-bottom)] max-md:pl-[env(safe-area-inset-left)]",
              "md:max-h-[min(36rem,calc(100dvh-2rem))] md:max-w-xl"
            )}
          >
            <DialogTitle className="sr-only">Command palette</DialogTitle>
            <DialogDescription className="sr-only">Search workspace pages and quick actions.</DialogDescription>
            <div className="contents" onKeyDownCapture={guardKeys}>
              <Command label="Search pages and actions" filter={filter} vimBindings={false} className="min-h-0 flex-1 max-md:rounded-none!">
                <div className="flex shrink-0 items-center gap-1 p-1 **:data-[slot=command-input-wrapper]:min-w-0 **:data-[slot=command-input-wrapper]:flex-1 **:data-[slot=command-input-wrapper]:pb-1 **:data-[slot=input-group]:h-10!">
                  <CommandInput
                    ref={input}
                    placeholder={COMMAND_PLACEHOLDER}
                    data-slot="input-group-control"
                    className="min-w-0 text-base md:text-sm"
                  />
                  <DialogClose asChild>
                    <Button type="button" variant="ghost" size="icon-lg" className="shrink-0" aria-label="Close command palette">
                      <X aria-hidden="true" />
                    </Button>
                  </DialogClose>
                </div>
                <CommandList
                  label="Commands"
                  className="max-h-none min-h-0 flex-1 overscroll-contain border-t border-border scrollbar-thin"
                >
                  <CommandEmpty>{COMMAND_EMPTY_MESSAGE}</CommandEmpty>
                  {visibleGroups.map((group, index) => (
                    <Fragment key={group.id}>
                      {index > 0 ? <CommandSeparator className="mx-0" /> : null}
                      <CommandGroup heading={COMMAND_GROUP_LABELS[group.id]} data-command-group={group.id}>
                        {group.items.map((command) => {
                          const Icon = command.icon;
                          const isTheme = command.href === null;
                          return (
                            <CommandItem
                              key={command.id}
                              value={`${group.id}:${command.id}`}
                              data-command={command.id}
                              keywords={[command.label, ...command.keywords]}
                              disabled={isTheme && themeSaving}
                              onSelect={() => execute(command.id)}
                              className="min-h-11 cursor-pointer data-selected:ring-1 data-selected:ring-ring data-selected:ring-inset md:min-h-9"
                            >
                              <Icon aria-hidden="true" />
                              <span className="min-w-0 flex-1 wrap-anywhere">{command.label}</span>
                              {isTheme ? (
                                <span className="shrink-0 text-xs text-muted-foreground">
                                  {themeSaving ? "Saving..." : isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
                                </span>
                              ) : null}
                              <CommandShortcut aria-hidden="true" className="invisible group-data-selected/command-item:visible">
                                <CornerDownLeft className="size-3.5" />
                              </CommandShortcut>
                            </CommandItem>
                          );
                        })}
                      </CommandGroup>
                    </Fragment>
                  ))}
                </CommandList>
              </Command>
            </div>
          </DialogContent>
        </Dialog>
      </ControlsContext.Provider>
    </CommandContext.Provider>
  );
}

interface CommandPaletteTriggerProps {
  mobile: boolean;
}

export function CommandPaletteTrigger({ mobile }: CommandPaletteTriggerProps) {
  const controls = useContext(ControlsContext);
  const platform = useSyncExternalStore<ShortcutPlatform>(subscribeNever, readPlatform, () => "unknown");
  const [tipOpen, setTipOpen] = useState(false);
  if (controls?.open && tipOpen) setTipOpen(false);
  if (!controls) return null;
  const hint = shortcutHint(platform);

  const button = (
    <button
      type="button"
      data-command-trigger=""
      disabled={controls.disabled}
      aria-label={`Search: ${OPEN_LABEL.toLowerCase()}`}
      aria-haspopup="dialog"
      aria-expanded={controls.open}
      aria-keyshortcuts="Control+K Meta+K"
      onFocus={(event) => {
        // Radix skips its own focus handler when the event is prevented.
        if (event.currentTarget.hasAttribute(RESTORING)) event.preventDefault();
      }}
      onClick={(event) => {
        controls.openFrom(event.currentTarget);
      }}
      className="flex size-9 items-center justify-center gap-2 rounded-lg text-sm text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-wait disabled:opacity-70 md:w-full md:justify-start md:border md:border-border md:bg-secondary md:px-3"
    >
      <SearchIcon className="size-4 shrink-0" aria-hidden="true" />
      <span className="hidden min-w-0 flex-1 truncate text-left md:inline">{COMMAND_PLACEHOLDER}</span>
      {hint ? (
        <kbd
          data-command-hint=""
          aria-hidden="true"
          className="hidden shrink-0 rounded border border-border bg-background px-1.5 py-0.5 font-sans text-xs whitespace-nowrap text-muted-foreground lg:inline"
        >
          {hint}
        </kbd>
      ) : null}
    </button>
  );

  if (mobile) return button;
  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip
        open={tipOpen}
        onOpenChange={setTipOpen}
      >
        <TooltipTrigger asChild>{button}</TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={6}>
          {hint ? `${OPEN_LABEL} (${hint})` : OPEN_LABEL}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export function CommandPaletteNotice() {
  const error = useContext(ControlsContext)?.themeError;
  if (!error) return null;
  return (
    <p className="border-b border-border bg-background px-4 py-3 text-sm text-destructive sm:px-6" role="alert">
      {error}
    </p>
  );
}
