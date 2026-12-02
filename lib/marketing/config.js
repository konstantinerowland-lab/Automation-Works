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
  strategist: process.env.MARKETING_MODEL_STRATEGIST || 'claude-sonnet-5-5',
  scriptwriter: process.env.MARKETING_MODEL_SCRIPTWRITER || 'claude-sonnet-5-5',
  compliance: process.env.MARKETING_MODEL_COMPLIANCE || 'claude-haiku-5-5',
  analyst: process.env.MARKETING_MODEL_ANALYST || 'claude-haiku-5-5',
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
  { key: 'compliance', name: 'Compliance', role: 'Brand rules check' },
  { key: 'publisher', name: 'Publisher', role: 'Scheduling' },
  { key: 'analyst', name: 'Analyst', role: 'What’s working' },
];

export const SERVICES = {
  claude: { name: 'Claude API', use: 'All agents' },
  voice: { name: 'fal (Kokoro voice)', use: 'Voiceovers' },
  clips: { name: 'fal (Wan / LTX)', use: 'AI background clips' },
  render: { name: 'GitHub Actions (Remotion)', use: 'Video rendering (free)' },
  posting: { name: 'Composio', use: 'Posting to 3 platforms' },
  hosting: { name: 'Vercel, Neon', use: 'Dashboard, database, video storage' },
  lab: { name: 'fal (tests)', use: 'Trying new voices, characters and music' },
};

export const SITE = process.env.MARKETING_SITE_URL || 'https://www.automationworks.ca';
