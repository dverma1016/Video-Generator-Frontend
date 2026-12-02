import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import AppProvider from "@/components/providers/AppProvider";
import AppShell from "@/components/layout/AppShell";
import "../styles.css";
import "../theme.css";
import "./shell.css";

export const metadata: Metadata = {
  title: "Bink Ai",
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = { themeColor: "#0054e3" };

// Sets the saved theme before the first paint, so the page never flashes the wrong colours.
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('theme');document.documentElement.setAttribute('data-theme',t==='light'||t==='dark'?t:'dark');}catch(e){document.documentElement.setAttribute('data-theme','dark');}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}
