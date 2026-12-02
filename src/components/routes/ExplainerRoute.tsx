"use client";

import dynamic from "next/dynamic";
import { useApp } from "@/components/providers/AppProvider";
import { useRouteId } from "./useRouteId";

const ExplainerPage = dynamic(() => import("@/App").then((m) => m.ExplainerPage), { ssr: false });

/** /videos (long) and /shorts (short): the same workspace, told apart by the format. */
export default function ExplainerRoute({ format }: { format: "long" | "short" }) {
  const base = format === "long" ? "/videos" : "/shorts";
  const other = format === "long" ? "/shorts" : "/videos";
  const { id, select, go } = useRouteId(base);
  const { setError } = useApp();
  return (
    <ExplainerPage
      format={format}
      onError={setError}
      initialId={id}
      onSelect={select}
      onOtherFormat={(_, projectId) => go(`${other}/${encodeURIComponent(projectId)}`)}
      onOldShorts={format === "short" ? () => go("/shorts/legacy") : undefined}
    />
  );
}
