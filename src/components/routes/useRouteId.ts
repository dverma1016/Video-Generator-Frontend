"use client";

import { useParams, usePathname, useRouter } from "next/navigation";
import { useCallback } from "react";

/** The project named in the address (/videos/2026-10-29_001), and a way to move to another one without reloading the page. */
export function useRouteId(base: string): { id: string | null; select: (id: string) => void; go: (path: string) => void } {
  const params = useParams<{ id?: string[] }>();
  const pathname = usePathname();
  const router = useRouter();
  const raw = params.id?.[0];
  const id = raw ? decodeURIComponent(raw) : null;
  const select = useCallback(
    (next: string) => {
      const target = next ? `${base}/${encodeURIComponent(next)}` : base;
      if (pathname !== target) router.push(target);
    },
    [base, pathname, router],
  );
  const go = useCallback((path: string) => router.push(path), [router]);
  return { id, select, go };
}
