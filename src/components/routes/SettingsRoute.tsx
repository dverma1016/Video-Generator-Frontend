"use client";

import dynamic from "next/dynamic";
import { useApp } from "@/components/providers/AppProvider";

const SettingsPage = dynamic(() => import("@/App").then((m) => m.SettingsPage), { ssr: false });

export default function SettingsRoute() {
  const { theme, setTheme, setError } = useApp();
  return <SettingsPage theme={theme} onThemeChange={setTheme} onError={setError} />;
}
