"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  AlertTriangle,
  Clapperboard,
  KeyRound,
  LayoutDashboard,
  Moon,
  Plus,
  Scissors,
  Settings as SettingsIcon,
  Sun,
  X,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import NavItem from "./NavItem";

/** The frame around every page: the sidebar with the real routes, the top bar and the error banner. */
export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { theme, setTheme, toggleTheme, error, setError } = useApp();
  const at = (prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="brand">
            <span className="brand-mark">
              <Clapperboard size={14} />
            </span>
            <span className="brand-text">
              Bink <span>Ai</span>
            </span>
          </div>
        </div>
        <nav>
          <NavItem href="/" icon={<LayoutDashboard />} label="Dashboard" active={pathname === "/"} />
          <NavItem href="/shorts" icon={<Plus />} label="Short videos" active={at("/shorts")} />
          <NavItem href="/videos" icon={<Clapperboard />} label="Long videos" active={at("/videos")} />
          <NavItem href="/clips" icon={<Scissors />} label="Clip Shorts" active={at("/clips")} />
          <NavItem href="/quota" icon={<KeyRound />} label="API quota" active={at("/quota")} />
          <button
            type="button"
            className="nav-item mobile-theme-toggle"
            onClick={toggleTheme}
            title={theme === "dark" ? "Switch to Light mode" : "Switch to Dark mode"}
          >
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
          </button>
        </nav>
        <div className="sidebar-footer">
          <div className="theme-toggle-box">
            <div className="theme-segmented" role="radiogroup" aria-label="Theme mode">
              <button
                type="button"
                role="radio"
                aria-checked={theme === "light"}
                className={`theme-pill ${theme === "light" ? "active" : ""}`}
                onClick={() => setTheme("light")}
                title="Switch to Light mode (Day)"
              >
                <Sun size={14} />
                <span>Light</span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={theme === "dark"}
                className={`theme-pill ${theme === "dark" ? "active" : ""}`}
                onClick={() => setTheme("dark")}
                title="Switch to Dark mode (Night)"
              >
                <Moon size={14} />
                <span>Dark</span>
              </button>
            </div>
          </div>
          <nav className="nav-bottom">
            <NavItem href="/settings" icon={<SettingsIcon />} label="Settings" active={at("/settings")} />
          </nav>
        </div>
      </aside>
      <main>
        {error && (
          <div className="global-error">
            <AlertTriangle size={16} />
            <span>{error}</span>
            <button type="button" onClick={() => setError("")} aria-label="Dismiss error">
              <X size={16} />
            </button>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
