"use client";

import dynamic from "next/dynamic";
import { useApp } from "@/components/providers/AppProvider";
import { useRouteId } from "./useRouteId";

const ClipsPage = dynamic(() => import("@/App").then((m) => m.ClipsPage), { ssr: false });

export default function ClipsRoute() {
  const { id, select } = useRouteId("/clips");
  const { setError } = useApp();
  return <ClipsPage onError={setError} initialId={id} onSelect={select} />;
}
