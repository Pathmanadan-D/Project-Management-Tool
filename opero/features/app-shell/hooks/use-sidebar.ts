"use client";

import { useCallback, useState, useSyncExternalStore } from "react";

const STORAGE_KEY = "opero-sidebar-collapsed";
const CHANGE_EVENT = "opero-sidebar-change";
const MOBILE_QUERY = "(max-width: 767px)";
const TABLET_QUERY = "(min-width: 768px) and (max-width: 1023px)";

export type ShellViewport = "mobile" | "tablet" | "desktop";

let memoryPreference: boolean | null = null;

function readPreference(): boolean {
  if (memoryPreference !== null) return memoryPreference;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function subscribePreference(callback: () => void): () => void {
  function onStorage(event: StorageEvent): void {
    if (event.key === STORAGE_KEY || event.key === null) {
      memoryPreference = null;
      callback();
    }
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

function subscribeViewport(callback: () => void): () => void {
  const mobile = window.matchMedia(MOBILE_QUERY);
  const tablet = window.matchMedia(TABLET_QUERY);
  mobile.addEventListener("change", callback);
  tablet.addEventListener("change", callback);
  return () => {
    mobile.removeEventListener("change", callback);
    tablet.removeEventListener("change", callback);
  };
}

function readViewport(): ShellViewport {
  if (window.matchMedia(MOBILE_QUERY).matches) return "mobile";
  if (window.matchMedia(TABLET_QUERY).matches) return "tablet";
  return "desktop";
}

interface SidebarState {
  viewport: ShellViewport;
  collapsed: boolean;
  toggle: () => void;
}

export function useSidebar(initialCollapsed: boolean): SidebarState {
  const viewport = useSyncExternalStore<ShellViewport>(
    subscribeViewport,
    readViewport,
    () => "desktop"
  );
  const desktopCollapsed = useSyncExternalStore(
    subscribePreference,
    readPreference,
    () => initialCollapsed
  );
  const [tabletExpanded, setTabletExpanded] = useState<boolean>(false);
  const [previousViewport, setPreviousViewport] = useState<ShellViewport>(viewport);

  if (previousViewport !== viewport) {
    setPreviousViewport(viewport);
    if (viewport !== "tablet") setTabletExpanded(false);
  }

  const toggle = useCallback((): void => {
    if (viewport === "tablet") {
      setTabletExpanded((expanded) => !expanded);
      return;
    }
    if (viewport !== "desktop") return;

    const next = !readPreference();
    memoryPreference = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, String(next));
      document.cookie = `${STORAGE_KEY}=${String(next)}; Path=/; Max-Age=31536000; SameSite=Lax`;
      memoryPreference = null;
    } catch {
      // Keep the in-memory preference when browser storage is unavailable.
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, [viewport]);

  return {
    viewport,
    collapsed: viewport === "tablet" ? !tabletExpanded : desktopCollapsed,
    toggle,
  };
}
