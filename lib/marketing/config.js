// Settings for the marketing dashboard (agents that plan, make and post short videos).
// Every value can be overridden with an environment variable in Vercel.
// Money is kept in micro-dollars (1 USD = 1,000,000) so totals never drift.

export const USD = 1_000_000;
export const TIME_ZONE = process.env.MARKETING_TIME_ZONE || 'America/Toronto';

const num = (name, fallback) => {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && v > 0 ? v : fallback;
};

/** Default spending cap in USD for a calendar month. The owner can change it on the dashboard. */
export const DEFAULT_MONTHLY_CAP_USD = num('MARKETING_MONTHLY_CAP_USD', 200);
/** Share of the monthly cap that triggers a warning on the dashboard and by email. */
export const WARN_AT = 0.8;
/** Videos per day once fully running. */
export const DAILY_TARGET = Math.round(num('MARKETING_DAILY_TARGET', 10));
/** Extra ideas proposed each morning so a few can be rejected. */
export const EXTRA_IDEAS = 2;
/** Hour of the day (local time) the Strategist proposes ideas. */
export const IDEAS_HOUR = Math.round(num('MARKETING_IDEAS_HOUR', 7));
/** How many times Compliance may send a video back before it is marked failed. */
export const MAX_REWRITES = 2;

/** Which Claude model each agent uses. Chosen for cost: Sonnet for writing, Haiku for checks. */
export const MODELS = {
  // Ideas and story scripts are what make people watch, so they get the strongest model (Dec 2026).
  strategist: process.env.MARKETING_MODEL_STRATEGIST || 'claude-opus-5-5',
  scriptwriter: process.env.MARKETING_MODEL_SCRIPTWRITER || 'claude-sonnet-5-5',
  storywriter: process.env.MARKETING_MODEL_STORYWRITER || 'claude-opus-5-5',
  // Scores every story idea and script against the rubric in story-craft.js and rewrites weak ones.
  editor: process.env.MARKETING_MODEL_EDITOR || 'claude-opus-5-5',
  // Directs a finished story for the stage template (visual plan). Sonnet keeps it to a few cents.
  director: process.env.MARKETING_MODEL_DIRECTOR || 'claude-sonnet-5-5',
  compliance: process.env.MARKETING_MODEL_COMPLIANCE || 'claude-haiku-5-5',
  analyst: process.env.MARKETING_MODEL_ANALYST || 'claude-haiku-5-5',
  // Looks at frames of every finished shot (vision). Haiku keeps a check to a fraction of a cent.
  qc: process.env.MARKETING_MODEL_QC || 'claude-haiku-5-5',
};

/** Quality check after rendering: frames sampled per shot, and how many redos a video gets. */
export const QC = {
  framesPerShot: 3,              // near the start, middle and end of each shot
  maxRedos: 1,                   // a failed shot is redone once; after that you decide
  imageMaxTokens: 4800,          // worst-case tokens per image (high-resolution models), used to reserve budget
};

/** Room for the shot check's answer: a long story (18+ shots) cut off at a flat 2,500 tokens. */
export const qcMaxTokens = (shots) => Math.min(16000, 1500 + Math.max(1, Math.ceil(Number(shots) || 0)) * 350);

/** How the lessons playbook and the Analyst behave. */
export const LEARNING = {
  maxActiveLessons: 30,          // the playbook goes into every prompt, so it stays short
  maxLessonChars: 300,
  analystMinPosts: 5,            // the Analyst writes learnings only once this many videos are posted
  analystMinAgeDays: 2,          // ...and only from posts at least this old (numbers need time to settle)
};

/**
 * Published Claude API rates in USD per million tokens (first-party API).
 * Used to turn each response's token usage into the exact charge, and to
 * reserve the worst case before a call so the cap can never be crossed.
 */
export const CLAUDE_RATES = {
  'claude-opus-5-5': { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 },
  'claude-sonnet-5-5': { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
  'claude-sonnet-5': { input: 2, output: 10, cacheRead: 0.2, cacheWrite: 2.5 }, // server-side fallback target
  'claude-opus-4-8': { input: 5, output: 25, cacheRead: 0.5, cacheWrite: 6.25 }, // server-side fallback target
  'claude-haiku-5-5': { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
};

/** Upper-bound estimates for services that bill per unit (used to reserve budget). */
export const UNIT_RATES = {
  voicePerMillionChars: num('MARKETING_VOICE_USD_PER_M_CHARS', 20), // fal Kokoro: 0.02 USD per 1,000 characters
  clipPerSecond: num('MARKETING_CLIP_USD_PER_SECOND', 0.1),
  renderPerVideo: num('MARKETING_RENDER_USD_MAX', 0.1),
};

export const AGENTS = [
  { key: 'strategist', name: 'Strategist', role: 'Ideas' },
  { key: 'scriptwriter', name: 'Scriptwriter', role: 'Scripts and captions' },
  { key: 'producer', name: 'Producer', role: 'Video and voice' },
  { key: 'compliance', name: 'Compliance', role: 'Brand rules and shot checks' },
  { key: 'publisher', name: 'Publisher', role: 'Scheduling' },
  { key: 'analyst', name: 'Analyst', role: 'What’s working, lessons' },
];

export const SERVICES = {
  claude: { name: 'Claude API', use: 'All agents' },
  qc: { name: 'Claude API (vision)', use: 'Checking every shot before your review' },
  voice: { name: 'fal (voices)', use: 'Narration: MiniMax for stories and cartoons, Kokoro for illustrated explainers' },
  images: { name: 'fal (Nano Banana 2, Recraft)', use: 'Story pictures (once per industry), cartoon frames, explainer characters' },
  clips: { name: 'fal (Seedance 2.0)', use: 'Animating each cartoon shot' },
  music: { name: 'fal (Lyria 2)', use: 'Cartoon music (free with a house track)' },
  render: { name: 'GitHub Actions (Remotion)', use: 'Video rendering (free)' },
  posting: { name: 'Composio', use: 'Posting to 3 platforms' },
  hosting: { name: 'Vercel, Neon', use: 'Dashboard, database, video storage' },
  lab: { name: 'fal (tests)', use: 'Trying new voices, characters and music' },
};

export const SITE = process.env.MARKETING_SITE_URL || 'https://www.automationworks.ca';
