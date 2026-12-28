"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

const STORAGE_KEY = "opero-theme";
const THEMES = ["light", "dark"] as const;
type ThemeName = (typeof THEMES)[number];

interface ThemeContextValue {
  theme: ThemeName;
  resolvedTheme: ThemeName;
  setTheme: (theme: string) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function isThemeName(value: string | null): value is ThemeName {
  return value === "light" || value === "dark";
}

// Standalone so it can be serialized into the server HTML. It must not close
// over module state. React 19 warns if this script is created during a client
// render, which is what Next.js does for a nested notFound() recovery shell.
function applyStoredTheme(storageKey: string, defaultTheme: string, themes: string[]) {
  const root = document.documentElement;
  let theme = defaultTheme;

  try {
    const stored = localStorage.getItem(storageKey);
    if (stored) {
      theme = stored;
    }
  } catch {
    theme = defaultTheme;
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
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const [theme, setThemeState] = useState<ThemeName>(readStoredTheme);

  const setTheme = useCallback((nextTheme: string) => {
    if (!isThemeName(nextTheme)) {
      return;
    }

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

  useEffect(() => {
    applyThemeClass(theme);
  }, [theme]);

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
    }),
    [setTheme, theme]
  );

  const themeScript = `(${applyStoredTheme.toString()})(${JSON.stringify(STORAGE_KEY)},"light",${JSON.stringify(THEMES)})`;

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

export function useTheme(): Pick<ThemeContextValue, "resolvedTheme" | "setTheme" | "theme"> {
  const context = useContext(ThemeContext);

  if (!context) {
    return {
      theme: "light",
      resolvedTheme: "light",
      setTheme: () => {},
    };
  }

  return context;
}
