import {
  BarChart3, Check, CircleDashed, Clock3, Download, FileText, Headphones, Images,
  LoaderCircle, LockKeyhole, Mic, Pause, Scissors, Search, ShieldCheck,
  TriangleAlert, Upload,
} from 'lucide-react'
import type { ComponentType, ReactNode } from 'react'
import type { ClipProject, ExplainerProject } from '../api'

type StepState = 'done' | 'current' | 'pending' | 'blocked'
type Metric = { label: string; value: ReactNode }
type Step = { key: string; label: string; detail: string; icon: ComponentType; metrics?: Metric[] }

const clean = (value?: string | null) => value?.replaceAll('_', ' ') || 'Not available yet'
const count = (done?: number, total?: number) =>
  typeof done === 'number' && typeof total === 'number' ? `${done} / ${total}` : 'Waiting'

const videoActive = (project: ExplainerProject | null) => {
  if (!project) return 'research'
  if (project.status === 'completed') return 'publish'
  if (project.gate) return project.gate === 'script' ? 'script' : project.gate
  if (project.stage.includes('script')) return 'script'
  if (project.stage.includes('image') || project.stage.includes('visual')) return 'images'
  if (project.stage.includes('voice')) return 'voice'
  if (['editing', 'rendering', 'sound', 'final', 'qc'].some(stage => project.stage.includes(stage))) return 'final'
  if (['package', 'publish', 'upload'].some(stage => project.stage.includes(stage))) return 'publish'
  return 'research'
}

const clipActive = (project: ClipProject | null) => {
  if (!project) return 'source'
  if (project.status === 'completed') return 'publish'
  if (project.gate) return project.gate
  if (project.stage === 'transcript') return 'transcript'
  if (project.stage === 'moments') return 'moments'
  if (['rendering', 'thumbnails', 'review'].includes(project.stage)) return 'clips'
  if (['publish', 'upload'].includes(project.stage)) return 'publish'
  return 'source'
}

const statusCopy = (state: StepState, projectStatus?: string, gate?: boolean) => {
  if (state === 'done') return 'Complete'
  if (state === 'blocked') {
    if (projectStatus === 'failed') return 'Needs attention'
    if (projectStatus === 'paused') return 'Paused'
    if (projectStatus === 'cancelled') return 'Cancelled'
  }
  if (state === 'current') return !projectStatus ? 'Ready to start' : gate ? 'Your review' : 'In progress'
  return 'Up next'
}

function MetricList({ metrics }: { metrics?: Metric[] }) {
  if (!metrics?.length) return null
  return <dl className="production-step-data">{metrics.map(metric => (
    <div key={metric.label}><dt>{metric.label}</dt><dd>{metric.value}</dd></div>
  ))}</dl>
}

function Steps({ steps, active, finished, status, progress, message, label, note, gate }: {
  steps: Step[]; active: string; finished: boolean; status?: string; progress: number;
  message: string; label: string; note: string; gate?: string | null
}) {
  const current = Math.max(0, steps.findIndex(step => step.key === active))
  const stopped = ['failed', 'paused', 'cancelled'].includes(status || '')
  const CurrentIcon = steps[current]?.icon ?? CircleDashed
  const safeProgress = Math.max(0, Math.min(100, Math.round(progress || 0)))

  return <section className="production-monitor" aria-label={label}>
    <header className="production-monitor-head">
      <div className={`production-live-icon ${stopped ? 'blocked' : ''}`}>
        {stopped ? <Pause /> : finished ? <Check /> : <CurrentIcon />}
      </div>
      <div className="production-live-copy">
        <span className="production-kicker">{finished ? 'Production complete' : stopped ? clean(status) : status ? 'Live production' : 'Production workflow'}</span>
        <h2>{finished ? 'Ready to publish' : status ? steps[current]?.label : 'Ready to begin'}</h2>
        <p>{message}</p>
      </div>
      <div className="production-overall">
        <div><span>Overall progress</span><strong>{safeProgress}%</strong></div>
        <div className="production-progress-track" role="progressbar" aria-valuenow={safeProgress} aria-valuemin={0} aria-valuemax={100} aria-label="Overall production progress">
          <span style={{ width: `${safeProgress}%` }} />
        </div>
        <small>Step {Math.min(current + 1, steps.length)} of {steps.length}</small>
      </div>
    </header>

    <div className="production-step-grid">
      {steps.map((step, index) => {
        const state: StepState = finished || index < current ? 'done' : index === current ? stopped ? 'blocked' : 'current' : 'pending'
        const Icon = step.icon
        return <article key={step.key} className={`production-step-card ${state}`} aria-current={state === 'current' || state === 'blocked' ? 'step' : undefined}>
          <div className="production-step-top">
            <span className="production-step-number">{String(index + 1).padStart(2, '0')}</span>
            <span className={`production-state ${state}`}>
              {state === 'done' && <Check />}{state === 'current' && (status ? <LoaderCircle className="spin" /> : <CircleDashed />)}
              {state === 'blocked' && <TriangleAlert />}{state === 'pending' && <LockKeyhole />}
              {statusCopy(state, status, state === 'current' && gate === step.key)}
            </span>
          </div>
          <div className="production-step-title"><span><Icon /></span><div><h3>{step.label}</h3><p>{step.detail}</p></div></div>
          <MetricList metrics={step.metrics} />
          {index < steps.length - 1 && <span className="production-connector" aria-hidden="true" />}
        </article>
      })}
    </div>

    <footer className="production-monitor-foot">
      <span><BarChart3 /> {note}</span><span><Clock3 /> Progress updates automatically</span>
    </footer>
  </section>
}

function videoSteps(project: ExplainerProject | null, short: boolean): Step[] {
  const quality = typeof project?.quality_score === 'number'
    ? `${project.quality_score}/100${project.quality_passed === false ? ' · Fixes needed' : ''}` : 'Runs after writing'
  const qcValue = project?.final_qc
    ? `${project.final_qc.checks.filter(check => check.ok).length} / ${project.final_qc.checks.length} checks` : 'Not run yet'
  return [
    { key: 'research', label: 'Research', detail: 'Demand, evidence & angle', icon: Search, metrics: [
      { label: 'Topic', value: project?.topic || project?.title || 'Choose a topic' },
      { label: 'Format', value: short ? 'Vertical short' : project?.minutes ? `${project.minutes} min long video` : 'Long video' },
    ] },
    { key: 'script', label: 'Script', detail: 'Story structure & quality gate', icon: FileText, metrics: [
      { label: 'Script units', value: project?.beat_count ? `${project.beat_count} beats` : 'Waiting' },
      { label: 'Quality', value: quality },
    ] },
    { key: 'images', label: 'Visuals', detail: short ? '9:16 scenes & continuity' : 'Master scenes & continuity', icon: Images, metrics: [
      { label: 'Generated', value: count(project?.images?.done, project?.images?.total) },
      { label: 'Review', value: project?.gate === 'images' ? 'Waiting for you' : 'Automatic checks' },
    ] },
    { key: 'voice', label: 'Voice', detail: 'Narration, timing & emotion', icon: Headphones, metrics: [
      { label: 'Rendered', value: count(project?.voice?.done, project?.voice?.total) },
      { label: 'Voice parts', value: project?.voice_blocks?.length ? `${project.voice_blocks.length} blocks` : 'Waiting' },
    ] },
    { key: 'final', label: 'Final QC', detail: 'Sound, render & validation', icon: ShieldCheck, metrics: [
      { label: 'Quality checks', value: qcValue },
      { label: 'Result', value: project?.final_qc ? project.final_qc.passed ? 'Passed' : 'Review needed' : 'Waiting' },
    ] },
    { key: 'publish', label: 'Publish', detail: 'Package, metadata & upload', icon: Upload, metrics: [
      { label: 'Video', value: project?.final || project?.status === 'completed' ? 'Ready' : 'Waiting' },
      { label: 'Warnings', value: project?.package_warnings?.length ? `${project.package_warnings.length} to review` : 'None' },
    ] },
  ]
}

const clipSteps = (project: ClipProject | null): Step[] => {
  const moments = project?.moments ?? []
  const kept = moments.filter(moment => moment.keep).length
  const uploaded = Object.keys(project?.uploads ?? {}).length
  return [
    { key: 'source', label: 'Source', detail: 'Original video intake', icon: Download, metrics: [
      { label: 'Source', value: clean(project?.source_kind) }, { label: 'Project', value: project?.title || 'Select a video' },
    ] },
    { key: 'transcript', label: 'Transcript', detail: 'Every word precisely timed', icon: Mic, metrics: [
      { label: 'Status', value: project && clipActive(project) !== 'source' ? 'Prepared' : 'Waiting' }, { label: 'Next', value: 'Find strongest moments' },
    ] },
    { key: 'moments', label: 'Moments', detail: 'AI selection & your approval', icon: Search, metrics: [
      { label: 'Found', value: moments.length ? `${moments.length} moments` : 'Waiting' }, { label: 'Selected', value: moments.length ? `${kept} kept` : 'Waiting' },
    ] },
    { key: 'clips', label: 'Clips', detail: 'Vertical edit, captions & review', icon: Scissors, metrics: [
      { label: 'Rendered', value: project?.clips?.length ? `${project.clips.length} clips` : 'Waiting' }, { label: 'Review', value: project?.gate === 'clips' ? 'Waiting for you' : 'Automatic checks' },
    ] },
    { key: 'publish', label: 'Publish', detail: 'Titles, thumbnails & upload', icon: Upload, metrics: [
      { label: 'Uploads', value: uploaded ? `${uploaded} published` : 'Not uploaded' }, { label: 'Package', value: project?.status === 'completed' ? 'Ready' : 'Waiting' },
    ] },
  ]
}

export default function ProductionStepper({ project, short = false }: { project: ExplainerProject | null; short?: boolean }) {
  return <Steps steps={videoSteps(project, short)} active={videoActive(project)} finished={project?.status === 'completed'}
    status={project?.status} progress={project?.progress ?? 0} message={project?.message || 'Create a project to start the production workflow.'}
    label={short ? 'Short video production stages' : 'Long video production stages'} note="Performance data feeds the next research brief" gate={project?.gate} />
}

export function ClipStepper({ project }: { project: ClipProject | null }) {
  return <Steps steps={clipSteps(project)} active={clipActive(project)} finished={project?.status === 'completed'} status={project?.status}
    progress={project?.progress ?? 0} message={project?.message || 'Add a source video to begin making clips.'} label="Clip Shorts production stages"
    note="Every approval keeps you in control of the final result" gate={project?.gate} />
}
