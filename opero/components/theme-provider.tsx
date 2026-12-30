"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { updateThemeAction } from "@/actions/profile/update-theme";

const STORAGE_KEY = "opero-theme";
const THEMES = ["light", "dark"] as const;
type ThemeName = (typeof THEMES)[number];

interface ThemeContextValue {
  theme: ThemeName;
  resolvedTheme: ThemeName;
  // expectedUserId binds the change to the account a view was rendered for.
  setTheme: (theme: string, expectedUserId?: string) => void;
  themeSaveError: string | null;
  themeSaving: boolean;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function isThemeName(value: string | null): value is ThemeName {
  return value === "light" || value === "dark";
}

// Standalone so it can be serialized into the server HTML. It must not close
// over module state. React 19 warns if this script is created during a client
// render, which is what Next.js does for a nested notFound() recovery shell.
function applyStoredTheme(
  storageKey: string,
  defaultTheme: string,
  themes: string[],
  accountTheme: string | null
) {
  const root = document.documentElement;
  let theme = defaultTheme;

  if (accountTheme === "light" || accountTheme === "dark") {
    theme = accountTheme;
  } else {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        theme = stored;
      }
    } catch {
      theme = defaultTheme;
    }
  }

  if (!themes.includes(theme)) {
    theme = defaultTheme;
  }

  root.classList.remove(...themes);
  root.classList.add(theme);
  root.style.colorScheme = theme;
}

function readStoredTheme(): ThemeName {
  if (typeof window === "undefined") {
    return "light";
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (isThemeName(stored)) {
      return stored;
    }
  } catch {
    return "light";
  }

  return "light";
}

function applyThemeClass(theme: ThemeName) {
  const root = document.documentElement;
  root.classList.remove(...THEMES);
  root.classList.add(theme);
  root.style.colorScheme = theme;
}

function withoutTransitions(update: () => void) {
  const style = document.createElement("style");
  style.appendChild(
    document.createTextNode(
      "*,*::before,*::after{-webkit-transition:none!important;-moz-transition:none!important;-o-transition:none!important;-ms-transition:none!important;transition:none!important}"
    )
  );
  document.head.appendChild(style);
  update();
  window.getComputedStyle(document.body);
  window.setTimeout(() => {
    style.remove();
  }, 1);
}

interface ThemeProviderProps {
  children: ReactNode;
  accountId?: string | null;
  accountTheme?: ThemeName | null;
}

export function ThemeProvider({
  children,
  accountId = null,
  accountTheme = null,
}: ThemeProviderProps) {
  const [theme, setThemeState] = useState<ThemeName>(
    accountTheme ?? readStoredTheme
  );
  const [themeSaveError, setThemeSaveError] = useState<string | null>(null);
  const [themeSaving, setThemeSaving] = useState<boolean>(false);
  const persistRequestId = useRef(0);
  const accountIdRef = useRef(accountId);

  const applyTheme = useCallback((nextTheme: ThemeName) => {
    withoutTransitions(() => {
      applyThemeClass(nextTheme);
      setThemeState(nextTheme);
      try {
        localStorage.setItem(STORAGE_KEY, nextTheme);
      } catch {
        // Theme still applies for this page when storage is unavailable.
      }
    });
  }, []);

  const persistTheme = useCallback((nextTheme: ThemeName, previousTheme: ThemeName, expectedUserId?: string) => {
    const accountForRequest = expectedUserId ?? accountIdRef.current;
    if (!accountForRequest) {
      return;
    }

    const requestId = persistRequestId.current + 1;
    persistRequestId.current = requestId;
    setThemeSaving(true);
    setThemeSaveError(null);

    void updateThemeAction(nextTheme, accountForRequest).then((result) => {
      if (requestId !== persistRequestId.current) {
        return;
      }
      setThemeSaving(false);
      if (!result.success) {
        if (result.code === "stale_account") {
          applyTheme(previousTheme);
          window.location.replace("/dashboard");
          return;
        }
        setThemeSaveError(result.error);
        return;
      }
      setThemeSaveError(null);
    }).catch(() => {
      if (requestId !== persistRequestId.current) {
        return;
      }
      setThemeSaving(false);
      setThemeSaveError(
        "Your theme preference could not be saved to your account. Please try again."
      );
    });
  }, [applyTheme]);

  const setTheme = useCallback((nextTheme: string, expectedUserId?: string) => {
    if (!isThemeName(nextTheme)) {
      return;
    }
    if (expectedUserId && accountIdRef.current && expectedUserId !== accountIdRef.current) {
      window.location.replace("/dashboard");
      return;
    }

    const previousTheme: ThemeName = document.documentElement.classList.contains("dark") ? "dark" : "light";
    applyTheme(nextTheme);
    persistTheme(nextTheme, previousTheme, expectedUserId);
  }, [applyTheme, persistTheme]);

  useEffect(() => {
    applyThemeClass(theme);
  }, [theme]);

  useEffect(() => {
    if (accountIdRef.current === accountId) {
      return;
    }

    accountIdRef.current = accountId;
    persistRequestId.current += 1;
    setThemeSaveError(null);
    setThemeSaving(false);

    if (accountTheme) {
      withoutTransitions(() => {
        applyThemeClass(accountTheme);
        setThemeState(accountTheme);
        try {
          localStorage.setItem(STORAGE_KEY, accountTheme);
        } catch {
          // Keep the restored account theme even if storage is unavailable.
        }
      });
    }
  }, [accountId, accountTheme]);

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key !== STORAGE_KEY) {
        return;
      }

      const nextTheme = isThemeName(event.newValue) ? event.newValue : "light";
      setThemeState(nextTheme);
    }

    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      resolvedTheme: theme,
      setTheme,
      themeSaveError,
      themeSaving,
    }),
    [setTheme, theme, themeSaveError, themeSaving]
  );

  const themeScript = `(${applyStoredTheme.toString()})(${JSON.stringify(STORAGE_KEY)},"light",${JSON.stringify(THEMES)},${JSON.stringify(accountTheme)})`;

  return (
    <ThemeContext.Provider value={value}>
      {typeof window === "undefined" ? (
        <script
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: themeScript }}
        />
      ) : null}
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): Pick<
  ThemeContextValue,
  "resolvedTheme" | "setTheme" | "theme" | "themeSaveError" | "themeSaving"
> {
  const context = useContext(ThemeContext);

  if (!context) {
    return {
      theme: "light",
      resolvedTheme: "light",
      setTheme: () => {},
      themeSaveError: null,
      themeSaving: false,
    };
  }

  return context;
}
