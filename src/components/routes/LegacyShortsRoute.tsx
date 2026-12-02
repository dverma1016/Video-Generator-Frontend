"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { api, type Job, type ProjectDetail } from "@/api";
import { useApp } from "@/components/providers/AppProvider";
import { useRouteId } from "./useRouteId";

const CreateVideo = dynamic(() => import("@/App").then((m) => m.CreateVideo), { ssr: false });

/** /shorts/legacy[/id]: the first short-video pipeline. It keeps the open project, its job and the polling of the job. */
export default function LegacyShortsRoute() {
  const { id, select, go } = useRouteId("/shorts/legacy");
  const { projects, setProjects, refreshProjects, setError } = useApp();
  const [detail, setDetail] = useState<ProjectDetail | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [busy, setBusy] = useState(false);

  const open = useCallback(
    async (projectId: string) => {
      setError("");
      try {
        const data = await api.project(projectId);
        setDetail(data);
        if (data.jobs.length) setJob([...data.jobs].sort((a, b) => b.id - a.id)[0]);
      } catch (e) {
        setError((e as Error).message);
      }
    },
    [setError],
  );

  // the address names the project: a refresh, back and forward all bring it back
  useEffect(() => {
    if (id && detail?.id !== id) void open(id);
  }, [id, detail?.id, open]);

  // a project that is working is looked at every 2 seconds, one that waits for a daily limit once a minute
  useEffect(() => {
    if (!id || !job || !["queued", "running", "paused"].includes(job.status)) return;
    const before = job.status;
    const timer = window.setInterval(
      async () => {
        try {
          const next = await api.progress(id);
          setJob(next);
          if (next.status !== before) {
            await refreshProjects();
            setDetail(await api.project(id));
          }
        } catch (e) {
          setError((e as Error).message);
        }
      },
      job.status === "paused" ? 60000 : 2000,
    );
    return () => window.clearInterval(timer);
  }, [job, id, refreshProjects, setError]);

  const start = async (make: () => Promise<{ id: string }>, rethrow: boolean) => {
    setBusy(true);
    setError("");
    try {
      const project = (await make()) as Awaited<ReturnType<typeof api.create>>;
      const newJob = await api.generate(project.id);
      setProjects((current) => [project, ...current]);
      setJob(newJob);
      setDetail(await api.project(project.id));
      select(project.id);
    } catch (e) {
      setError((e as Error).message);
      if (rethrow) throw e;
    } finally {
      setBusy(false);
    }
  };

  const remove = async (projectId: string) => {
    try {
      await api.deleteProject(projectId);
      if (id === projectId) {
        setDetail(null);
        setJob(null);
        go("/shorts/legacy");
      }
    } catch (e) {
      setError((e as Error).message);
    }
    await refreshProjects();
  };

  const cancel = async (projectId: string) => {
    try {
      const next = await api.cancel(projectId);
      if (id === projectId) setJob(next);
    } catch (e) {
      setError((e as Error).message);
    }
    await refreshProjects();
  };

  return (
    <CreateVideo
      busy={busy}
      onSubmit={(form) => void start(() => api.create(form), false)}
      onImport={(form) => start(() => api.shortImport(form), true)}
      project={id === detail?.id ? detail : null}
      job={id === detail?.id ? job : null}
      projects={projects}
      onSelect={select}
      onCancel={async () => id && setJob(await api.cancel(id))}
      onRetry={async () => {
        if (!id) return;
        try {
          setJob(await api.retry(id));
        } catch (e) {
          setError((e as Error).message);
        }
      }}
      onRefresh={() => id && void open(id)}
      onDelete={remove}
      onCancelItem={cancel}
      onError={setError}
      onJob={setJob}
    />
  );
}
