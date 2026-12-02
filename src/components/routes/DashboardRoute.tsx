"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/providers/AppProvider";

const Dashboard = dynamic(() => import("@/App").then((m) => m.Dashboard), { ssr: false });

export default function DashboardRoute() {
  const router = useRouter();
  const { projects } = useApp();
  const stats = useMemo(
    () => ({
      total: projects.length,
      completed: projects.filter((p) => p.status === "completed").length,
      failed: projects.filter((p) => p.status === "failed").length,
      active: projects.filter((p) => ["running", "queued"].includes(p.status)).length,
    }),
    [projects],
  );
  return (
    <Dashboard
      stats={stats}
      projects={projects}
      onCreate={() => router.push("/shorts")}
      onSelect={(id) => router.push(`/shorts/legacy/${encodeURIComponent(id)}`)}
    />
  );
}
