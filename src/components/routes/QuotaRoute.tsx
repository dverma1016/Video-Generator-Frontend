"use client";

import dynamic from "next/dynamic";
import { useApp } from "@/components/providers/AppProvider";

const ApiQuotaPage = dynamic(() => import("@/App").then((m) => m.ApiQuotaPage), { ssr: false });

export default function QuotaRoute() {
  const { setError } = useApp();
  return <ApiQuotaPage onError={setError} />;
}
