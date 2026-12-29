"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  getNotificationsAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/actions/notifications/notification-actions";
import { NOTIFICATION_LOAD_ERROR, NOTIFICATION_TARGET_UNAVAILABLE, NOTIFICATION_UPDATE_ERROR } from "@/constants/notifications";
import { useWorkspaceAccessLoss } from "@/features/app-shell/components/workspace-access-loss";
import type {
  NotificationCount,
  NotificationCursor,
  NotificationPage,
  NotificationResult,
  NotificationScope,
  WorkspaceNotification,
} from "@/types/notification";
import { isSameScope } from "@/utils/notification";

export type NotificationView = "recent" | "all";

export interface NotificationListState {
  status: "idle" | "loading" | "ready" | "error";
  items: WorkspaceNotification[];
  nextCursor: NotificationCursor | null;
  loadingMore: boolean;
  error: string | null;
}

export interface NotificationNotice {
  view: NotificationView;
  message: string;
}

type CountState = { status: "loading" | "unavailable" | "ready"; value: number | null };

interface NotificationContextValue {
  scope: NotificationScope;
  count: CountState;
  lists: Record<NotificationView, NotificationListState>;
  pending: string | null;
  notice: NotificationNotice | null;
  cleared: boolean;
  load: (view: NotificationView) => Promise<void>;
  loadMore: () => Promise<void>;
  adopted: NotificationResult<NotificationPage> | null;
  adopt: (result: NotificationResult<NotificationPage>) => void;
  open: (view: NotificationView, id: string) => Promise<boolean>;
  markAll: (view: NotificationView) => Promise<void>;
  dismiss: () => void;
  setSuspended: (suspended: boolean) => void;
}

const EMPTY: NotificationListState = { status: "idle", items: [], nextCursor: null, loadingMore: false, error: null };
const UNAVAILABLE: CountState = { status: "unavailable", value: null };
const NotificationContext = createContext<NotificationContextValue | null>(null);

const toCount = (value: number | null): CountState => (value === null ? UNAVAILABLE : { status: "ready", value });
export function toNotificationList(result: NotificationResult<NotificationPage>): NotificationListState {
  return result.success
    ? { ...EMPTY, status: "ready", items: result.data.items, nextCursor: result.data.nextCursor }
    : { ...EMPTY, status: "error", error: result.error };
}

async function safely<T>(request: () => Promise<NotificationResult<T>>, error: string): Promise<NotificationResult<T>> {
  try {
    return await request();
  } catch {
    return { success: false, code: "failed", error };
  }
}

export function useNotifications(): NotificationContextValue {
  const value = useContext(NotificationContext);
  if (!value) throw new Error("useNotifications requires NotificationProvider");
  return value;
}

export function useSuspendNotifications(): ((suspended: boolean) => void) | null {
  return useContext(NotificationContext)?.setSuspended ?? null;
}

interface NotificationProviderProps {
  workspaceId: string;
  recipientId: string;
  initialCount: Promise<NotificationResult<NotificationCount>>;
  children: ReactNode;
}

// Mount with a key per workspace and recipient so no state survives a context change.
export function NotificationProvider({ workspaceId, recipientId, initialCount, children }: NotificationProviderProps) {
  const router = useRouter();
  const reportAccessLoss = useWorkspaceAccessLoss();
  const scope = useMemo(() => ({ workspaceId, recipientId }), [workspaceId, recipientId]);
  const [count, setCount] = useState<CountState>({ status: "loading", value: null });
  const [lists, setLists] = useState<Record<NotificationView, NotificationListState>>({ recent: EMPTY, all: EMPTY });
  const [pending, setPending] = useState<string | null>(null);
  const [notice, setNotice] = useState<NotificationNotice | null>(null);
  const [cleared, setCleared] = useState(false);
  const [adopted, setAdopted] = useState<NotificationResult<NotificationPage> | null>(null);
  const adoptedRef = useRef<NotificationResult<NotificationPage> | null>(null);
  const listsRef = useRef(lists);
  const epoch = useRef(0);
  const countSeq = useRef(0);
  const listSeq = useRef({ recent: 0, all: 0 });
  const lock = useRef(false);
  const active = useRef(true);

  const update = useCallback((view: NotificationView, next: Partial<NotificationListState>) => {
    listsRef.current = { ...listsRef.current, [view]: { ...listsRef.current[view], ...next } };
    setLists(listsRef.current);
  }, []);

  const applyCount = useCallback((seq: number, value: number | null) => {
    if (seq === countSeq.current) setCount(toCount(value));
  }, []);

  const clear = useCallback(() => {
    epoch.current++;
    active.current = false;
    lock.current = false;
    listsRef.current = { recent: EMPTY, all: EMPTY };
    setLists(listsRef.current);
    setCount(UNAVAILABLE);
    setPending(null);
    setNotice(null);
    setCleared(true);
  }, []);

  useEffect(() => {
    const guard = epoch;
    return () => {
      guard.current++;
    };
  }, []);

  useEffect(() => {
    let current = true;
    const seq = ++countSeq.current;
    const started = epoch.current;
    Promise.resolve(initialCount).then(
      (result) => {
        if (!current || started !== epoch.current) return;
        applyCount(seq, result.success && isSameScope(scope, result.data.scope) ? result.data.unreadCount : null);
      },
      () => current && started === epoch.current && applyCount(seq, null)
    );
    return () => {
      current = false;
    };
  }, [initialCount, scope, applyCount]);

  // Returns true when the failure ended this context.
  const ended = useCallback(
    (result: NotificationResult<{ scope: NotificationScope }>): boolean => {
      if (result.success) {
        if (isSameScope(scope, result.data.scope)) return false;
        // Another account signed in from a different tab.
        clear();
        window.location.replace("/dashboard");
        return true;
      }
      const { code } = result;
      if (code === "access_lost") {
        clear();
        if (reportAccessLoss) reportAccessLoss();
        else window.location.replace("/dashboard");
        return true;
      }
      if (code === "unauthenticated") {
        clear();
        window.location.replace("/login");
        return true;
      }
      return false;
    },
    [scope, clear, reportAccessLoss]
  );

  const fetchList = useCallback(
    async (view: NotificationView, keep = 0) => {
      if (!active.current || (!keep && lock.current)) return;
      const started = epoch.current;
      const seq = ++listSeq.current[view];
      const cseq = ++countSeq.current;
      const live = () => started === epoch.current && seq === listSeq.current[view];
      if (!keep) update(view, { ...EMPTY, status: "loading" });

      let result = await safely(() => getNotificationsAction(workspaceId, view), NOTIFICATION_LOAD_ERROR);
      const items = result.success ? [...result.data.items] : [];
      // Reload as many pages as the user had expanded.
      while (live() && result.success && isSameScope(scope, result.data.scope) && result.data.nextCursor && items.length < keep) {
        const cursor = result.data.nextCursor;
        result = await safely(() => getNotificationsAction(workspaceId, view, cursor), NOTIFICATION_LOAD_ERROR);
        if (result.success) items.push(...result.data.items);
      }
      if (!live() || ended(result)) return;
      if (result.success) {
        update(view, { ...toNotificationList(result), items });
        applyCount(cseq, result.data.unreadCount);
      } else {
        update(view, { ...EMPTY, status: "error", error: result.error });
        applyCount(cseq, null);
      }
    },
    [workspaceId, scope, update, applyCount, ended]
  );

  const load = useCallback(
    (view: NotificationView) => {
      setNotice(null);
      return fetchList(view);
    },
    [fetchList]
  );

  const adopt = useCallback(
    (result: NotificationResult<NotificationPage>) => {
      if (!active.current || ended(result)) return;
      // A restored payload (history navigation, cancelled switch or logout) may be stale.
      if (adoptedRef.current === result) {
        void fetchList("all");
        return;
      }
      adoptedRef.current = result;
      setAdopted(result);
      setNotice(null);
      listSeq.current.all++;
      const seq = ++countSeq.current;
      update("all", toNotificationList(result));
      applyCount(seq, result.success ? result.data.unreadCount : null);
    },
    [ended, update, applyCount, fetchList]
  );

  const loadMore = useCallback(async () => {
    const { nextCursor, loadingMore } = listsRef.current.all;
    if (!active.current || !nextCursor || loadingMore || lock.current) return;
    const started = epoch.current;
    const seq = ++listSeq.current.all;
    const cseq = ++countSeq.current;
    setNotice(null);
    update("all", { loadingMore: true });
    const result = await safely(() => getNotificationsAction(workspaceId, "all", nextCursor), NOTIFICATION_LOAD_ERROR);
    if (started !== epoch.current || seq !== listSeq.current.all || ended(result)) return;
    if (!result.success) {
      update("all", { loadingMore: false });
      setNotice({ view: "all", message: result.error });
      return;
    }
    const known = new Set(listsRef.current.all.items.map((item) => item.id));
    update("all", {
      items: [...listsRef.current.all.items, ...result.data.items.filter((item) => !known.has(item.id))],
      nextCursor: result.data.nextCursor,
      loadingMore: false,
    });
    applyCount(cseq, result.data.unreadCount);
  }, [workspaceId, update, applyCount, ended]);

  const mutate = useCallback(
    async <T extends { scope: NotificationScope; unreadCount: number | null }>(
      view: NotificationView,
      key: string,
      request: () => Promise<NotificationResult<T>>,
      onSuccess: (data: T) => boolean | Promise<boolean>
    ): Promise<boolean> => {
      if (!active.current || lock.current || listsRef.current.all.loadingMore) return false;
      lock.current = true;
      const started = epoch.current;
      setPending(key);
      setNotice(null);
      try {
        const result = await safely(request, NOTIFICATION_UPDATE_ERROR);
        if (started !== epoch.current || ended(result)) return false;
        if (!result.success) {
          setNotice({ view, message: result.error });
          return false;
        }
        applyCount(++countSeq.current, result.data.unreadCount);
        return await onSuccess(result.data);
      } finally {
        if (started === epoch.current) {
          lock.current = false;
          setPending(null);
        }
      }
    },
    [ended, applyCount]
  );

  const open = useCallback(
    (view: NotificationView, id: string) =>
      mutate(view, id, () => markNotificationReadAction(workspaceId, id), ({ readAt, destination }) => {
        for (const name of ["recent", "all"] as const) {
          update(name, { items: listsRef.current[name].items.map((item) => (item.id === id ? { ...item, readAt } : item)) });
          // A list requested before this change would restore the stale state.
          if (listsRef.current[name].status === "loading") void fetchList(name);
        }
        if (!destination) {
          setNotice({ view, message: NOTIFICATION_TARGET_UNAVAILABLE });
          return false;
        }
        router.push(destination);
        return true;
      }),
    [mutate, workspaceId, update, fetchList, router]
  );

  const markAll = useCallback(
    async (view: NotificationView) => {
      await mutate(view, "all", () => markAllNotificationsReadAction(workspaceId), async () => {
        const { recent, all } = listsRef.current;
        await Promise.all([
          recent.status !== "idle" ? fetchList("recent", 1) : null,
          all.status !== "idle" ? fetchList("all", Math.max(1, all.items.length)) : null,
        ]);
        return true;
      });
    },
    [mutate, workspaceId, fetchList]
  );

  const dismiss = useCallback(() => setNotice(null), []);

  const setSuspended = useCallback(
    (suspended: boolean) => {
      if (suspended) {
        clear();
        return;
      }
      active.current = true;
      setCleared(false);
    },
    [clear]
  );

  return (
    <NotificationContext.Provider value={{ scope, count, lists, pending, notice, cleared, adopted, load, loadMore, adopt, open, markAll, dismiss, setSuspended }}>
      {children}
    </NotificationContext.Provider>
  );
}
