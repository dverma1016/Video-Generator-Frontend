export type Project = {
  id: string; title: string; topic: string | null; genre: string; language: string;
  target_duration: number; actual_duration: number | null; resolution: string;
  visual_style: string; status: string; error_message: string | null;
  created_at: string; updated_at: string;
}

export type Scene = {
  id: number; scene_number: number; narration: string; visual_prompt: string;
  environment: string; emotion: string; camera_direction: string; image_path: string | null;
  duration: number | null; generation_status: string;
}

export type Job = {
  id: number; stage: string; status: string; progress: number; attempts: number;
  error_message: string | null; log_text: string; started_at: string | null; completed_at: string | null;
}

export type ProjectDetail = Project & { scenes: Scene[]; jobs: Job[]; characters: unknown[]; artifacts: unknown[] }

export type Settings = {
  gemini_text_model: string; gemini_tts_model: string; voice_engine: 'gemini' | 'edge';
  openai_image_model: string; openai_image_quality: 'low' | 'medium' | 'high'; sound_design: boolean;
  ffmpeg_executable: string; ffprobe_executable: string; fonts_dir: string; output_root: string;
}

export type YouTubeUploadProgress = { state: 'none' | 'uploading' | 'done' | 'failed'; sent: number; total: number; percent: number; speed: number; eta: number | null }
export type YouTubeStatus = {
  connected: boolean; privacy: string; channel?: string
  channel_label?: string; account_name?: string; login_ok?: boolean | null; login_expired?: boolean; login_problem?: string
}
export type PublishChoice = { title: string; description: string; tags: string[]; titles: string[]; title_notes: string[]; ready: boolean; uploaded?: YouTubeUpload | null }
export type YouTubeUpload = { id: string; url: string; privacy: string; note?: string }
export type UploadProgress = { loaded: number; total: number; percent: number }
export type ApiQuotaAccount = {
  number: number; configured: boolean; account: string; status: 'healthy' | 'exhausted' | 'missing'
  daily_neurons: number; used_neurons: number; remaining_neurons: number; used_percent: number
  successful_images: number; failed_requests: number; last_used: string | null; last_error: string | null; is_estimate: boolean
}
export type ApiQuotaProvider = {
  key: 'cloudflare' | 'gemini' | 'groq'; name: string; configured: boolean; status: 'healthy' | 'exhausted' | 'missing'
  unit: 'neurons' | 'requests'; limit: number | null; used: number; remaining: number | null; used_percent: number | null
  observed_requests?: number; successful_requests?: number; successful_images?: number; failed_requests: number
  last_used: string | null; last_error: string | null; exact: boolean; reset_hint?: string | null; note: string; account?: string
  models?: ApiQuotaModel[]
}
export type ApiQuotaModel = {
  model: string; calls: number; ok: number; tokens: number; status: 'available' | 'limited' | 'busy' | 'not_free'
  free_again_at: string | null; limit: number | null; limit_kind: string | null; used: number | null; remaining: number | null
  usage_reported?: boolean
}
export type ApiQuotaProfile = { number: number; name: string; status: 'healthy' | 'exhausted' | 'missing'; providers: ApiQuotaProvider[] }
export type ApiQuota = {
  service: string; model: string; date: string; timezone: string; reset_at: string; daily_neurons_per_account: number; note: string
  accounts: ApiQuotaAccount[]
  profiles: ApiQuotaProfile[]
  total: { daily_neurons: number; used_neurons: number; remaining_neurons: number; successful_images: number; available_accounts: number }
}

function responseError(status: number, detail: unknown, read: boolean) {
  if (typeof detail === 'string' && detail.trim()) return detail
  if (Array.isArray(detail)) {
    const messages = detail.flatMap(item => typeof item?.msg === 'string' ? [item.msg] : [])
    if (messages.length) return messages.join('. ')
  }
  if (status === 401 || status === 403) return 'The studio could not authorize this request. Check the studio connection or sign in again.'
  if ([502, 503, 504].includes(status)) return 'The studio backend is temporarily unavailable. Please try again.'
  if (status >= 500) return read
    ? 'The studio could not load this information. Please try again.'
    : 'The studio could not confirm this action. Refresh the project to check its status before trying again.'
  return `Request failed (${status}).`
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const read = !init?.method || init.method === 'GET' || init.method === 'HEAD'
  const headers = new Headers(init?.headers)
  if (!headers.has('accept')) headers.set('accept', 'application/json')
  if (!headers.has('content-type') && typeof init?.body === 'string') headers.set('content-type', 'application/json')
  const options = { ...init, headers, cache: 'no-store' } as const
  let response: Response
  try {
    response = await fetch(url, options)
  } catch {
    if (init?.signal?.aborted) throw init.signal.reason
    if (!read) throw new Error('The connection was interrupted. Refresh the project to check whether the action completed.')
    await new Promise(resolve => setTimeout(resolve, 350))
    try {
      response = await fetch(url, options)
    } catch {
      if (init?.signal?.aborted) throw init.signal.reason
      throw new Error('The studio connection was interrupted. Please try again.')
    }
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => null)
    throw new Error(responseError(response.status, payload?.detail, read))
  }
  if (response.status === 204) return undefined as T
  try {
    return await response.json() as T
  } catch {
    throw new Error(read
      ? 'The studio returned an incomplete response. Please try again.'
      : 'The response was incomplete. Refresh the project to check whether the action completed.')
  }
}

export type Catalog = {
  language?: string
  formats: { key: string; label: string; description: string; default_style: string; music: string; voice: string; accent: string }[]
  styles: { key: string; label: string }[]
  default_format: string
}

export type YouTubeDetails = {
  titles: string[]; description: string; hashtags: string[]; tags: string[]; pinned_comment: string; thumbnail_text: string
}

export type StoryIdea = { title: string; hook: string; why: string }

export type ClipOptions = {
  count: number; min_seconds: number; max_seconds: number
  resolution: string; background: string; ready: { groq_key: boolean; youtube_key: boolean }
}
export type ClipItem = { id: number; file: string; title: string; hook: string; label?: string; score: number; why: string; duration: number; description: string; start: number; end: number }
export type ClipMoment = { id: number; start: number; end: number; title: string; hook: string; label?: string; score: number; why: string; keep: boolean; text: string }
export type StudioVideo = { kind: 'long' | 'short'; id: string; title: string; megabytes: number }
export type ClipSummary = { id: string; title: string; status: string; stage: string; progress: number; message: string; source_kind: string; created_at: string; clip_count: number }
export type ClipProject = ClipSummary & { error?: string; clips: ClipItem[]; moments?: ClipMoment[]; gate?: 'moments' | 'clips' | null; uploads?: Record<string, YouTubeUpload>; resume_after?: string | null; manual_pause?: boolean; pause_requested?: boolean; cancel_requested?: boolean }

export type ExplainerOptions = {
  minutes: number; language: string; resolution: string; character: string; voice_engine: string; niche: string; short_resolution?: string
  channels?: { id: string; name: string; character: boolean; connected: boolean }[]
  ready: { gemini_key: boolean; groq_key: boolean; cloudflare: boolean; character_image: boolean }
}
export type ExplainerKit = YouTubeDetails & {
  title_notes?: string[]; thumbnails?: { text: string; scene: string; why: string }[]; thumbnail_prompts?: string[]; upload_time?: string; category?: string; shorts_ideas?: string[]; strategy?: string
}
export type ExplainerMusic = {
  moods: { mood: string; sections: number; folder: string; have: number; need_more: number; attribution: string; youtube: { mood: string; genre: string; feel: string } }[]
  used: string[]
  sounds?: { name: string; kind: 'background' | 'single'; times: number; folder: string; have: number; level?: number; status: 'available' | 'needed'; search: string }[]; sounds_planned?: boolean; synth?: boolean
  parts?: { index: number; heading: string; mood: string; track: string; options: string[] }[]; all_sounds?: { beds: string[]; singles: string[] }; all_moods?: string[]
}
export type VerticalShort = {
  id: string; updated_at?: string; kind: 'trailer' | 'part'; title: string; tease?: string; status: string; stage: string; progress: number; message: string; gate?: 'images' | null; beats: number[]; seconds?: number; duration?: number
  section?: number | null; youtube?: YouTubeUpload | null; images?: { done: number; total: number }; has_video?: boolean; resume_after?: string | null; error?: string | null
  pictures?: { number: number; text: string; ready: boolean; version: number }[]
}
export type ExplainerResearch = {
  seeds: string[]; suggestions: string[]; error: string; common_tags: string[]
  videos: { id: string; title: string; channel: string; views: number; published: string; minutes: number; url: string }[]
}
export type TopicAnalysis = {
  id: string; topic: string; created_at: string; verdict: 'strong' | 'promising' | 'needs_a_better_angle'; data_warning?: string
  scores: { demand: number; momentum: number; freshness: number; competition: number; opportunity: number }
  suggestions: string[]
  videos: { id: string; title: string; channel: string; views: number; published: string; days: number; views_per_day: number; minutes: number; url: string }[]
  sources: { title: string; url: string; summary: string; kind: string }[]
  strategy: { audience: string; unique_angle: string; title_promise: string; opening_hook: string; why_now: string; risks: string[]; research_questions: string[] }
}
export type QualityReport = {
  score: number; passed: boolean; available: boolean; critical_issues: string[]; fixes: string[]; strongest_moment: string
  categories: { name: string; score: number; finding: string }[]
}
export type VisualBible = { art_direction: string; palette: string[]; lighting: string; camera_language: string; depth_rules: string[]; locations: string[]; recurring_motifs: string[]; continuity_rules: string[]; forbidden: string[]; diagram_style: string }
export type FinalQc = { passed: boolean; requires_human_review: boolean; duration: number; checks: { name: string; ok: boolean; detail: string }[] }
export type AnalyticsWindow = { views: number; watch_hours: number; average_view_duration: number; average_percentage_viewed: number; subscribers: number; likes: number; comments: number; shares: number }
export type AnalyticsChannel = { id: string; name: string; character: boolean; connected: boolean }
export type AnalyticsDashboard = {
  connected: boolean; analytics_ready: boolean; needs_reconnect: boolean; message: string; generated_at: string; missing_scopes?: string[]
  channel?: { title: string; viewCount?: string; subscriberCount?: string; videoCount?: string }
  windows: Record<'latest' | '7d' | '28d', AnalyticsWindow>
  daily: { day: string; views: number; estimatedMinutesWatched: number; averageViewDuration: number; averageViewPercentage: number }[]
  traffic: { insightTrafficSourceType: string; views: number; estimatedMinutesWatched: number }[]
  search_terms: { insightTrafficSourceDetail: string; views: number; estimatedMinutesWatched: number }[]
  videos: { id: string; url: string; kind: string; project_id: string; title: string; published: string; views: number; likes: number; comments: number; manual: { impressions?: number; ctr?: number; retention_30s?: number; notes?: string } }[]
  retention: { video_id: string; points: { position: number; watch_ratio: number; relative: number }[] }
  learning: { tone: 'good' | 'warn' | 'info'; title: string; text: string }[]
}
export type ExplainerIdea = { title: string; hook: string; search?: string; score?: number; verdict?: string }
export type VideoFormat = 'long' | 'short'
export type ExplainerSummary = { id: string; title: string; status: string; stage: string; progress: number; message: string; minutes: number; seconds?: number; format?: VideoFormat; channel?: string; created_at: string }
export type ExplainerProject = ExplainerSummary & {
  updated_at?: string; topic: string; error?: string | null; resume_after?: string | null; beat_count?: number
  images?: { done: number; total: number }; voice?: { done: number; total: number }; final?: string; duration?: number
  gate?: 'script' | 'images' | 'voice' | 'final' | null; warnings?: string[]; package_warnings?: string[]; kit_busy?: boolean; kit_log?: { at: string; text: string }[]
  quality_score?: number | null; quality_passed?: boolean; final_qc?: FinalQc
  voice_blocks?: { index: number; beats: number[]; text: string; file: string; seconds: number; engine: string; model?: string }[]
  editing_summary?: { beats: number; animated: number; impact_moments: number; section_transitions: number; average_intensity: number }
}
export type EditingDecision = {
  beat: number; start: number; end: number; duration: number; text: string; reason: string; custom?: boolean
  motion: 'hold' | 'pan_left' | 'pan_right' | 'drift_up' | 'drift_down' | 'push_in' | 'pull_out' | 'impact'
  intensity: number; transition: 'cut' | 'soft_fade' | 'flash' | 'dip_black'
  grade: 'cinematic' | 'warm' | 'cool' | 'noir' | 'vivid'; atmosphere: 'clean' | 'film_grain' | 'vignette' | 'dramatic'
  emphasis: 'keyword' | 'number' | 'reveal' | 'question' | 'none'
}
export type EditingPlan = { version: number; source: string; style: string; generated: boolean; decisions: EditingDecision[]; summary: { beats: number; animated: number; impact_moments: number; section_transitions: number; average_intensity: number } }
export type ExplainerBeat = { sound?: { bed: string; sfx: string[] }; speaker?: string; text_flags?: string[]; stock_lost?: 'diagram' | 'video' | null; number: number; text: string; delivery: string; image_prompt: string; bink: string; impact: boolean; pause_before: number; section: number; image_ready: boolean; image_version?: number; image_b_ready?: boolean; image_b_version?: number; image_flag?: string; image_b_flag?: string; media?: 'image' | 'stock' | 'diagram'; stock_kind?: 'video' | 'image'; stock_query?: string; stock_ready?: boolean; stock_credit?: string; stock_page?: string }
export type CastPerson = { id: string; name: string; spoken_name: string; gender: string; age: string; look: string; beats: number[]; sheet_ready: boolean; sheet_version: number }
export type ExplainerScript = { title: string; title_hindi: string; hook: string; setting: string; mood: string; sections: { heading: string; summary: string; beats: unknown[] }[]; beats: ExplainerBeat[]; cast?: { people: CastPerson[]; lines: Record<string, string> }; cast_listed?: boolean; reviewed?: boolean; quality?: QualityReport | null; visual_bible?: VisualBible; topic_analysis?: TopicAnalysis | null }

export type ShortReview = {
  gate: 'script' | 'images' | 'voice' | null; approved: string[]; auto: boolean; resume_after?: string | null
  voice_parts: { index: number; beats: number[]; text: string; file: string; seconds: number; engine: string; model?: string }[]
}

export type ImageSlot = { name: string; kind: 'scene' | 'character'; required: boolean; label: string; prompt: string; exists: boolean }

async function uploadFile(url: string, file: File): Promise<void> {
  await request<unknown>(url, { method: 'PUT', body: file, headers: { 'Content-Type': file.type || 'application/octet-stream' } })
}

export const api = {
  apiQuota: () => request<ApiQuota>('/api/system/api-quota'),
  analyticsChannels: () => request<AnalyticsChannel[]>('/api/analytics/channels'),
  analyticsDashboard: (refresh = false, channel = 'bink') => request<AnalyticsDashboard>(`/api/analytics/dashboard?channel=${encodeURIComponent(channel)}${refresh ? '&refresh=true' : ''}`),
  saveStudioMetrics: (videoId: string, body: { impressions?: number; ctr?: number; retention_30s?: number; notes?: string }) => request<Record<string, unknown>>(`/api/analytics/videos/${encodeURIComponent(videoId)}/studio-metrics`, { method: 'PUT', body: JSON.stringify(body) }),
  explainerOptions: () => request<ExplainerOptions>('/api/explainer/options'),
  explainerTopics: (refresh = false, format: VideoFormat = 'long') => request<ExplainerIdea[]>(`/api/explainer/topics?format=${format}${refresh ? '&refresh=true' : ''}`),
  explainerAnalyzeTopic: (topic: string, format: VideoFormat = 'long', search = '') => request<TopicAnalysis>('/api/explainer/topics/analyze', { method: 'POST', body: JSON.stringify({ topic, format, search }) }),
  explainerProjects: () => request<ExplainerSummary[]>('/api/explainer/projects'),
  explainerProject: (id: string) => request<ExplainerProject>(`/api/explainer/projects/${id}`),
  explainerScript: (id: string) => request<ExplainerScript>(`/api/explainer/projects/${id}/script`),
  explainerEditingPlan: (id: string) => request<EditingPlan>(`/api/explainer/projects/${id}/editing-plan`),
  explainerUpdateEditing: (id: string, beat: number, body: Partial<Pick<EditingDecision, 'motion' | 'intensity' | 'transition' | 'grade' | 'atmosphere' | 'emphasis'>>) => request<EditingPlan>(`/api/explainer/projects/${id}/editing-plan/${beat}`, { method: 'PUT', body: JSON.stringify(body) }),
  explainerRenderEditing: (id: string) => request<ExplainerProject>(`/api/explainer/projects/${id}/editing-plan/render`, { method: 'POST' }),
  explainerImport: (script: string, autoApprove: boolean, format: VideoFormat, channel = 'bink') => request<ExplainerProject>('/api/explainer/projects/import', { method: 'POST', body: JSON.stringify({ script, auto_approve: autoApprove, format, channel }) }),
  explainerCreate: (body: object) => request<ExplainerProject>('/api/explainer/projects', { method: 'POST', body: JSON.stringify(body) }),
  explainerEditBeat: (id: string, number: number, body: object) => request<unknown>(`/api/explainer/projects/${id}/beats/${number}`, { method: 'PUT', body: JSON.stringify(body) }),
  explainerApprove: (id: string, force = false) => request<ExplainerProject>(`/api/explainer/projects/${id}/approve${force ? '?force=true' : ''}`, { method: 'POST' }),
  explainerRewind: (id: string, target: 'script' | 'images' | 'voice') => request<ExplainerProject>(`/api/explainer/projects/${id}/rewind`, { method: 'POST', body: JSON.stringify({ target }) }),
  explainerCancel: (id: string) => request<ExplainerProject>(`/api/explainer/projects/${id}/cancel`, { method: 'POST' }),
  explainerDelete: (id: string) => request<void>(`/api/explainer/projects/${id}`, { method: 'DELETE' }),
  explainerResume: (id: string) => request<ExplainerProject>(`/api/explainer/projects/${id}/resume`, { method: 'POST' }),
  explainerQueue: () => request<{ working: string | null; active?: string[]; waiting: string[] }>('/api/explainer/queue'),
  explainerRunNext: (id: string) => request<ExplainerProject>(`/api/explainer/projects/${id}/run-next`, { method: 'POST' }),
  explainerRunNow: (id: string) => request<ExplainerProject>(`/api/explainer/projects/${id}/run-now`, { method: 'POST' }),
  explainerRegenerate: (id: string, number: number, note = '') => request<ExplainerProject>(`/api/explainer/projects/${id}/beats/${number}/regenerate`, { method: 'POST', body: JSON.stringify({ note }) }),
  explainerUpload: (id: string, number: number, file: File) => uploadFile(`/api/explainer/projects/${id}/images/${number}`, file),
  explainerRefresh: (id: string) => request<ExplainerProject>(`/api/explainer/projects/${id}/refresh`, { method: 'POST' }),
  explainerRedoVoice: (id: string, index: number) => request<ExplainerProject>(`/api/explainer/projects/${id}/voice/${index}/redo`, { method: 'POST' }),
  explainerVoiceUrl: (id: string, index: number, stamp: number | string) => `/api/explainer/projects/${id}/voice/${index}?v=${stamp}`,
  uploadProgress: (key: string) => request<YouTubeUploadProgress>(`/api/explainer/upload-progress?key=${encodeURIComponent(key)}`),
  youtubeStatus: (channel = 'bink') => request<YouTubeStatus>(`/api/explainer/youtube-status?channel=${encodeURIComponent(channel)}`),
  explainerStockUrl: (id: string, number: number) => `/api/explainer/projects/${id}/stock/${number}`,
  explainerRetryReal: (id: string, number?: number, words = '') => request<{ found: number[]; failed: Record<string, string> }>(`/api/explainer/projects/${id}/stock/retry${number ? `?number=${number}&words=${encodeURIComponent(words)}` : ''}`, { method: 'POST' }),
  explainerStockFind: (id: string, number: number, query: string) => request<{ number: number }>(`/api/explainer/projects/${id}/beats/${number}/stock/find`, { method: 'POST', body: JSON.stringify({ query }) }),
  explainerClipUpload: (id: string, number: number, file: File) => uploadFile(`/api/explainer/projects/${id}/beats/${number}/clip`, file),
  explainerStockNew: (id: string, number: number) => request<ExplainerProject>(`/api/explainer/projects/${id}/beats/${number}/stock/new`, { method: 'POST' }),
  explainerStockReplace: (id: string, number: number) => request<ExplainerProject>(`/api/explainer/projects/${id}/beats/${number}/stock/replace`, { method: 'POST' }),
  explainerPublish: (id: string) => request<PublishChoice>(`/api/explainer/projects/${id}/publish`),
  explainerPublishSave: (id: string, body: Partial<Pick<PublishChoice, 'title' | 'description' | 'tags'>>) => request<PublishChoice>(`/api/explainer/projects/${id}/publish`, { method: 'PUT', body: JSON.stringify(body) }),
  explainerPublishRegenerate: (id: string, part: 'titles' | 'description' | 'tags') => request<PublishChoice>(`/api/explainer/projects/${id}/publish/regenerate`, { method: 'POST', body: JSON.stringify({ part }) }),
  explainerYoutubeUpload: (id: string, privacy: string, publishAt?: string) => request<YouTubeUpload>(`/api/explainer/projects/${id}/upload`, { method: 'POST', body: JSON.stringify({ privacy, publish_at: publishAt || null }) }),
  shortUpload: (id: string, privacy: string, publishAt?: string) => request<YouTubeUpload>(`/api/projects/${id}/upload?privacy=${privacy}${publishAt ? `&publish_at=${encodeURIComponent(publishAt)}` : ''}`, { method: 'POST' }),
  explainerYoutube: (id: string) => request<ExplainerKit>(`/api/explainer/projects/${id}/youtube`),
  explainerBeatSounds: (id: string, number: number, bed: string, sfx: string[]) => request<ExplainerMusic>(`/api/explainer/projects/${id}/beats/${number}/sounds`, { method: 'PUT', body: JSON.stringify({ bed, sfx }) }),
  explainerSoundLevel: (name: string, level: number) => request<Record<string, number>>('/api/explainer/sfx-level', { method: 'PUT', body: JSON.stringify({ name, level }) }),
  explainerChooseMusic: (id: string, body: { section: number; track?: string; mood?: string }) => request<ExplainerMusic>(`/api/explainer/projects/${id}/music`, { method: 'PUT', body: JSON.stringify(body) }),
  explainerMusicUrl: (mood: string, name: string) => `/api/explainer/music-file?mood=${encodeURIComponent(mood)}&name=${encodeURIComponent(name)}`,
  explainerFindCast: (id: string) => request<ExplainerProject>(`/api/explainer/projects/${id}/cast/find`, { method: 'POST' }),
  explainerEditCharacter: (id: string, characterId: string, body: { look?: string; new_sheet?: boolean }) => request<ExplainerProject>(`/api/explainer/projects/${id}/characters/${characterId}`, { method: 'PUT', body: JSON.stringify(body) }),
  explainerCharacterUrl: (id: string, characterId: string, version: number) => `/api/explainer/projects/${id}/characters/${characterId}?v=${version}`,
  explainerReviewScript: (id: string) => request<{ flags: Record<string, string[]>; quality: QualityReport }>(`/api/explainer/projects/${id}/script/review`, { method: 'POST' }),
  explainerFinalQc: (id: string) => request<FinalQc>(`/api/explainer/projects/${id}/qc`),
  verticalList: (id: string) => request<{ ready: boolean; shorts: VerticalShort[] }>(`/api/explainer/projects/${id}/shorts`),
  verticalCreate: (id: string, body: { kind: 'trailer' | 'part'; section?: number; auto_approve?: boolean }) => request<VerticalShort>(`/api/explainer/projects/${id}/shorts`, { method: 'POST', body: JSON.stringify(body) }),
  verticalGet: (id: string, shortId: string) => request<VerticalShort>(`/api/explainer/projects/${id}/shorts/${shortId}`),
  verticalApprove: (id: string, shortId: string) => request<VerticalShort>(`/api/explainer/projects/${id}/shorts/${shortId}/approve`, { method: 'POST' }),
  verticalNewPicture: (id: string, shortId: string, number: number) => request<VerticalShort>(`/api/explainer/projects/${id}/shorts/${shortId}/images/${number}/new`, { method: 'POST' }),
  verticalResume: (id: string, shortId: string) => request<VerticalShort>(`/api/explainer/projects/${id}/shorts/${shortId}/resume`, { method: 'POST' }),
  verticalPicture: (id: string, shortId: string, number: number, version: number) => `/api/explainer/projects/${id}/shorts/${shortId}/images/${number}?v=${version}`,
  verticalVideo: (id: string, shortId: string, download = false, stamp = '') => `/api/explainer/projects/${id}/shorts/${shortId}/video?${download ? 'download=true&' : ''}v=${encodeURIComponent(stamp)}`,
  verticalPublish: (id: string, shortId: string) => request<{ title: string; description: string; tags: string[]; uploaded: YouTubeUpload | null }>(`/api/explainer/projects/${id}/shorts/${shortId}/publish`),
  verticalPublishSave: (id: string, shortId: string, body: { title: string; description: string; tags: string[] }) => request<{ title: string; description: string; tags: string[]; uploaded: YouTubeUpload | null }>(`/api/explainer/projects/${id}/shorts/${shortId}/publish`, { method: 'PUT', body: JSON.stringify(body) }),
  verticalUpload: (id: string, shortId: string, body: { privacy?: string; publish_at?: string | null }) => request<YouTubeUpload>(`/api/explainer/projects/${id}/shorts/${shortId}/upload`, { method: 'POST', body: JSON.stringify(body) }),
  explainerPlanSounds: (id: string) => request<ExplainerMusic>(`/api/explainer/projects/${id}/sounds/plan`, { method: 'POST' }),
  explainerMusic: (id: string) => request<ExplainerMusic>(`/api/explainer/projects/${id}/music`),
  explainerResearch: (id: string) => request<ExplainerResearch>(`/api/explainer/projects/${id}/research`),
  explainerPackage: (id: string) => request<ExplainerProject>(`/api/explainer/projects/${id}/package`, { method: 'POST' }),
  explainerImage: (id: string, number: number, stamp: number | string) => `/api/explainer/projects/${id}/images/${number}?v=${stamp}`,
  explainerVideo: (id: string, download = false) => `/api/explainer/projects/${id}/video${download ? '?download=true' : ''}`,
  clipOptions: () => request<ClipOptions>('/api/clips/options'),
  clipProjects: () => request<ClipSummary[]>('/api/clips/projects'),
  clipProject: (id: string) => request<ClipProject>(`/api/clips/projects/${id}`),
  clipCreate: (body: object) => request<ClipProject>('/api/clips/projects', { method: 'POST', body: JSON.stringify(body) }),
  clipFile: (id: string, name: string) => `/api/clips/projects/${id}/files/${name}`,
  clipStudioVideos: () => request<StudioVideo[]>('/api/clips/studio-videos'),
  clipUpload: (file: File, onProgress?: (progress: UploadProgress) => void) => new Promise<{ path: string; name: string; megabytes: number }>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `/api/clips/upload?name=${encodeURIComponent(file.name)}`)
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream')
    xhr.upload.addEventListener('progress', event => {
      const total = event.lengthComputable && event.total > 0 ? event.total : file.size
      const loaded = Math.min(event.loaded, total)
      onProgress?.({ loaded, total, percent: total > 0 ? Math.min(100, Math.round(loaded * 100 / total)) : 0 })
    })
    xhr.addEventListener('load', () => {
      let payload: { path?: string; name?: string; megabytes?: number; detail?: string } = {}
      try { payload = JSON.parse(xhr.responseText || '{}') as typeof payload } catch { /* handled below */ }
      if (xhr.status >= 200 && xhr.status < 300 && payload.path && payload.name && typeof payload.megabytes === 'number') {
        onProgress?.({ loaded: file.size, total: file.size, percent: 100 })
        resolve(payload as { path: string; name: string; megabytes: number })
      } else {
        reject(new Error(payload.detail || `Upload failed (${xhr.status || 'network error'})`))
      }
    })
    xhr.addEventListener('error', () => reject(new Error('Upload failed because the network connection was interrupted.')))
    xhr.addEventListener('abort', () => reject(new Error('Upload was cancelled.')))
    onProgress?.({ loaded: 0, total: file.size, percent: 0 })
    xhr.send(file)
  }),
  clipPause: (id: string) => request<ClipProject>(`/api/clips/projects/${id}/pause`, { method: 'POST' }),
  clipCancel: (id: string) => request<ClipProject>(`/api/clips/projects/${id}/cancel`, { method: 'POST' }),
  clipDelete: (id: string) => request<void>(`/api/clips/projects/${id}`, { method: 'DELETE' }),
  clipResume: (id: string) => request<ClipProject>(`/api/clips/projects/${id}/resume`, { method: 'POST' }),
  clipApprove: (id: string) => request<ClipProject>(`/api/clips/projects/${id}/approve`, { method: 'POST' }),
  clipMoments: (id: string, moments: ClipMoment[]) => request<ClipProject>(`/api/clips/projects/${id}/moments`, { method: 'PUT', body: JSON.stringify({ moments: moments.map(({ id: momentId, start, end, title, hook, label, keep }) => ({ id: momentId, start, end, title, hook, label: label ?? '', keep })) }) }),
  clipRedo: (id: string, momentId: number, start: number, end: number) => request<ClipProject>(`/api/clips/projects/${id}/clips/${momentId}/redo`, { method: 'POST', body: JSON.stringify({ start, end }) }),
  clipPublishDefaults: (id: string, momentId: number) => request<{ title: string; description: string; tags: string[]; uploaded: YouTubeUpload | null}>(`/api/clips/projects/${id}/clips/${momentId}/publish`),
  clipYoutubeUpload: (id: string, momentId: number, body: { title: string; description: string; tags: string[]; privacy?: string; publish_at?: string | null }) => request<YouTubeUpload>(`/api/clips/projects/${id}/clips/${momentId}/upload`, { method: 'POST', body: JSON.stringify(body) }),
  clipThumbUrl: (id: string, momentId: number, number: number, version: number) => `/api/clips/projects/${id}/files/thumb_${String(momentId).padStart(2, '0')}_${number}.jpg?v=${version}`,
  clipPreviewUrl: (id: string, start: number, end: number) => `/api/clips/projects/${id}/preview?start=${start}&end=${end}`,
  ideas: (genre: string, refresh = false, language = '') => request<StoryIdea[]>(`/api/ideas?genre=${encodeURIComponent(genre)}${language ? `&language=${language}` : ''}${refresh ? '&refresh=true' : ''}`),
  images: (id: string) => request<ImageSlot[]>(`/api/projects/${id}/images`),
  uploadImage: (id: string, name: string, file: File) => uploadFile(`/api/projects/${id}/images/${name}`, file),
  imageUrl: (id: string, name: string, stamp: number) => `/api/projects/${id}/images/${name}?v=${stamp}`,
  projects: () => request<Project[]>('/api/projects'),
  project: (id: string) => request<ProjectDetail>(`/api/projects/${id}`),
  create: (body: object) => request<Project>('/api/projects', { method: 'POST', body: JSON.stringify(body) }),
  shortImport: (body: object) => request<Project>('/api/projects/import', { method: 'POST', body: JSON.stringify(body) }),
  review: (id: string) => request<ShortReview>(`/api/projects/${id}/review`),
  approve: (id: string) => request<Job>(`/api/projects/${id}/approve`, { method: 'POST' }),
  regeneratePicture: (id: string, name: string) => request<Job>(`/api/projects/${id}/images/${name}/regenerate`, { method: 'POST' }),
  redoShortVoice: (id: string, index: number) => request<Job>(`/api/projects/${id}/voice/${index}/redo`, { method: 'POST' }),
  shortVoiceUrl: (id: string, index: number, version: string) => `/api/projects/${id}/voice/${index}?v=${encodeURIComponent(version)}`,
  generate: (id: string) => request<Job>(`/api/projects/${id}/generate`, { method: 'POST' }),
  retry: (id: string) => request<Job>(`/api/projects/${id}/retry`, { method: 'POST' }),
  editShort: (id: string) => request<Job>(`/api/projects/${id}/edit`, { method: 'POST' }),
  addShortImages: (id: string) => request<Job>(`/api/projects/${id}/more-images`, { method: 'POST' }),
  cancel: (id: string) => request<Job>(`/api/projects/${id}/cancel`, { method: 'POST' }),
  progress: (id: string) => request<Job>(`/api/projects/${id}/progress`),
  updateScene: (id: number, body: object) => request<Scene>(`/api/scenes/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  regenerateScene: (id: number) => request<Job>(`/api/scenes/${id}/regenerate`, { method: 'POST' }),
  formats: () => request<Catalog>('/api/formats'),
  youtube: (id: string) => request<YouTubeDetails>(`/api/projects/${id}/youtube`),
  regenerateYoutube: (id: string) => request<YouTubeDetails>(`/api/projects/${id}/youtube`, { method: 'POST' }),
  deleteProject: (id: string) => request<void>(`/api/projects/${id}`, { method: 'DELETE' }),
  settings: () => request<Settings>('/api/settings'),
  saveSettings: (body: Settings) => request<Settings>('/api/settings', { method: 'PUT', body: JSON.stringify(body) }),
  diagnostics: () => request<Record<string, any>>('/api/system/diagnostics'),
}

