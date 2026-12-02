import { useCallback, useEffect, useMemo, useState } from 'react'
import { Activity, AlertTriangle, BarChart3, Check, Clock3, Eye, Gauge, LoaderCircle, RefreshCw, Save, Users } from 'lucide-react'
import { api, type AnalyticsChannel, type AnalyticsDashboard as AnalyticsData } from '../api'

type Range = 'latest' | '7d' | '28d'

const compact = (value: number) => new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(value)
const duration = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`

function Sparkline({ values, label }: { values: number[]; label: string }) {
  const points = useMemo(() => {
    if (!values.length) return ''
    const max = Math.max(...values, 1)
    return values.map((value, index) => `${values.length === 1 ? 50 : index * 100 / (values.length - 1)},${44 - value * 40 / max}`).join(' ')
  }, [values])
  return <svg className="studio-chart" viewBox="0 0 100 48" role="img" aria-label={label} preserveAspectRatio="none"><defs><linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--accent)" stopOpacity=".32" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></linearGradient></defs>{points && <><polygon points={`0,48 ${points} 100,48`} fill="url(#chart-fill)" /><polyline points={points} fill="none" stroke="var(--accent)" strokeWidth="1.8" vectorEffect="non-scaling-stroke" /></>}</svg>
}

function RetentionChart({ points }: { points: { position: number; watch_ratio: number }[] }) {
  const polyline = points.map(point => `${point.position},${Math.max(2, 48 - point.watch_ratio * .46)}`).join(' ')
  return <div className="retention-chart"><svg viewBox="0 0 100 50" role="img" aria-label="Audience retention curve" preserveAspectRatio="none"><line x1="0" y1="25" x2="100" y2="25" className="chart-guide" /><polyline points={polyline} className="retention-line" /></svg><div><span>0%</span><span>Video position</span><span>100%</span></div></div>
}

function StudioMetrics({ video, onSaved }: { video: AnalyticsData['videos'][number]; onSaved: () => void }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ impressions: String(video.manual.impressions ?? ''), ctr: String(video.manual.ctr ?? ''), retention_30s: String(video.manual.retention_30s ?? ''), notes: video.manual.notes ?? '' })
  const save = async () => {
    setBusy(true)
    try {
      await api.saveStudioMetrics(video.id, {
        impressions: form.impressions ? Number(form.impressions) : undefined,
        ctr: form.ctr ? Number(form.ctr) : undefined,
        retention_30s: form.retention_30s ? Number(form.retention_30s) : undefined,
        notes: form.notes,
      })
      setOpen(false); onSaved()
    } finally { setBusy(false) }
  }
  return <div className="analytics-video-row"><div><a href={video.url} target="_blank" rel="noreferrer">{video.title}</a><small>{video.kind} · {video.published || 'not public yet'}</small></div><span>{compact(video.views)} views</span><span>{video.manual.ctr ? `${video.manual.ctr}% CTR` : 'CTR —'}</span><button className="icon-button" onClick={() => setOpen(value => !value)} aria-expanded={open} aria-label={`Edit Studio metrics for ${video.title}`}><Gauge size={15} /></button>{open && <div className="studio-metrics-form"><label>Impressions<input type="number" min="0" value={form.impressions} onChange={event => setForm({ ...form, impressions: event.target.value })} /></label><label>CTR %<input type="number" min="0" max="100" step="0.1" value={form.ctr} onChange={event => setForm({ ...form, ctr: event.target.value })} /></label><label>30s retention %<input type="number" min="0" max="100" step="0.1" value={form.retention_30s} onChange={event => setForm({ ...form, retention_30s: event.target.value })} /></label><label className="metric-notes">Notes<input value={form.notes} maxLength={500} onChange={event => setForm({ ...form, notes: event.target.value })} /></label><button className="primary" disabled={busy} onClick={() => void save()}>{busy ? <LoaderCircle className="spin" size={14} /> : <Save size={14} />} Save snapshot</button></div>}</div>
}

export default function AnalyticsDashboard() {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [range, setRange] = useState<Range>('28d')
  const [channels, setChannels] = useState<AnalyticsChannel[]>([])
  const [channel, setChannel] = useState('bink')
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const load = useCallback(async (refresh = false) => {
    setBusy(true); setError('')
    try { setData(await api.analyticsDashboard(refresh, channel)) } catch (reason) { setData(null); setError((reason as Error).message) } finally { setBusy(false) }
  }, [channel])
  useEffect(() => { void load() }, [load])
  useEffect(() => { api.analyticsChannels().then(setChannels).catch(() => setChannels([])) }, [])
  const channelTabs = channels.length > 1 ? <div className="range-tabs channel-tabs" role="group" aria-label="YouTube channel">{channels.map(item => <button key={item.id} className={channel === item.id ? 'active' : ''} onClick={() => setChannel(item.id)}>{item.name}{item.connected ? '' : ' (not connected)'}</button>)}</div> : null

  if (busy && !data) return <section className="analytics-shell loading">{channelTabs}<LoaderCircle className="spin" /><span>Loading channel intelligence…</span></section>
  if (error) return <section className="analytics-shell analytics-connect">{channelTabs}<AlertTriangle /><div><strong>Analytics could not load</strong><p>{error.split(/(https?:\/\/\S+?)(?=[,.]?\s|$)/).map((part, index) => /^https?:\/\//.test(part) ? <a key={index} href={part} target="_blank" rel="noreferrer">{part}</a> : part)}</p></div><button className="secondary" onClick={() => void load(true)}><RefreshCw size={14} /> Retry</button></section>
  if (!data?.analytics_ready) return <section className="analytics-shell analytics-connect">{channelTabs}<div className="connect-icon"><BarChart3 /></div><div><h2>{data?.needs_reconnect ? 'Reconnect YouTube Analytics' : 'Connect your YouTube channel'}</h2><p>{data?.message} Run <code>backend\.venv\Scripts\python backend\scripts\youtube_auth.py{channel === 'bink' ? '' : ` --channel ${channel}`}</code>, choose the channel owner account, then restart the backend.</p></div><span className="status-chip warning">{data?.connected ? 'Upload connected · analytics permission needed' : 'Not connected'}</span></section>

  const metrics = data.windows[range]
  return <section className="analytics-shell">
    <div className="analytics-head"><div>{channelTabs}<h2>{data.channel?.title || 'Channel performance'}</h2></div><div className="analytics-actions"><div className="range-tabs" role="group" aria-label="Analytics range">{(['latest', '7d', '28d'] as Range[]).map(item => <button key={item} className={range === item ? 'active' : ''} onClick={() => setRange(item)}>{item === 'latest' ? 'Latest day' : item}</button>)}</div><button className="icon-button" disabled={busy} onClick={() => void load(true)} aria-label="Refresh YouTube analytics">{busy ? <LoaderCircle className="spin" size={16} /> : <RefreshCw size={16} />}</button></div></div>
    <div className="analytics-kpis"><div><Eye /><span><strong>{compact(metrics.views)}</strong><small>Views</small></span></div><div><Clock3 /><span><strong>{compact(metrics.watch_hours)}h</strong><small>Watch time</small></span></div><div><Activity /><span><strong>{duration(metrics.average_view_duration)}</strong><small>Avg view duration</small></span></div><div><Gauge /><span><strong>{metrics.average_percentage_viewed.toFixed(1)}%</strong><small>Average viewed</small></span></div><div><Users /><span><strong>{metrics.subscribers >= 0 ? '+' : ''}{metrics.subscribers}</strong><small>Subscribers</small></span></div></div>
    <div className="analytics-grid"><article className="analytics-card wide"><div className="card-heading"><div><strong>Daily views</strong><small>Last 28 measured days</small></div><span>{compact(data.daily.reduce((sum, day) => sum + Number(day.views), 0))} total</span></div><Sparkline values={data.daily.map(day => Number(day.views))} label="Daily YouTube views" /></article><article className="analytics-card"><div className="card-heading"><div><strong>Traffic sources</strong><small>Where viewers discover you</small></div></div><div className="traffic-list">{data.traffic.map(source => { const max = Math.max(...data.traffic.map(item => Number(item.views)), 1); return <div key={source.insightTrafficSourceType}><span>{source.insightTrafficSourceType.replaceAll('_', ' ').toLowerCase().replace(/^\w/, c => c.toUpperCase())}</span><b>{compact(Number(source.views))}</b><i><em style={{ width: `${Number(source.views) * 100 / max}%` }} /></i></div>})}</div></article><article className="analytics-card"><div className="card-heading"><div><strong>Audience retention</strong><small>{data.retention.video_id ? 'Latest studio upload' : 'Publish a video to begin'}</small></div></div>{data.retention.points.length ? <RetentionChart points={data.retention.points} /> : <div className="empty-chart">Retention appears after YouTube processes enough views.</div>}</article></div>
    {(data.search_terms ?? []).length > 0 && <article className="analytics-card search-terms"><div className="card-heading"><div><strong>YouTube search terms</strong><small>The exact searches that discovered your channel</small></div></div><div className="search-term-grid">{(data.search_terms ?? []).map(term => <div key={term.insightTrafficSourceDetail}><span>{term.insightTrafficSourceDetail}</span><b>{compact(Number(term.views))} views</b></div>)}</div></article>}
    <div className="learning-grid">{data.learning.map(item => <article key={item.title} className={`learning-note ${item.tone}`}>{item.tone === 'good' ? <Check /> : item.tone === 'warn' ? <AlertTriangle /> : <Activity />}<div><strong>{item.title}</strong><p>{item.text}</p></div></article>)}</div>
    {data.videos.length > 0 && <article className="analytics-card video-performance"><div className="card-heading"><div><strong>Published from this studio</strong><small>CTR, impressions and 30-second retention can be copied from YouTube Studio.</small></div></div><div className="analytics-video-list">{data.videos.map(video => <StudioMetrics key={video.id} video={video} onSaved={() => void load(true)} />)}</div></article>}
  </section>
}
