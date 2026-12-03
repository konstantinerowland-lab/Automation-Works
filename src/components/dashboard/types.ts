export type Stage = 'idea_review' | 'script' | 'compliance' | 'produce' | 'qc' | 'final_review' | 'scheduled' | 'posted' | 'rejected' | 'failed';

export interface HistoryItem { agent: string; text: string; at: string }

export interface Video {
  id: string; code: string; stage: Stage; stageName: string; status: string;
  title: string; service: string; industry: string; rewrites: number; createdDay: string; updatedAt: string;
  /** "story": the story explainer (main format). "cartoon": AI-animated cartoon episode (costs more). "explainer": the code-drawn illustrated explainer. */
  style: Style;
  /** Story explainers: the story's shape, hook style and the fictional business it follows. */
  arc?: string; hookStyle?: string; business?: string;
  /** Estimated total cost of making it in its style (micro-dollars). */
  estimate: number;
  gag?: string;
  /** Set while a cartoon waits for budget: what it needs (micro-dollars). */
  budgetNeed?: number | null;
  hook?: string; shows?: string; format?: string;
  /** Story ideas: the spine the story is written from, and the story editor's score of the Strategist's first version (1 to 10). */
  thesis?: string; beats?: string; twist?: string; payoff?: string; editorScore?: number | null;
  scenes: Scene[] | null;
  captions: { instagram: string; tiktok: string; youtubeTitle: string; youtubeDescription: string } | null;
  hashtags: { instagram: string[]; tiktok: string[] } | null;
  durationSeconds: number | null;
  links: Record<'instagram' | 'tiktok' | 'youtube', string> | null;
  slot: string | null; platforms: string[] | null;
  compliance: { pass: boolean; problems?: { where: string; quote: string; rule: string; fix?: string }[]; checkedBy?: string } | null;
  notes: { from: string; text: string }[];
  previewUrl: string | null;
  qc: { attempt: number; pass?: boolean; skipped?: boolean; redoing?: boolean; shots?: { scene: number; pass: boolean; problems: { category: string; detail: string }[] }[] } | null;
  cost: number; leads: number;
  history: HistoryItem[];
}

export type Style = 'story' | 'cartoon' | 'explainer';

/** A scene of any style: explainers and cartoons use onScreen/visual, stories use kind/label/lines. */
export interface Scene {
  voiceover: string; onScreen?: string; visual?: string;
  kind?: string; label?: string; lines?: { text: string; amount?: number; flag?: string }[]; count?: number; amount?: number;
}

export interface Agent {
  key: string; name: string; role: string; status: string; task: string; progress: number; videoId: string | null; updatedAt: string | null;
}

export interface DashState {
  email: string; now: string; paused: boolean; dailyTarget: number;
  connections: { voice: boolean; clips: boolean; render: boolean; posting: boolean };
  spend: {
    today: number; month: number; dailyCap: number; monthlyCap: number; monthlyCapUsd: number;
    warning: boolean; dailyStopped: boolean; monthlyStopped: boolean; averagePerVideo: number | null;
    services: { key: string; name: string; use: string; today: number; month: number }[];
  };
  agents: Agent[];
  videos: Video[];
  events: { videoId: string | null; agent: string; text: string; at: string; title: string | null }[];
  learning: Learning;
  videoPlan: VideoPlan;
}

export interface VideoPlan {
  mainStyle: 'story' | 'explainer'; storyDirection?: 'scenes' | 'editorial'; videosPerDay: number; cartoonsPerDay: number; quality: '480p' | '720p';
  perStyle: { story: number; editorial?: number; explainer: number; cartoon480: number; cartoon720: number };
  perDay: number; perMonth: number; cartoonsThatFit: number;
  look: { styleRef: string; music: string; styleRefFromEnv: boolean; musicFromEnv: boolean };
  styles: { key: Style; name: string }[];
  cast: { industry: string; url: string }[];
  /** Story pictures drawn so far (once per industry, reused by every story). */
  pictures: { industry: string; kind: string; url: string }[];
}

export interface Lesson {
  id: string; text: string; status: 'proposed' | 'active' | 'skipped' | 'dismissed' | 'retired';
  source: 'seed' | 'review' | 'you'; note: string; reason: string; videoId: string | null; updatedAt: string;
}

export interface Learning {
  lessons: Lesson[];
  drafting: number;
  analyst: { learnings: string; updatedAt: string | null };
  qc: {
    categories: { key: string; name: string; thisWeek: number; lastWeek: number; last30: number }[];
    thisWeek: { shots: number; failed: number }; lastWeek: { shots: number; failed: number }; last30: { shots: number; failed: number };
    recent: { videoId: string; scene: number; attempt: number; categories: string[]; detail: string; at: string; title: string | null }[];
  };
}

/** Micro-dollars to a currency string, e.g. 4100000 -> USD 4.10 shown with the local currency sign. */
const fmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const money = (micros: number | null | undefined) => (micros == null ? '—' : fmt.format(micros / 1_000_000));

export const timeAgo = (iso: string | null, now: string) => {
  if (!iso) return '';
  const s = Math.max(0, (Date.parse(now) - Date.parse(iso)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });
};

export const AGENT_LOOK: Record<string, { initials: string; color: string; ink: string }> = {
  strategist: { initials: 'ST', color: '#B79CFF', ink: '#24104D' },
  scriptwriter: { initials: 'SW', color: '#8FA8FF', ink: '#0E1F5C' },
  producer: { initials: 'PR', color: '#5FD6E3', ink: '#053A40' },
  compliance: { initials: 'CO', color: '#FF9B7A', ink: '#4A1406' },
  publisher: { initials: 'PU', color: '#6FDFA3', ink: '#0A3D22' },
  analyst: { initials: 'AN', color: '#C9D0DE', ink: '#1B2233' },
  you: { initials: 'YOU', color: '#FFB547', ink: '#3D2600' },
};

export const STATUS_LABEL: Record<string, string> = {
  working: 'Working', waiting: 'Waiting on you', idle: 'Idle', paused: 'Paused', setup: 'Needs setup', error: 'Retrying',
};
