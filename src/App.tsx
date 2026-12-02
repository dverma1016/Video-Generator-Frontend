"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import {
  Activity,
  AlertTriangle,
  Check,
  ChevronRight,
  CirclePlay,
  Clapperboard,
  Cpu,
  Download,
  Film,
  FileText,
  Gauge,
  Headphones,
  Images,
  LayoutDashboard,
  LoaderCircle,
  Moon,
  Pencil,
  Plus,
  RefreshCw,
  Copy,
  Save,
  Settings as SettingsIcon,
  Sparkles,
  Square,
  Sun,
  Trash2,
  ChevronsUp,
  Play,
  WandSparkles,
  XCircle,
  TrendingUp,
  Upload,
  Scissors,
  KeyRound,
  Cloud,
  Clock3,
  SlidersHorizontal,
} from "lucide-react";
import {
  api,
  type Job,
  type Project,
  type ProjectDetail,
  type Scene,
  type Settings,
  type YouTubeDetails,
  type Catalog,
  type StoryIdea,
  type ShortReview,
  type ImageSlot,
  type ClipOptions,
  type ClipSummary,
  type ClipProject,
  type ClipItem,
  type ClipMoment,
  type StudioVideo,
  type ExplainerOptions,
  type ExplainerIdea,
  type ExplainerSummary,
  type ExplainerProject,
  type ExplainerScript,
  type ExplainerBeat,
  type ExplainerKit,
  type ExplainerResearch,
  type ExplainerMusic,
  type CastPerson,
  type VerticalShort,
  type YouTubeUpload,
  type PublishChoice,
  type YouTubeStatus,
  type YouTubeUploadProgress,
  type TopicAnalysis,
  type VideoFormat,
  type ApiQuota,
  type EditingPlan,
  type EditingDecision,
} from "./api";
import AnalyticsDashboard from "./components/AnalyticsDashboard";
import ProductionStepper, { ClipStepper } from "./components/ProductionStepper";

type Theme = "light" | "dark";
type Page =
  | "dashboard"
  | "shorts"
  | "create"
  | "clips"
  | "explainer"
  | "progress"
  | "editor"
  | "library"
  | "quota"
  | "settings";

const stageLabels: Record<string, string> = {
  queued: "Waiting in queue",
  retrying: "Preparing retry",
  story: "Writing the story",
  narration: "Recording the voices",
  images: "Making the pictures",
  sound: "Mixing sound design",
  editing: "Directing the cinematic edit",
  review_script: "Waiting: approve the story",
  review_images: "Waiting: approve the pictures",
  review_voice: "Waiting: approve the voice",
  rendering: "Rendering video",
  validating: "Validating final file",
  completed: "Completed",
};

const videoSteps: Record<string, string> = {
  queued: "Waiting to start",
  script: "Script",
  review_script: "Script review",
  images: "Visuals",
  review_images: "Visual review",
  voice: "Narration",
  review_voice: "Audio review",
  editing: "Cinematic edit",
  sound: "Sound and captions",
  rendering: "Rendering",
  review_final: "Final video review",
  package: "Publishing kit",
  completed: "Complete",
};

function statusIcon(status: string) {
  if (status === "completed") return <Check size={16} />;
  if (status === "failed") return <XCircle size={16} />;
  if (status === "running" || status === "queued")
    return <LoaderCircle className="spin" size={16} />;
  return <Film size={16} />;
}

const PAGES: Page[] = ["dashboard", "shorts", "create", "clips", "explainer", "quota", "settings"];

// The address (#/explainer/2026-10-29_001) keeps the open page and project, so a refresh or a shared link comes back to the same place.
function readRoute(): { page: Page; id: string | null } {
  const [first, second] = window.location.hash.replace(/^#\/?/, "").split("/");
  // Old short-video pages now open the same unified Short videos workspace.
  if (first === "progress" || first === "editor")
    return { page: "create", id: second ? decodeURIComponent(second) : null };
  if (first === "library") return { page: "create", id: null };
  return {
    page: PAGES.includes(first as Page) ? (first as Page) : "dashboard",
    id: second ? decodeURIComponent(second) : null,
  };
}

function writeRoute(page: Page, id?: string | null) {
  const hash = `#/${page}${id ? "/" + encodeURIComponent(id) : ""}`;
  if (window.location.hash !== hash) window.location.hash = hash;
}

const usesProject = (page: Page) => page === "create";

export default function App() {
  const [route, setRoute] = useState(readRoute);
  const page = route.page;
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const start = readRoute();
    return usesProject(start.page) ? start.id : null;
  });
  const navigate = useCallback((next: Page, id?: string | null) => {
    writeRoute(next, id);
    setRoute({ page: next, id: id ?? null });
  }, []);
  const setPage = (next: Page) => navigate(next);
  useEffect(() => {
    const sync = () => setRoute(readRoute());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const [detail, setDetail] = useState<ProjectDetail | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [theme, setTheme] = useState<Theme>(() => {
    try {
      const saved = localStorage.getItem("theme");
      if (saved === "dark" || saved === "light") return saved;
      return "dark";
    } catch {
      return "dark";
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("theme", theme);
    } catch {}
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta)
      meta.setAttribute("content", theme === "dark" ? "#0c0d22" : "#d9e5ff");
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === "dark" ? "light" : "dark"));
  }, []);

  const refreshProjects = useCallback(async () => {
    try {
      setProjects(await api.projects());
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  const selectProject = useCallback(
    async (id: string, target: Page = "create") => {
      setSelectedId(id);
      navigate(target, id);
      setError("");
      try {
        const data = await api.project(id);
        setDetail(data);
        if (data.jobs.length)
          setJob([...data.jobs].sort((a, b) => b.id - a.id)[0]);
      } catch (e) {
        setError((e as Error).message);
      }
    },
    [navigate],
  );

  useEffect(() => {
    void refreshProjects();
  }, [refreshProjects]);
  useEffect(() => {
    // refresh, back and forward all restore the short project named in the address
    if (route.id && usesProject(route.page) && detail?.id !== route.id)
      void selectProject(route.id, route.page);
  }, [route.id, route.page, detail?.id, selectProject]);
  useEffect(() => {
    if (
      !selectedId ||
      !job ||
      !["queued", "running", "paused"].includes(job.status)
    )
      return;
    const before = job.status;
    const timer = window.setInterval(
      async () => {
        try {
          const next = await api.progress(selectedId);
          setJob(next);
          if (next.status !== before) {
            await refreshProjects();
            setDetail(await api.project(selectedId));
          }
        } catch (e) {
          setError((e as Error).message);
        }
      },
      job.status === "paused" ? 60000 : 2000,
    );
    return () => window.clearInterval(timer);
  }, [job?.status, selectedId, refreshProjects]);

  const stats = useMemo(
    () => ({
      total: projects.length,
      completed: projects.filter((p) => p.status === "completed").length,
      failed: projects.filter((p) => p.status === "failed").length,
      active: projects.filter((p) => ["running", "queued"].includes(p.status))
        .length,
    }),
    [projects],
  );

  const createAndRun = async (form: Record<string, unknown>) => {
    setBusy(true);
    setError("");
    try {
      const project = await api.create(form);
      const newJob = await api.generate(project.id);
      setProjects((current) => [project, ...current]);
      setSelectedId(project.id);
      setJob(newJob);
      setDetail(await api.project(project.id));
      navigate("create", project.id);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const importShortAndRun = async (form: Record<string, unknown>) => {
    setBusy(true);
    setError("");
    try {
      const project = await api.shortImport(form);
      const newJob = await api.generate(project.id);
      setProjects((current) => [project, ...current]);
      setSelectedId(project.id);
      setJob(newJob);
      setDetail(await api.project(project.id));
      navigate("create", project.id);
    } catch (e) {
      setError((e as Error).message);
      throw e;
    } finally {
      setBusy(false);
    }
  };

  const retry = async () => {
    if (!selectedId) return;
    try {
      setJob(await api.retry(selectedId));
      navigate("create", selectedId);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const deleteShortProject = async (id: string) => {
    try {
      await api.deleteProject(id);
      if (selectedId === id) {
        setSelectedId(null);
        setDetail(null);
        setJob(null);
        navigate("create");
      }
    } catch (e) {
      setError((e as Error).message);
    }
    await refreshProjects();
  };

  const cancelShortProject = async (id: string) => {
    try {
      const next = await api.cancel(id);
      if (selectedId === id) setJob(next);
    } catch (e) {
      setError((e as Error).message);
    }
    await refreshProjects();
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="brand">
            <span className="brand-mark">
              <Clapperboard size={22} />
            </span>
            <span className="brand-text">
              Bink <span>Ai</span>
            </span>
          </div>
        </div>
        <nav>
          <NavItem
            icon={<LayoutDashboard />}
            label="Dashboard"
            active={page === "dashboard"}
            onClick={() => setPage("dashboard")}
          />
          <NavItem
            icon={<Plus />}
            label="Short videos"
            active={page === "shorts" || page === "create"}
            onClick={() => setPage("shorts")}
          />
          <NavItem
            icon={<Clapperboard />}
            label="Long videos"
            active={page === "explainer"}
            onClick={() => setPage("explainer")}
          />
          <NavItem
            icon={<Scissors />}
            label="Clip Shorts"
            active={page === "clips"}
            onClick={() => setPage("clips")}
          />
          <NavItem
            icon={<KeyRound />}
            label="API quota"
            active={page === "quota"}
            onClick={() => setPage("quota")}
          />
          <button
            type="button"
            className="nav-item mobile-theme-toggle"
            onClick={toggleTheme}
            title={
              theme === "dark" ? "Switch to Light mode" : "Switch to Dark mode"
            }
          >
            {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
          </button>
        </nav>
        <div className="sidebar-footer">
          <div className="theme-toggle-box">
            <div className="theme-toggle-label">
              {theme === "dark" ? <Moon size={13} /> : <Sun size={13} />}
              <span>{theme === "dark" ? "Night mode" : "Day mode"}</span>
            </div>
            <div
              className="theme-segmented"
              role="radiogroup"
              aria-label="Theme mode"
            >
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
            <NavItem
              icon={<SettingsIcon />}
              label="Settings"
              active={page === "settings"}
              onClick={() => setPage("settings")}
            />
          </nav>
        </div>
      </aside>
      <main>
        <div className="topbar">
          <div className="topbar-actions">
            <button
              type="button"
              className="topbar-icon"
              onClick={toggleTheme}
              title={
                theme === "dark"
                  ? "Switch to Light mode"
                  : "Switch to Dark mode"
              }
              aria-label="Toggle light and dark mode"
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </div>
        {error && (
          <div className="global-error">
            <AlertTriangle size={18} />
            <span>{error}</span>
            <button onClick={() => setError("")}>×</button>
          </div>
        )}
        {page === "dashboard" && (
          <Dashboard
            stats={stats}
            projects={projects}
            onCreate={() => setPage("shorts")}
            onSelect={selectProject}
          />
        )}
        {page === "create" && (
          <CreateVideo
            busy={busy}
            onSubmit={createAndRun}
            onImport={importShortAndRun}
            project={route.id === detail?.id ? detail : null}
            job={route.id === detail?.id ? job : null}
            projects={projects}
            onSelect={selectProject}
            onCancel={async () =>
              selectedId && setJob(await api.cancel(selectedId))
            }
            onRetry={retry}
            onRefresh={() => selectedId && selectProject(selectedId)}
            onDelete={deleteShortProject}
            onCancelItem={cancelShortProject}
            onError={setError}
            onJob={setJob}
          />
        )}
        {page === "clips" && (
          <ClipsPage
            onError={setError}
            initialId={route.id}
            onSelect={(id) => navigate("clips", id)}
          />
        )}
        {page === "explainer" && (
          <ExplainerPage
            key="long"
            format="long"
            onError={setError}
            initialId={route.id}
            onSelect={(id) => navigate("explainer", id)}
            onOtherFormat={(_, id) => navigate("shorts", id)}
          />
        )}
        {page === "shorts" && (
          <ExplainerPage
            key="short"
            format="short"
            onError={setError}
            initialId={route.id}
            onSelect={(id) => navigate("shorts", id)}
            onOtherFormat={(_, id) => navigate("explainer", id)}
            onOldShorts={() => navigate("create")}
          />
        )}
        {page === "settings" && (
          <SettingsPage
            theme={theme}
            onThemeChange={setTheme}
            onError={setError}
          />
        )}
        {page === "quota" && <ApiQuotaPage onError={setError} />}
      </main>
    </div>
  );
}

function NavItem({
  icon,
  label,
  active,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button className={`nav-item ${active ? "active" : ""}`} onClick={onClick}>
      {icon}
      <span>{label}</span>
    </button>
  );
}

function Header({
  title,
  children,
}: {
  eyebrow?: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
      </div>
      {children}
    </header>
  );
}

export function Dashboard({
  stats,
  projects,
  onCreate,
  onSelect,
}: {
  stats: Record<string, number>;
  projects: Project[];
  onCreate: () => void;
  onSelect: (id: string, page?: Page) => void;
}) {
  return (
    <div className="page">
      <Header title="Dashboard">
        <button className="primary" onClick={onCreate}>
          <Plus size={17} /> New production
        </button>
      </Header>
      <section className="stats-grid">
        <Stat label="Total projects" value={stats.total} />
        <Stat label="Completed videos" value={stats.completed} />
        <Stat label="In production" value={stats.active} live={stats.active > 0} />
        <Stat label="Needs attention" value={stats.failed} />
      </section>
      <AnalyticsDashboard />
      <section className="panel">
        <div className="section-title">
          <div>
            <h3>Recent projects</h3>
          </div>
        </div>
        {projects.length === 0 ? (
          <Empty
            title="No projects yet"
            text="Your first production will show up here"
            action={onCreate}
          />
        ) : (
          <div className="project-list">
            {projects.slice(0, 5).map((p) => (
              <button
                key={p.id}
                className="project-row"
                onClick={() => onSelect(p.id)}
              >
                <span className="project-title">
                  <strong>{p.title}</strong>
                  <small>
                    {p.resolution} ·{" "}
                    {new Date(p.created_at).toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </small>
                </span>
                <span className={`run-state ${p.status}`}>
                  <i aria-hidden="true" />
                  {p.status.charAt(0).toUpperCase() + p.status.slice(1)}
                </span>
                <ChevronRight size={16} />
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  live = false,
}: {
  label: string;
  value: number;
  live?: boolean;
}) {
  return (
    <div className="stat-card">
      <small>
        {live && <span className="rec-dot" aria-label="Live" />}
        {label}
      </small>
      <strong>{value.toLocaleString("en-US")}</strong>
    </div>
  );
}

export function CreateVideo({
  busy,
  onSubmit,
  onImport,
  project,
  job,
  projects,
  onSelect,
  onCancel,
  onRetry,
  onRefresh,
  onDelete,
  onCancelItem,
  onError,
  onJob,
}: {
  busy: boolean;
  onSubmit: (form: Record<string, unknown>) => void;
  onImport: (form: Record<string, unknown>) => Promise<void>;
  project: ProjectDetail | null;
  job: Job | null;
  projects: Project[];
  onSelect: (id: string) => void;
  onCancel: () => void;
  onRetry: () => void;
  onRefresh: () => void;
  onDelete: (id: string) => void;
  onCancelItem: (id: string) => void;
  onError: (value: string) => void;
  onJob: (job: Job) => void;
}) {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const genre = catalog?.default_format ?? "topic"; // no story type to choose: the video follows the topic
  const [ideas, setIdeas] = useState<StoryIdea[]>([]);
  const [ideasBusy, setIdeasBusy] = useState(false);
  const [ideasError, setIdeasError] = useState("");
  const [topic, setTopic] = useState("");
  const [ownScript, setOwnScript] = useState("");
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState("");
  const [autoApprove, setAutoApprove] = useState(false);
  const [opts, setOpts] = useState({
    target_duration: 90,
    resolution: "1080x1920",
    visual_style: "auto",
  });
  useEffect(() => {
    api
      .formats()
      .then(setCatalog)
      .catch(() => setCatalog(null));
  }, []);
  const language = catalog?.language ?? "Hindi";
  const loadIdeas = useCallback(
    async (kind: string, refresh = false) => {
      setIdeasBusy(true);
      setIdeasError("");
      try {
        setIdeas(await api.ideas(kind, refresh, language));
      } catch (e) {
        setIdeas([]);
        setIdeasError((e as Error).message);
      } finally {
        setIdeasBusy(false);
      }
    },
    [language],
  );
  useEffect(() => {
    if (catalog) void loadIdeas(genre);
  }, [genre, catalog, loadIdeas]);
  const chosen = catalog?.formats.find((item) => item.key === genre);
  const styleName = (key: string | undefined) =>
    catalog?.styles.find((item) => item.key === key)?.label || "";
  const working = !!job && ["queued", "running"].includes(job.status);
  return (
    <div className="page">
      <Header eyebrow="SHORT VIDEO STUDIO" title="Short videos" />
      {project && job && (
        <Progress
          project={project}
          job={job}
          onCancel={onCancel}
          onRetry={onRetry}
          onRefresh={onRefresh}
          onError={onError}
          onJob={onJob}
        />
      )}
      <section className="panel short-library">
        <div className="section-title">
          <div>
            <h3>Earlier short videos</h3>
          </div>
        </div>
        {projects.length === 0 ? (
          <p>Nothing yet.</p>
        ) : (
          <div className="project-list">
            {projects.map((item) => (
              <div className="project-row" key={item.id}>
                <button
                  className="project-row-main"
                  onClick={() => onSelect(item.id)}
                >
                  <span className={`status-icon ${item.status}`}>
                    {statusIcon(item.status)}
                  </span>
                  <span className="project-title">
                    <strong>{item.title}</strong>
                    <small>
                      {item.actual_duration?.toFixed(1) || item.target_duration}
                      s · {item.resolution}
                    </small>
                  </span>
                  <span className={`badge ${item.status}`}>
                    {item.status.replace("_", " ")}
                  </span>
                  <ChevronRight size={18} />
                </button>
                {["queued", "running"].includes(item.status) ? (
                  <button
                    className="delete"
                    title="Cancel this video"
                    aria-label={`Cancel ${item.title}`}
                    onClick={() =>
                      confirm("Cancel this video while it is being made?") &&
                      onCancelItem(item.id)
                    }
                  >
                    <Square size={16} />
                  </button>
                ) : (
                  <button
                    className="delete"
                    title="Delete this video"
                    aria-label={`Delete ${item.title}`}
                    onClick={() =>
                      confirm(
                        "Remove this project record? Generated files will be retained for recovery.",
                      ) && onDelete(item.id)
                    }
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
      <section className="panel form-card">
        <div className="form-heading">
          <span>
            <Sparkles />
          </span>
          <div>
            <h3>New short video</h3>
          </div>
        </div>
        <div className="ideas">
          <div className="section-title">
            <div>
              <h3>
                <TrendingUp size={16} /> Topic ideas
              </h3>
            </div>
            <button
              type="button"
              className="secondary"
              disabled={ideasBusy}
              onClick={() => loadIdeas(genre, true)}
            >
              {ideasBusy ? (
                <LoaderCircle className="spin" size={14} />
              ) : (
                <RefreshCw size={14} />
              )}{" "}
              New ideas
            </button>
          </div>
          {ideasError && <p className="field-error">{ideasError}</p>}
          {ideasBusy && ideas.length === 0 && <p>Finding topic ideas…</p>}
          <div className="idea-list">
            {ideas.map((idea) => {
              const text = `${idea.title}. ${idea.hook}`;
              return (
                <button
                  type="button"
                  key={idea.title}
                  className={`idea-card ${topic === text ? "active" : ""}`}
                  onClick={() => setTopic(text)}
                >
                  <strong>{idea.title}</strong>
                  <small>{idea.hook}</small>
                </button>
              );
            })}
          </div>
        </div>
        <label>
          Topic or instructions{" "}
          <small>Optional: leave it empty and a topic is invented</small>
          <textarea
            value={topic}
            maxLength={6000}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Write your own topic, or pick an idea above."
          />
        </label>
        <div className="form-grid">
          <label>
            Look
            <select
              value={opts.visual_style}
              onChange={(e) =>
                setOpts({ ...opts, visual_style: e.target.value })
              }
            >
              <option value="auto">
                Automatic · {styleName(chosen?.default_style)}
              </option>
              {catalog?.styles.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Length
            <select
              value={opts.target_duration}
              onChange={(e) =>
                setOpts({ ...opts, target_duration: Number(e.target.value) })
              }
            >
              <option value={30}>30 seconds</option>
              <option value={45}>45 seconds</option>
              <option value={60}>60 seconds</option>
              <option value={90}>90 seconds (1:30)</option>
              <option value={120}>2 minutes</option>
              <option value={150}>2 minutes 30 seconds</option>
              <option value={180}>3 minutes</option>
            </select>
          </label>
          <label>
            Resolution
            <select
              value={opts.resolution}
              onChange={(e) => setOpts({ ...opts, resolution: e.target.value })}
            >
              <option value="720x1280">720 × 1280 · Fast</option>
              <option value="1080x1920">1080 × 1920 · Quality</option>
            </select>
          </label>
        </div>
        <label className="check-row">
          <input
            type="checkbox"
            checked={autoApprove}
            onChange={(e) => setAutoApprove(e.target.checked)}
          />{" "}
          Do not stop for my approval at any step (story, pictures, voice): make
          the whole video straight away
        </label>
        <button
          className="primary wide"
          disabled={busy || working}
          onClick={() =>
            onSubmit({
              genre,
              topic: topic.trim() || null,
              ...opts,
              language,
              auto_approve: autoApprove,
            })
          }
        >
          {busy ? <LoaderCircle className="spin" /> : <WandSparkles />}{" "}
          {busy ? "Starting…" : "Write the story"}
        </button>
      </section>
      <section className="panel form-card">
        <div className="form-heading">
          <span>
            <Upload />
          </span>
          <div>
            <h3>Use my own Short script</h3>
            <p>
              Paste a finished script from Claude. Your spoken words stay
              exactly as written; the studio adds only direction, pictures,
              voices, captions, music and effects, then starts production.
            </p>
          </div>
        </div>
        <details>
          <summary>Script format</summary>
          <pre className="script-format">{`TITLE: Do Bomb, Ek Zindagi
HOOK_TITLE: Do Baar Maut Se Saamna
SUMMARY: Tsutomu Yamaguchi ki sachchi kahani
MORAL: Jung mein koi asli vijeta nahi hota.

SCRIPT:
Narrator: Har line ek alag spoken beat hai.
! Narrator: Exclamation mark ek important impact beat banata hai.
Tsutomu: Dialogue ke liye speaker ka naam colon se pehle likhiye.`}</pre>
          <p>
            <small>
              Hindi narration Devanagari mein rakhein. One line = one spoken
              beat. Use 4-80 lines; split any line longer than roughly 30
              words. TITLE and SCRIPT: are required.
            </small>
          </p>
        </details>
        <textarea
          rows={14}
          value={ownScript}
          onChange={(e) => setOwnScript(e.target.value)}
          placeholder={"TITLE: ...\n\nSCRIPT:\nNarrator: ..."}
        />
        {importError && <p className="field-error">{importError}</p>}
        <button
          className="primary wide"
          disabled={
            busy || importing || working || ownScript.trim().length < 20
          }
          onClick={async () => {
            setImporting(true);
            setImportError("");
            try {
              await onImport({
                script: ownScript,
                genre,
                language,
                ...opts,
                auto_approve: autoApprove,
              });
              setOwnScript("");
            } catch (e) {
              setImportError((e as Error).message);
            } finally {
              setImporting(false);
            }
          }}
        >
          {importing ? <LoaderCircle className="spin" /> : <Upload />} {" "}
          {importing ? "Checking and starting..." : "Use script and start video"}
        </button>
      </section>
    </div>
  );
}

function Progress({
  project,
  job,
  onCancel,
  onRetry,
  onRefresh,
  onError,
  onJob,
}: {
  project: ProjectDetail | null;
  job: Job | null;
  onCancel: () => void;
  onRetry: () => void;
  onRefresh: () => void;
  onError: (value: string) => void;
  onJob: (job: Job) => void;
}) {
  const [review, setReview] = useState<ShortReview | null>(null);
  const projectId = project?.id;
  const jobStatus = job?.status;
  const jobStage = job?.stage;
  useEffect(() => {
    // the voice parts and the step the video waits at are asked for only when the video stops, never while it works
    if (
      !projectId ||
      !jobStatus ||
      !["awaiting_approval", "paused", "completed"].includes(jobStatus)
    )
      return;
    api
      .review(projectId)
      .then(setReview)
      .catch(() => setReview(null));
  }, [projectId, jobStatus, jobStage]);
  if (!project || !job) return null;
  const finished = job.status === "completed";
  const failed = job.status === "failed";
  const awaiting = job.status === "awaiting_images";
  const paused = job.status === "paused";
  const waiting = job.status === "awaiting_approval";
  const gate =
    waiting && job.stage.startsWith("review_") ? job.stage.slice(7) : null;
  const active = ["queued", "running"].includes(job.status);
  const act = async (call: () => Promise<Job>) => {
    try {
      onJob(await call());
    } catch (e) {
      onError((e as Error).message);
    }
  };
  const stages = [
    "story",
    "images",
    "narration",
    "sound",
    "rendering",
    "validating",
    "completed",
  ];
  const stageNow = gate
    ? (
        { script: "story", images: "images", voice: "narration" } as Record<
          string,
          string
        >
      )[gate]
    : job.stage;
  const currentIndex = stages.indexOf(stageNow);
  const hint =
    gate === "script"
      ? "The story is ready. Check it, change any scene you like, then approve."
      : gate === "images"
        ? "The pictures are ready. Check each one, then approve."
        : gate === "voice"
          ? "The voice is ready. Listen to each part, then approve."
          : null;
  return (
    <section className="short-project">
      <div className="section-title">
        <div>
          <p className="overline">CURRENT SHORT VIDEO</p>
          <h2>{project.title}</h2>
        </div>
        <span className={`badge ${job.status}`}>
          {job.status.replace("_", " ")}
        </span>
      </div>
      <section className="progress-hero">
        <div
          className="progress-ring"
          style={{ "--progress": `${job.progress * 3.6}deg` } as CSSProperties}
        >
          <span>{job.progress}%</span>
        </div>
        <div>
          <p className="overline">CURRENT STAGE</p>
          <h2>{stageLabels[job.stage] || job.stage}</h2>
          <p>
            {failed || paused
              ? job.error_message
              : (hint ??
                (awaiting
                  ? "The story is ready. Check it, add the pictures below, then approve and start the final video."
                  : `Project assets are being created locally. Attempt ${job.attempts || 1}.`))}
          </p>
        </div>
      </section>
      {!active && project.scenes.length > 0 && (
        <StoryEditor
          project={project}
          onRefresh={onRefresh}
          onError={onError}
          approvalStep={gate === "script" || awaiting}
        />
      )}
      {gate === "script" && (
        <div className="actions">
          <button
            className="primary"
            onClick={() => act(() => api.approve(project.id))}
          >
            <Check size={16} /> Approve the story and make the pictures
          </button>
          <span>
            Open any scene above to change its narration or picture prompt
            first.
          </span>
        </div>
      )}
      {gate === "images" && (
        <div className="ex-gate">
          <strong>Step 2 of 3: check the pictures</strong>
          <p>
            Not happy with one? Make a new one, or upload your own. To change
            what a picture shows, edit its scene in the story above and make a
            new picture.
          </p>
          <ImagesPanel
            projectId={project.id}
            review
            onStart={() => act(() => api.approve(project.id))}
            onNewPicture={(name) =>
              act(() => api.regeneratePicture(project.id, name))
            }
          />
        </div>
      )}
      {gate === "voice" && (
        <div className="ex-gate">
          <strong>Step 3 of 3: listen to the voice</strong>
          <p>
            Play each part. Redo any part you do not like (the other parts are
            kept).
          </p>
          <div className="ex-voice">
            {(review?.voice_parts ?? []).map((part) => (
              <div className="ex-voice-part" key={part.index}>
                <div>
                  <strong>Part {part.index}</strong>{" "}
                  <small>
                    ({part.seconds}s · scenes {part.beats[0]}-
                    {part.beats[part.beats.length - 1]} ·{" "}
                    {part.model || part.engine})
                  </small>
                  <p>{part.text}</p>
                </div>
                <audio
                  controls
                  preload="none"
                  src={api.shortVoiceUrl(project.id, part.index, part.file)}
                />
                <button
                  className="secondary"
                  onClick={() =>
                    act(() => api.redoShortVoice(project.id, part.index))
                  }
                >
                  <RefreshCw size={14} /> Redo this part
                </button>
              </div>
            ))}
          </div>
          <div className="actions">
            <button
              className="primary"
              onClick={() => act(() => api.approve(project.id))}
            >
              <Check size={16} /> Approve the voice and make the video
            </button>
          </div>
        </div>
      )}
      {paused && (
        <div className="ex-gate">
          <strong>Waiting for a limit to reset</strong>
          <p>{job.error_message}</p>
          <div className="actions">
            <button className="secondary" onClick={onRetry}>
              <RefreshCw size={14} /> Try now
            </button>
            <span>
              It also goes on by itself (the backend must keep running).
            </span>
          </div>
        </div>
      )}
      {awaiting && (
        <div className="ex-gate">
          <strong>Step 2 of 2: check and approve the pictures</strong>
          <p>
            Upload every required picture. “Approve pictures &amp; make video”
            continues the same project.
          </p>
          <ImagesPanel projectId={project.id} onStart={onRetry} />
        </div>
      )}
      <section className="panel">
        <div className="timeline">
          {stages.map((stage, index) => (
            <div
              className={`timeline-item ${index < currentIndex || finished ? "done" : ""} ${stage === stageNow ? "current" : ""}`}
              key={stage}
            >
              <span>
                {index < currentIndex || finished ? <Check /> : index + 1}
              </span>
              <strong>{stageLabels[stage]}</strong>
            </div>
          ))}
        </div>
      </section>
      {failed && (
        <div className="error-card">
          <AlertTriangle />
          <div>
            <strong>Generation stopped honestly</strong>
            <p>{job.error_message}</p>
          </div>
        </div>
      )}
      <section className="panel logs">
        <div className="section-title">
          <h3>Agent log</h3>
          <span>Updates every 2 seconds</span>
        </div>
        <pre>{job.log_text || "Waiting for the worker…"}</pre>
      </section>
      {finished && (
        <>
          <section className="panel short-result">
            <video
              controls
              preload="metadata"
              src={`/api/projects/${project.id}/preview`}
            />
            <div className="actions">
              <a
                className="primary"
                href={`/api/projects/${project.id}/download`}
              >
                <Download /> Download MP4
              </a>
              <button
                className="secondary"
                onClick={() => act(() => api.editShort(project.id))}
              >
                <Pencil size={15} /> Edit story &amp; visuals
              </button>
              <button
                className="secondary"
                onClick={() => act(() => api.addShortImages(project.id))}
              >
                <Images size={15} /> Add pictures to every scene
              </button>
            </div>
            <UploadToYouTube
              progressKey={`legacy:${project.id}`}
              upload={(privacy, publishAt) =>
                api.shortUpload(project.id, privacy, publishAt)
              }
            />
          </section>
          <YouTubePanel projectId={project.id} />
        </>
      )}
      <div className="actions">
        {active && (
          <button className="secondary danger" onClick={onCancel}>
            <Square size={15} /> Cancel
          </button>
        )}
        {failed && (
          <button className="primary" onClick={onRetry}>
            <RefreshCw /> Retry completed work
          </button>
        )}
      </div>
    </section>
  );
}

function ImagesPanel({
  projectId,
  onStart,
  review = false,
  onNewPicture,
}: {
  projectId: string;
  onStart: () => void;
  review?: boolean;
  onNewPicture?: (name: string) => void;
}) {
  const [slots, setSlots] = useState<ImageSlot[]>([]);
  const [stamp, setStamp] = useState(Date.now());
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState<string | null>(null);
  const [copied, setCopied] = useState("");
  const load = useCallback(async () => {
    try {
      setSlots(await api.images(projectId));
      setStamp(Date.now());
    } catch (e) {
      setError((e as Error).message);
    }
  }, [projectId]);
  useEffect(() => {
    void load();
  }, [load]);
  const shown = review ? slots.filter((slot) => slot.kind === "scene") : slots;
  const required = slots.filter((slot) => slot.required);
  const ready = required.filter((slot) => slot.exists).length;
  const upload = async (slot: ImageSlot, file: File | undefined) => {
    if (!file) return;
    setUploading(slot.name);
    setError("");
    try {
      await api.uploadImage(projectId, slot.name, file);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(null);
    }
  };
  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(""), 1500);
    } catch {
      setCopied("");
    }
  };
  const all = slots
    .map((slot) => `${slot.name} (${slot.label})\n${slot.prompt}`)
    .join("\n\n");
  return (
    <section className="panel images-panel">
      {!review && (
        <div className="section-title">
          <div>
            <h3>Pictures for this video</h3>
            <p>
              Make each picture in a 9:16 vertical frame with your image AI,
              then upload it here. Folder: output/projects/{projectId}/images
            </p>
          </div>
          <button className="secondary" onClick={() => copy("all", all)}>
            {copied === "all" ? <Check size={14} /> : <Copy size={14} />} Copy
            all prompts
          </button>
        </div>
      )}
      {error && <p className="field-error">{error}</p>}
      <div className="image-grid">
        {shown.map((slot) => (
          <article
            className={`image-slot ${slot.exists ? "done" : ""}`}
            key={slot.name}
          >
            <div className="image-preview">
              {slot.exists ? (
                <img
                  src={api.imageUrl(projectId, slot.name, stamp)}
                  alt={slot.label}
                />
              ) : (
                <span>{slot.name}</span>
              )}
            </div>
            <div className="image-body">
              <strong>
                {slot.label}
                {slot.required ? "" : " · optional reference"}
              </strong>
              <small>{slot.name}</small>
              {!review && <textarea readOnly rows={4} value={slot.prompt} />}
              <div className="actions">
                {review && onNewPicture ? (
                  <button
                    className="secondary"
                    onClick={() => onNewPicture(slot.name)}
                  >
                    <RefreshCw size={14} /> New picture
                  </button>
                ) : (
                  <button
                    className="secondary"
                    onClick={() => copy(slot.name, slot.prompt)}
                  >
                    {copied === slot.name ? (
                      <Check size={14} />
                    ) : (
                      <Copy size={14} />
                    )}{" "}
                    Copy prompt
                  </button>
                )}
                <label className="secondary upload-button">
                  {uploading === slot.name ? (
                    <LoaderCircle className="spin" size={14} />
                  ) : (
                    <Upload size={14} />
                  )}{" "}
                  {review ? "Use my own" : slot.exists ? "Replace" : "Upload"}
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => {
                      void upload(slot, e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="actions">
        {!review && (
          <button className="secondary" onClick={load}>
            <RefreshCw size={14} /> Check folder again
          </button>
        )}
        <button
          className="primary"
          disabled={ready < required.length || required.length === 0}
          onClick={onStart}
        >
          <Check />{" "}
          {review
            ? "Approve the pictures and make the voice"
            : "Approve pictures & make video"}{" "}
          ({ready}/{required.length})
        </button>
      </div>
    </section>
  );
}

function CopyField({
  label,
  value,
  rows,
}: {
  label: string;
  value: string;
  rows?: number;
}) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="copy-field">
      <div className="copy-head">
        <strong>{label}</strong>
        <button className="secondary" onClick={copy}>
          {copied ? <Check size={14} /> : <Copy size={14} />}{" "}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      {rows ? (
        <textarea readOnly rows={rows} value={value} />
      ) : (
        <input readOnly value={value} />
      )}
    </div>
  );
}

/** Polls how far a YouTube upload is, once a second, while `active`. */
function useUploadProgress(key: string, active: boolean): YouTubeUploadProgress | null {
  const [progress, setProgress] = useState<YouTubeUploadProgress | null>(null);
  useEffect(() => {
    if (!active) return;
    setProgress(null);
    let stop = false;
    const read = () =>
      api
        .uploadProgress(key)
        .then((value) => {
          if (!stop) setProgress(value);
        })
        .catch(() => undefined);
    void read();
    const timer = window.setInterval(() => void read(), 1000);
    return () => {
      stop = true;
      window.clearInterval(timer);
    };
  }, [key, active]);
  return progress;
}

const megabytes = (bytes: number) =>
  bytes >= 1024 * 1024 * 1024
    ? `${(bytes / 1024 ** 3).toFixed(2)} GB`
    : `${(bytes / 1024 ** 2).toFixed(bytes < 10 * 1024 ** 2 ? 1 : 0)} MB`;

function leftText(seconds: number | null): string {
  if (seconds === null) return "";
  if (seconds < 60) return `${Math.max(1, seconds)} sec left`;
  const minutes = Math.round(seconds / 60);
  return minutes < 60 ? `about ${minutes} min left` : `about ${Math.floor(minutes / 60)} h ${minutes % 60} min left`;
}

/** The upload bar, like YouTube's own: the percent, how much is sent, the speed and the time left. */
function UploadBar({ progress }: { progress: YouTubeUploadProgress | null }) {
  const started = !!progress && progress.state !== "none" && progress.total > 0;
  const percent = started ? Math.min(100, progress.percent) : 0;
  const finishing = started && progress.sent >= progress.total;
  return (
    <div className="upload-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)}>
      <div className="upload-progress-head">
        <strong>
          {finishing ? "Finishing on YouTube…" : started ? `Uploading ${Math.floor(percent)}%` : "Starting the upload…"}
        </strong>
        {started && !finishing && (
          <small>
            {megabytes(progress.sent)} of {megabytes(progress.total)}
            {progress.speed > 0 ? ` · ${megabytes(progress.speed)}/s` : ""}
            {progress.eta !== null ? ` · ${leftText(progress.eta)}` : ""}
          </small>
        )}
      </div>
      <div className="bar">
        <span style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

/** Which YouTube channel the upload goes to, and what to do when its login has expired. */
function UploadTarget({
  status,
  channel = "bink",
}: {
  status: YouTubeStatus | null;
  channel?: string;
}) {
  if (!status) return null;
  const label = status.channel_label || (channel === "binkai" ? "Bink AI" : "Bink");
  const command = `backend\\.venv\\Scripts\\python backend\\scripts\\youtube_auth.py${channel === "binkai" ? " --channel binkai" : ""}`;
  return (
    <div className="upload-target">
      <p>
        <Upload size={14} /> Uploads to the YouTube channel:{" "}
        <b>{status.account_name || label}</b>
        {status.account_name && status.account_name !== label ? ` (studio channel: ${label})` : ""}
        {status.login_ok === null ? " · the login could not be checked right now" : ""}
      </p>
      {status.login_ok === false && status.connected && (
        <p className="field-error">
          The login of the {label} channel has {status.login_expired ? "expired" : `a problem (${status.login_problem})`}. Run{" "}
          <code>{command}</code> from the project folder, then restart the backend with{" "}
          <code>backend\scripts\start.ps1</code>.
        </p>
      )}
    </div>
  );
}

function UploadToYouTube({
  upload,
  progressKey = "",
}: {
  upload: (privacy: string, publishAt?: string) => Promise<YouTubeUpload>;
  progressKey?: string;
}) {
  const [status, setStatus] = useState<YouTubeStatus | null>(null);
  const [connected, setConnected] = useState<boolean | null>(null);
  const [privacy, setPrivacy] = useState("private");
  const [busy, setBusy] = useState(false);
  const uploadProgress = useUploadProgress(progressKey, busy && !!progressKey);
  const [when, setWhen] = useState("");
  const [done, setDone] = useState<YouTubeUpload | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api
      .youtubeStatus()
      .then((s) => {
        setStatus(s);
        setConnected(s.connected);
        setPrivacy(s.privacy);
      })
      .catch(() => setConnected(false));
  }, []);
  const go = async () => {
    setBusy(true);
    setError("");
    try {
      setDone(
        await upload(privacy, when ? new Date(when).toISOString() : undefined),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  if (connected === false)
    return (
      <p className="field-error">
        YouTube is not connected yet, so there is no upload button. Follow
        "Connect YouTube" in the README, then restart the backend.
      </p>
    );
  if (connected === null) return null;
  return (
    <>
    <UploadTarget status={status} />
    {busy && progressKey && <UploadBar progress={uploadProgress} />}
    <div className="actions">
      {done ? (
        <span>
          Uploaded ({done.privacy}):{" "}
          <a href={done.url} target="_blank" rel="noreferrer">
            {done.url}
          </a>
          {done.note ? ` - ${done.note}` : ""}
        </span>
      ) : (
        <>
          <select
            value={privacy}
            onChange={(e) => setPrivacy(e.target.value)}
            disabled={busy || !!when}
          >
            <option value="private">Private (check first)</option>
            <option value="unlisted">Unlisted</option>
            <option value="public">Public</option>
          </select>
          <label className="inline">
            Or publish on{" "}
            <input
              type="datetime-local"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
            />
          </label>
          <button className="primary" onClick={go} disabled={busy || status?.login_ok === false}>
            {busy ? (
              <LoaderCircle className="spin" size={14} />
            ) : (
              <Upload size={14} />
            )}{" "}
            {busy
              ? "Uploading, please wait..."
              : when
                ? "Schedule on YouTube"
                : "Upload to my YouTube channel"}
          </button>
        </>
      )}
      {error && <p className="field-error">{error}</p>}
    </div>
    </>
  );
}

function MusicNeeds({
  projectId,
  stamp,
}: {
  projectId: string;
  stamp: string;
}) {
  const [data, setData] = useState<ExplainerMusic | null>(null);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [checked, setChecked] = useState("");
  const autoPlanned = useRef(""); // the sounds of a project are looked for by themselves once, when the list is still missing
  const load = useCallback(async () => {
    try {
      setData(await api.explainerMusic(projectId));
    } catch {
      setData(null);
    }
  }, [projectId]);
  useEffect(() => {
    void load();
  }, [load, stamp]);
  const plan = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      setData(await api.explainerPlanSounds(projectId));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }, [projectId]);
  useEffect(() => {
    if (
      data &&
      data.moods.length > 0 &&
      !data.sounds_planned &&
      autoPlanned.current !== projectId
    ) {
      autoPlanned.current = projectId;
      void plan();
    }
  }, [data, projectId, plan]);
  const pickMusic = async (body: {
    section: number;
    track?: string;
    mood?: string;
  }) => {
    setError("");
    try {
      setData(await api.explainerChooseMusic(projectId, body));
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const setLevel = async (name: string, level: number) => {
    try {
      await api.explainerSoundLevel(name, level);
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const check = async () => {
    // look at the folders again; says what it found, so a click always shows a result
    setChecking(true);
    setError("");
    try {
      const next = await api.explainerMusic(projectId);
      setData(next);
      const sounds = next.sounds ?? [];
      setChecked(
        `${new Date().toLocaleTimeString()}: music ${next.moods.filter((item) => item.need_more === 0).length} of ${next.moods.length} moods ready` +
          (next.sounds_planned
            ? `, sound effects ${sounds.filter((item) => item.status === "available").length} of ${sounds.length} available.`
            : ". The sounds of this story are not listed yet."),
      );
      if (!next.sounds_planned) await plan();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setChecking(false);
    }
  };
  if (!data || data.moods.length === 0) return null;
  const musicReady = data.moods.filter((item) => item.need_more === 0).length;
  const sounds = data.sounds ?? [];
  const soundsReady = sounds.filter(
    (item) => item.status === "available",
  ).length;
  const badge = (ok: boolean, text: string) => (
    <span className={ok ? "file-ok" : "file-need"}>
      {ok ? "✓" : "✗"} {text}
    </span>
  );
  return (
    <div className="ex-gate">
      <strong>Music and sounds for this video</strong>
      <p>
        Music: {musicReady} of {data.moods.length} moods ready
        {data.sounds_planned
          ? ` · Sound effects: ${soundsReady} of ${sounds.length} available`
          : ""}
        . Put the files in the folders shown, then press "Check the files
        again". The next render uses them.
      </p>
      <strong>Music</strong>
      {data.moods.map((item) => (
        <p key={item.mood}>
          <strong>{item.mood}</strong> ({item.sections} part
          {item.sections === 1 ? "" : "s"}){" "}
          {badge(
            item.need_more === 0,
            item.need_more === 0
              ? `Available · ${item.have} track${item.have === 1 ? "" : "s"}`
              : `Needed · download ${item.need_more} more (have ${item.have})`,
          )}
          <br />
          <small>
            Folder <code>{item.folder}</code> · YouTube Studio &gt; Audio
            library: Mood = {item.youtube.mood} · Genre = {item.youtube.genre} ·{" "}
            {item.youtube.feel} · choose "Attribution not required"
          </small>
        </p>
      ))}
      {data.used.length > 0 && (
        <p>
          <small>Used in the last render: {data.used.join(", ")}</small>
        </p>
      )}
      {(data.parts?.length ?? 0) > 0 && (
        <>
          <strong>Music of each part of the story</strong>
          <p>
            <small>
              Choose the mood and the track of every part and listen to it.
              "Studio picks" means a track of that mood is chosen for you. The
              next render uses your choices.
            </small>
          </p>
          <div className="music-parts">
            {data.parts?.map((part) => (
              <div key={part.index} className="music-part">
                <span>
                  <strong>
                    {part.index + 1}. {part.heading}
                  </strong>
                </span>
                <select
                  value={part.mood}
                  onChange={(e) =>
                    void pickMusic({
                      section: part.index,
                      mood: e.target.value,
                    })
                  }
                >
                  {(data.all_moods ?? [part.mood]).map((mood) => (
                    <option key={mood} value={mood}>
                      {mood}
                    </option>
                  ))}
                </select>
                <select
                  value={part.track}
                  onChange={(e) =>
                    void pickMusic({
                      section: part.index,
                      track: e.target.value,
                    })
                  }
                >
                  <option value="">Studio picks</option>
                  {part.options.map((name) => (
                    <option key={name} value={name}>
                      {name.replace(/\.[^.]+$/, "")}
                    </option>
                  ))}
                </select>
                {part.track && (
                  <audio
                    controls
                    preload="none"
                    src={api.explainerMusicUrl(part.mood, part.track)}
                  />
                )}
              </div>
            ))}
          </div>
        </>
      )}
      <strong>Sound effects that fit the story</strong>
      {!data.sounds_planned && (
        <p>
          {busy
            ? "The studio is reading the story to find the sounds it needs (a few seconds)..."
            : "The studio reads the story and lists the few sounds it needs (rain, fire, footsteps...). Only sounds the story really has."}
        </p>
      )}
      {data.sounds_planned && sounds.length === 0 && (
        <p>
          <small>
            This story needs no special sounds (it has no rain, fire, footsteps
            or similar scenes).
          </small>
        </p>
      )}
      {sounds.map((item) => (
        <p key={item.name}>
          <strong>{item.name}</strong>{" "}
          <small>
            ({item.kind === "background" ? "quiet background" : "one moment"},
            used {item.times}×)
          </small>{" "}
          {badge(
            item.status === "available",
            item.status === "available"
              ? `Available · ${item.have} file${item.have === 1 ? "" : "s"}`
              : "Needed · add a file",
          )}
          <br />
          <small>
            Folder <code>{item.folder}</code> · YouTube Studio &gt; Audio
            library &gt; Sound effects, search: {item.search} · choose
            "Attribution not required"
          </small>
          <br />
          <label className="level-row">
            <small>Loudness</small>
            <input
              type="range"
              min={0.3}
              max={2.5}
              step={0.1}
              value={item.level ?? 1}
              onChange={(e) =>
                setData(
                  (current) =>
                    current && {
                      ...current,
                      sounds: current.sounds?.map((sound) =>
                        sound.name === item.name
                          ? { ...sound, level: Number(e.target.value) }
                          : sound,
                      ),
                    },
                )
              }
              onMouseUp={(e) =>
                void setLevel(
                  item.name,
                  Number((e.target as HTMLInputElement).value),
                )
              }
              onTouchEnd={(e) =>
                void setLevel(
                  item.name,
                  Number((e.target as HTMLInputElement).value),
                )
              }
              onKeyUp={(e) =>
                void setLevel(
                  item.name,
                  Number((e.target as HTMLInputElement).value),
                )
              }
            />
            <small>{Math.round((item.level ?? 1) * 100)}%</small>
          </label>
        </p>
      ))}
      {data.sounds_planned && sounds.length > 0 && (
        <p>
          <small>
            {data.synth
              ? "A sound without a file is made by the studio itself."
              : "A sound without a file is left out of the video (nothing artificial is played)."}
          </small>
        </p>
      )}
      {error && <p className="field-error">{error}</p>}
      {checked && (
        <p>
          <small>{checked}</small>
        </p>
      )}
      <div className="actions">
        <button
          className="secondary"
          disabled={checking || busy}
          onClick={() => void check()}
        >
          {checking ? (
            <LoaderCircle className="spin" size={14} />
          ) : (
            <RefreshCw size={14} />
          )}{" "}
          Check the files again
        </button>
        <button
          className="secondary"
          disabled={busy}
          onClick={() => void plan()}
        >
          {busy ? (
            <LoaderCircle className="spin" size={14} />
          ) : (
            <Sparkles size={14} />
          )}{" "}
          {data.sounds_planned
            ? "Find the sounds again (after changing the script)"
            : "Find the sounds this video needs"}
        </button>
      </div>
    </div>
  );
}

function VerticalShorts({
  projectId,
  sections,
  stamp,
  channel = "bink",
  onError,
}: {
  projectId: string;
  sections: string[];
  stamp: string;
  channel?: string;
  onError: (value: string) => void;
}) {
  const [list, setList] = useState<{
    ready: boolean;
    shorts: VerticalShort[];
  } | null>(null);
  const [open, setOpen] = useState<VerticalShort | null>(null);
  const [busy, setBusy] = useState(false);
  const [part, setPart] = useState(0);
  const load = useCallback(async () => {
    try {
      setList(await api.verticalList(projectId));
    } catch {
      setList(null);
    }
  }, [projectId]);
  useEffect(() => {
    setOpen(null);
    void load();
  }, [load, stamp]);
  const openId = open?.id;
  const openStatus = open?.status;
  useEffect(() => {
    // a working Short is looked at every 4 seconds, one that waits for a daily limit once a minute
    if (
      !openId ||
      !openStatus ||
      !["queued", "running", "paused"].includes(openStatus)
    )
      return;
    const timer = window.setInterval(
      async () => {
        try {
          const next = await api.verticalGet(projectId, openId);
          setOpen(next);
          if (!["queued", "running", "paused"].includes(next.status))
            void load();
        } catch (e) {
          onError((e as Error).message);
        }
      },
      openStatus === "paused" ? 60000 : 4000,
    );
    return () => window.clearInterval(timer);
  }, [openId, openStatus, projectId, load, onError]);
  const act = async (job: () => Promise<VerticalShort>) => {
    setBusy(true);
    try {
      setOpen(await job());
      void load();
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  if (!list) return null;
  return (
    <section className="panel vertical-shorts">
      <div className="section-title">
        <div>
          <h3>
            <Clapperboard size={16} /> Shorts of this video (9:16)
          </h3>
          <p>
            Made from this long video: its real voice, new tall 9:16 pictures,
            music, sounds and captions. The trailer keeps the answer back and
            ends on an open question, then an end card sends viewers to the full
            video on your channel. Posted in the Shorts feed, it brings viewers
            to this video.
          </p>
        </div>
      </div>
      {!list.ready && (
        <p className="field-error">
          The voice of this video is not finished yet. Shorts are cut from it,
          so they can be made after the voice step.
        </p>
      )}
      <div className="actions">
        <button
          className="primary"
          disabled={busy || !list.ready}
          onClick={() =>
            void act(() => api.verticalCreate(projectId, { kind: "trailer" }))
          }
        >
          {busy ? (
            <LoaderCircle className="spin" size={14} />
          ) : (
            <WandSparkles size={14} />
          )}{" "}
          Make the suspense trailer
        </button>
        <select
          value={part}
          onChange={(e) => setPart(Number(e.target.value))}
          disabled={busy || !list.ready}
        >
          {sections.map((heading, index) => (
            <option key={index} value={index}>
              {index + 1}. {heading}
            </option>
          ))}
        </select>
        <button
          className="secondary"
          disabled={busy || !list.ready}
          onClick={() =>
            void act(() =>
              api.verticalCreate(projectId, { kind: "part", section: part }),
            )
          }
        >
          <Scissors size={14} /> Make a Short from this part
        </button>
      </div>
      {list.shorts.length > 0 && (
        <div className="project-list">
          {list.shorts.map((item) => (
            <button
              key={item.id}
              className={`project-row ${open?.id === item.id ? "active" : ""}`}
              onClick={async () => {
                try {
                  setOpen(await api.verticalGet(projectId, item.id));
                } catch (e) {
                  onError((e as Error).message);
                }
              }}
            >
              <span className="project-title">
                <strong>{item.title}</strong>
                <small>
                  {item.kind === "trailer"
                    ? "Suspense trailer"
                    : "Part of the story"}{" "}
                  · {item.id}
                </small>
              </span>
              <span className={`badge ${item.status}`}>
                {item.status.replace("_", " ")}
              </span>
              <ChevronRight size={18} />
            </button>
          ))}
        </div>
      )}
      {open && (
        <VerticalShortCard
          projectId={projectId}
          short={open}
          busy={busy}
          channel={channel}
          act={act}
          onError={onError}
        />
      )}
    </section>
  );
}

function VerticalShortCard({
  projectId,
  short,
  busy,
  channel = "bink",
  act,
  onError,
}: {
  projectId: string;
  short: VerticalShort;
  busy: boolean;
  channel?: string;
  act: (job: () => Promise<VerticalShort>) => Promise<void>;
  onError: (value: string) => void;
}) {
  const [youtube, setYoutube] = useState<YouTubeStatus | null>(null);
  const working = ["queued", "running"].includes(short.status);
  const [form, setForm] = useState<{
    title: string;
    description: string;
    tags: string;
  } | null>(null);
  const [uploaded, setUploaded] = useState<YouTubeUpload | null>(
    short.youtube ?? null,
  );
  const [connected, setConnected] = useState<boolean | null>(null);
  const [privacy, setPrivacy] = useState("private");
  const [when, setWhen] = useState("");
  const [uploading, setUploading] = useState(false);
  const uploadProgress = useUploadProgress(`short:${projectId}/${short.id}`, uploading);
  useEffect(() => {
    setUploaded(short.youtube ?? null);
  }, [short.youtube, short.id]);
  useEffect(() => {
    if (short.status !== "completed") return;
    Promise.all([api.verticalPublish(projectId, short.id), api.youtubeStatus(channel)])
      .then(([data, status]) => {
        setForm({
          title: data.title,
          description: data.description,
          tags: data.tags.join(", "),
        });
        setYoutube(status);
        setConnected(status.connected);
        setPrivacy(status.privacy);
        if (data.uploaded) setUploaded(data.uploaded);
      })
      .catch((e) => onError((e as Error).message));
  }, [projectId, short.id, short.status, channel, onError]);
  const upload = async () => {
    if (!form) return;
    setUploading(true);
    try {
      await api.verticalPublishSave(projectId, short.id, {
        title: form.title,
        description: form.description,
        tags: form.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      });
      setUploaded(
        await api.verticalUpload(projectId, short.id, {
          privacy,
          publish_at: when ? new Date(when).toISOString() : null,
        }),
      );
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setUploading(false);
    }
  };
  return (
    <div className="vertical-card">
      <div className="section-title">
        <div>
          <h4>{short.title}</h4>
          <p>
            {short.message}
            {short.seconds
              ? ` · about ${Math.round(short.seconds)} seconds of speech`
              : ""}
          </p>
        </div>
        <span className={`badge ${short.status}`}>
          {short.status.replace("_", " ")}
        </span>
      </div>
      {working && (
        <div className="bar">
          <span style={{ width: `${short.progress}%` }} />
        </div>
      )}
      {short.status === "paused" && (
        <div className="actions">
          <span>
            {short.resume_after
              ? `Continues by itself after ${new Date(short.resume_after).toLocaleString()}.`
              : ""}
          </span>
          <button
            className="secondary"
            disabled={busy}
            onClick={() =>
              void act(() => api.verticalResume(projectId, short.id))
            }
          >
            <RefreshCw size={14} /> Try now
          </button>
        </div>
      )}
      {short.status === "failed" && (
        <div className="error-card">
          <AlertTriangle />
          <div>
            <strong>Stopped</strong>
            <p>{short.error}</p>
            <button
              className="secondary"
              disabled={busy}
              onClick={() =>
                void act(() => api.verticalResume(projectId, short.id))
              }
            >
              <RefreshCw size={14} /> Try again
            </button>
          </div>
        </div>
      )}
      {(short.pictures?.length ?? 0) > 0 && short.status !== "completed" && (
        <div className="vertical-pictures">
          {short.pictures?.map((picture) => (
            <figure key={picture.number}>
              {picture.ready ? (
                <img
                  src={api.verticalPicture(
                    projectId,
                    short.id,
                    picture.number,
                    picture.version,
                  )}
                  alt=""
                  loading="lazy"
                />
              ) : (
                <div className="vertical-empty">
                  {working ? (
                    <LoaderCircle className="spin" size={18} />
                  ) : (
                    "Not drawn yet"
                  )}
                </div>
              )}
              <figcaption>
                <small>{picture.text}</small>
                {short.status === "awaiting_approval" && (
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={() =>
                      void act(() =>
                        api.verticalNewPicture(
                          projectId,
                          short.id,
                          picture.number,
                        ),
                      )
                    }
                  >
                    <RefreshCw size={12} /> New picture
                  </button>
                )}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
      {short.status === "awaiting_approval" && (
        <div className="actions">
          <button
            className="primary"
            disabled={busy}
            onClick={() =>
              void act(() => api.verticalApprove(projectId, short.id))
            }
          >
            <Check size={16} /> Approve the pictures and make the Short
          </button>
        </div>
      )}
      {short.status === "completed" && (
        <div className="vertical-result">
          <video
            controls
            preload="metadata"
            src={api.verticalVideo(
              projectId,
              short.id,
              false,
              short.updated_at ?? "",
            )}
          />
          <div>
            {form && (
              <>
                <label>
                  Title <small>{form.title.length}/100</small>
                  <input
                    value={form.title}
                    maxLength={100}
                    onChange={(e) =>
                      setForm({ ...form, title: e.target.value })
                    }
                  />
                </label>
                <label>
                  Description{" "}
                  <small>the link of your full video goes in here</small>
                  <textarea
                    rows={6}
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                  />
                </label>
                <label>
                  Tags <small>separated by commas</small>
                  <input
                    value={form.tags}
                    onChange={(e) => setForm({ ...form, tags: e.target.value })}
                  />
                </label>
              </>
            )}
            {connected === false && (
              <p className="field-error">
                YouTube is not connected yet. Follow "Connect YouTube" in the
                README, then restart the backend.
              </p>
            )}
            <UploadTarget status={youtube} channel={channel} />
            {uploading && <UploadBar progress={uploadProgress} />}
            {uploaded ? (
              <p>
                <Check size={14} /> Uploaded ({uploaded.privacy}):{" "}
                <a href={uploaded.url} target="_blank" rel="noreferrer">
                  {uploaded.url}
                </a>
              </p>
            ) : (
              <div className="actions">
                <select
                  value={privacy}
                  onChange={(e) => setPrivacy(e.target.value)}
                  disabled={uploading || !!when}
                >
                  <option value="private">Private (check it first)</option>
                  <option value="unlisted">Unlisted</option>
                  <option value="public">Public now</option>
                </select>
                <label className="inline">
                  Or publish on{" "}
                  <input
                    type="datetime-local"
                    value={when}
                    onChange={(e) => setWhen(e.target.value)}
                  />
                </label>
                <button
                  className="primary"
                  disabled={uploading || !connected || !form?.title.trim() || youtube?.login_ok === false}
                  onClick={() => {
                    if (
                      privacy !== "public" ||
                      when ||
                      window.confirm(
                        "This will make the Short public on your channel. Continue?",
                      )
                    )
                      void upload();
                  }}
                >
                  {uploading ? (
                    <LoaderCircle className="spin" size={14} />
                  ) : (
                    <Upload size={14} />
                  )}{" "}
                  {uploading
                    ? "Uploading…"
                    : when
                      ? "Schedule on YouTube"
                      : "Upload to YouTube"}
                </button>
              </div>
            )}
            <div className="actions">
              <a
                className="secondary"
                href={api.verticalVideo(projectId, short.id, true)}
                download
              >
                <Download size={14} /> Download
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PublishPanel({
  projectId,
  stamp,
  status,
  channel = "bink",
  onText,
  warnings = [],
  kitWorking = false,
  onWrite,
}: {
  projectId: string;
  stamp: string;
  status: string;
  channel?: string;
  onText?: () => void;
  warnings?: string[];
  kitWorking?: boolean;
  onWrite?: () => void;
}) {
  const [c, setC] = useState<PublishChoice | null>(null);
  const [tags, setTags] = useState("");
  const [youtube, setYoutube] = useState<YouTubeStatus | null>(null);
  const [connected, setConnected] = useState<boolean | null>(null);
  const [privacy, setPrivacy] = useState("private");
  const [when, setWhen] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState<YouTubeUpload | null>(null);
  const uploadProgress = useUploadProgress(`long:${projectId}`, busy === "upload");
  const apply = (data: PublishChoice, changed = false) => {
    if (changed) onText?.();
    setC(data);
    setTags(data.tags.join(", "));
    if (data.uploaded) setDone(data.uploaded);
  };
  useEffect(() => {
    api
      .explainerPublish(projectId)
      .then(apply)
      .catch((e) => setError((e as Error).message));
  }, [projectId, stamp, status]);
  useEffect(() => {
    api
      .youtubeStatus(channel)
      .then((x) => {
        setYoutube(x);
        setConnected(x.connected);
        setPrivacy(x.privacy);
      })
      .catch(() => setConnected(false));
  }, [channel]);
  const run = async (key: string, job: () => Promise<void>) => {
    setBusy(key);
    setError("");
    try {
      await job();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy("");
    }
  };
  const save = (body: Parameters<typeof api.explainerPublishSave>[1]) =>
    run("save", async () =>
      apply(await api.explainerPublishSave(projectId, body)),
    );
  const again = (part: "titles" | "description" | "tags") =>
    run(part, async () =>
      apply(await api.explainerPublishRegenerate(projectId, part), true),
    );
  const publish = () =>
    run("upload", async () => {
      const tagList = tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      await api.explainerPublishSave(projectId, {
        title: c?.title,
        description: c?.description,
        tags: tagList,
      });
      setDone(
        await api.explainerYoutubeUpload(
          projectId,
          privacy,
          when ? new Date(when).toISOString() : undefined,
        ),
      );
    });
  if (!c) return error ? <p className="field-error">{error}</p> : null;
  if (!c.ready)
    return (
      <section className="panel publish-panel">
        <div className="section-title">
          <div>
            <h3>Publish to YouTube</h3>
          </div>
        </div>
        <p>
          {kitWorking
            ? "The title, description and tags are being written now…"
            : "The title, description and tags are not written yet."}
        </p>
        {!kitWorking &&
          warnings.map((warning) => (
              <p className="field-error" key={warning}>
                {warning}
              </p>
            ))}
        {onWrite && (
          <div className="actions">
            <button className="primary" disabled={kitWorking} onClick={onWrite}>
              {kitWorking ? (
                <LoaderCircle className="spin" size={14} />
              ) : (
                <RefreshCw size={14} />
              )}{" "}
              Write the publishing text
            </button>
          </div>
        )}
      </section>
    );
  const spin = (key: string) =>
    busy === key ? (
      <LoaderCircle className="spin" size={14} />
    ) : (
      <RefreshCw size={14} />
    );
  return (
    <section className="panel publish-panel">
      <div className="section-title">
        <div>
          <h3>
            Publish to YouTube ({channel === "binkai" ? "Bink AI" : "Bink"} channel)
          </h3>
          {connected === false && (
            <p className="field-error">
              The {channel === "binkai" ? "Bink AI" : "Bink"} channel is not connected. Run youtube_auth.py
              {channel === "binkai" ? " --channel binkai" : ""} and restart the backend.
            </p>
          )}
          <UploadTarget status={youtube} channel={channel} />
          <p>
            Everything below is what will be uploaded. Change anything, or press
            the new-version button next to it. Nothing is published until you
            press Publish.
          </p>
        </div>
      </div>
      <label>
        Title <small>{c.title.length}/100 characters</small>
        <input
          value={c.title}
          maxLength={100}
          onChange={(e) => setC({ ...c, title: e.target.value })}
          onBlur={() => void save({ title: c.title })}
        />
      </label>
      {c.titles.length > 0 && (
        <div className="ex-chips">
          {c.titles.map((t, i) => (
            <button
              key={i}
              className={`secondary ${t === c.title ? "active" : ""}`}
              title={c.title_notes[i] ?? ""}
              onClick={() => void save({ title: t })}
            >
              {t}
            </button>
          ))}
        </div>
      )}
      <div className="actions">
        <button
          className="secondary"
          disabled={!!busy}
          onClick={() => void again("titles")}
        >
          {spin("titles")} New title ideas
        </button>
      </div>
      <label>
        Description{" "}
        <textarea
          rows={10}
          value={c.description}
          onChange={(e) => setC({ ...c, description: e.target.value })}
          onBlur={() => void save({ description: c.description })}
        />
      </label>
      <div className="actions">
        <button
          className="secondary"
          disabled={!!busy}
          onClick={() => void again("description")}
        >
          {spin("description")} Write the description again
        </button>
      </div>
      <label>
        Keywords / tags <small>separated by commas</small>
        <textarea
          rows={3}
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          onBlur={() =>
            void save({
              tags: tags
                .split(",")
                .map((t) => t.trim())
                .filter(Boolean),
            })
          }
        />
      </label>
      <div className="actions">
        <button
          className="secondary"
          disabled={!!busy}
          onClick={() => void again("tags")}
        >
          {spin("tags")} New keywords
        </button>
      </div>
      {error && <p className="field-error">{error}</p>}
      {connected === false && (
        <p className="field-error">
          YouTube is not connected yet. Follow "Connect YouTube" in the README,
          then restart the backend.
        </p>
      )}
      {busy === "upload" && <UploadBar progress={uploadProgress} />}
      {done ? (
        <p>
          Uploaded ({done.privacy}):{" "}
          <a href={done.url} target="_blank" rel="noreferrer">
            {done.url}
          </a>
          {done.note ? ` - ${done.note}` : ""}
        </p>
      ) : (
        <div className="actions">
          <select
            value={privacy}
            onChange={(e) => setPrivacy(e.target.value)}
            disabled={!!busy || !!when}
          >
            <option value="private">Private (check it first)</option>
            <option value="unlisted">Unlisted</option>
            <option value="public">Public now</option>
          </select>
          <label className="inline">
            Or publish on{" "}
            <input
              type="datetime-local"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
            />
          </label>
          <button
            className="primary"
            disabled={!!busy || !connected || status !== "completed" || youtube?.login_ok === false}
            title={status !== "completed" ? "Approve the final video first" : undefined}
            onClick={() => {
              if (
                privacy !== "public" ||
                when ||
                window.confirm(
                  "This will make the video public on your channel. Continue?",
                )
              )
                void publish();
            }}
          >
            {busy === "upload" ? (
              <LoaderCircle className="spin" size={14} />
            ) : (
              <Upload size={14} />
            )}{" "}
            {busy === "upload"
              ? "Uploading, please wait..."
              : when
                ? "Schedule on YouTube"
                : "Publish to my YouTube channel"}
          </button>
        </div>
      )}
    </section>
  );
}

function YouTubePanel({ projectId }: { projectId: string }) {
  const [details, setDetails] = useState<YouTubeDetails | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    setDetails(null);
    setError("");
    api
      .youtube(projectId)
      .then(setDetails)
      .catch(() => setDetails(null));
  }, [projectId]);
  const generate = async () => {
    setBusy(true);
    setError("");
    try {
      setDetails(await api.regenerateYoutube(projectId));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="panel youtube-panel">
      <div className="section-title">
        <div>
          <h3>YouTube Shorts details</h3>
          <p>
            Copy each field into YouTube Studio. If your video looks realistic,
            tick "Altered content" in Studio.
          </p>
        </div>
        <button className="secondary" onClick={generate} disabled={busy}>
          {busy ? (
            <LoaderCircle className="spin" size={14} />
          ) : (
            <RefreshCw size={14} />
          )}{" "}
          {details ? "Write new ones" : "Generate"}
        </button>
      </div>
      {error && <p className="field-error">{error}</p>}
      {!details && !busy && !error && <p>Not generated yet. Press Generate.</p>}
      {details && (
        <>
          {details.titles.map((title, index) => (
            <CopyField
              key={index}
              label={`Title option ${index + 1} · ${title.length} characters`}
              value={title}
            />
          ))}
          <CopyField label="Description" value={details.description} rows={9} />
          <CopyField label="Hashtags" value={details.hashtags.join(" ")} />
          <CopyField
            label="Tags (Studio → Show more → Tags)"
            value={details.tags.join(", ")}
            rows={3}
          />
          <CopyField
            label="Pinned comment"
            value={details.pinned_comment}
            rows={2}
          />
          <CopyField label="Thumbnail text" value={details.thumbnail_text} />
        </>
      )}
    </section>
  );
}

function StoryEditor({
  project,
  onRefresh,
  onError,
  approvalStep = false,
}: {
  project: ProjectDetail | null;
  onRefresh: () => void;
  onError: (value: string) => void;
  approvalStep?: boolean;
}) {
  const [editing, setEditing] = useState<Scene | null>(null);
  if (!project) return null;
  const save = async () => {
    if (!editing) return;
    try {
      await api.updateScene(editing.id, {
        narration: editing.narration,
        visual_prompt: editing.visual_prompt,
        environment: editing.environment,
        emotion: editing.emotion,
        camera_direction: editing.camera_direction,
      });
      setEditing(null);
      onRefresh();
    } catch (e) {
      onError((e as Error).message);
    }
  };
  return (
    <section className={`panel story-editor ${approvalStep ? "ex-gate" : ""}`}>
      <div className="section-title">
        <div>
          <strong>
            {approvalStep
              ? "Step 1 of 3: check the story"
              : "Story & scene editor"}
          </strong>
          <p>Open any scene to change its narration or picture prompt.</p>
        </div>
        <span className="badge">{project.scenes.length} beats</span>
      </div>
      <div className="scene-grid">
        {project.scenes.map((scene) => (
          <article
            className="scene-card"
            key={scene.id}
            onClick={() => setEditing({ ...scene })}
          >
            <div className="scene-thumb">
              {scene.image_path ? (
                <span>Scene image ready</span>
              ) : (
                <WandSparkles />
              )}
              <b>{String(scene.scene_number).padStart(2, "0")}</b>
            </div>
            <div>
              <span className="eyebrow">
                {scene.emotion} · {scene.duration?.toFixed(1) || "—"}s
              </span>
              <p lang="en">{scene.narration}</p>
              <small>{scene.environment}</small>
            </div>
          </article>
        ))}
      </div>
      {editing && (
        <div className="modal-backdrop">
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Edit scene ${editing.scene_number}`}
          >
            <div className="section-title">
              <div>
                <p className="overline">SCENE {editing.scene_number}</p>
                <h3>Edit scene</h3>
              </div>
              <button
                className="icon-button"
                aria-label="Close scene editor"
                onClick={() => setEditing(null)}
              >
                ×
              </button>
            </div>
            <label>
              Narration
              <textarea
                lang="en"
                value={editing.narration}
                onChange={(e) =>
                  setEditing({ ...editing, narration: e.target.value })
                }
              />
            </label>
            <label>
              Visual prompt
              <textarea
                value={editing.visual_prompt}
                onChange={(e) =>
                  setEditing({ ...editing, visual_prompt: e.target.value })
                }
              />
            </label>
            <div className="form-grid">
              <label>
                Environment
                <input
                  value={editing.environment}
                  onChange={(e) =>
                    setEditing({ ...editing, environment: e.target.value })
                  }
                />
              </label>
              <label>
                Emotion
                <input
                  value={editing.emotion}
                  onChange={(e) =>
                    setEditing({ ...editing, emotion: e.target.value })
                  }
                />
              </label>
            </div>
            <div className="actions">
              <button className="primary" onClick={save}>
                <Save /> Save changes
              </button>
              <button
                className="secondary"
                onClick={async () => {
                  try {
                    await api.regenerateScene(editing.id);
                    setEditing(null);
                    onRefresh();
                  } catch (e) {
                    onError((e as Error).message);
                  }
                }}
              >
                <RefreshCw /> Regenerate image
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function VideoLibrary({
  projects,
  onSelect,
  onDelete,
}: {
  projects: Project[];
  onSelect: (id: string, page?: Page) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="page">
      <Header eyebrow="YOUR WORK" title="Video library" />
      {projects.length === 0 ? (
        <Empty
          title="No projects yet"
          text="Generated stories will appear here."
        />
      ) : (
        <div className="library-grid">
          {projects.map((p) => (
            <article className="video-card" key={p.id}>
              <div className="video-cover">
                <span className={`badge ${p.status}`}>{p.status}</span>
                <Film />
              </div>
              <div>
                <h3>{p.title}</h3>
                <p>
                  {p.actual_duration?.toFixed(1) || p.target_duration}s ·{" "}
                  {p.resolution}
                </p>
                <div className="card-actions">
                  <button
                    onClick={() =>
                      onSelect(
                        p.id,
                        p.status === "completed" ||
                          p.status === "awaiting_images"
                          ? "progress"
                          : "editor",
                      )
                    }
                  >
                    <ChevronRight /> Open
                  </button>
                  {p.status === "completed" && (
                    <a href={`/api/projects/${p.id}/download`}>
                      <Download /> MP4
                    </a>
                  )}
                  <button
                    className="delete"
                    onClick={() =>
                      confirm(
                        "Remove this library record? Generated files will be retained for recovery.",
                      ) && onDelete(p.id)
                    }
                  >
                    <Trash2 />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function quotaCountdown(resetAt: string, now: number) {
  const seconds = Math.max(0, Math.floor((new Date(resetAt).getTime() - now) / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${hours}h ${minutes}m`;
}

function quotaPercent(used: number | null, limit: number | null) {
  if (used == null || limit == null || !Number.isFinite(used) || !Number.isFinite(limit) || limit <= 0) return null;
  return Math.min(100, Math.max(0, used / limit * 100));
}

function quotaPercentLabel(percent: number) {
  if (percent > 0 && percent < 0.1) return "<0.1%";
  if (percent > 99.9 && percent < 100) return ">99.9%";
  return `${percent.toLocaleString(undefined, { maximumFractionDigits: 1 })}%`;
}

function QuotaMeter({ percent, label }: { percent: number | null; label: string }) {
  if (percent == null) return null;
  return (
    <div className="quota-meter">
      <div className="quota-linear" role="progressbar" aria-label={label} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
        <span style={{ width: `${percent}%` }} />
      </div>
      <div className="quota-meter-scale" aria-hidden="true"><span>0%</span><span>100%</span></div>
    </div>
  );
}

function QuotaProviderPanel({ provider }: { provider: ApiQuota["profiles"][number]["providers"][number] }) {
  const percent = provider.configured && provider.remaining != null ? quotaPercent(provider.used, provider.limit) : null;
  const ProviderIcon = provider.key === "cloudflare" ? Cloud : provider.key === "gemini" ? Sparkles : Cpu;
  const category = provider.key === "cloudflare" ? "Image generation" : provider.key === "gemini" ? "Script, vision & voice" : "Fast text backup";
  const statusLabel = provider.status === "healthy" ? "Available" : provider.status === "exhausted" ? "Rate limited" : "Not connected";
  const hasMeasuredModels = !!provider.models?.some(row => quotaPercent(row.used, row.limit) != null);

  return (
    <section className={`quota-provider-card ${provider.key} ${provider.status}`}>
      <header className="quota-provider-head">
        <span className="quota-provider-icon"><ProviderIcon /></span>
        <div><small>{category}</small><h3>{provider.name}</h3></div>
        <span className={`quota-status ${provider.status}`}>
          {provider.status === "healthy" ? <Check /> : provider.status === "exhausted" ? <AlertTriangle /> : <XCircle />}
          {statusLabel}
        </span>
      </header>

      <div className="quota-provider-primary">
        {percent != null ? (
          <div><strong>{quotaPercentLabel(percent)}</strong><span>{provider.exact ? "Daily quota used" : "Estimated daily quota used"}</span></div>
        ) : provider.configured ? (
          <div><b>{provider.key === "gemini" ? "Quota by model" : "Balance unavailable"}</b><span>{(provider.observed_requests ?? provider.used).toLocaleString()} requests observed by this studio today</span></div>
        ) : <div><b>Connect an API key to track usage</b></div>}
      </div>

      <QuotaMeter percent={percent} label={`${provider.name} daily quota used`} />

      {percent != null && (
        <dl className="quota-provider-stats">
          <div><dt>Used</dt><dd>{provider.used.toLocaleString()}</dd></div>
          <div><dt>Daily limit</dt><dd>{provider.limit?.toLocaleString()}</dd></div>
          <div><dt>Remaining</dt><dd>{provider.remaining?.toLocaleString()}</dd></div>
        </dl>
      )}
      {percent != null && <p className="quota-units">Measured in {provider.unit}</p>}

      {provider.key === "cloudflare" && provider.configured && (
        <div className="quota-image-yield">
          <span><strong>~{Math.floor((provider.remaining ?? 0) / 170)}</strong> normal images</span>
          <i />
          <span><strong>~{Math.floor((provider.remaining ?? 0) / 1550)}</strong> big-model images</span>
        </div>
      )}

      {provider.configured && !!provider.models?.length && (
        <details className="quota-model-details" open={provider.key === "gemini" || hasMeasuredModels}>
          <summary><span>Model-level usage</span><b>{provider.models.length} models</b><ChevronRight /></summary>
          <div className="quota-model-list">
            {provider.models.map(row => {
              const modelPercent = quotaPercent(row.used, row.limit);
              const unit = row.limit_kind === "TPD" ? "tokens" : "requests";
              return (
              <div className={`quota-model-row ${row.status}`} key={row.model}>
                <div><strong title={row.model}>{row.model}</strong></div>
                <em>{row.status === "available" ? "Available" : row.status === "busy" ? "Provider busy" : row.status === "not_free" ? "Not on free tier" : "Rate limited"}</em>
                <div className="quota-model-usage">
                  {modelPercent == null ? <p>{row.ok.toLocaleString()} successful calls · Daily limit unavailable</p> : (
                    <>
                      <p><b>{quotaPercentLabel(modelPercent)} used</b> · {row.used?.toLocaleString()} / {row.limit?.toLocaleString()} {unit} per day</p>
                      <QuotaMeter percent={modelPercent} label={`${row.model} daily quota used`} />
                      <p>{row.remaining?.toLocaleString()} {unit} remaining · {row.usage_reported ? "Provider-reported" : "Estimated from studio usage"}</p>
                    </>
                  )}
                </div>
              </div>
              );
            })}
          </div>
        </details>
      )}

      <footer className="quota-provider-foot">
        {provider.configured && <span>{provider.note}{provider.reset_hint && ` Reset at last response in ${provider.reset_hint}.`}</span>}
        {provider.last_error && <p className="quota-error"><AlertTriangle /> {provider.last_error}</p>}
      </footer>
    </section>
  );
}

export function ApiQuotaPage({ onError }: { onError: (value: string) => void }) {
  const [quota, setQuota] = useState<ApiQuota | null>(null);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(Date.now());
  const [refreshedAt, setRefreshedAt] = useState<number | null>(null);
  const [refreshError, setRefreshError] = useState("");
  const quotaRequest = useRef(false);

  const refresh = useCallback(async (quiet = false) => {
    if (quotaRequest.current) return;
    quotaRequest.current = true;
    if (!quiet) setLoading(true);
    try {
      setQuota(await api.apiQuota());
      setRefreshedAt(Date.now());
      setRefreshError("");
    } catch (e) {
      const message = (e as Error).message;
      setRefreshError(message);
      if (!quiet) onError(message);
    } finally {
      quotaRequest.current = false;
      if (!quiet) setLoading(false);
    }
  }, [onError]);

  useEffect(() => {
    void refresh();
    const poll = window.setInterval(() => void refresh(true), 30000);
    const clockTimer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => {
      window.clearInterval(poll);
      window.clearInterval(clockTimer);
    };
  }, [refresh]);

  const profiles = quota?.profiles ?? [];
  const providerConnections = profiles.flatMap(profile => profile.providers);
  const configuredProviders = providerConnections.filter(provider => provider.configured);
  const healthyProviders = configuredProviders.filter(provider => provider.status === "healthy");
  const exhaustedProviders = configuredProviders.filter(provider => provider.status === "exhausted");
  const missingProviders = providerConnections.filter(provider => !provider.configured).length;
  const cloudflareUsed = quota ? quotaPercent(quota.total.used_neurons, quota.total.daily_neurons) : null;

  return (
    <div className="page quota-page quota-page-v2">
      <Header title="API quota">
        <button className="secondary" onClick={() => void refresh()} disabled={loading}>
          <RefreshCw className={loading ? "spin" : ""} /> Refresh usage
        </button>
      </Header>

      {!quota ? (
        <section className="quota-loading" role="status">
          {loading ? <><LoaderCircle className="spin" /><span>Reading account capacity…</span></> : <span>Quota data is unavailable. Use Refresh usage to try again.</span>}
        </section>
      ) : (
        <>
          <section className="quota-hero">
            <div className="quota-hero-main">
              <span className="quota-hero-icon"><Cloud /></span>
              <div>
                <span className="production-kicker">Live infrastructure capacity</span>
                <h2>All API accounts, one clear view</h2>
                <p>Daily quota usage for Cloudflare, Gemini and Groq, grouped by account.</p>
              </div>
            </div>
            <div className="quota-hero-side">
              <div className="quota-live-state"><i /><span><strong>{healthyProviders.length} APIs ready</strong><small>{exhaustedProviders.length ? `${exhaustedProviders.length} need attention` : "All configured services are operational"}</small></span></div>
              <div className="quota-reset">
                <Clock3 />
                <div><small>Cloudflare resets in</small><strong>{quotaCountdown(quota.reset_at, now)}</strong><span>{new Date(quota.reset_at).toLocaleString([], { weekday: "short", hour: "2-digit", minute: "2-digit" })}</span></div>
              </div>
            </div>
          </section>

          <section className="quota-summary-grid">
            <article className="quota-summary-featured"><span className="quota-summary-icon"><Images /></span><div><small>Estimated images available today</small><strong>{cloudflareUsed == null ? "—" : `~${Math.floor(quota.total.remaining_neurons / 170).toLocaleString()}`}</strong>{cloudflareUsed != null && <p>or ~{Math.floor(quota.total.remaining_neurons / 1550)} big-model renders</p>}</div>{cloudflareUsed != null && <em>{quotaPercentLabel(cloudflareUsed)} Cloudflare used</em>}</article>
            <article><span className="quota-summary-icon"><KeyRound /></span><div><small>Account identities</small><strong>{profiles.length}</strong><p>{profiles.length * 3} possible API connections</p></div></article>
            <article><span className="quota-summary-icon"><Activity /></span><div><small>Operational now</small><strong>{healthyProviders.length}<i> / {configuredProviders.length}</i></strong><p>configured APIs are ready</p></div></article>
            <article className={exhaustedProviders.length ? "quota-summary-warning" : ""}><span className="quota-summary-icon"><AlertTriangle /></span><div><small>Needs attention</small><strong>{exhaustedProviders.length + missingProviders}</strong><p>{exhaustedProviders.length} exhausted · {missingProviders} not connected</p></div></article>
          </section>

          <div className="quota-section-heading">
            <div><span>Account breakdown</span><h2>Usage by identity</h2></div>
            <span role="status">{refreshError ? "Refresh interrupted. Showing last available readings." : refreshedAt ? `Synced ${new Date(refreshedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Syncing…"}</span>
          </div>

          <section className="quota-profile-list">
            {profiles.map(profile => {
              const ready = profile.providers.filter(provider => provider.status === "healthy").length;
              const configured = profile.providers.filter(provider => provider.configured).length;
              return (
                <article className={`quota-profile-card ${profile.status}`} key={profile.number}>
                  <header className="quota-profile-head">
                    <span className="quota-profile-avatar">{profile.name.charAt(0).toUpperCase()}</span>
                    <div className="quota-profile-title"><small>Identity {String(profile.number).padStart(2, "0")}</small><h2>{profile.name}</h2><p>{configured} connected · {ready} currently available</p></div>
                    <div className="quota-profile-health" aria-label={`${ready} of 3 providers available`}>
                      <span className={profile.providers[0]?.status} title="Cloudflare" />
                      <span className={profile.providers[1]?.status} title="Gemini" />
                      <span className={profile.providers[2]?.status} title="Groq" />
                    </div>
                    <span className={`quota-status ${ready ? "healthy" : "exhausted"}`}>{ready ? <Check /> : <AlertTriangle />}{ready}/3 ready</span>
                  </header>
                  <div className="quota-provider-grid">
                    {profile.providers.map(provider => <QuotaProviderPanel provider={provider} key={provider.key} />)}
                  </div>
                </article>
              );
            })}
          </section>

          <section className="quota-info">
            <Gauge />
            <div><strong>How these readings work</strong><p>Cloudflare usage is estimated from image generation. Groq shows the balance from its latest response. Gemini usage is shown per model where a daily limit is available. Models with unknown limits show observed calls.</p></div>
            <span>Auto-refresh · 30 sec</span>
          </section>
        </>
      )}
    </div>
  );
}

function LegacyApiQuotaPage({ onError }: { onError: (value: string) => void }) {
  const [quota, setQuota] = useState<ApiQuota | null>(null);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(Date.now());

  const refresh = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      setQuota(await api.apiQuota());
    } catch (e) {
      onError((e as Error).message);
    } finally {
      if (!quiet) setLoading(false);
    }
  }, [onError]);

  useEffect(() => {
    void refresh();
    const poll = window.setInterval(() => void refresh(true), 30000);
    const clockTimer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => {
      window.clearInterval(poll);
      window.clearInterval(clockTimer);
    };
  }, [refresh]);

  const profiles = quota?.profiles ?? [];
  const providerConnections = profiles.flatMap(profile => profile.providers);
  const configuredProviders = providerConnections.filter(provider => provider.configured);
  const healthyProviders = configuredProviders.filter(provider => provider.status === "healthy");
  const exhaustedProviders = configuredProviders.filter(provider => provider.status === "exhausted");

  return (
    <div className="page quota-page">
      <Header title="API quota control center">
        <button className="secondary" onClick={() => void refresh()} disabled={loading}>
          <RefreshCw className={loading ? "spin" : ""} /> Refresh data
        </button>
      </Header>

      {!quota ? (
        <section className="quota-loading"><LoaderCircle className="spin" /><span>Loading account usage…</span></section>
      ) : (
        <>
          <section className="quota-hero">
            <div className="quota-hero-main">
              <span className="quota-hero-icon"><Cloud /></span>
              <div>
                <span className="production-kicker">Identity-wise API usage</span>
                <h2>{profiles.length} identities · {healthyProviders.length} provider connections available</h2>
                <p>Cloudflare, Gemini and Groq are grouped under the Google identity that owns their keys.</p>
              </div>
            </div>
            <div className="quota-reset">
              <Clock3 />
              <div><small>Next daily reset</small><strong>{quotaCountdown(quota.reset_at, now)}</strong><span>{new Date(quota.reset_at).toLocaleString()}</span></div>
            </div>
          </section>

          <section className="quota-summary-grid">
            <article className="quota-remaining"><span>Pictures left today</span><strong>~{Math.floor(quota.total.remaining_neurons / 170).toLocaleString()}</strong><small>normal pictures (4b) on all Cloudflare accounts · or ~{Math.floor(quota.total.remaining_neurons / 1550)} big-model character sheets (9b)</small></article>
            <article><span>Account identities</span><strong>{profiles.length}</strong><small>each identity has three provider keys</small></article>
            <article><span>Connected APIs</span><strong>{configuredProviders.length}</strong><small>of {profiles.length * 3} possible provider connections</small></article>
            <article className="quota-remaining"><span>Available now</span><strong>{healthyProviders.length}</strong><small>healthy Cloudflare, Gemini and Groq keys</small></article>
            <article><span>Needs attention</span><strong>{exhaustedProviders.length}</strong><small>daily quota exhausted or rate-limited</small></article>
          </section>

          <section className="quota-profile-list">
            {profiles.map(profile => {
              const ready = profile.providers.filter(provider => provider.status === "healthy").length;
              return (
                <article className={`quota-profile-card ${profile.status}`} key={profile.number}>
                  <header className="quota-profile-head">
                    <span className="quota-profile-avatar">{profile.name.charAt(0).toUpperCase()}</span>
                    <div><small>Identity {String(profile.number).padStart(2, "0")}</small><h2>{profile.name}</h2><p>Cloudflare · Gemini · Groq</p></div>
                    <span className={`quota-status ${ready ? "healthy" : "exhausted"}`}>
                      {ready ? <Check /> : <AlertTriangle />}{ready} of 3 available
                    </span>
                  </header>
                  <div className="quota-provider-grid">
                    {profile.providers.map(provider => {
                      const used = provider.used_percent == null ? provider.status === "exhausted" ? 100 : 0 : Math.min(100, Math.max(0, provider.used_percent));
                      const ProviderIcon = provider.key === "cloudflare" ? Cloud : provider.key === "gemini" ? Sparkles : Cpu;
                      const usageLabel = provider.key === "cloudflare" ? "neurons used" : provider.exact ? "daily requests used" : "calls observed";
                      return (
                        <section className={`quota-provider-card ${provider.key} ${provider.status}`} key={provider.key}>
                          <div className="quota-provider-head">
                            <span><ProviderIcon /></span><div><small>{provider.key === "cloudflare" ? "IMAGE GENERATION" : provider.key === "gemini" ? "SCRIPT & VOICE" : "TRANSCRIPT & BACKUP"}</small><h3>{provider.name}</h3></div>
                            <span className={`quota-status ${provider.status}`}>{provider.status === "healthy" ? <Check /> : provider.status === "exhausted" ? <AlertTriangle /> : <XCircle />}{provider.status === "healthy" ? "Available" : provider.status === "exhausted" ? "Finished" : "Missing"}</span>
                          </div>
                          <div className="quota-provider-numbers">
                            <div><span>Used</span><strong>{provider.used.toLocaleString()}</strong><small>{usageLabel}</small></div>
                            <div><span>Remaining</span><strong>{provider.remaining == null ? "—" : provider.remaining.toLocaleString()}</strong><small>{provider.remaining == null ? "provider does not report it" : provider.unit}</small></div>
                          </div>
                          <div className={`quota-linear ${provider.used_percent == null ? "unknown" : ""}`} role="progressbar" aria-label={`${provider.name} quota used`} aria-valuenow={used} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${used}%` }} /></div>
                          <div className="quota-provider-meta"><span>{provider.used_percent == null ? "Usage % unavailable" : `${Math.round(used)}% used`}</span><span>{provider.last_used ? `Updated ${new Date(provider.last_used).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "No calls observed today"}</span></div>
                          {provider.key === "cloudflare" && provider.configured && (
                            <p className="quota-plain">≈ {Math.floor((provider.remaining ?? 0) / 170)} normal pictures or {Math.floor((provider.remaining ?? 0) / 1550)} big-model pictures left today</p>
                          )}
                          {!!provider.models?.length && (
                            <table className="quota-models">
                              <thead><tr><th>Model</th><th>Used today</th><th>Daily limit</th><th>Left</th><th>Status</th></tr></thead>
                              <tbody>
                                {provider.models.map(row => (
                                  <tr key={row.model} className={row.status}>
                                    <td title={row.model}>{row.model}</td>
                                    <td>{row.ok.toLocaleString()} calls{row.tokens ? ` · ${row.tokens.toLocaleString()} tokens` : ""}</td>
                                    <td>{row.limit == null ? "not told yet" : `${row.limit.toLocaleString()} ${row.limit_kind === "TPD" ? "tokens" : "requests"}/day`}</td>
                                    <td>{row.remaining == null ? "—" : row.remaining.toLocaleString()}</td>
                                    <td>{row.status === "available" ? "✓ Working" : row.status === "busy" ? "Busy (Google side)" : row.status === "not_free" ? "Not in free plan" : `Limit reached · works again ${row.free_again_at ? new Date(row.free_again_at).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "later"}`}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )}
                          <p>{provider.note}</p>
                          {provider.last_error && <p className="quota-error"><AlertTriangle /> {provider.last_error}</p>}
                        </section>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </section>

          <section className="quota-info">
            <Gauge />
            <div><strong>How provider readings work</strong><p>Cloudflare is estimated from neuron pricing, Groq becomes exact from its rate-limit headers, and Gemini shows observed calls because its API does not return a live remaining balance. Keys and tokens never reach this page.</p></div>
            <span>Auto refresh · 30 sec</span>
          </section>
        </>
      )}
    </div>
  );
}

export function SettingsPage({
  theme,
  onThemeChange,
  onError,
}: {
  theme: Theme;
  onThemeChange: (t: Theme) => void;
  onError: (value: string) => void;
}) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [diagnostics, setDiagnostics] = useState<Record<string, any> | null>(
    null,
  );
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    api
      .settings()
      .then(setSettings)
      .catch((e) => onError(e.message));
  }, [onError]);
  if (!settings)
    return (
      <div className="page">
        <LoaderCircle className="spin" />
      </div>
    );
  const update = (key: keyof Settings, value: string) =>
    setSettings({ ...settings, [key]: value } as Settings);
  const runDiagnostics = async () => {
    try {
      setDiagnostics(await api.diagnostics());
    } catch (e) {
      onError((e as Error).message);
    }
  };
  return (
    <div className="page narrow">
      <Header eyebrow="SYSTEM" title="Settings & diagnostics">
        <button className="secondary" onClick={runDiagnostics}>
          <Gauge /> Run diagnostics
        </button>
      </Header>
      <section className="panel settings-form">
        <div className="form-heading">
          <span>
            {theme === "dark" ? <Moon size={20} /> : <Sun size={20} />}
          </span>
          <div>
            <h3>Interface Theme</h3>
          </div>
        </div>
        <div className="theme-options-grid">
          <button
            type="button"
            className={`theme-option-card ${theme === "light" ? "active" : ""}`}
            onClick={() => onThemeChange("light")}
          >
            <div className="theme-preview light-preview">
              <div className="preview-bar" />
              <div className="preview-body">
                <div className="preview-line" />
                <div className="preview-line short" />
              </div>
            </div>
            <div className="theme-option-info">
              <Sun size={16} />
              <strong>Light mode (Day)</strong>
              <small>Bright & crisp interface for daylight</small>
            </div>
          </button>
          <button
            type="button"
            className={`theme-option-card ${theme === "dark" ? "active" : ""}`}
            onClick={() => onThemeChange("dark")}
          >
            <div className="theme-preview dark-preview">
              <div className="preview-bar" />
              <div className="preview-body">
                <div className="preview-line" />
                <div className="preview-line short" />
              </div>
            </div>
            <div className="theme-option-info">
              <Moon size={16} />
              <strong>Dark mode (Night)</strong>
              <small>Gentle dark palette for night work</small>
            </div>
          </button>
        </div>
      </section>
      <section className="panel settings-form" style={{ marginTop: "20px" }}>
        <div className="form-heading">
          <span>
            <Cpu />
          </span>
          <div>
            <h3>Models & tools</h3>
          </div>
        </div>
        <div className="form-grid">
          <label>
            Story model (Gemini)
            <input
              value={settings.gemini_text_model}
              onChange={(e) => update("gemini_text_model", e.target.value)}
            />
          </label>
          <label>
            Voice model (Gemini)
            <input
              value={settings.gemini_tts_model}
              onChange={(e) => update("gemini_tts_model", e.target.value)}
            />
          </label>
        </div>
        <div className="form-grid">
          <label>
            Voice engine
            <select
              value={settings.voice_engine}
              onChange={(e) => update("voice_engine", e.target.value)}
            >
              <option value="gemini">Gemini · expressive, multi-voice</option>
              <option value="edge">Edge · fast fallback, flatter</option>
            </select>
          </label>
        </div>
        <label className="check-row">
          <input
            type="checkbox"
            checked={settings.sound_design}
            onChange={(e) =>
              setSettings({ ...settings, sound_design: e.target.checked })
            }
          />{" "}
          Add background drone, swooshes and impact hits
        </label>
        <div className="form-grid">
          <label>
            FFmpeg executable
            <input
              value={settings.ffmpeg_executable}
              onChange={(e) => update("ffmpeg_executable", e.target.value)}
            />
          </label>
          <label>
            FFprobe executable
            <input
              value={settings.ffprobe_executable}
              onChange={(e) => update("ffprobe_executable", e.target.value)}
            />
          </label>
        </div>
        <label>
          Fonts folder
          <input
            value={settings.fonts_dir}
            onChange={(e) => update("fonts_dir", e.target.value)}
          />
        </label>
        <button
          className="primary"
          onClick={async () => {
            try {
              await api.saveSettings(settings);
              setSaved(true);
              setTimeout(() => setSaved(false), 2000);
            } catch (e) {
              onError((e as Error).message);
            }
          }}
        >
          <Save /> {saved ? "Saved" : "Save settings"}
        </button>
      </section>
      {diagnostics && (
        <section className="panel diagnostics">
          <div className="section-title">
            <div>
              <h3>Dependency diagnostics</h3>
              <p>
                {diagnostics.platform?.system} ·{" "}
                {diagnostics.platform?.disk_free_gb} GB free disk
              </p>
            </div>
          </div>
          {[
            ...Object.entries(diagnostics.tools || {}),
            ...Object.entries(diagnostics.services || {}),
            ...Object.entries(diagnostics.files || {}),
          ].map(([name, value]: [string, any]) => (
            <div className="diagnostic-row" key={name}>
              <span className={value.available ? "check" : "fail"}>
                {value.available ? <Check /> : <XCircle />}
              </span>
              <strong>{name.replaceAll("_", " ")}</strong>
              <small>{value.detail || value.path || value.endpoint}</small>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

function MomentsEditor({
  project,
  busy,
  onSave,
  onApprove,
  onError,
}: {
  project: ClipProject;
  busy: boolean;
  onSave: (moments: ClipMoment[]) => Promise<void>;
  onApprove: (moments: ClipMoment[]) => Promise<void>;
  onError: (value: string) => void;
}) {
  const [moments, setMoments] = useState<ClipMoment[]>(project.moments ?? []);
  const [preview, setPreview] = useState<{ id: number; url: string } | null>(
    null,
  );
  useEffect(() => {
    setMoments(project.moments ?? []);
  }, [project.moments]);
  const change = (index: number, patch: Partial<ClipMoment>) =>
    setMoments((current) =>
      current.map((item, at) => (at === index ? { ...item, ...patch } : item)),
    );
  const kept = moments.filter((item) => item.keep).length;
  const add = () =>
    setMoments((current) => [
      ...current,
      {
        id: 0,
        start: 0,
        end: 30,
        title: "My Short",
        hook: "",
        score: 5,
        why: "chosen by you",
        keep: true,
        text: "",
      },
    ]);
  return (
    <div className="ex-gate">
      <strong>Step 1 of 2: check the moments</strong>
      <p>
        These are the best parts the model found. Change the start and end (in
        seconds), the title, take out the ones you do not want, or add a part of
        your own. Press Preview to watch a part before it is cut.
      </p>
      <div className="moment-list">
        {moments.map((item, index) => (
          <article
            key={`${item.id}-${index}`}
            className={`moment-row ${item.keep ? "" : "off"}`}
          >
            <div className="moment-head">
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={item.keep}
                  onChange={(e) => change(index, { keep: e.target.checked })}
                />{" "}
                Make this Short
              </label>
              <small>
                {item.id ? `score ${item.score}/10 · ${item.why}` : "new"} ·{" "}
                {Math.round(item.end - item.start)} seconds
              </small>
            </div>
            <input
              value={item.title}
              placeholder="Title"
              onChange={(e) => change(index, { title: e.target.value })}
            />
            <label>
              On-screen label{" "}
              <small>
                {(item.label ?? "").length}/60 · what the video is about, shown
                on top of the Short the whole time
              </small>
              <input
                value={item.label ?? ""}
                maxLength={60}
                placeholder="For example: Paneer Butter Masala: the gravy"
                onChange={(e) => change(index, { label: e.target.value })}
              />
            </label>
            <div className="moment-times">
              <label>
                Start (seconds)
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  value={item.start}
                  onChange={(e) =>
                    change(index, { start: Number(e.target.value) })
                  }
                />
                <small>{clock(item.start)}</small>
              </label>
              <label>
                End (seconds)
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  value={item.end}
                  onChange={(e) =>
                    change(index, { end: Number(e.target.value) })
                  }
                />
                <small>{clock(item.end)}</small>
              </label>
              <button
                className="secondary"
                type="button"
                onClick={() =>
                  setPreview({
                    id: index,
                    url: `${api.clipPreviewUrl(project.id, item.start, item.end)}&t=${Date.now()}`,
                  })
                }
              >
                <CirclePlay size={14} /> Preview
              </button>
            </div>
            {item.text && <small className="moment-text">{item.text}</small>}
            {preview?.id === index && (
              <video
                className="moment-preview"
                controls
                autoPlay
                src={preview.url}
                onError={() =>
                  onError(
                    "The preview could not be made. Save the times and try again.",
                  )
                }
              />
            )}
          </article>
        ))}
      </div>
      <div className="actions">
        <button className="secondary" type="button" onClick={add}>
          <Plus size={14} /> Add a part of my own
        </button>
        <button
          className="secondary"
          disabled={busy}
          onClick={() => void onSave(moments)}
        >
          <Save size={14} /> Save changes
        </button>
        <button
          className="primary"
          disabled={busy || kept === 0}
          onClick={() => void onApprove(moments)}
        >
          <Check size={16} /> Approve and cut {kept} Short
          {kept === 1 ? "" : "s"}
        </button>
      </div>
    </div>
  );
}

/* Thumbnail image generation intentionally removed. The app now supplies external-AI prompts only.
function ThumbStrip({
  projectId,
  clip,
  idle,
}: {
  projectId: string;
  clip: ClipItem;
  idle: boolean;
}) {
  const [thumbs, setThumbs] = useState<ClipThumbs | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const make = useCallback(
    async (again: boolean, words?: string) => {
      setBusy(true);
      setError("");
      try {
        setThumbs(
          await api.clipMakeThumbs(projectId, clip.id, {
            text: words?.trim() || undefined,
            again,
          }),
        );
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setBusy(false);
      }
    },
    [projectId, clip.id],
  );
  useEffect(() => {
    // shows the thumbnails made with the Short; a project from before that feature gets them made once, here
    let cancelled = false;
    api
      .clipThumbs(projectId, clip.id)
      .then(async (data) => {
        if (cancelled) return;
        setText(data.made?.text ?? data.text);
        setThumbs(data.made);
        setLoaded(true);
        if (!data.made && idle) await make(false);
      })
      .catch((e) => {
        if (!cancelled) setError((e as Error).message);
      });
    return () => {
      cancelled = true;
    };
  }, [projectId, clip.id, clip.start, clip.end, idle, make]);
  const pick = async (number: number) => {
    try {
      setThumbs(
        await api.clipMakeThumbs(projectId, clip.id, { choice: number }),
      );
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <div className="short-thumbs-box">
      <strong>
        Thumbnail <small>9:16 · choose one</small>
      </strong>
      <div className="short-thumbs">
        {thumbs ? (
          Array.from({ length: thumbs.count }, (_, index) => index + 1).map(
            (number) => (
              <button
                key={number}
                type="button"
                className={`short-thumb secondary ${thumbs.choice === number ? "active" : ""}`}
                onClick={() => void pick(number)}
              >
                <img
                  src={api.clipThumbUrl(
                    projectId,
                    clip.id,
                    number,
                    thumbs.version,
                  )}
                  alt={`Thumbnail ${number}`}
                />
                <small>
                  {thumbs.choice === number ? "Selected" : "Use this one"}
                </small>
              </button>
            ),
          )
        ) : (
          <small>
            {busy || !loaded ? "Making the thumbnails…" : "No thumbnails yet."}
          </small>
        )}
        {busy && <LoaderCircle className="spin" size={18} />}
      </div>
      <label>
        Words on the thumbnail
        <input
          value={text}
          maxLength={60}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      <div className="actions">
        <button
          className="secondary"
          type="button"
          disabled={busy || !idle}
          onClick={() => void make(false, text)}
        >
          <RefreshCw size={14} />{" "}
          {thumbs ? "Make again with these words" : "Make 3 thumbnails"}
        </button>
        {thumbs && (
          <button
            className="secondary"
            type="button"
            disabled={busy || !idle}
            onClick={() => void make(true, text)}
          >
            Other pictures
          </button>
        )}
        {thumbs && (
          <a
            className="secondary"
            href={api.clipThumbUrl(
              projectId,
              clip.id,
              thumbs.choice,
              thumbs.version,
            )}
            download={`thumbnail-${clip.id}.jpg`}
          >
            <Download size={14} /> Download selected
          </a>
        )}
      </div>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
*/

function ShortUpload({
  projectId,
  clip,
  uploaded,
}: {
  projectId: string;
  clip: ClipItem;
  uploaded?: YouTubeUpload;
}) {
  const [openForm, setOpenForm] = useState(false);
  const [form, setForm] = useState<{
    title: string;
    description: string;
    tags: string;
  } | null>(null);
  const [connected, setConnected] = useState<boolean | null>(null);
  const [privacy, setPrivacy] = useState("private");
  const [when, setWhen] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<YouTubeUpload | null>(uploaded ?? null);
  const [youtube, setYoutube] = useState<YouTubeStatus | null>(null);
  const uploadProgress = useUploadProgress(`clip:${projectId}/${clip.id}`, busy);
  useEffect(() => {
    setDone(uploaded ?? null);
  }, [uploaded]);
  const show = async () => {
    setOpenForm(true);
    setError("");
    try {
      const [defaults, status] = await Promise.all([
        api.clipPublishDefaults(projectId, clip.id),
        api.youtubeStatus(),
      ]);
      setForm({
        title: defaults.title,
        description: defaults.description,
        tags: defaults.tags.join(", "),
      });
      setYoutube(status);
      setConnected(status.connected);
      setPrivacy(status.privacy);
      if (defaults.uploaded) setDone(defaults.uploaded);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const publish = async () => {
    if (!form) return;
    setBusy(true);
    setError("");
    try {
      setDone(
        await api.clipYoutubeUpload(projectId, clip.id, {
          title: form.title,
          description: form.description,
          tags: form.tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
          privacy,
          publish_at: when ? new Date(when).toISOString() : null,
        }),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  if (done)
    return (
      <p>
        <Check size={14} /> Uploaded ({done.privacy}):{" "}
        <a href={done.url} target="_blank" rel="noreferrer">
          {done.url}
        </a>
        {done.note ? ` - ${done.note}` : ""}
      </p>
    );
  if (!openForm)
    return (
      <div className="actions">
        <button className="secondary" onClick={() => void show()}>
          <Upload size={14} /> Upload to YouTube
        </button>
      </div>
    );
  return (
    <div className="short-upload">
      <strong>Upload to YouTube</strong>
      {!form ? (
        error ? null : (
          <LoaderCircle className="spin" size={16} />
        )
      ) : (
        <>
          <label>
            Title <small>{form.title.length}/100</small>
            <input
              value={form.title}
              maxLength={100}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </label>
          <label>
            Description
            <textarea
              rows={5}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </label>
          <label>
            Tags <small>separated by commas</small>
            <input
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
            />
          </label>
          <UploadTarget status={youtube} />
          {busy && <UploadBar progress={uploadProgress} />}
          {connected === false && (
            <p className="field-error">
              YouTube is not connected yet. Follow "Connect YouTube" in the
              README, then restart the backend.
            </p>
          )}
          <div className="actions">
            <select
              value={privacy}
              onChange={(e) => setPrivacy(e.target.value)}
              disabled={busy || !!when}
            >
              <option value="private">Private (check it first)</option>
              <option value="unlisted">Unlisted</option>
              <option value="public">Public now</option>
            </select>
            <label className="inline">
              Or publish on{" "}
              <input
                type="datetime-local"
                value={when}
                onChange={(e) => setWhen(e.target.value)}
              />
            </label>
            <button
              className="primary"
              disabled={busy || !connected || !form.title.trim() || youtube?.login_ok === false}
              onClick={() => {
                if (
                  privacy !== "public" ||
                  when ||
                  window.confirm(
                    "This will make the Short public on your channel. Continue?",
                  )
                )
                  void publish();
              }}
            >
              {busy ? (
                <LoaderCircle className="spin" size={14} />
              ) : (
                <Upload size={14} />
              )}{" "}
              {busy
                ? "Uploading, please wait…"
                : when
                  ? "Schedule on YouTube"
                  : "Publish to my YouTube channel"}
            </button>
          </div>
        </>
      )}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}

function ClipCards({
  project,
  editable,
  busy,
  onRedo,
}: {
  project: ClipProject;
  editable: boolean;
  busy: boolean;
  onRedo: (id: number, start: number, end: number) => Promise<void>;
}) {
  const [times, setTimes] = useState<
    Record<number, { start: number; end: number }>
  >({});
  return (
    <div className="clip-grid">
      {project.clips.map((clip) => {
        const own = times[clip.id] ?? { start: clip.start, end: clip.end };
        return (
          <article className="clip-card" key={clip.file}>
            <video
              controls
              preload="metadata"
              src={`${api.clipFile(project.id, clip.file)}?v=${clip.start}-${clip.end}`}
            />
            <div>
              <strong>{clip.title}</strong>
              <small>
                {clip.duration}s · from {clock(clip.start)} to {clock(clip.end)}
                {clip.score ? ` · score ${clip.score}/10` : ""}
                {clip.why ? ` · ${clip.why}` : ""}
              </small>
              <CopyField label="Title" value={clip.title} />
              <CopyField
                label="Description"
                value={clip.description}
                rows={5}
              />
              {editable && (
                <div className="moment-times">
                  <label>
                    Start
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      value={own.start}
                      onChange={(e) =>
                        setTimes({
                          ...times,
                          [clip.id]: { ...own, start: Number(e.target.value) },
                        })
                      }
                    />
                  </label>
                  <label>
                    End
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      value={own.end}
                      onChange={(e) =>
                        setTimes({
                          ...times,
                          [clip.id]: { ...own, end: Number(e.target.value) },
                        })
                      }
                    />
                  </label>
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={() => void onRedo(clip.id, own.start, own.end)}
                  >
                    <RefreshCw size={13} /> Cut again
                  </button>
                </div>
              )}
              <div className="actions">
                <a
                  className="primary"
                  href={api.clipFile(project.id, clip.file)}
                  download
                >
                  <Download size={14} /> Download
                </a>
              </div>
              {editable && (
                <ShortUpload
                  projectId={project.id}
                  clip={clip}
                  uploaded={project.uploads?.[String(clip.id)]}
                />
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

export function ClipsPage({
  onError,
  initialId,
  onSelect,
}: {
  onError: (value: string) => void;
  initialId: string | null;
  onSelect: (id: string) => void;
}) {
  const [opts, setOpts] = useState<ClipOptions | null>(null);
  const [source, setSource] = useState<
    "studio" | "upload" | "youtube" | "path"
  >("studio");
  const [form, setForm] = useState({
    title: "",
    source_path: "",
    source_url: "",
    count: 0,
    language: "",
    auto_approve: false,
    framing: "",
  });
  const [studio, setStudio] = useState<StudioVideo[]>([]);
  const [picked, setPicked] = useState<StudioVideo | null>(null);
  const [uploaded, setUploaded] = useState<{
    path: string;
    name: string;
    megabytes: number;
  } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{
    loaded: number;
    total: number;
    percent: number;
  } | null>(null);
  const [projects, setProjects] = useState<ClipSummary[]>([]);
  const [open, setOpen] = useState<ClipProject | null>(null);
  const [starting, setStarting] = useState(false);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(async () => {
    try {
      setProjects(await api.clipProjects());
    } catch (e) {
      onError((e as Error).message);
    }
  }, [onError]);
  useEffect(() => {
    if (initialId)
      api
        .clipProject(initialId)
        .then(setOpen)
        .catch((e) => onError((e as Error).message));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    api
      .clipOptions()
      .then((next) => {
        setOpts(next);
        setForm((current) => ({ ...current, count: next.count }));
      })
      .catch((e) => onError((e as Error).message));
    void refresh();
    api
      .clipStudioVideos()
      .then(setStudio)
      .catch(() => undefined);
  }, [refresh, onError]);
  const status = open?.status;
  const openId = open?.id;
  useEffect(() => {
    // working: every 3 seconds; waiting for a limit: every 30 seconds; waiting for the user: not at all
    if (!openId || !status || !["queued", "running", "paused"].includes(status))
      return;
    const timer = window.setInterval(
      async () => {
        try {
          const next = await api.clipProject(openId);
          setOpen(next);
          if (!["queued", "running", "paused"].includes(next.status))
            void refresh();
        } catch (e) {
          onError((e as Error).message);
        }
      },
      status === "paused" ? 30000 : 3000,
    );
    return () => window.clearInterval(timer);
  }, [openId, status, refresh, onError]);
  const update = (key: string, value: string | number | boolean) =>
    setForm((current) => ({ ...current, [key]: value }));
  const ready =
    source === "studio"
      ? !!picked
      : source === "upload"
        ? !!uploaded
        : source === "youtube"
          ? /youtu/.test(form.source_url)
          : !!form.source_path.trim();
  const start = async () => {
    setStarting(true);
    setFormError("");
    const body = {
      title: form.title,
      count: form.count || opts?.count || 5,
      language: form.language,
      auto_approve: form.auto_approve,
      framing: form.framing,
      ...(source === "studio"
        ? {
            source_type: "studio",
            studio_kind: picked?.kind,
            studio_id: picked?.id,
          }
        : source === "youtube"
          ? { source_type: "youtube", source_url: form.source_url.trim() }
          : {
              source_type: "path",
              source_path:
                source === "upload" ? uploaded?.path : form.source_path,
            }),
    };
    try {
      const project = await api.clipCreate(body);
      setOpen(project);
      onSelect(project.id);
      void refresh();
    } catch (e) {
      setFormError((e as Error).message);
    } finally {
      setStarting(false);
    }
  };
  const pick = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setUploaded(null);
    setUploadProgress({ loaded: 0, total: file.size, percent: 0 });
    setFormError("");
    try {
      setUploaded(await api.clipUpload(file, setUploadProgress));
    } catch (e) {
      setFormError((e as Error).message);
    } finally {
      setUploading(false);
    }
  };
  const removeClip = async (id: string) => {
    if (
      !confirm(
        "Delete this clip project with all its Shorts? A Short already uploaded to YouTube stays on YouTube.",
      )
    )
      return;
    try {
      await api.clipDelete(id);
      if (open?.id === id) {
        setOpen(null);
        onSelect("");
      }
      void refresh();
    } catch (e) {
      onError((e as Error).message);
    }
  };
  const cancelClipItem = async (id: string) => {
    try {
      const next = await api.clipCancel(id);
      if (open?.id === id) setOpen(next);
      void refresh();
    } catch (e) {
      onError((e as Error).message);
    }
  };
  const act = async (call: () => Promise<ClipProject>) => {
    setBusy(true);
    try {
      setOpen(await call());
      void refresh();
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const saveMoments = async (moments: ClipMoment[]) => {
    if (open) {
      try {
        setOpen(await api.clipMoments(open.id, moments));
      } catch (e) {
        onError((e as Error).message);
        throw e;
      }
    }
  };
  const tabs: [typeof source, string][] = [
    ["studio", "From this studio"],
    ["upload", "From my computer"],
    ["youtube", "From a YouTube link"],
    ["path", "File path"],
  ];
  return (
    <div className="page studio-page clips-page">
      <Header eyebrow="LONG VIDEO → SHORTS" title={open ? open.title : "Clip Shorts"} />
      <ClipStepper project={open} />
      <section className="panel form-card">
        <div className="form-heading">
          <span>
            <Film />
          </span>
          <div>
            <h3>Cut Shorts</h3>
          </div>
        </div>
        <div className="source-tabs">
          {tabs.map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={source === key ? "active" : ""}
              onClick={() => setSource(key)}
            >
              {label}
            </button>
          ))}
        </div>
        {source === "studio" && (
          <p>
            <small>
              For a video of this studio there is a better way: open the video
              under Long videos and use "Shorts of this video (9:16)". It makes
              new tall 9:16 pictures from the story (a suspense trailer or a
              part of it) instead of cutting the wide picture.
            </small>
          </p>
        )}
        {source === "studio" && (
          <div className="studio-list">
            {studio.length === 0 ? (
              <p>No finished video in this studio yet.</p>
            ) : (
              studio.map((video) => (
                <button
                  type="button"
                  key={`${video.kind}-${video.id}`}
                  className={`idea-card ${picked?.id === video.id && picked.kind === video.kind ? "active" : ""}`}
                  onClick={() => setPicked(video)}
                >
                  <strong>{video.title}</strong>
                  <small>
                    {video.kind === "long" ? "Long video" : "Short video"} ·{" "}
                    {video.id} · {video.megabytes} MB
                  </small>
                </button>
              ))
            )}
          </div>
        )}
        {source === "upload" && (
          <div className="upload-box">
            <label className="secondary upload-button">
              {uploading ? (
                <LoaderCircle className="spin" size={14} />
              ) : (
                <Upload size={14} />
              )}{" "}
              {uploading
                ? `Uploading… ${uploadProgress?.percent ?? 0}%`
                : "Choose a video file"}
              <input
                type="file"
                accept="video/*"
                hidden
                disabled={uploading}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  void pick(file);
                }}
              />
            </label>
            {uploading && uploadProgress && (
              <div className="file-upload-progress">
                <div
                  className="file-upload-progress-track"
                  role="progressbar"
                  aria-label="Video upload progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={uploadProgress.percent}
                >
                  <span style={{ width: `${uploadProgress.percent}%` }} />
                </div>
                <div className="file-upload-progress-details">
                  <strong>{uploadProgress.percent}% uploaded</strong>
                  <span>
                    {(uploadProgress.loaded / 1024 / 1024).toFixed(1)} MB of{" "}
                    {(uploadProgress.total / 1024 / 1024).toFixed(1)} MB
                  </span>
                  <span>
                    {(
                      Math.max(0, uploadProgress.total - uploadProgress.loaded) /
                      1024 /
                      1024
                    ).toFixed(1)}{" "}
                    MB remaining
                  </span>
                </div>
              </div>
            )}
            {uploaded && (
              <p>
                <Check size={14} /> {uploaded.name} ({uploaded.megabytes} MB) is
                ready.
              </p>
            )}
          </div>
        )}
        {source === "youtube" && (
          <label>
            YouTube link
            <input
              value={form.source_url}
              placeholder="https://www.youtube.com/watch?v=…"
              onChange={(e) => update("source_url", e.target.value)}
            />
            <small>
              The video is downloaded on this computer (up to 1080p) with the
              free yt-dlp.
            </small>
          </label>
        )}
        {source === "path" && (
          <label>
            Video file on this computer
            <input
              value={form.source_path}
              placeholder="C:\Videos\my-podcast.mp4"
              onChange={(e) => update("source_path", e.target.value)}
            />
          </label>
        )}
        <label>
          Title <small>Optional</small>
          <input
            value={form.title}
            onChange={(e) => update("title", e.target.value)}
          />
        </label>
        <div className="form-grid">
          <label>
            Number of Shorts
            <select
              value={form.count}
              onChange={(e) => update("count", Number(e.target.value))}
            >
              {[1, 2, 3, 5, 8, 10].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label>
            How a wide video fills the tall frame
            <select
              value={form.framing}
              onChange={(e) => update("framing", e.target.value)}
            >
              <option value="">
                Default (the whole picture over a blurred copy)
              </option>
              <option value="blur">Whole picture over a blurred copy</option>
              <option value="crop">
                Fill the screen (the sides are cut off)
              </option>
            </select>
          </label>
          <label>
            Language spoken in the video
            <select
              value={form.language}
              onChange={(e) => update("language", e.target.value)}
            >
              <option value="">
                Automatic (Hindi for this studio's Hindi videos)
              </option>
              <option value="hi">Hindi</option>
              <option value="en">English</option>
            </select>
          </label>
        </div>
        <label className="check-row">
          <input
            type="checkbox"
            checked={form.auto_approve}
            onChange={(e) => update("auto_approve", e.target.checked)}
          />{" "}
          Do not stop for my approval: cut the Shorts straight away
        </label>
        {opts && !opts.ready.groq_key && (
          <p className="field-error">
            GROQ_API_KEY is empty in backend/.env; it is needed for the transcript and
            for picking the moments.
          </p>
        )}
        {formError && <p className="field-error">{formError}</p>}
        <button
          className="primary wide"
          disabled={starting || uploading || !ready}
          onClick={start}
        >
          {starting ? <LoaderCircle className="spin" /> : <Scissors />}{" "}
          {starting ? "Starting…" : "Find the best moments"}
        </button>
      </section>
      {open && (
        <section className="panel">
          <div className="section-title">
            <div>
              <h3>{open.title}</h3>
              <p>{open.message}</p>
            </div>
            <span className={`badge ${open.status}`}>
              {open.status.replace("_", " ")}
            </span>
          </div>
          {["queued", "running"].includes(open.status) && (
            <>
              <div className="bar">
                <span style={{ width: `${open.progress}%` }} />
              </div>
              <div className="actions">
                <button
                  className="secondary"
                  disabled={busy || !!open.pause_requested}
                  onClick={() => void act(() => api.clipPause(open.id))}
                >
                  <Square size={14} />{" "}
                  {open.pause_requested ? "Pausing…" : "Pause"}
                </button>
                <button
                  className="secondary danger"
                  disabled={busy || !!open.cancel_requested}
                  onClick={() =>
                    confirm(
                      "Cancel this project? What is made so far is kept; you can Continue or delete it later.",
                    ) && void act(() => api.clipCancel(open.id))
                  }
                >
                  <XCircle size={14} />{" "}
                  {open.cancel_requested ? "Cancelling…" : "Cancel"}
                </button>
                <span>
                  Everything done so far is saved; Continue goes on from the
                  same place.
                </span>
              </div>
            </>
          )}
          {open.status === "cancelled" && (
            <div className="actions">
              <span>Cancelled. Nothing was lost.</span>
              <button
                className="primary"
                disabled={busy}
                onClick={() => void act(() => api.clipResume(open.id))}
              >
                <RefreshCw size={14} /> Continue
              </button>
              <button
                className="secondary danger"
                disabled={busy}
                onClick={() => void removeClip(open.id)}
              >
                <Trash2 size={14} /> Delete project
              </button>
            </div>
          )}
          {open.status === "paused" && (
            <div className="actions">
              <span>
                {open.resume_after
                  ? `Continues by itself after ${new Date(open.resume_after).toLocaleString()}.`
                  : "Paused by you."}
              </span>
              <button
                className="primary"
                disabled={busy}
                onClick={() => void act(() => api.clipResume(open.id))}
              >
                <RefreshCw size={14} /> Continue
              </button>
            </div>
          )}
          {open.status === "failed" && (
            <div className="error-card">
              <AlertTriangle />
              <div>
                <strong>Stopped</strong>
                <p>{open.error}</p>
                <button
                  className="secondary"
                  disabled={busy}
                  onClick={() => void act(() => api.clipResume(open.id))}
                >
                  <RefreshCw size={14} /> Try again
                </button>
              </div>
            </div>
          )}
          {open.status === "awaiting_approval" && open.gate === "moments" && (
            <MomentsEditor
              project={open}
              busy={busy}
              onError={onError}
              onSave={async (moments) => {
                setBusy(true);
                try {
                  await saveMoments(moments);
                } finally {
                  setBusy(false);
                }
              }}
              onApprove={async (moments) => {
                setBusy(true);
                try {
                  await saveMoments(moments);
                  setOpen(await api.clipApprove(open.id));
                } catch {
                  /* shown by saveMoments */
                } finally {
                  setBusy(false);
                }
              }}
            />
          )}
          {open.status === "awaiting_approval" && open.gate === "clips" && (
            <div className="ex-gate">
              <strong>Step 2 of 2: watch the Shorts</strong>
              <p>
                Cut any Short again with new start and end times if it does not
                start or end well. When all are good, approve.
              </p>
              <div className="actions">
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => void act(() => api.clipApprove(open.id))}
                >
                  <Check size={16} /> All Shorts are good
                </button>
              </div>
            </div>
          )}
          {open.clips.length > 0 &&
            !(
              open.status === "awaiting_approval" && open.gate === "moments"
            ) && (
              <ClipCards
                project={open}
                busy={busy}
                editable={["awaiting_approval", "completed"].includes(
                  open.status,
                )}
                onRedo={async (id, from, to) => {
                  await act(() => api.clipRedo(open.id, id, from, to));
                }}
              />
            )}
        </section>
      )}
      <section className="panel short-library">
        <div className="section-title">
          <h3>Earlier clip projects</h3>
        </div>
        {projects.length === 0 ? (
          <p>Nothing yet.</p>
        ) : (
          <div className="project-list">
            {projects.map((item) => (
              <div className="project-row" key={item.id}>
                <button
                  className="project-row-main"
                  onClick={async () => {
                    try {
                      setOpen(await api.clipProject(item.id));
                      onSelect(item.id);
                    } catch (e) {
                      onError((e as Error).message);
                    }
                  }}
                >
                  <span className={`status-icon ${item.status}`}>
                    {statusIcon(item.status)}
                  </span>
                  <span className="project-title">
                    <strong>{item.title}</strong>
                    <small>
                      {item.id} · {item.clip_count} Shorts
                    </small>
                  </span>
                  <span className={`badge ${item.status}`}>
                    {item.status.replace("_", " ")}
                  </span>
                  <ChevronRight size={18} />
                </button>
                {["queued", "running"].includes(item.status) ? (
                  <button
                    className="delete"
                    title="Cancel"
                    aria-label={`Cancel ${item.title}`}
                    onClick={() =>
                      confirm("Cancel this project while it works?") &&
                      void cancelClipItem(item.id)
                    }
                  >
                    <Square size={16} />
                  </button>
                ) : (
                  <button
                    className="delete"
                    title="Delete"
                    aria-label={`Delete ${item.title}`}
                    onClick={() => void removeClip(item.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function BeatSounds({
  projectId,
  beat,
  sounds,
  editable,
  onError,
  onSaved,
}: {
  projectId: string;
  beat: ExplainerBeat;
  sounds: { beds: string[]; singles: string[] };
  editable: boolean;
  onError: (value: string) => void;
  onSaved: () => void;
}) {
  const current = beat.sound ?? { bed: "", sfx: [] };
  const [bed, setBed] = useState(current.bed);
  const [first, setFirst] = useState(current.sfx[0] ?? "");
  const [second, setSecond] = useState(current.sfx[1] ?? "");
  useEffect(() => {
    setBed(current.bed);
    setFirst(current.sfx[0] ?? "");
    setSecond(current.sfx[1] ?? "");
  }, [current.bed, current.sfx.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async (
    nextBed: string,
    nextFirst: string,
    nextSecond: string,
  ) => {
    try {
      await api.explainerBeatSounds(
        projectId,
        beat.number,
        nextBed,
        [nextFirst, nextSecond].filter(Boolean),
      );
      onSaved();
    } catch (e) {
      onError((e as Error).message);
    }
  };
  const choose = (
    value: string,
    set: (next: string) => void,
    build: (next: string) => [string, string, string],
  ) => {
    set(value);
    void save(...build(value));
  };
  return (
    <div className="beat-sounds">
      <small>Sound of this line:</small>
      <select
        value={bed}
        disabled={!editable}
        onChange={(e) =>
          choose(e.target.value, setBed, (next) => [next, first, second])
        }
      >
        <option value="">no background</option>
        {sounds.beds.map((name) => (
          <option key={name} value={name}>
            {name} (background)
          </option>
        ))}
      </select>
      <select
        value={first}
        disabled={!editable}
        onChange={(e) =>
          choose(e.target.value, setFirst, (next) => [bed, next, second])
        }
      >
        <option value="">no single sound</option>
        {sounds.singles.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
      <select
        value={second}
        disabled={!editable || !first}
        onChange={(e) =>
          choose(e.target.value, setSecond, (next) => [bed, first, next])
        }
      >
        <option value="">no second sound</option>
        {sounds.singles.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
    </div>
  );
}

function CastPanel({
  projectId,
  script,
  editable,
  onChanged,
  onError,
}: {
  projectId: string;
  script: ExplainerScript;
  editable: boolean;
  onChanged: () => void;
  onError: (value: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const people = script.cast?.people ?? [];
  const run = async (job: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await job();
      onChanged();
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="ex-gate cast-panel">
      <strong>People of the story and script check</strong>
      {people.length === 0 ? (
        <p>
          {script.cast_listed
            ? "This story has no recurring people (only the narrator and the guide), so there is nothing to keep the same."
            : "The people of the story are not listed yet."}
        </p>
      ) : (
        <>
          <p>
            Each person gets one fixed look. Their sheet picture is sent with
            every picture they are in, so they look the same everywhere, and
            their quoted words are spoken in a voice of their own. Change the
            look if you do not like it.
          </p>
          <div className="cast-list">
            {people.map((person) => (
              <CharacterCard
                key={person.id}
                projectId={projectId}
                person={person}
                editable={editable && !busy}
                run={run}
              />
            ))}
          </div>
        </>
      )}
      <div className="actions">
        <button
          className="secondary"
          disabled={!editable || busy}
          onClick={() => void run(() => api.explainerFindCast(projectId))}
        >
          <RefreshCw size={14} />{" "}
          {script.cast_listed
            ? "Find the characters again"
            : "Find the characters"}
        </button>
        <button
          className="secondary"
          disabled={!editable || reviewing}
          onClick={async () => {
            setReviewing(true);
            try {
              await api.explainerReviewScript(projectId);
              onChanged();
            } catch (e) {
              onError((e as Error).message);
            } finally {
              setReviewing(false);
            }
          }}
        >
          {reviewing ? (
            <LoaderCircle className="spin" size={14} />
          ) : (
            <Check size={14} />
          )}{" "}
          {script.reviewed ? "Check the script again" : "Check the script"}
        </button>
      </div>
      <p>
        <small>
          The ⚠ notes under a line come from simple rules (a missing है, a very
          long line, digits) and from an AI second opinion on facts. The AI can
          be wrong, so check its notes yourself; nothing is changed by them.
        </small>
      </p>
    </div>
  );
}

function CharacterCard({
  projectId,
  person,
  editable,
  run,
}: {
  projectId: string;
  person: CastPerson;
  editable: boolean;
  run: (job: () => Promise<unknown>) => Promise<void>;
}) {
  const [look, setLook] = useState(person.look);
  useEffect(() => {
    setLook(person.look);
  }, [person.look]);
  return (
    <article className="cast-card">
      {person.sheet_ready ? (
        <img
          src={api.explainerCharacterUrl(
            projectId,
            person.id,
            person.sheet_version,
          )}
          alt={person.name}
        />
      ) : (
        <div className="cast-empty">Sheet picture comes next</div>
      )}
      <div>
        <strong>{person.name}</strong>{" "}
        <small>
          {person.spoken_name} · {person.age} {person.gender} · in{" "}
          {person.beats.length} lines
        </small>
        <textarea
          rows={3}
          value={look}
          disabled={!editable}
          onChange={(e) => setLook(e.target.value)}
          onBlur={() => {
            if (look.trim() && look.trim() !== person.look)
              void run(() =>
                api.explainerEditCharacter(projectId, person.id, { look }),
              );
          }}
        />
        <button
          className="secondary"
          disabled={!editable}
          onClick={() =>
            void run(() =>
              api.explainerEditCharacter(projectId, person.id, {
                new_sheet: true,
              }),
            )
          }
        >
          <RefreshCw size={13} /> New sheet
        </button>
      </div>
    </article>
  );
}

function ExplainerBeat({
  projectId,
  beat,
  mode,
  editable,
  gate,
  pictureTools,
  sounds,
  onSounds,
  onSaved,
  onError,
}: {
  projectId: string;
  beat: ExplainerBeat;
  mode: "script" | "visuals" | "audio";
  editable: boolean;
  gate: string | null;
  pictureTools: boolean;
  sounds?: { beds: string[]; singles: string[] };
  onSounds: () => void;
  onSaved: () => void;
  onError: (value: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [fixNotes, setFixNotes] = useState<Record<number, string>>({}); // what is wrong with a picture, per picture: the new one avoids it
  const textEditable = editable && (!gate || gate === "script");
  const save = async (
    field: "text" | "image_prompt" | "bink",
    value: string,
  ) => {
    if (value.trim() === beat[field]) return;
    try {
      await api.explainerEditBeat(projectId, beat.number, { [field]: value });
      onSaved();
    } catch (e) {
      onError((e as Error).message);
    }
  };
  const run = async (job: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await job();
      onSaved();
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const [words, setWords] = useState("");
  const clipTools = pictureTools && (
    <div className="ex-pic-tools ex-clip-tools">
      <input
        value={words}
        placeholder="real clip: 1-2 English words"
        onChange={(e) => setWords(e.target.value)}
      />
      <button
        className="secondary"
        disabled={busy || !words.trim()}
        onClick={() =>
          void run(() =>
            api.explainerStockFind(projectId, beat.number, words.trim()),
          )
        }
      >
        {busy ? (
          <LoaderCircle className="spin" size={13} />
        ) : (
          <Clapperboard size={13} />
        )}{" "}
        Find real clip
      </button>
      <label className="secondary upload-button">
        <Upload size={13} /> Use my own video
        <input
          type="file"
          accept="video/*"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file)
              void run(() =>
                api.explainerClipUpload(projectId, beat.number, file),
              );
          }}
        />
      </label>
    </div>
  );
  return (
    <article className={`ex-beat ex-beat-${mode}`}>
      {mode === "visuals" && <div className="ex-left">
        {beat.media === "stock" || beat.media === "diagram" ? (
          <div className="ex-pic-block">
            <div className="ex-pic">
              {beat.stock_ready ? (
                beat.stock_kind === "image" ? (
                  <img
                    src={api.explainerStockUrl(projectId, beat.number)}
                    alt=""
                    loading="lazy"
                  />
                ) : (
                  <video
                    src={api.explainerStockUrl(projectId, beat.number)}
                    controls
                    muted
                    loop
                    preload="metadata"
                  />
                )
              ) : (
                <span>{beat.number}</span>
              )}
            </div>
            <small>
              {beat.stock_kind === "image" ? "Real diagram" : "Real video clip"}
              : "{beat.stock_query}"
              {beat.stock_credit ? ` · ${beat.stock_credit}` : ""}. It is shown
              on a TV next to BINK.
            </small>
            {pictureTools && (
              <div className="ex-pic-tools">
                <button
                  className="secondary"
                  disabled={busy}
                  onClick={() =>
                    void run(() =>
                      api.explainerStockNew(projectId, beat.number),
                    )
                  }
                >
                  <RefreshCw size={13} />{" "}
                  {beat.stock_kind === "image" ? "Another diagram" : "New clip"}
                </button>
                <button
                  className="secondary"
                  disabled={busy}
                  onClick={() =>
                    void run(() =>
                      api.explainerStockReplace(projectId, beat.number),
                    )
                  }
                >
                  Use a cartoon picture
                </button>
              </div>
            )}
            {clipTools}
          </div>
        ) : (
          [
            {
              slot: beat.number,
              ready: beat.image_ready,
              version: beat.image_version,
              label: "Wide shot",
            },
            ...(beat.image_b_ready !== undefined
              ? [
                  {
                    slot: beat.number + 1000,
                    ready: beat.image_b_ready,
                    version: beat.image_b_version,
                    label: "Close shot",
                  },
                ]
              : []),
          ].map((pic) => (
            <div className="ex-pic-block" key={pic.slot}>
              <div className="ex-pic">
                {pic.ready ? (
                  <img
                    src={api.explainerImage(
                      projectId,
                      pic.slot,
                      pic.version ?? 0,
                    )}
                    alt=""
                    loading="lazy"
                  />
                ) : (
                  <span>{beat.number}</span>
                )}
              </div>
              {beat.image_b_ready !== undefined && <small>{pic.label}</small>}
              {(pic.slot >= 1000 ? beat.image_b_flag : beat.image_flag) && (
                <small className="field-error">
                  Picture checker:{" "}
                  {pic.slot >= 1000 ? beat.image_b_flag : beat.image_flag}.
                  Press New picture if you agree.
                </small>
              )}
              {pictureTools && beat.stock_lost && pic.slot < 1000 && (
                <div className="ex-pic-tools">
                  <small className="field-error">
                    The real{" "}
                    {beat.stock_lost === "diagram" ? "diagram" : "clip"} could
                    not be found, so this picture is used for now.
                  </small>
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={() =>
                      void run(async () => {
                        const result = await api.explainerRetryReal(
                          projectId,
                          beat.number,
                          words.trim(),
                        );
                        const why = result.failed[String(beat.number)];
                        if (why)
                          throw new Error(
                            `Beat ${beat.number}: still not found (${why}). Type 1-3 simpler English words in the box below (for example: brain diagram) and press this button again.`,
                          );
                      })
                    }
                  >
                    {busy ? (
                      <LoaderCircle className="spin" size={13} />
                    ) : (
                      <RefreshCw size={13} />
                    )}{" "}
                    Try the real{" "}
                    {beat.stock_lost === "diagram" ? "diagram" : "clip"} again
                  </button>
                </div>
              )}
              {pictureTools && (
                <div className="ex-pic-tools">
                  <input
                    className="fix-note"
                    type="text"
                    maxLength={300}
                    placeholder="What is wrong? (optional, e.g. two Binks, text on the book)"
                    value={fixNotes[pic.slot] ?? ""}
                    onChange={(e) =>
                      setFixNotes((notes) => ({ ...notes, [pic.slot]: e.target.value }))
                    }
                  />
                  <button
                    className="secondary"
                    disabled={busy}
                    title="Make this one picture again, without what you wrote"
                    onClick={() =>
                      void run(() =>
                        api.explainerRegenerate(projectId, pic.slot, fixNotes[pic.slot] ?? ""),
                      )
                    }
                  >
                    <RefreshCw size={13} /> Fix this picture
                  </button>
                  <label className="secondary upload-button">
                    <Upload size={13} /> Use my own
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (file)
                          void run(() =>
                            api.explainerUpload(projectId, pic.slot, file),
                          );
                      }}
                    />
                  </label>
                </div>
              )}
            </div>
          ))
        )}
        {beat.media !== "stock" && clipTools}
      </div>}
      <div className="ex-fields">
        {mode === "script" && <label>
          Narration{" "}
          <small>
            #{beat.number}
            {beat.speaker
              ? ` · the quoted words are spoken by ${beat.speaker}`
              : ""}
          </small>
          <textarea
            rows={2}
            defaultValue={beat.text}
            readOnly={!textEditable}
            onBlur={(e) => void save("text", e.target.value)}
          />
        </label>}
        {mode === "script" && beat.text_flags && beat.text_flags.length > 0 && (
          <div className="line-flags">
            {beat.text_flags.map((flag, index) => (
              <small key={index} className="field-error">
                ⚠ {flag}
              </small>
            ))}
          </div>
        )}
        {mode !== "script" && (
          <div className="beat-context">
            <small>Beat {beat.number}{beat.speaker ? ` · ${beat.speaker}` : ""}</small>
            <strong>{beat.text}</strong>
          </div>
        )}
        {mode === "visuals" && <label>
          Picture{" "}
          <textarea
            rows={2}
            defaultValue={beat.image_prompt}
            readOnly={!editable}
            onBlur={(e) => void save("image_prompt", e.target.value)}
          />
        </label>}
        {mode === "visuals" && <label>
          Character{" "}
          <input
            defaultValue={beat.bink}
            readOnly={!editable}
            onBlur={(e) => void save("bink", e.target.value)}
          />
        </label>}
        {mode === "audio" && sounds && (
          <BeatSounds
            projectId={projectId}
            beat={beat}
            sounds={sounds}
            editable={editable}
            onError={onError}
            onSaved={onSounds}
          />
        )}
      </div>
    </article>
  );
}

type VideoWorkspaceTab = "script" | "images" | "voice" | "edit" | "final" | "publish";

const editLabel = (value: string) => value.replaceAll("_", " ").replace(/\b\w/g, letter => letter.toUpperCase());

function CinematicEditingPanel({ plan, working, onUpdate, onRender }: {
  plan: EditingPlan;
  working: boolean;
  onUpdate: (beat: number, changes: Partial<Pick<EditingDecision, "motion" | "intensity" | "transition" | "grade" | "atmosphere" | "emphasis">>) => Promise<void>;
  onRender: () => Promise<void>;
}) {
  const [saving, setSaving] = useState<number | null>(null);
  const update = async (beat: number, changes: Parameters<typeof onUpdate>[1]) => {
    setSaving(beat);
    try { await onUpdate(beat, changes); } finally { setSaving(null); }
  };
  return <section className="cinematic-editor">
    <div className="cinematic-editor-hero">
      <span><SlidersHorizontal /></span>
      <div><small>POST-PRODUCTION DIRECTOR</small><h3>Cinematic animation edit</h3><p>Every narration beat has its own camera move, transition, colour grade, atmosphere and caption emphasis.</p></div>
      <button className="primary" disabled={working} onClick={() => void onRender()}><CirclePlay /> {working ? "Rendering…" : "Render this edit"}</button>
    </div>
    <div className="cinematic-kpis">
      <div><span>Directed beats</span><strong>{plan.summary.beats}</strong></div>
      <div><span>Animated shots</span><strong>{plan.summary.animated}</strong></div>
      <div><span>Impact moments</span><strong>{plan.summary.impact_moments}</strong></div>
      <div><span>Energy</span><strong>{plan.summary.average_intensity}%</strong></div>
    </div>
    <div className="edit-decision-list">
      {plan.decisions.map(decision => <details className={`edit-decision ${decision.custom ? "custom" : ""}`} key={decision.beat}>
        <summary>
          <span className="edit-beat-number">{String(decision.beat).padStart(2, "0")}</span>
          <span><strong>{decision.text}</strong><small>{decision.duration.toFixed(1)}s · {decision.reason}</small></span>
          <span className="edit-chip">{editLabel(decision.motion)}</span>
          <span className="edit-chip">{editLabel(decision.transition)}</span>
          {saving === decision.beat ? <LoaderCircle className="spin" /> : <ChevronRight />}
        </summary>
        <div className="edit-controls-grid">
          <label>Camera motion<select value={decision.motion} onChange={e => void update(decision.beat, { motion: e.target.value as EditingDecision["motion"] })}>{["hold", "pan_left", "pan_right", "drift_up", "drift_down", "push_in", "pull_out", "impact"].map(value => <option value={value} key={value}>{editLabel(value)}</option>)}</select></label>
          <label>Transition<select value={decision.transition} onChange={e => void update(decision.beat, { transition: e.target.value as EditingDecision["transition"] })}>{["cut", "soft_fade", "flash", "dip_black"].map(value => <option value={value} key={value}>{editLabel(value)}</option>)}</select></label>
          <label>Colour grade<select value={decision.grade} onChange={e => void update(decision.beat, { grade: e.target.value as EditingDecision["grade"] })}>{["cinematic", "warm", "cool", "noir", "vivid"].map(value => <option value={value} key={value}>{editLabel(value)}</option>)}</select></label>
          <label>Atmosphere<select value={decision.atmosphere} onChange={e => void update(decision.beat, { atmosphere: e.target.value as EditingDecision["atmosphere"] })}>{["clean", "film_grain", "vignette", "dramatic"].map(value => <option value={value} key={value}>{editLabel(value)}</option>)}</select></label>
          <label>Caption emphasis<select value={decision.emphasis} onChange={e => void update(decision.beat, { emphasis: e.target.value as EditingDecision["emphasis"] })}>{["keyword", "number", "reveal", "question", "none"].map(value => <option value={value} key={value}>{editLabel(value)}</option>)}</select></label>
          <label className="edit-intensity">Motion intensity <span>{Math.round(decision.intensity * 100)}%</span><input type="range" min="0" max="1" step="0.05" defaultValue={decision.intensity} onPointerUp={e => void update(decision.beat, { intensity: Number(e.currentTarget.value) })} onKeyUp={e => { if (e.key === "Enter") void update(decision.beat, { intensity: Number(e.currentTarget.value) }); }} /></label>
        </div>
      </details>)}
    </div>
  </section>;
}

type ExplainerPageProps = {
  format?: VideoFormat;
  onOtherFormat?: (format: VideoFormat, id: string) => void;
  onError: (value: string) => void;
  initialId: string | null;
  onSelect: (id: string) => void;
  onOldShorts?: () => void;
};

export function ExplainerPage(props: ExplainerPageProps) {
  return <ExplainerWorkspace key={`${props.format ?? "long"}/${props.initialId ?? ""}`} {...props} />;
}

function ExplainerWorkspace({
  format = "long",
  onError,
  initialId,
  onSelect,
  onOldShorts,
  onOtherFormat,
}: ExplainerPageProps) {
  const short = format === "short";
  const [searchPhrase, setSearchPhrase] = useState(""); // the short search phrase of the picked idea: its score is measured on what people type
  const [allowWeak, setAllowWeak] = useState(false);
  const [opts, setOpts] = useState<ExplainerOptions | null>(null);
  const [ideas, setIdeas] = useState<ExplainerIdea[]>([]);
  const [ideasBusy, setIdeasBusy] = useState(false);
  const [ideasError, setIdeasError] = useState("");
  const [topic, setTopic] = useState("");
  const [minutes, setMinutes] = useState(0);
  const [autoApprove, setAutoApprove] = useState(false);
  const [channel, setChannel] = useState<"bink" | "binkai">(() => {
    try {
      return localStorage.getItem("studio-channel") === "binkai" ? "binkai" : "bink";
    } catch {
      return "bink";
    }
  });
  const chooseChannel = (next: "bink" | "binkai") => {
    setChannel(next);
    try {
      localStorage.setItem("studio-channel", next);
    } catch {
      /* the choice only lasts for this page */
    }
  };
  const [topicAnalysis, setTopicAnalysis] = useState<TopicAnalysis | null>(
    null,
  );
  const [analyzingTopic, setAnalyzingTopic] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");
  const [ownScript, setOwnScript] = useState("");
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState("");
  const [projects, setProjects] = useState<ExplainerSummary[]>([]);
  const [listState, setListState] = useState<"loading" | "ready" | "error">("loading");
  const [listError, setListError] = useState("");
  const projectsRequest = useRef(false);
  const [showCreate, setShowCreate] = useState(false);
  const [projectError, setProjectError] = useState("");
  const [project, setProject] = useState<ExplainerProject | null>(null);
  const [script, setScript] = useState<ExplainerScript | null>(null);
  const [meta, setMeta] = useState<ExplainerKit | null>(null);
  const [research, setResearch] = useState<ExplainerResearch | null>(null);
  const [editingPlan, setEditingPlan] = useState<EditingPlan | null>(null);
  const [workspaceTab, setWorkspaceTab] = useState<VideoWorkspaceTab>("script");
  const allSounds = useMemo(
    () => ({
      beds: ["rain", "wind", "fire", "water", "crowd", "night"],
      singles: [
        "thunder",
        "drip",
        "footsteps",
        "splash",
        "spark",
        "thud",
        "rustle",
        "bird",
        "bell",
        "gust",
        "heartbeat",
        "switch",
        "horse",
        "door",
      ],
    }),
    [],
  );
  const loadIdeas = useCallback(async (refresh = false) => {
    setIdeasBusy(true);
    setIdeasError("");
    try {
      setIdeas(await api.explainerTopics(refresh, format));
    } catch (e) {
      setIdeasError((e as Error).message);
    } finally {
      setIdeasBusy(false);
    }
  }, [format]);
  const refreshProjects = useCallback(async () => {
    if (projectsRequest.current) return;
    projectsRequest.current = true;
    try {
      setProjects(await api.explainerProjects());
      setListState("ready");
      setListError("");
    } catch (e) {
      setListState("error");
      setListError((e as Error).message);
    } finally {
      projectsRequest.current = false;
    }
  }, []);
  useEffect(() => {
    if (!showCreate) return;
    api
      .explainerOptions()
      .then((next) => {
        setOpts(next);
        setMinutes(next.minutes);
      })
      .catch((e) => onError((e as Error).message));
    void loadIdeas();
  }, [showCreate, loadIdeas, onError]);
  const seen = useRef(""); // what was last loaded: the script, pictures and kit are asked for again only when the project has really changed
  const requestVersion = useRef(0);
  const loadingProject = useRef(false);
  const reload = useCallback(
    async (id: string, force = false) => {
      if (!force && loadingProject.current) return;
      const version = ++requestVersion.current;
      const current = () => version === requestVersion.current;
      loadingProject.current = true;
      try {
        const next = await api.explainerProject(id);
        if (!current()) return;
        setProject(next);
        const key = `${id}|${next.updated_at}`;
        if (!force && key === seen.current) {
          setProjectError("");
          return;
        }
        const [nextScript, plan, kit, sources] = await Promise.all([
          next.beat_count ? api.explainerScript(id) : null,
          next.editing_summary || next.stage === "editing" || next.gate === "final" || next.status === "completed"
            ? api.explainerEditingPlan(id).catch(() => null) : null,
          next.status === "completed" ? api.explainerYoutube(id).catch(() => null) : null,
          next.status === "completed" ? api.explainerResearch(id).catch(() => null) : null,
        ]);
        if (!current()) return;
        setScript(nextScript);
        setEditingPlan(plan);
        setMeta(kit);
        setResearch(sources);
        setProjectError("");
        seen.current = key;
      } catch (e) {
        if (current()) setProjectError((e as Error).message);
      } finally {
        if (current()) loadingProject.current = false;
      }
    },
    [],
  );
  const status = project?.status;
  const projectId = project?.id;
  useEffect(() => {
    if (!projectId || !status) return;
    const timer = window.setInterval(
      () => void reload(projectId),
      ["queued", "running"].includes(status) ? 4000 : 15000,
    );
    return () => window.clearInterval(timer);
  }, [projectId, status, reload]);
  useEffect(() => {
    if (initialId) void reload(initialId, true);
    return () => { requestVersion.current += 1; };
  }, [initialId, reload]);
  const create = async () => {
    setCreating(true);
    setFormError("");
    try {
      const next = await api.explainerCreate({
        topic,
        minutes,
        auto_approve: autoApprove,
        analysis_id: topicAnalysis?.id || "",
        allow_weak: allowWeak,
        format,
        seconds: 0,
        channel,
      });
      onSelect(next.id);
    } catch (e) {
      setFormError((e as Error).message);
    } finally {
      setCreating(false);
    }
  };
  const act = async (call: () => Promise<ExplainerProject>) => {
    try {
      const next = await call();
      await reload(next.id, true);
    } catch (e) {
      onError((e as Error).message);
    }
  };
  const removeProject = async (id: string) => {
    if (
      !confirm(
        "Delete this video project with all its pictures, voice and files? A video already uploaded to YouTube stays on YouTube.",
      )
    )
      return;
    try {
      await api.explainerDelete(id);
      if (project?.id === id) {
        setProject(null);
        setScript(null);
        setMeta(null);
        setResearch(null);
        setEditingPlan(null);
        onSelect("");
      }
      void refreshProjects();
    } catch (e) {
      onError((e as Error).message);
    }
  };
  const cancelItem = async (id: string) => {
    try {
      const next = await api.explainerCancel(id);
      if (project?.id === id) setProject(next);
      void refreshProjects();
    } catch (e) {
      onError((e as Error).message);
    }
  };
  // the line of videos: which one works now and the order of the waiting ones, so the user can pick the next one
  const [line, setLine] = useState<{ active: string[]; waiting: string[] }>({ active: [], waiting: [] });
  const queueRequest = useRef(false);
  const refreshLine = useCallback(async () => {
    if (queueRequest.current) return;
    queueRequest.current = true;
    try {
      const next = await api.explainerQueue();
      setLine({ active: next.active ?? (next.working ? [next.working] : []), waiting: next.waiting });
    } catch {
      /* the list still works without the line */
    } finally {
      queueRequest.current = false;
    }
  }, []);
  useEffect(() => {
    if (initialId) return;
    void refreshProjects();
    void refreshLine();
    const timer = window.setInterval(() => {
      void refreshLine();
      void refreshProjects();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [initialId, refreshLine, refreshProjects]);
  const moveUp = async (id: string, now: boolean) => {
    if (now && !confirm("Prioritize this video now? If all workers are busy, one project may make way at its next safe point and continue automatically.")) return;
    try {
      const next = await (now ? api.explainerRunNow(id) : api.explainerRunNext(id));
      if (project?.id === id) setProject(next);
      void refreshProjects();
      void refreshLine();
    } catch (e) {
      onError((e as Error).message);
    }
  };
  const working = !!status && ["queued", "running"].includes(status);
  const kitWorking = working && !!project?.kit_busy && !!project?.final;
  const currentWorkspaceTab: VideoWorkspaceTab = project?.status === "completed" || project?.stage === "package"
    ? "publish"
    : project?.gate && ["script", "images", "voice", "final"].includes(project.gate)
      ? project.gate as VideoWorkspaceTab
      : project?.stage.includes("image")
        ? "images"
        : project?.stage.includes("voice")
          ? "voice"
          : ["editing", "rendering", "sound"].includes(project?.stage ?? "")
            ? "edit"
            : "script";
  useEffect(() => {
    if (project) setWorkspaceTab(currentWorkspaceTab);
  }, [project?.id, project?.gate, project?.status, project?.stage]); // eslint-disable-line react-hooks/exhaustive-deps
  const workspaceTabs: { key: VideoWorkspaceTab; label: string; detail: string; icon: typeof FileText }[] = [
    { key: "script", label: "Script", detail: "Story & quality", icon: FileText },
    { key: "images", label: "Visuals", detail: "Scenes & characters", icon: Images },
    { key: "voice", label: "Audio", detail: "Voice, music & SFX", icon: Headphones },
    { key: "edit", label: "Cinematic edit", detail: "Motion, cuts & treatment", icon: SlidersHorizontal },
    { key: "final", label: "Final video", detail: "Watch & quality check", icon: Check },
    { key: "publish", label: "Publish", detail: "YouTube package", icon: Upload },
  ];
  const currentWorkspaceIndex = workspaceTabs.findIndex((tab) => tab.key === currentWorkspaceTab);
  const [retrying, setRetrying] = useState(false);
  const lostCount = script
    ? script.beats.filter((beat) => !!beat.stock_lost).length
    : 0;
  const missing = script
    ? script.beats.reduce(
        (count, beat) =>
          count +
          (beat.media === "stock" || beat.media === "diagram"
            ? beat.stock_ready
              ? 0
              : 1
            : (beat.image_ready ? 0 : 1) +
              (beat.image_b_ready === false ? 1 : 0)),
        0,
      )
    : 0;
  const voiceParts =
    project && (project.voice_blocks?.length ?? 0) > 0 ? (
      <div className="ex-voice">
        {(project.voice_blocks ?? []).map((block) => (
          <div className="ex-voice-part" key={block.index}>
            <div>
              <strong>Part {block.index}</strong>{" "}
              <small>
                ({block.seconds}s · beats {block.beats[0]}-
                {block.beats[block.beats.length - 1]} ·{" "}
                {block.model || block.engine})
              </small>
              <p>{block.text}</p>
            </div>
            <audio
              controls
              preload="none"
              src={api.explainerVoiceUrl(project.id, block.index, block.file)}
            />
            <button
              className="secondary"
              disabled={working}
              onClick={() =>
                act(() => api.explainerRedoVoice(project.id, block.index))
              }
            >
              <RefreshCw size={14} /> Redo this part
            </button>
          </div>
        ))}
      </div>
    ) : null;
  const ready = opts?.ready;
  const weakTopic = topicAnalysis?.verdict === "needs_a_better_angle";
  const listed = projects.filter((item) => (item.format ?? "long") === format);
  const sections = useMemo(() => {
    if (!script) return [];
    let index = 0;
    return script.sections.map((section) => {
      const beats = script.beats.slice(index, index + section.beats.length);
      index += section.beats.length;
      return { heading: section.heading, beats };
    });
  }, [script]);
  return (
    <div className={`page studio-page ${short ? "is-short" : ""}`}>
      <Header
        eyebrow={short ? "SHORT VIDEO PRODUCTION · 9:16" : "LONG-FORM PRODUCTION"}
        title={
          project
            ? project.title
            : `${opts?.character || "Explainer"} ${short ? "Shorts" : "Studio"}`
        }
      >
        {!initialId && !showCreate && short && onOldShorts && (
          <button className="secondary" onClick={onOldShorts}>
            <Film size={15} /> Old Short projects
          </button>
        )}
        {initialId || showCreate ? (
          <button className="secondary" onClick={() => initialId ? onSelect("") : setShowCreate(false)}>
            Back to projects
          </button>
        ) : (
          <button className="primary" onClick={() => setShowCreate(true)}>
            <Plus size={15} /> {short ? "New Short" : "New long video"}
          </button>
        )}
      </Header>
      {initialId && projectError && (
        <section className="panel" role="alert">
          <p>{projectError}</p>
          <button className="secondary" onClick={() => void reload(initialId, true)}>Retry</button>
        </section>
      )}
      {initialId && !project && !projectError && <p role="status">Loading project…</p>}
      {project && <ProductionStepper project={project} short={short} />}
      {!initialId && showCreate && (
        <>
          <section className="panel">
            <div className="form-heading">
              <span>
                <Film />
              </span>
              <div>
                <h3>
                  {short
                    ? `Make a Short (the story decides the length), `
                    : `Make a ${opts?.minutes || 6}-minute video, `}
                  {opts?.language === "hi" ? "in Hindi" : "in English"},{" "}
                  {short ? "9:16" : "16:9"}
                </h3>
              </div>
            </div>
            <div className="channel-picker" role="radiogroup" aria-label="YouTube channel of this video">
              {(opts?.channels ?? [
                { id: "bink", name: "Bink", character: true, connected: true },
                { id: "binkai", name: "Bink AI", character: false, connected: true },
              ]).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={channel === item.id}
                  className={channel === item.id ? "active" : ""}
                  onClick={() => chooseChannel(item.id as "bink" | "binkai")}
                >
                  <strong>{item.name}</strong>
                  <small>
                    {item.character
                      ? "Host Bink appears where the story needs him"
                      : "Science videos with no host character at all"}
                  </small>
                  {!item.connected && <em>YouTube not connected yet</em>}
                </button>
              ))}
            </div>
            {ready && !ready.cloudflare && (
              <p className="field-error">
                CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN is empty in backend/.env.
              </p>
            )}
            {ready && !ready.character_image && channel === "bink" && (
              <p className="field-error">
                The character picture is missing
                (studio_assets/characters/bink/reference/host.png).
              </p>
            )}
            {ready && !ready.gemini_key && !ready.groq_key && (
              <p className="field-error">
                Add GEMINI_API_KEY or GROQ_API_KEY to backend/.env to write scripts.
              </p>
            )}
          </section>
          <section className="panel">
            <div className="section-title">
              <div>
                <h3>
                  <TrendingUp size={16} /> Topic ideas
                </h3>
              </div>
              <button
                className="secondary"
                disabled={ideasBusy}
                onClick={() => loadIdeas(true)}
              >
                {ideasBusy ? (
                  <LoaderCircle className="spin" size={14} />
                ) : (
                  <RefreshCw size={14} />
                )}{" "}
                New ideas
              </button>
            </div>
            {ideasError && <p className="field-error">{ideasError}</p>}
            <p className="muted-note">
              Only topics that score 55/100 or more on real YouTube{" "}
              {short ? "Shorts" : "video"} data are shown, best first.
            </p>
            {!ideasBusy && !ideasError && ideas.length === 0 && (
              <p className="field-error">
                No suggested topic reached a good score today. Press New ideas, or
                write your own topic and analyze it.
              </p>
            )}
            <div className="idea-list">
              {ideas.map((idea) => (
                <button
                  type="button"
                  key={idea.title}
                  className={`idea-card ${topic.startsWith(idea.title) ? "active" : ""}`}
                  onClick={() => {
                    setTopic(`${idea.title}. ${idea.hook}`);
                    setSearchPhrase(idea.search || "");
                    setTopicAnalysis(null);
                    setAllowWeak(false);
                  }}
                >
                  <strong>
                    {typeof idea.score === "number" && (
                      <span className={`idea-score ${idea.verdict || ""}`}>
                        {idea.score}/100
                      </span>
                    )}{" "}
                    {idea.title}
                  </strong>
                  <small>{idea.hook}</small>
                </button>
              ))}
            </div>
            <label>
              Topic
              <textarea
                rows={3}
                value={topic}
                maxLength={600}
                onChange={(e) => {
                  setTopic(e.target.value);
                  setSearchPhrase("");
                  setTopicAnalysis(null);
                  setAllowWeak(false);
                }}
                placeholder="What did ancient humans do for fun?"
              />
            </label>
            <div className="actions">
              <button
                className="secondary"
                disabled={analyzingTopic || topic.trim().length < 3 || working}
                onClick={async () => {
                  setAnalyzingTopic(true);
                  setFormError("");
                  try {
                    setTopicAnalysis(
                      await api.explainerAnalyzeTopic(topic.trim(), format, searchPhrase),
                    );
                    setAllowWeak(false);
                  } catch (e) {
                    setFormError((e as Error).message);
                  } finally {
                    setAnalyzingTopic(false);
                  }
                }}
              >
                {analyzingTopic ? (
                  <LoaderCircle className="spin" size={14} />
                ) : (
                  <TrendingUp size={14} />
                )}{" "}
                {analyzingTopic
                  ? "Checking demand, competition and sources…"
                  : topicAnalysis
                    ? "Analyze this topic again"
                    : "Analyze this topic first"}
              </button>
              <span>
                The analysis happens before any script, picture or voice quota
                is spent.
              </span>
            </div>
            {topicAnalysis && (
              <div className="topic-intelligence">
                <div className="score-head">
                  <div>
                    <strong>
                      Topic verdict:{" "}
                      {topicAnalysis.verdict.replaceAll("_", " ")}
                    </strong>
                    <small>{topicAnalysis.strategy.title_promise}</small>
                  </div>
                  <b>{topicAnalysis.scores.opportunity}/100 opportunity</b>
                </div>
                <div className="score-grid">
                  {Object.entries(topicAnalysis.scores).map(([name, value]) => (
                    <div key={name}>
                      <small>{name}</small>
                      <strong>{value}</strong>
                      <span>
                        <i style={{ width: `${value}%` }} />
                      </span>
                    </div>
                  ))}
                </div>
                {topicAnalysis.data_warning && (
                  <p className="field-error">{topicAnalysis.data_warning}</p>
                )}
                <p>
                  <strong>Recommended angle:</strong>{" "}
                  {topicAnalysis.strategy.unique_angle}
                </p>
                <p>
                  <strong>Opening idea:</strong>{" "}
                  {topicAnalysis.strategy.opening_hook}
                </p>
                {topicAnalysis.strategy.research_questions.length > 0 && (
                  <details>
                    <summary>Claims the writer must verify</summary>
                    <ul>
                      {topicAnalysis.strategy.research_questions.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </details>
                )}
                {topicAnalysis.videos.length > 0 && (
                  <details>
                    <summary>Recent breakout/competing videos</summary>
                    <ul>
                      {topicAnalysis.videos.slice(0, 8).map((video) => (
                        <li key={video.id}>
                          <a href={video.url} target="_blank" rel="noreferrer">
                            {video.title}
                          </a>{" "}
                          <small>
                            {video.views_per_day.toLocaleString()} views/day ·{" "}
                            {video.published}
                          </small>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
                {topicAnalysis.sources.length > 0 && (
                  <details>
                    <summary>Starting source dossier</summary>
                    <ul>
                      {topicAnalysis.sources.map((source) => (
                        <li key={source.url}>
                          <a href={source.url} target="_blank" rel="noreferrer">
                            {source.title}
                          </a>
                          <small>{source.summary}</small>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            )}
            <div className="form-grid">
              {short ? null : (
                <label>
                  Length
                  <select
                    value={minutes}
                    onChange={(e) => setMinutes(Number(e.target.value))}
                  >
                    {[3, 4, 5, 6, 8, 10].map((n) => (
                      <option key={n} value={n}>
                        {n} minutes
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            <label className="check-row">
              <input
                type="checkbox"
                checked={autoApprove}
                onChange={(e) => setAutoApprove(e.target.checked)}
              />{" "}
              Do not stop for my approval at any step (script, pictures, voice,
              final review): make the whole video straight away
            </label>
            {formError && <p className="field-error">{formError}</p>}
            {weakTopic && (
              <div className="field-error">
                This topic scores only {topicAnalysis?.scores.opportunity}/100 (55 is
                needed), so it is not likely to find viewers. Pick a suggested topic
                or a sharper angle.{" "}
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={allowWeak}
                    onChange={(e) => setAllowWeak(e.target.checked)}
                  />{" "}
                  Make it anyway
                </label>
              </div>
            )}
            <button
              className="primary wide"
              disabled={
                creating || topic.trim().length < 3 || working || !topicAnalysis || (weakTopic && !allowWeak)
              }
              onClick={create}
            >
              {creating ? <LoaderCircle className="spin" /> : <WandSparkles />}{" "}
              {creating
                ? "Starting…"
                : topicAnalysis
                  ? "Write the researched script"
                  : "Analyze the topic before writing"}
            </button>
          </section>
          <section className="panel">
            <div className="section-title">
              <div>
                <h3>
                  <Upload size={16} /> Use my own script
                </h3>
                <p>
                  Paste a finished script (the story and the dialogues). Its
                  words are used exactly as you wrote them; the studio adds only
                  the pictures, voice, music and sounds, and stops for your
                  approval at each step as usual.
                </p>
              </div>
            </div>
            <details>
              <summary>How to write it (the same format for Shorts and long videos)</summary>
              <pre className="script-format">{`TITLE: दो एटम बम, एक ज़िंदगी
FORMAT: ${short ? "short" : "long"}
HOOK_TITLE: मौत दो बार आई          (Shorts: big words on top)
MOOD: dark
SETTING: Japan in August 1945: Hiroshima, shipyards, trains, burnt streets
CHARACTERS:
- यामागुची = Tsutomu Yamaguchi | male | adult | 29-year-old Japanese ship engineer, short black hair, grey 1940s work shirt

## Hook | mood=dark
! एक इंसान ने दो एटम बम हमले झेले, फिर भी बच गया। || picture: a lone burnt engineer in a ruined street || voice: stunned, low
नाम था त्सुतोमु यामागुची, उनतीस साल के जापानी शिप इंजीनियर।
## Hiroshima | mood=dark
यामागुची: बस एक दिन और, फिर मैं घर लौट जाऊँगा। || voice: tired but hopeful
...`}</pre>
              <p>
                <small>
                  One line = one picture: {short ? "7 to 11 words (about 4 seconds); 30 seconds to 3 minutes is about 7 to 40 lines" : "9 to 14 words (about 6-7 seconds); a 6 minute video has about 55 lines"}.
                  ! marks the big reveal of a section. Name: line gives a character their own voice.
                  || picture: and || voice: (in English) are optional directions for one line.
                  CHARACTERS keeps every person looking the same in every picture.
                  Narration in Devanagari Hindi, numbers written as spoken words. Full guide: backend/docs/SCRIPT_FORMAT.md.
                </small>
              </p>
            </details>
            <textarea
              rows={12}
              value={ownScript}
              onChange={(e) => setOwnScript(e.target.value)}
              placeholder="TITLE: ..."
            />
            {importError && <p className="field-error">{importError}</p>}
            <button
              className="primary wide"
              disabled={importing || ownScript.trim().length < 20 || working}
              onClick={async () => {
                setImporting(true);
                setImportError("");
                try {
                  const next = await api.explainerImport(
                    ownScript,
                    autoApprove,
                    format,
                    channel,
                  );
                  if ((next.format ?? "long") !== format && onOtherFormat) {
                    // the studio read it as the other kind of video (a Short has HOOK_TITLE: or SCRIPT:): open it on that page
                    setOwnScript("");
                    onOtherFormat(next.format ?? "long", next.id);
                    return;
                  }
                  onSelect(next.id);
                  setOwnScript("");
                } catch (e) {
                  setImportError((e as Error).message);
                } finally {
                  setImporting(false);
                }
              }}
            >
              {importing ? <LoaderCircle className="spin" /> : <Upload />}{" "}
              {importing ? "Checking the script…" : "Use this script"}
            </button>
          </section>
        </>
      )}
      {project && (
        <section className="panel">
          <div className="section-title">
            <div>
              <h3>{project.title}</h3>
              <p>{project.message}</p>
            </div>
            <span className={`badge ${project.status}`}>
              {project.status.replace("_", " ")}
            </span>
          </div>
          <div className="bar">
            <span style={{ width: `${project.progress}%` }} />
          </div>
          {project.images && (
            <p className="ex-counts">
              Pictures {project.images.done} of {project.images.total}
              {project.voice
                ? ` · Voice ${project.voice.done} of ${project.voice.total}`
                : ""}
            </p>
          )}
          {working && (
            <div className="actions">
              <button
                className="secondary danger"
                disabled={project.message.startsWith("Cancelling")}
                onClick={() =>
                  confirm(
                    "Cancel this video? Everything made so far is kept; you can Continue or delete it later.",
                  ) && void cancelItem(project.id)
                }
              >
                <XCircle size={14} />{" "}
                {project.message.startsWith("Cancelling")
                  ? "Cancelling…"
                  : "Cancel"}
              </button>
              <span>
                It stops as soon as the part that is being made is finished.
              </span>
            </div>
          )}
          {project.status === "cancelled" && (
            <div className="actions">
              <span>Cancelled. Nothing was lost.</span>
              <button
                className="primary"
                onClick={() => act(() => api.explainerResume(project.id))}
              >
                <RefreshCw size={14} /> Continue
              </button>
              <button
                className="secondary danger"
                onClick={() => void removeProject(project.id)}
              >
                <Trash2 size={14} /> Delete project
              </button>
            </div>
          )}
          {project.status === "paused" && (
            <div className="actions">
              <span>
                {project.resume_after
                  ? `Continues by itself after ${new Date(project.resume_after).toLocaleString()}.`
                  : ""}
              </span>
              <button
                className="secondary"
                onClick={() => act(() => api.explainerResume(project.id))}
              >
                <RefreshCw size={14} /> Try now
              </button>
            </div>
          )}
          {project.status === "failed" && (
            <div className="error-card">
              <AlertTriangle />
              <div>
                <strong>Stopped</strong>
                <p>{project.error}</p>
                <button
                  className="secondary"
                  onClick={() => act(() => api.explainerResume(project.id))}
                >
                  <RefreshCw size={14} /> Try again
                </button>
              </div>
            </div>
          )}
          <nav className="video-workspace-tabs" aria-label="Video workspace sections">
            {workspaceTabs.map((tab, index) => {
              const Icon = tab.icon;
              const unlocked = project.status === "completed" || index <= currentWorkspaceIndex || (tab.key === "edit" && !!editingPlan);
              const done = project.status === "completed" || index < currentWorkspaceIndex;
              return (
                <button
                  type="button"
                  key={tab.key}
                  className={`${workspaceTab === tab.key ? "active" : ""} ${done ? "done" : ""}`}
                  disabled={!unlocked}
                  aria-current={workspaceTab === tab.key ? "page" : undefined}
                  onClick={() => setWorkspaceTab(tab.key)}
                >
                  <span>{done ? <Check size={16} /> : <Icon size={16} />}</span>
                  <span><strong>{tab.label}</strong><small>{tab.detail}</small></span>
                  <em>{done ? "Complete" : tab.key === currentWorkspaceTab ? "Current" : "Locked"}</em>
                </button>
              );
            })}
          </nav>
          <div className="workspace-section-heading">
            <div>
              <span>WORKSPACE</span>
              <h2>{workspaceTabs.find((tab) => tab.key === workspaceTab)?.label}</h2>
              <p>{workspaceTabs.find((tab) => tab.key === workspaceTab)?.detail}</p>
            </div>
            <b>{Math.max(0, currentWorkspaceIndex) + 1} / {workspaceTabs.length}</b>
          </div>
          {workspaceTab === "edit" && editingPlan && (
            <CinematicEditingPanel
              plan={editingPlan}
              working={working}
              onUpdate={async (beat, changes) => {
                try {
                  setEditingPlan(await api.explainerUpdateEditing(project.id, beat, changes));
                } catch (e) {
                  onError((e as Error).message);
                }
              }}
              onRender={async () => {
                if (!confirm("Render the video again with this cinematic editing plan? Pictures, voice and music are kept.")) return;
                await act(() => api.explainerRenderEditing(project.id));
              }}
            />
          )}
          {workspaceTab === "edit" && !editingPlan && (
            <div className="empty edit-plan-empty"><SlidersHorizontal /><h3>Editing plan is preparing</h3><p>It becomes available after the narration timing is ready.</p></div>
          )}
          {workspaceTab === "voice" && project.status !== "awaiting_approval" &&
            (project.gate === "voice" || project.status === "completed") &&
            voiceParts && (
              <div className="ex-gate">
                <strong>
                  Voice parts ready so far ({project.voice_blocks?.length}
                  {project.voice?.total ? ` of ${project.voice.total}` : ""})
                </strong>
                <p>
                  Listen to them now. The rest are made automatically (after the
                  daily limit resets, if it has run out). Redo any part you do
                  not like.
                </p>
                {voiceParts}
              </div>
            )}
          {workspaceTab === "script" && script?.topic_analysis &&
            (project.gate === "script" || project.status === "completed") && (
              <details className="topic-intelligence">
                <summary>
                  <strong>
                    Pre-production topic intelligence ·{" "}
                    {script.topic_analysis.scores.opportunity}/100 opportunity
                  </strong>
                </summary>
                <div className="score-grid">
                  {Object.entries(script.topic_analysis.scores).map(
                    ([name, value]) => (
                      <div key={name}>
                        <small>{name}</small>
                        <strong>{value}</strong>
                        <span>
                          <i style={{ width: `${value}%` }} />
                        </span>
                      </div>
                    ),
                  )}
                </div>
                <p>
                  <strong>Commissioned angle:</strong>{" "}
                  {script.topic_analysis.strategy.unique_angle}
                </p>
                <p>
                  <strong>Viewer promise:</strong>{" "}
                  {script.topic_analysis.strategy.title_promise}
                </p>
                {script.topic_analysis.sources.length > 0 && (
                  <ul>
                    {script.topic_analysis.sources.map((source) => (
                      <li key={source.url}>
                        <a href={source.url} target="_blank" rel="noreferrer">
                          {source.title}
                        </a>
                        <small>{source.summary}</small>
                      </li>
                    ))}
                  </ul>
                )}
              </details>
            )}
          {workspaceTab === "script" && script?.quality &&
            (project.gate === "script" || project.status === "completed") && (
              <div
                className={`quality-card ${script.quality.passed ? "pass" : "needs-work"}`}
              >
                <div className="score-head">
                  <div>
                    <strong>Showrunner script review</strong>
                    <small>
                      {script.quality.available
                        ? "Publication gate: 85/100"
                        : "Provisional rules-only result; run the review again"}
                    </small>
                  </div>
                  <b>{script.quality.score}/100</b>
                </div>
                {script.quality.critical_issues.length > 0 && (
                  <>
                    <strong>Critical issues</strong>
                    <ul>
                      {script.quality.critical_issues.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </>
                )}
                {script.quality.fixes.length > 0 && (
                  <details open={!script.quality.passed}>
                    <summary>
                      {script.quality.fixes.length} recommended fix
                      {script.quality.fixes.length === 1 ? "" : "es"}
                    </summary>
                    <ul>
                      {script.quality.fixes.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </details>
                )}
                {script.quality.categories.length > 0 && (
                  <details>
                    <summary>Category scores</summary>
                    <div className="quality-categories">
                      {script.quality.categories.map((item) => (
                        <div key={item.name}>
                          <span>{item.name}</span>
                          <b>{item.score}</b>
                          <small>{item.finding}</small>
                        </div>
                      ))}
                    </div>
                  </details>
                )}
              </div>
            )}
          {project.status === "awaiting_approval" && workspaceTab === project.gate && (
            <div className="ex-gate">
              <strong>
                {project.gate === "images"
                  ? "Step 2 of 4: check the pictures"
                  : project.gate === "voice"
                    ? "Step 3 of 4: listen to the voice"
                    : project.gate === "final"
                      ? "Step 4 of 4: watch the review render"
                      : "Step 1 of 4: read the script and quality report"}
              </strong>
              {project.warnings?.map((warning) => (
                <p className="field-error" key={warning}>
                  {warning}
                </p>
              ))}
              {project.gate === "voice" && voiceParts}
              {project.gate === "final" && (
                <div className="final-review">
                  <video
                    controls
                    preload="metadata"
                    src={api.explainerVideo(project.id)}
                  />
                  <div className="qc-list">
                    <strong>Automatic technical QC</strong>
                    {project.final_qc?.checks.map((check) => (
                      <div
                        key={check.name}
                        className={check.ok ? "qc-ok" : "qc-bad"}
                      >
                        {check.ok ? (
                          <Check size={14} />
                        ) : (
                          <AlertTriangle size={14} />
                        )}
                        <span>{check.name}</span>
                        <small>{check.detail}</small>
                      </div>
                    ))}
                  </div>
                  <p>
                    <small>
                      Automatic QC catches broken files, black gaps, long
                      silence and audio peaks. Human review is still required
                      for story, pronunciation, timing and emotion.
                    </small>
                  </p>
                </div>
              )}
              {project.gate === "final" && (
                <div className="ex-gate repair-gate">
                  <strong>Something is wrong in the review video?</strong>
                  <p>
                    Go back to the exact step, fix it, and render again.
                    Finished pictures and voice takes are kept unless you
                    replace them.
                  </p>
                  <div className="actions">
                    <button
                      className="secondary"
                      onClick={() =>
                        confirm(
                          "Go back to voice review? The current final render and publishing kit will be replaced after you approve the voice again.",
                        ) && act(() => api.explainerRewind(project.id, "voice"))
                      }
                    >
                      <Headphones size={15} /> Fix voice
                    </button>
                    <button
                      className="secondary"
                      onClick={() =>
                        confirm(
                          "Go back to picture review? The current final render and publishing kit will be replaced.",
                        ) && act(() => api.explainerRewind(project.id, "images"))
                      }
                    >
                      <Images size={15} /> Fix pictures
                    </button>
                    <button
                      className="secondary"
                      onClick={() =>
                        confirm(
                          "Go back to script review? Existing voice takes will be cleared because changed words need fresh recordings.",
                        ) && act(() => api.explainerRewind(project.id, "script"))
                      }
                    >
                      <FileText size={15} /> Fix script
                    </button>
                  </div>
                </div>
              )}
              <div className="actions">
                <button
                  className="primary"
                  disabled={
                    (project.gate === "images" && missing > 0) ||
                    (project.gate === "script" && !script?.quality?.passed)
                  }
                  onClick={() => act(() => api.explainerApprove(project.id))}
                >
                  <Check size={16} />{" "}
                  {project.gate === "images"
                    ? "Approve pictures and start the multi-day voice"
                    : project.gate === "voice"
                      ? "Approve voice and render the review video"
                      : project.gate === "final"
                        ? "Approve final video and make the publishing kit"
                        : "Approve the script and make the pictures"}
                </button>
                {project.gate === "script" &&
                  script?.quality &&
                  !script.quality.passed && (
                    <button
                      className="secondary danger"
                      onClick={() =>
                        confirm(
                          `The script scored ${script.quality?.score}/100. Continue despite the quality gate?`,
                        ) && act(() => api.explainerApprove(project.id, true))
                      }
                    >
                      Approve anyway (override)
                    </button>
                  )}
                {project.gate === "images" && lostCount > 0 && (
                  <button
                    className="primary"
                    disabled={retrying}
                    onClick={async () => {
                      if (!script) return;
                      setRetrying(true);
                      let found = 0;
                      const left: string[] = [];
                      try {
                        for (const beat of script.beats.filter(
                          (item) => !!item.stock_lost,
                        )) {
                          const result = await api.explainerRetryReal(
                            project.id,
                            beat.number,
                          );
                          found += result.found.length;
                          const why = result.failed[String(beat.number)];
                          if (why) left.push(`beat ${beat.number} (${why})`);
                          await reload(project.id, true);
                        }
                        if (left.length)
                          onError(
                            `${found} found; still not found: ${left.join(", ")}. Try again in a minute, or type your own words on that beat.`,
                          );
                      } catch (e) {
                        onError((e as Error).message);
                      } finally {
                        setRetrying(false);
                      }
                    }}
                  >
                    {retrying ? (
                      <LoaderCircle className="spin" size={14} />
                    ) : (
                      <RefreshCw size={14} />
                    )}{" "}
                    Try the {lostCount} real diagram{lostCount === 1 ? "" : "s"}
                    /clip{lostCount === 1 ? "" : "s"} again
                  </button>
                )}
                {project.gate === "images" && missing > 0 && (
                  <button
                    className="secondary"
                    onClick={() => act(() => api.explainerRefresh(project.id))}
                  >
                    <RefreshCw size={14} /> Make the {missing} new picture
                    {missing === 1 ? "" : "s"}
                  </button>
                )}
                <span>
                  {project.gate === "images"
                    ? "On any picture: New picture, change its text, or use your own."
                    : project.gate === "voice"
                      ? "Days 4–7 are reserved for quota resets, listening and redoing weak takes."
                      : project.gate === "final"
                        ? "Watch from beginning to end. The YouTube title, description and tags are already on the Publish tab."
                        : "Edit weak lines, then press Check the script again to refresh the score."}
                </span>
              </div>
            </div>
          )}
          {workspaceTab === "voice" && (project.beat_count ?? 0) > 0 &&
            (["images", "voice", "final"].includes(project.gate ?? "") ||
              project.status === "completed") && (
              <MusicNeeds
                projectId={project.id}
                stamp={project.updated_at ?? ""}
              />
            )}
          {workspaceTab === "final" && (project.status === "completed" || kitWorking) && (
            <div className="ex-result">
              <video
                controls
                preload="metadata"
                src={api.explainerVideo(project.id)}
              />
              <div className="actions">
                <a
                  className="primary"
                  href={api.explainerVideo(project.id, true)}
                  download
                >
                  <Download size={14} /> Download the video
                </a>
              </div>
            </div>
          )}
          {workspaceTab === "publish" && (project.status === "completed" || kitWorking || !!project.final) && (
            <div className="ex-result publish-workspace">
              {kitWorking && (
                <div className="ex-gate kit-activity">
                  <strong>Remaking the publishing kit</strong>
                  <p>Your final video is safe. Publishing text and external-AI thumbnail prompts are being refreshed.</p>
                  <ul className="kit-log">
                    {(project.kit_log ?? []).map((item, index, all) => (
                      <li key={`${item.at}-${index}`}>
                        {index === all.length - 1 ? <LoaderCircle className="spin" size={13} /> : <Check size={13} />} {" "}
                        <small>{new Date(item.at).toLocaleTimeString()}</small> {item.text}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="actions publish-actions">
                <button
                  className="secondary"
                  disabled={kitWorking}
                  onClick={() => act(() => api.explainerPackage(project.id))}
                >
                  <RefreshCw size={14} /> Remake the publishing kit
                </button>
              </div>
              <VerticalShorts
                projectId={project.id}
                sections={sections.map((item) => item.heading)}
                stamp={project.updated_at ?? ""}
                channel={project.channel ?? "bink"}
                onError={onError}
              />
              <PublishPanel
                projectId={project.id}
                stamp={project.updated_at ?? ""}
                status={project.status}
                channel={project.channel ?? "bink"}
                warnings={project.package_warnings ?? []}
                kitWorking={kitWorking}
                onWrite={() => act(() => api.explainerPackage(project.id))}
                onText={() => {
                  api
                    .explainerYoutube(project.id)
                    .then(setMeta)
                    .catch(() => undefined);
                }}
              />
              {project.package_warnings?.map((warning) => (
                <p className="field-error" key={warning}>
                  {warning}
                </p>
              ))}
              {meta && (
                <>
                  {meta.strategy && (
                    <div className="ex-strategy">
                      <strong>
                        Strategy (a guess from the research, nobody can promise
                        views)
                      </strong>
                      <p>{meta.strategy}</p>
                      {meta.upload_time && (
                        <p>
                          <b>Best time to upload:</b> {meta.upload_time}
                        </p>
                      )}
                      {meta.category && (
                        <p>
                          <b>Category:</b> {meta.category}
                        </p>
                      )}
                    </div>
                  )}
                  <CopyField
                    label="Title options (first is the safest, then test the others)"
                    value={meta.titles
                      .map(
                        (t, i) =>
                          `${i + 1}. ${t}${meta.title_notes?.[i] ? `   (${meta.title_notes[i]})` : ""}`,
                      )
                      .join("\n")}
                    rows={6}
                  />
                  <CopyField
                    label="Description (chapters included)"
                    value={meta.description}
                    rows={12}
                  />
                  <CopyField
                    label="Tags (paste into the Tags box)"
                    value={meta.tags.join(", ")}
                    rows={4}
                  />
                  <CopyField
                    label="Hashtags (the first three show above the title)"
                    value={meta.hashtags.join(" ")}
                    rows={2}
                  />
                  <CopyField
                    label="Pinned comment"
                    value={meta.pinned_comment}
                    rows={2}
                  />
                  {meta.thumbnail_prompts &&
                    meta.thumbnail_prompts.length > 0 && (
                      <div className="ex-strategy">
                        <strong>Thumbnail prompts for your external image AI</strong>
                        <p>
                          This system does not generate thumbnail images. Attach
                          <code> studio_assets/channel_branding/channel_direction_1920x1080.png </code>
                          as the style reference, then attach the exact Bink pose
                          named inside the selected prompt and paste that prompt
                          into your image AI.
                        </p>
                        {meta.thumbnail_prompts.map((prompt, index) => (
                          <CopyField
                            key={index}
                            label={`Thumbnail prompt ${index + 1}`}
                            value={prompt}
                            rows={12}
                          />
                        ))}
                      </div>
                    )}
                  {meta.shorts_ideas && meta.shorts_ideas.length > 0 && (
                    <CopyField
                      label="Shorts to cut from this video"
                      value={meta.shorts_ideas
                        .map((idea) => `- ${idea}`)
                        .join("\n")}
                      rows={4}
                    />
                  )}
                </>
              )}
              {research && (
                <div className="ex-research">
                  <h3>Research behind this</h3>
                  {research.error && (
                    <p className="field-error">{research.error}</p>
                  )}
                  {research.suggestions.length > 0 && (
                    <>
                      <strong>What people type into YouTube</strong>
                      <div className="ex-chips">
                        {research.suggestions.slice(0, 20).map((item) => (
                          <span key={item}>{item}</span>
                        ))}
                      </div>
                    </>
                  )}
                  {research.videos.length > 0 && (
                    <>
                      <strong>Most-viewed videos on this topic</strong>
                      <ul>
                        {research.videos.map((video) => (
                          <li key={video.id}>
                            <a
                              href={video.url}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {video.title}
                            </a>{" "}
                            <small>
                              {video.views.toLocaleString()} views ·{" "}
                              {video.minutes} min · {video.channel}
                            </small>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
          {workspaceTab === "images" && script?.visual_bible && (
              <div className="visual-bible">
                <div className="section-title">
                  <div>
                    <h3>Visual bible</h3>
                  </div>
                </div>
                <p>
                  <strong>Art direction:</strong>{" "}
                  {script.visual_bible.art_direction}
                </p>
                <p>
                  <strong>Palette:</strong>{" "}
                  {script.visual_bible.palette.join(" · ")}
                </p>
                <p>
                  <strong>Lighting:</strong> {script.visual_bible.lighting}
                </p>
                <p>
                  <strong>Camera:</strong> {script.visual_bible.camera_language}
                </p>
                <details>
                  <summary>Continuity and forbidden details</summary>
                  <ul>
                    {[
                      ...script.visual_bible.continuity_rules,
                      ...script.visual_bible.forbidden.map(
                        (item) => `Never: ${item}`,
                      ),
                    ].map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </details>
              </div>
            )}
          {workspaceTab === "images" && script && (
              <CastPanel
                projectId={project.id}
                script={script}
                editable={
                  !working && (!project.gate || project.gate === "script")
                }
                onChanged={() => void reload(project.id, true)}
                onError={onError}
              />
            )}
          {script && ["script", "images", "voice"].includes(workspaceTab) && (
              <div className="ex-script">
                <div className="section-title">
                  <div>
                    <h3>
                      {workspaceTab === "script" ? "Script" : workspaceTab === "images" ? "Scene visuals" : "Beat sound design"}
                      {" "}({script.beats.length} beats)
                    </h3>
                    <p>
                      {workspaceTab === "script"
                        ? "Edit narration and review the story one section at a time."
                        : workspaceTab === "images"
                          ? "Review each picture, visual prompt and character direction."
                          : "Set ambience and sound effects against the narration."}
                    </p>
                  </div>
                </div>
                {sections.map((section, i) => (
                  <details key={i} open={i === 0}>
                    <summary>
                      {i + 1}. {section.heading}{" "}
                      <small>({section.beats.length})</small>
                    </summary>
                    {section.beats.map((beat) => (
                      <ExplainerBeat
                        mode={workspaceTab === "voice" ? "audio" : workspaceTab === "images" ? "visuals" : "script"}
                        sounds={workspaceTab === "voice" ? allSounds : undefined}
                        onSounds={() => void reload(project.id, true)}
                        key={`${beat.number}-${beat.text.length}-${beat.image_prompt.length}`}
                        projectId={project.id}
                        beat={beat}
                        editable={!working}
                        gate={project.gate ?? null}
                        pictureTools={workspaceTab === "images" &&
                          !working &&
                          (project.gate === "images" ||
                            project.status === "completed")
                        }
                        onSaved={() => void reload(project.id, true)}
                        onError={onError}
                      />
                    ))}
                  </details>
                ))}
              </div>
            )}
        </section>
      )}
      {!initialId && !showCreate && <section className="panel video-project-library">
        <div className="section-title">
          <h3>{short ? "Short projects" : "Long video projects"}</h3>
          {listState === "ready" && <small>{listed.length} {listed.length === 1 ? "project" : "projects"}</small>}
        </div>
        {listState === "loading" && <p role="status">Loading projects…</p>}
        {listState === "error" && <p role="status">{listError} {projects.length > 0 && "Showing the last loaded projects."} <button className="secondary" onClick={() => void refreshProjects()}>Retry</button></p>}
        {listState === "ready" && listed.length === 0 && <p>Use the new video button to start your first project.</p>}
        {listed.length > 0 && (
          <div className="video-project-table-scroll">
            <table className="video-project-table" aria-label={short ? "Short projects" : "Long video projects"}>
              <thead><tr>
                <th scope="col">Project</th>
                <th scope="col">Current step</th>
                <th scope="col">Status</th>
                <th scope="col">Progress</th>
                <th scope="col">Actions</th>
              </tr></thead>
              <tbody>{listed.map((item) => {
                const position = line.waiting.indexOf(item.id);
                const progress = Math.min(100, Math.max(0, item.progress ?? 0));
                return (
              <tr key={item.id}>
                <th scope="row">
                  <button className="video-project-open" onClick={() => onSelect(item.id)}>
                    {item.title || item.id} <ChevronRight size={16} aria-hidden="true" />
                  </button>
                  <small>{item.id} · {item.channel === "binkai" ? "Bink AI" : "Bink"}</small>
                </th>
                <td>
                  <strong>{videoSteps[item.stage] ?? (item.stage?.replaceAll("_", " ") || "—")}</strong>
                  {item.message && <small>{item.message}</small>}
                </td>
                <td>
                  <span className={`badge ${item.status}`}>{item.status.replaceAll("_", " ")}</span>
                  {position >= 0 && <small>#{position + 1} in queue</small>}
                </td>
                <td>
                  <div className="video-project-progress">
                    <progress value={progress} max={100} aria-label={`Progress for ${item.title}`} />
                    <span>{progress}%</span>
                  </div>
                </td>
                <td><div className="row-actions">
                {!line.active.includes(item.id) &&
                  (position >= 0 ||
                    ["paused", "cancelled", "failed"].includes(item.status)) && (
                    <>
                      <button
                        className="delete line-move"
                        title="Run next when a worker is free"
                        aria-label={`Run ${item.title} next`}
                        onClick={() => void moveUp(item.id, false)}
                      >
                        <ChevronsUp size={16} />
                      </button>
                      <button
                        className="delete line-move"
                        title="Prioritize at the next safe point"
                        aria-label={`Run ${item.title} now`}
                        onClick={() => void moveUp(item.id, true)}
                      >
                        <Play size={16} />
                      </button>
                    </>
                  )}
                {["queued", "running"].includes(item.status) ? (
                  <button
                    className="delete"
                    title="Cancel"
                    aria-label={`Cancel ${item.title}`}
                    onClick={() =>
                      confirm("Cancel this video while it is being made?") &&
                      void cancelItem(item.id)
                    }
                  >
                    <Square size={16} />
                  </button>
                ) : (
                  <button
                    className="delete"
                    title="Delete"
                    aria-label={`Delete ${item.title}`}
                    onClick={() => void removeProject(item.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                )}
                </div></td>
              </tr>
                );
              })}</tbody>
            </table>
          </div>
        )}
      </section>}
    </div>
  );
}

function Empty({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: () => void;
}) {
  return (
    <div className="empty">
      <span>
        <Clapperboard />
      </span>
      <h3>{title}</h3>
      <p>{text}</p>
      {action && (
        <button className="secondary" onClick={action}>
          Create video
        </button>
      )}
    </div>
  );
}
