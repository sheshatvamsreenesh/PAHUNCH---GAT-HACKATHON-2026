"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { isThemeMode, resolveTheme, THEME_STORAGE_KEY, type ResolvedTheme, type ThemeMode } from "./theme-core";

export { isThemeMode, resolveTheme, THEME_STORAGE_KEY, type ResolvedTheme, type ThemeMode };

const ThemeContext = createContext<{
  mode: ThemeMode;
  resolved: ResolvedTheme;
  setMode: (mode: ThemeMode) => void;
}>({
  mode: "system",
  resolved: "light",
  setMode: () => {},
});

function applyThemeToDom(mode: ThemeMode, resolved: ResolvedTheme) {
  const root = document.documentElement;
  root.dataset.theme = resolved;
  root.dataset.themeMode = mode;
  root.style.colorScheme = resolved;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", resolved === "dark" ? "#141311" : "#faf7ef");
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>("system");
  const [systemDark, setSystemDark] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    const initialMode: ThemeMode = isThemeMode(saved) ? saved : "system";
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setModeState(initialMode);
    setSystemDark(mq.matches);
    applyThemeToDom(initialMode, resolveTheme(initialMode, mq.matches));

    const onChange = (e: MediaQueryListEvent) => {
      setSystemDark(e.matches);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const resolved = resolveTheme(mode, systemDark);

  useEffect(() => {
    applyThemeToDom(mode, resolved);
  }, [mode, resolved]);

  const setMode = (next: ThemeMode) => {
    setModeState(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors in restricted browsing contexts.
    }
    const mqDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyThemeToDom(next, resolveTheme(next, mqDark));
  };

  return <ThemeContext.Provider value={{ mode, resolved, setMode }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
