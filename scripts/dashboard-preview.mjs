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
import { cartoonRemainingMaxMicros } from '../lib/marketing/styles.js';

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
  const prompt = typeof params.messages[0].content === 'string' ? params.messages[0].content : '';
  let body;
  if (params.max_tokens === 1200) body = { general: true, lesson: 'Keep phone-screen text to one short line so it can be read in two seconds.', reason: 'The note is about how much text fits on screen, which applies to every video.' };
  else if (Array.isArray(params.messages[0].content) && /^Check the finished video/.test(params.messages[0].content[0]?.text || '')) body = { shots: [] };
  else if (params.max_tokens === 1500) body = { learnings: [] };
  else if (prompt.startsWith('Propose')) body = { ideas: SAMPLE_IDEAS.map(([title, service, industry]) => ({ title, service, industry, hook: `${title.split(',')[0]}.`, shows: 'The trigger, the automatic reply, and the booking landing in the calendar.', format: '30 s animated demo with voiceover', gag: 'Example gag: the phone buzzes itself off the ladder into a paint bucket.' })) };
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
  await store.setSetting('video_plan', { cartoonsPerDay: 2, quality: '480p' }); // sample mix: 2 cartoons a day
  await p.tick({ budgetMs: 1 });
  const ideas = await store.listVideos({ sinceDay: '0000' });
  await p.decide(ideas[0].id, 'approve');
  await p.decide(ideas[1].id, 'approve', 'Make the hook shorter');
  await p.decide(ideas[2].id, 'reject', 'Way too much text on the phone screen, nobody can read it that fast');
  const { day } = localParts(new Date());
  for (const [title, service, industry, stage, status, slot, style = 'explainer'] of [
    ['Quote requests answered while you’re on a job', 'Operations automation', 'Construction and contracting', 'final_review', 'waiting_you', null],
    ['Open house sign-ups followed up the same day', 'Marketing automation', 'Real estate', 'scheduled', 'waiting_setup', `${day} 18:00`],
    ['The phone that fell in the pool', 'Operations automation', 'Construction and contracting', 'produce', 'waiting_budget', null, 'cartoon'],
  ]) {
    const id = crypto.randomUUID();
    const code = newVideoCode();
    await store.createVideo({ id, code, stage, status, title, service, industry, createdDay: day, data: {
      hook: 'Answered before you’re off the ladder.', shows: 'Quote form, instant reply, follow-up.', format: '32 s animated demo', notes: [], slot, platforms: slot ? ['instagram', 'tiktok', 'youtube'] : undefined,
      scenes: [{ voiceover: 'A quote request comes in while you’re on a job.', onScreen: 'New request', visual: 'Phone notification' }, { voiceover: 'It gets a friendly reply and a time to talk. Book a free audit at the link in our bio.', onScreen: 'Replied', visual: 'Reply bubble' }],
      captions: { instagram: 'Quote requests get answered while you work. Book a free audit at the link in our bio.', tiktok: 'Quote request auto reply for contractors. Book a free audit at the link in our bio.', youtubeTitle: 'Quote requests answered while you work', youtubeDescription: `Each request gets a reply and a time to talk.\n${auditLink(code, 'youtube')}` },
      hashtags: { instagram: ['#contractor'], tiktok: ['#contractor'] }, durationSeconds: 32,
      links: { instagram: auditLink(code, 'instagram'), tiktok: auditLink(code, 'tiktok'), youtube: auditLink(code, 'youtube') },
      compliance: { pass: true, checkedBy: 'rules and Claude' }, style, 
    } });
    await store.addEvent({ agent: stage === 'scheduled' ? 'publisher' : 'compliance', text: stage === 'scheduled' ? 'Approved and scheduled. Waiting for Composio to be connected before posting' : 'Passed the rules check', videoId: id });
  }
  await store.addCharge({ service: 'hosting', agent: 'you', micros: 0, ...localParts(new Date()), detail: 'Free tiers' });
  // Sample shot-check history (example rows only) so the "Lessons and shot checks" panel has something to show.
  const [finished] = (await store.listVideos({ sinceDay: '0000' })).filter((v) => v.stage === 'final_review');
  const prev = new Date(Date.now() - 8 * 86400000).toISOString().slice(0, 10);
  await store.addQcShots([
    { videoId: finished.id, scene: 1, attempt: 1, pass: true, categories: [], detail: '', day },
    { videoId: finished.id, scene: 2, attempt: 1, pass: false, categories: ['garbled_text'], detail: 'Example: the reply bubble text is cut off at the right edge', day },
    { videoId: finished.id, scene: 2, attempt: 2, pass: true, categories: [], detail: '', day },
    { videoId: 'sample', scene: 3, attempt: 1, pass: false, categories: ['garbled_text'], detail: 'Example', day: prev },
    { videoId: 'sample', scene: 1, attempt: 1, pass: false, categories: ['continuity'], detail: 'Example', day: prev },
    { videoId: 'sample', scene: 2, attempt: 1, pass: true, categories: [], detail: '', day: prev },
  ]);
  await store.updateVideo(finished.id, { data: { qc: { attempt: 2, pass: true, shots: [{ scene: 1, pass: true, problems: [] }, { scene: 2, pass: true, problems: [] }] } } });
  await p.tick({ budgetMs: 1 }); // the Analyst drafts a lesson from the rejection note
  // Show the sample cartoon as waiting for budget (the preview has no fal key, so the round marked it as setup).
  const [toon] = (await store.listVideos({ sinceDay: '0000' })).filter((v) => v.data.style === 'cartoon' && v.stage === 'produce');
  if (toon) await store.updateVideo(toon.id, { status: 'waiting_budget', data: { budgetNeed: cartoonRemainingMaxMicros(toon) } });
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
