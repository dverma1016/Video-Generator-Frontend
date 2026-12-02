"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import { api, type Project } from "@/api";

export type Theme = "light" | "dark";

type AppContextValue = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  error: string;
  setError: (message: string) => void;
  projects: Project[];
  setProjects: Dispatch<SetStateAction<Project[]>>;
  refreshProjects: () => Promise<void>;
};

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const value = useContext(AppContext);
  if (!value) throw new Error("useApp must be used inside <AppProvider>");
  return value;
}

/** What every page shares: the colour theme, the error banner and the list of short projects. */
export default function AppProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("dark");
  const [error, setError] = useState("");
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("theme");
      if (saved === "dark" || saved === "light") setThemeState(saved);
    } catch {}
  }, []);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("theme", next);
    } catch {}
  }, []);

  const toggleTheme = useCallback(() => setTheme(theme === "dark" ? "light" : "dark"), [theme, setTheme]);

  const refreshProjects = useCallback(async () => {
    try {
      setProjects(await api.projects());
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    void refreshProjects();
  }, [refreshProjects]);

  const value = useMemo(
    () => ({ theme, setTheme, toggleTheme, error, setError, projects, setProjects, refreshProjects }),
    [theme, setTheme, toggleTheme, error, projects, refreshProjects],
  );
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
