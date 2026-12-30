import { COMMAND_RECENT_LIMIT, isCommandDestination, type CommandDestinationId } from "@/constants/command-palette";

export interface CommandScope {
  userId: string;
  workspaceId: string;
}

const MAX_STORED_LENGTH = 1000;

export function isSameCommandScope(a: CommandScope, b: CommandScope): boolean {
  return a.userId === b.userId && a.workspaceId === b.workspaceId;
}

export function recentCommandsKey({ userId, workspaceId }: CommandScope): string {
  return `opero:command-recent:${userId}:${workspaceId}`;
}

// Stored values are untrusted. Only approved identifiers survive.
export function parseRecentCommands(
  raw: string | null,
  isAllowed: (id: CommandDestinationId) => boolean = () => true
): CommandDestinationId[] {
  if (!raw || raw.length > MAX_STORED_LENGTH) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const result: CommandDestinationId[] = [];
  for (const entry of parsed as unknown[]) {
    if (isCommandDestination(entry) && isAllowed(entry) && !result.includes(entry)) result.push(entry);
    if (result.length === COMMAND_RECENT_LIMIT) break;
  }
  return result;
}

export function readRecentCommands(
  scope: CommandScope,
  isAllowed?: (id: CommandDestinationId) => boolean
): CommandDestinationId[] {
  try {
    return parseRecentCommands(window.localStorage.getItem(recentCommandsKey(scope)), isAllowed);
  } catch {
    return [];
  }
}

export function recordRecentCommand(
  scope: CommandScope,
  id: CommandDestinationId,
  isAllowed: (id: CommandDestinationId) => boolean
): void {
  if (!isCommandDestination(id) || !isAllowed(id)) return;
  const next = [id, ...readRecentCommands(scope, isAllowed).filter((entry) => entry !== id)].slice(0, COMMAND_RECENT_LIMIT);
  try {
    window.localStorage.setItem(recentCommandsKey(scope), JSON.stringify(next));
  } catch {
    // History is optional; navigation continues without it.
  }
}

const EDITABLE_SELECTOR = [
  "input",
  "textarea",
  "select",
  '[contenteditable]:not([contenteditable="false"])',
  '[role="textbox"]',
  '[role="searchbox"]',
  '[role="combobox"]',
  '[role="spinbutton"]',
  ".ProseMirror",
  ".ql-editor",
  ".cm-editor",
  ".monaco-editor",
  "[data-lexical-editor]",
].join(",");

const OVERLAY_SELECTOR = [
  '[role="dialog"]:not([data-state="closed"])',
  '[role="alertdialog"]:not([data-state="closed"])',
  '[role="menu"]:not([data-state="closed"])',
  '[aria-modal="true"]',
  "dialog[open]",
].join(",");

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return (target instanceof HTMLElement && target.isContentEditable) || target.closest(EDITABLE_SELECTOR) !== null;
}

export function hasActiveOverlay(): boolean {
  return document.querySelector(OVERLAY_SELECTOR) !== null;
}

export function isComposingKey(event: KeyboardEvent): boolean {
  return event.isComposing || event.keyCode === 229;
}

export function isPaletteShortcut(event: KeyboardEvent): boolean {
  if (event.defaultPrevented || event.repeat || isComposingKey(event)) return false;
  if (event.ctrlKey === event.metaKey || event.altKey || event.shiftKey) return false;
  const key = event.key?.toLowerCase() ?? "";
  // Non-Latin layouts report another character for the K key.
  return key === "k" || (event.code === "KeyK" && key.length === 1 && key.charCodeAt(0) > 127);
}

export type ShortcutPlatform = "mac" | "ctrl" | "unknown";

export function detectShortcutPlatform(platform: string | undefined, userAgent: string | undefined): ShortcutPlatform {
  const value = `${platform ?? ""} ${userAgent ?? ""}`.toLowerCase();
  if (/android|iphone|ipad|ipod/.test(value)) return "unknown";
  if (/mac/.test(value)) return "mac";
  if (/win|linux|x11|cros|chrome os/.test(value)) return "ctrl";
  return "unknown";
}

export function shortcutHint(platform: ShortcutPlatform): string | null {
  if (platform === "mac") return "⌘ K";
  if (platform === "ctrl") return "Ctrl + K";
  return null;
}
