// Local preview of the marketing dashboard with SAMPLE data. Nothing is spent, sent or posted:
// it uses the in-memory store and a fake Claude client, and signs you in automatically.
// Run: npm run build && npm run dashboard:preview   then open http://localhost:4400/dashboard/
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
import { createMemoryStore } from '../lib/marketing/store-memory.js';
import { createBudget } from '../lib/marketing/budget.js';
import { createPipeline } from '../lib/marketing/pipeline.js';
import { createMarketingHandler } from '../lib/marketing/handler.js';
import { createSessionToken, COOKIE } from '../lib/marketing/auth.js';
import { newVideoCode, auditLink } from '../lib/marketing/agents.js';
import { localParts } from '../lib/marketing/time.js';

const PORT = Number(process.env.PORT || 4400);
const SECRET = 'local-preview-only';
const env = { DASHBOARD_SECRET: SECRET, CRON_SECRET: 'local', DATABASE_URL: 'memory' };
const store = createMemoryStore();
const budget = createBudget({ store });

const SAMPLE_IDEAS = [
  ['Missed call? A text goes out right away', 'Operations automation', 'Home services'],
  ['Website form to booked call, no back-and-forth', 'Website automation', 'Engineering'],
  ['Instagram DMs answered with a booking link', 'Marketing automation', 'Restaurants and takeout'],
  ['New leads land in your CRM, tagged and assigned', 'Website automation', 'Real estate'],
  ['Review requests that send themselves', 'Marketing automation', 'Construction and contracting'],
  ['Shipment updates your customers don’t have to ask for', 'Operations automation', 'Shipping and logistics'],
];
let call = 0;
const fake = async (params) => {
  call++;
  const prompt = params.messages[0].content;
  let body;
  if (prompt.startsWith('Propose')) body = { ideas: SAMPLE_IDEAS.map(([title, service, industry]) => ({ title, service, industry, hook: `${title.split(',')[0]}.`, shows: 'The trigger, the automatic reply, and the booking landing in the calendar.', format: '30 s animated demo with voiceover' })) };
  else if (params.max_tokens === 2000) body = { pass: true, problems: [] };
  else body = {
    durationSeconds: 34,
    scenes: [
      { voiceover: 'You missed a call. Your customer already got a text back.', onScreen: 'Missed call?', visual: 'Phone rings, nobody answers' },
      { voiceover: 'The text includes a link to book a time that suits them.', onScreen: 'Instant text', visual: 'Text bubble with booking link' },
      { voiceover: 'The booking lands in your calendar, with their details.', onScreen: 'Booked', visual: 'Calendar fills in' },
      { voiceover: 'Want this for your business? Book a free audit at the link in our bio.', onScreen: 'Free audit', visual: 'AutomationWorks logo' },
    ],
    captions: { instagram: 'Every missed call gets a text with a booking link. Book a free audit at the link in our bio.', tiktok: 'Missed call text back for home services. Book a free audit at the link in our bio.', youtubeTitle: 'Missed call text back for home service businesses', youtubeDescription: 'A missed call sends a text with a booking link.\nhttps://www.automationworks.ca/free-audit/' },
    hashtags: { instagram: ['#homeservices', '#smallbusiness', '#automation'], tiktok: ['#missedcall', '#smallbusiness'] },
  };
  await new Promise((r) => setTimeout(r, 1500));
  return { model: params.model, stop_reason: 'end_turn', usage: { input_tokens: 2500, output_tokens: 900 }, content: [{ type: 'text', text: JSON.stringify(body) }] };
};
const client = { messages: { create: fake }, beta: { messages: { create: fake } } };
const getPipeline = (s, b) => createPipeline({ store: s, budget: b, client, env: {} });

// Seed: today's ideas, a few approved and moving, one finished video waiting for review 2, one scheduled.
async function seed() {
  const p = getPipeline(store, budget);
  await p.tick({ budgetMs: 1 });
  const ideas = await store.listVideos({ sinceDay: '0000' });
  await p.decide(ideas[0].id, 'approve');
  await p.decide(ideas[1].id, 'approve', 'Make the hook shorter');
  const { day } = localParts(new Date());
  for (const [title, service, industry, stage, status, slot] of [
    ['Quote requests answered while you’re on a job', 'Operations automation', 'Construction and contracting', 'final_review', 'waiting_you', null],
    ['Open house sign-ups followed up the same day', 'Marketing automation', 'Real estate', 'scheduled', 'waiting_setup', `${day} 18:00`],
  ]) {
    const id = crypto.randomUUID();
    const code = newVideoCode();
    await store.createVideo({ id, code, stage, status, title, service, industry, createdDay: day, data: {
      hook: 'Answered before you’re off the ladder.', shows: 'Quote form, instant reply, follow-up.', format: '32 s animated demo', notes: [], slot, platforms: slot ? ['instagram', 'tiktok', 'youtube'] : undefined,
      scenes: [{ voiceover: 'A quote request comes in while you’re on a job.', onScreen: 'New request', visual: 'Phone notification' }, { voiceover: 'It gets a friendly reply and a time to talk. Book a free audit at the link in our bio.', onScreen: 'Replied', visual: 'Reply bubble' }],
      captions: { instagram: 'Quote requests get answered while you work. Book a free audit at the link in our bio.', tiktok: 'Quote request auto reply for contractors. Book a free audit at the link in our bio.', youtubeTitle: 'Quote requests answered while you work', youtubeDescription: `Each request gets a reply and a time to talk.\n${auditLink(code, 'youtube')}` },
      hashtags: { instagram: ['#contractor'], tiktok: ['#contractor'] }, durationSeconds: 32,
      links: { instagram: auditLink(code, 'instagram'), tiktok: auditLink(code, 'tiktok'), youtube: auditLink(code, 'youtube') },
      compliance: { pass: true, checkedBy: 'rules and Claude' },
    } });
    await store.addEvent({ agent: stage === 'scheduled' ? 'publisher' : 'compliance', text: stage === 'scheduled' ? 'Approved and scheduled. Waiting for Composio to be connected before posting' : 'Passed the rules check', videoId: id });
  }
  await store.addCharge({ service: 'hosting', agent: 'you', micros: 0, ...localParts(new Date()), detail: 'Free tiers' });
}

const api = createMarketingHandler({ env, getStore: () => store, getBudget: (s) => createBudget({ store: s }), getPipeline, sendEmail: async () => ({ skipped: 'preview' }) });
const session = `${COOKIE}=${createSessionToken('sales@automationworks.ca', SECRET)}`;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.avif': 'image/avif', '.webp': 'image/webp', '.jpg': 'image/jpeg' };

await seed();
createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname.startsWith('/api/marketing/')) {
    req.headers.cookie = session; // auto sign-in for the local preview
    req.headers.host = `localhost:${PORT}`;
    return api(req, res);
  }
  let path = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
  if (path.endsWith('/')) path += 'index.html';
  try {
    const file = await readFile(join(DIST, path));
    res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' });
    res.end(file);
  } catch {
    res.writeHead(404); res.end('Not found');
  }
}).listen(PORT, () => console.log(`Dashboard preview (sample data): http://localhost:${PORT}/dashboard/`));
