// Tests the marketing dashboard: spending cap, agents pipeline, sign-in and API routes.
// Uses the in-memory store and a fake Claude client, so nothing is spent or sent.
// Run: npm test
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { createMemoryStore as newMemoryStore } from '../lib/marketing/store-memory.js';

// These tests cover the older styles, so their store keeps illustrated explainers as the main style
// unless a test picks another (stories have their own tests in test-marketing-story.mjs).
function createMemoryStore() {
  const store = newMemoryStore();
  const get = store.getSetting.bind(store);
  store.getSetting = async (key, fallback) => {
    const value = await get(key, fallback);
    return key === 'video_plan' ? { mainStyle: 'explainer', ...(value || {}) } : value;
  };
  return store;
}
import { createBudget, CapReachedError, claudeCostMicros, claudeMaxMicros, usdToMicros } from '../lib/marketing/budget.js';
import { createPipeline } from '../lib/marketing/pipeline.js';
import * as agents from '../lib/marketing/agents.js';
import { createLoginToken, createSessionToken, createToken, readToken, COOKIE } from '../lib/marketing/auth.js';
import { createMarketingHandler } from '../lib/marketing/handler.js';
import { createHandler } from '../lib/consultation-handler.js';
import { createRenderQueue } from '../lib/marketing/render-queue.js';
import { cleanKey } from '../lib/marketing/voice.js';
import { startRender } from '../lib/marketing/render-trigger.js';
import { createLab, LAB_MODELS } from '../lib/marketing/lab.js';

assert.equal(cleanKey('fal_sk_ab:cdfal_sk_ab:cd'), 'fal_sk_ab:cd');
assert.equal(cleanKey('fal_sk_ab:cd'), 'fal_sk_ab:cd');
assert.equal(cleanKey(' aa '), 'a');

const NOW = new Date('2026-12-01T15:00:00Z'); // 10:00 in Toronto
const now = () => NOW;

// ---------------------------------------------------------------- costs
{
  // Sonnet 5.5: 1,000 input tokens at 2 USD/M + 500 output at 10 USD/M = 0.002 + 0.005 USD.
  assert.equal(claudeCostMicros('claude-sonnet-5-5', { input_tokens: 1000, output_tokens: 500 }), 7000);
  assert.equal(claudeCostMicros('claude-haiku-5-5', { input_tokens: 10000, output_tokens: 1000, cache_read_input_tokens: 2000 }), 1000 + 500 + 20);
  const max = claudeMaxMicros('claude-sonnet-5-5', 4000, 6000);
  assert.ok(max >= claudeCostMicros('claude-sonnet-5-5', { input_tokens: 1000, output_tokens: 6000 }), 'reservation covers the worst case');
}

// ---------------------------------------------------------------- strict cap
{
  const store = createMemoryStore();
  const budget = createBudget({ store, now });
  await store.setSetting('monthly_cap_usd', 31); // December: 31 days -> daily cap 1.00 USD
  const { daily, monthly } = await budget.caps();
  assert.equal(daily, usdToMicros(1));
  assert.equal(monthly, usdToMicros(31));

  // Spends settle to the real (smaller) cost.
  const v = await budget.charge({ service: 'claude', agent: 'test', maxMicros: usdToMicros(0.5) }, async () => ({ value: 'ok', micros: usdToMicros(0.2) }));
  assert.equal(v, 'ok');
  assert.equal((await budget.status()).today, usdToMicros(0.2));

  // A step whose worst case would cross the daily cap is refused BEFORE it runs.
  let ran = false;
  await assert.rejects(
    budget.charge({ service: 'clips', agent: 'test', maxMicros: usdToMicros(0.9) }, async () => { ran = true; return { value: 1, micros: 1 }; }),
    (e) => e instanceof CapReachedError && e.which === 'daily',
  );
  assert.equal(ran, false, 'nothing runs once the cap would be crossed');

  // Parallel reservations can't overshoot together.
  const results = await Promise.allSettled([1, 2, 3, 4].map(() =>
    budget.charge({ service: 'claude', agent: 'test', maxMicros: usdToMicros(0.3) }, async () => ({ value: 1, micros: usdToMicros(0.3) }))));
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 2);
  const s = await budget.status();
  assert.ok(s.today <= s.dailyCap, 'never above the daily cap');
  assert.equal(s.dailyStopped, false);

  // A failed call records only what it really cost.
  await store.setSetting('monthly_cap_usd', 310);
  await assert.rejects(budget.charge({ service: 'claude', agent: 'test', maxMicros: 5000 }, async () => { throw Object.assign(new Error('boom'), { costMicros: 1200 }); }));
  assert.equal(store._ledger.at(-1).micros, 1200);
  assert.equal(store._ledger.at(-1).status, 'settled');
}

// ---------------------------------------------------------------- fake Claude
function fakeClient(script) {
  const calls = [];
  const respond = async (params) => {
    calls.push(params);
    const kind = params.max_tokens === 2000 ? 'review' : params.messages[0].content.startsWith('Propose') ? 'ideas' : 'script';
    const body = script[kind](params, calls.filter((c) => c === params).length);
    return { model: params.model, stop_reason: 'end_turn', usage: { input_tokens: 2000, output_tokens: 800 }, content: [{ type: 'text', text: JSON.stringify(body) }] };
  };
  return { calls, messages: { create: respond }, beta: { messages: { create: respond } } };
}

const TOPICS = ['Missed calls answered by text', 'Quote requests sorted overnight', 'Review requests after each job', 'Shipment updates without phone calls', 'Booking links in Instagram replies', 'Invoices that chase themselves', 'Website chat that books visits', 'Weekly report in your inbox', 'Leads routed to the right person', 'Catering orders captured from forms', 'Open house sign-ups followed up', 'Permit paperwork reminders'];
const IDEA = (i) => ({ title: TOPICS[i % TOPICS.length], service: 'Operations automation', industry: 'Home services', hook: 'You missed a call.', shows: 'Missed call, text back, booking.', format: '30 s animated demo' });
let scriptVersion = 0;
const SCRIPT = () => ({
  durationSeconds: 32,
  scenes: [{ voiceover: scriptVersion++ === 0 ? 'Cut no-shows in half with reminders.' : 'Your customer gets a text right away.', onScreen: 'Missed call', visual: 'Phone rings' }],
  captions: { instagram: 'Book a free audit at the link in our bio.', tiktok: 'Missed call text back. Book a free audit at the link in our bio.', youtubeTitle: 'Missed call text back', youtubeDescription: 'How it works.\nhttps://www.automationworks.ca/free-audit/?v=VABCDE' },
  hashtags: { instagram: ['#smallbusiness'], tiktok: ['#automation'] },
});

// ---------------------------------------------------------------- pipeline
{
  scriptVersion = 0;
  const store = createMemoryStore();
  const budget = createBudget({ store, now });
  const client = fakeClient({ ideas: () => ({ ideas: Array.from({ length: 12 }, (_, i) => IDEA(i)) }), script: SCRIPT, review: () => ({ pass: true, problems: [] }) });
  const pipeline = createPipeline({ store, budget, now, client, env: {} });

  let r = await pipeline.tick();
  assert.deepEqual(r.done, ['ideas']);
  let videos = await store.listVideos({ sinceDay: '2026-12-01' });
  assert.equal(videos.length, 12);
  assert.ok(videos.every((v) => v.stage === 'idea_review' && agents.isVideoCode(v.code)));
  assert.ok(client.calls[0].fallbacks === 'default' && client.calls[0].betas.includes('server-side-fallback-2026-07-01'), 'Sonnet calls opt into fallback');
  assert.equal(client.calls[0].output_config.format.type, 'json_schema');

  // A second tick the same day doesn't propose again.
  r = await pipeline.tick();
  assert.equal(client.calls.length, 1);

  // Approve one idea, reject one.
  await pipeline.decide(videos[0].id, 'approve', 'Keep it short');
  await pipeline.decide(videos[1].id, 'reject');
  assert.equal((await store.getVideo(videos[1].id)).stage, 'rejected');
  await assert.rejects(pipeline.decide(videos[1].id, 'approve'), /not waiting for your review/);

  // Script v1 mentions a result -> the rules catch it, it goes back, gets rewritten, then passes.
  r = await pipeline.tick();
  let v = await store.getVideo(videos[0].id);
  assert.equal(v.stage, 'produce', 'rewritten script passed and reached production');
  assert.equal(v.rewrites, 1);
  assert.ok(v.data.notes.some((n) => n.from === 'You' && n.text === 'Keep it short'));
  assert.ok(v.data.notes.some((n) => n.from === 'Compliance' && /in half/.test(n.text)));
  assert.match(v.data.links.youtube, new RegExp(`v=${v.code}&utm_source=youtube`));
  // Production waits for setup and costs nothing.
  assert.equal(v.status, 'waiting_setup');
  const events = (await store.recentEvents(50)).map((e) => e.text);
  assert.ok(events.some((t) => t.startsWith('Sent back')));
  assert.ok(events.some((t) => /waiting for the video tools/.test(t)));

  // Every Claude call was charged to the ledger.
  const s = await budget.status();
  assert.equal(store._ledger.length, client.calls.length);
  assert.ok(store._ledger.every((l) => l.status === 'settled'));
  assert.equal(s.today, client.calls.reduce((sum, c) => sum + claudeCostMicros(c.model, { input_tokens: 2000, output_tokens: 800 }), 0));

  // Pause stops all work.
  await store.setSetting('paused', true);
  assert.equal((await pipeline.tick()).paused, true);
}

// ---------------------------------------------------------------- Producer: voiceover + render queue
{
  const store = createMemoryStore();
  const budget = createBudget({ store, now });
  const spoken = [];
  const voice = { voiceCostMicros: (t) => t.length * 20, MODEL: 'fal-ai/kokoro/american-english', voiceInput: (t) => ({ prompt: t }), audioUrlFrom: (o) => o.audio.url };
  // Fake fal queue: each job finishes on its second status check.
  const falJobs = new Map();
  const fal = {
    // Only voice lines are counted as spoken (the explainer's character drawing is a separate job).
    submit: async (model, input) => { if (model === voice.MODEL) spoken.push(input.prompt); const id = `r${falJobs.size + 1}`; falJobs.set(id, 0); return { requestId: id, statusUrl: id, responseUrl: id }; },
    collect: async (job) => { const n = falJobs.get(job.statusUrl) + 1; falJobs.set(job.statusUrl, n); return n < 2 ? { done: false } : { done: true, output: { audio: { url: `https://v3.fal.media/files/a/${job.statusUrl}.wav` } } }; },
  };
  const sleep = async () => {};
  const env = { FAL_KEY: 'k', VIDEOS_READ_WRITE_TOKEN: 'vercel_blob_rw_x' };
  const client = fakeClient({ ideas: () => ({ ideas: [IDEA(3)] }), script: () => ({ ...SCRIPT(), scenes: [{ voiceover: 'A reply goes out right away.', onScreen: 'Reply', visual: 'Phone', visualType: 'text_message', items: ['Hi', 'Hello!'] }, { voiceover: 'Book a free audit at the link in our bio.', onScreen: 'Free audit', visual: 'Logo', visualType: 'cta', items: [] }] }), review: () => ({ pass: true, problems: [] }) });
  scriptVersion = 1;
  let renderStarts = 0;
  const pipeline = createPipeline({ store, budget, now, client, env, voice, fal, sleep, startRender: async () => { renderStarts++; return { started: true }; } });
  await pipeline.tick();
  const [idea] = await store.listVideos({ sinceDay: '2026-12-01' });
  await pipeline.decide(idea.id, 'approve');
  await pipeline.tick();
  let v = await store.getVideo(idea.id);
  assert.equal(v.stage, 'produce'); assert.equal(v.status, 'render_queued');
  assert.equal(spoken.length, 2);
  assert.ok(renderStarts >= 1, 'the render is started as soon as a video is queued');
  {
    // The GitHub run keeps calling tick while videos are in progress; it never starts another run.
    const before = renderStarts;
    const r = await pipeline.tick({ worker: true });
    assert.equal(r.inProgress, 1, 'the queued render still counts as in progress'); assert.equal(r.problems, 0);
    assert.equal(renderStarts, before, 'the worker does not start another run');
    assert.ok(await store.getSetting('render_dispatched_at', null), 'the worker marks the run as alive');
  }
  assert.ok(v.data.scenes.every((s) => s.audioUrl.startsWith('https://') && !s.voiceJob));
  assert.ok(store._ledger.filter((l) => l.service === 'voice').every((l) => l.status === 'settled'), 'every reserved voice cost is settled');
  const voiceRows = store._ledger.filter((l) => l.service === 'voice');
  assert.equal(voiceRows.length, 2);
  assert.equal(voiceRows[0].micros, 'A reply goes out right away.'.length * 20);
  // A failing voice service is tried once per round, not over and over.
  {
    const st = createMemoryStore(); let calls = 0;
    const badFal = { submit: async (model) => { if (model === voice.MODEL) calls++; throw new Error('fal refused the job (401)'); }, collect: async () => ({ done: false }) };
    const pb = createPipeline({ store: st, budget: createBudget({ store: st, now }), now, client, env, voice, fal: badFal, sleep });
    await pb.tick(); const [x] = await st.listVideos({ sinceDay: '2026-12-01' }); await pb.decide(x.id, 'approve'); const r = await pb.tick();
    assert.ok(r.problems >= 1 && r.inProgress === 1, 'a failing step is reported, so the GitHub run can stop retrying it');
    assert.equal(calls, 1);
    assert.equal((await st.getVideo(x.id)).status, 'queued');
    assert.equal(st._ledger.filter((l) => l.service === 'voice').reduce((n, l) => n + l.micros, 0), 0, 'failed voice calls cost nothing');
  }
  // A second tick does not re-record (no double charge).
  await pipeline.tick();
  assert.equal(spoken.length, 2);

  const tokens = [];
  const queue = createRenderQueue({ store, now, env, generateToken: async (o) => { tokens.push(o); return 'client_token'; } });
  assert.equal(await queue.pending(), 1);
  const jobs = await queue.jobs();
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].uploadToken, 'client_token');
  assert.equal(tokens[0].token, 'vercel_blob_rw_x');
  assert.deepEqual(tokens[0].allowedContentTypes, ['video/mp4']);
  assert.equal(jobs[0].scenes[1].visualType, 'cta');
  assert.equal((await store.getVideo(idea.id)).status, 'rendering');
  assert.equal(await queue.pending(), 0, 'claimed jobs are not handed out twice');
  assert.equal((await queue.jobs()).length, 0);

  await assert.rejects(queue.done(idea.id, { url: 'https://evil.test/x.mp4', seconds: 20 }), /Unexpected video address/);
  await queue.failed(idea.id, 'boom');
  assert.equal((await store.getVideo(idea.id)).status, 'render_queued', 'a failed render is retried');
  await queue.jobs();
  v = await queue.done(idea.id, { url: 'https://abc.public.blob.vercel-storage.com/videos/x.mp4', seconds: 21.4 });
  assert.equal(v.stage, 'final_review'); assert.equal(v.status, 'waiting_you');
  assert.equal(v.data.previewUrl, 'https://abc.public.blob.vercel-storage.com/videos/x.mp4');
  assert.equal(v.data.videoSeconds, 21);

  // Without the video store connected, production waits and spends nothing.
  const store2 = createMemoryStore();
  const p2 = createPipeline({ store: store2, budget: createBudget({ store: store2, now }), now, client, env: { FAL_KEY: 'k' }, voice, fal, sleep });
  await p2.tick();
  const [i2] = await store2.listVideos({ sinceDay: '2026-12-01' });
  await p2.decide(i2.id, 'approve'); await p2.tick();
  assert.equal((await store2.getVideo(i2.id)).status, 'waiting_setup');
  assert.equal(store2._ledger.filter((l) => l.service === 'voice').length, 0);
}

// ---------------------------------------------------------------- render trigger
{
  const store = createMemoryStore();
  const calls = [];
  const fetchImpl = async (url, init) => { calls.push({ url, init }); return new Response(null, { status: 204 }); };
  assert.deepEqual(await startRender({ store, env: {}, now, fetchImpl }), { skipped: 'no token' });
  const env = { GITHUB_DISPATCH_TOKEN: 'github_pat_x' };
  assert.deepEqual(await startRender({ store, env, now, fetchImpl }), { started: true });
  assert.match(calls[0].url, /actions\/workflows\/marketing-tick\.yml\/dispatches$/);
  assert.equal(JSON.parse(calls[0].init.body).ref, 'main');
  assert.deepEqual(await startRender({ store, env, now, fetchImpl }), { skipped: 'recently started' }, 'no back-to-back runs');
  const later = () => new Date(NOW.getTime() + 3 * 60000);
  const failing = async () => new Response('nope', { status: 403 });
  await assert.rejects(startRender({ store, env, now: later, fetchImpl: failing }), /403/);
  assert.deepEqual(await startRender({ store, env, now: later, fetchImpl }), { started: true }, 'a failed start does not block the next one');
}

// ---------------------------------------------------------------- lab (version 2 tests)
{
  const store = createMemoryStore();
  const budget = createBudget({ store, now });
  let checks = 0;
  const fal = { submit: async (m) => ({ requestId: 'x', statusUrl: 's', responseUrl: 'r' }), collect: async () => (++checks < 2 ? { done: false } : { done: true, output: { audio: { url: 'https://v3.fal.media/a.mp3' } } }) };
  const lab = createLab({ budget, env: { FAL_KEY: 'k' }, fal, sleep: async () => {} });
  const r = await lab.run('fal-ai/minimax/speech-2.8-hd', { prompt: 'x'.repeat(500), output_format: 'url' });
  assert.equal(r.output.audio.url, 'https://v3.fal.media/a.mp3');
  const row = store._ledger.at(-1);
  assert.equal(row.service, 'lab'); assert.equal(row.status, 'settled'); assert.equal(row.micros, 50001);
  await assert.rejects(lab.run('some/other-model', {}), /approved list/);
  await assert.rejects(lab.run('fal-ai/ltx-2.3/text-to-video', { prompt: 'x', duration: 20 }), /test limit/);
  assert.ok(Object.keys(LAB_MODELS).length >= 10);
  const failing = createLab({ budget, env: { FAL_KEY: 'k' }, fal: { submit: async () => { throw new Error('fal refused the job (401)'); } }, sleep: async () => {} });
  await assert.rejects(failing.run('fal-ai/lyria2', { prompt: 'calm' }), /401/);
  assert.equal(store._ledger.at(-1).micros, 0, 'a refused test costs nothing');
}

// ---------------------------------------------------------------- cap stops the pipeline
{
  const store = createMemoryStore();
  const budget = createBudget({ store, now });
  await store.setSetting('monthly_cap_usd', 1); // tiny cap: the ideas call's worst case doesn't fit
  const client = fakeClient({ ideas: () => ({ ideas: [IDEA(1)] }), script: SCRIPT, review: () => ({ pass: true, problems: [] }) });
  const r = await createPipeline({ store, budget, now, client, env: {} }).tick();
  assert.equal(r.capped, true);
  assert.equal(client.calls.length, 0, 'no call is made when the cap would be crossed');
  const strat = (await store.listAgents()).find((a) => a.key === 'strategist');
  assert.equal(strat.status, 'paused');
  assert.match(strat.task, /spending cap/);
}

// ---------------------------------------------------------------- compliance rules
{
  const base = { title: 'Website form replies', data: { hook: 'Stop replying by hand', scenes: [{ voiceover: 'Each inquiry gets a reply.', onScreen: 'Instant reply' }], captions: { instagram: 'Book a free audit at the link in our bio.', tiktok: 'ok', youtubeTitle: 'ok', youtubeDescription: 'Link: https://x.test/?v=1&p=100%' } } };
  assert.deepEqual(agents.hardCheck(base), [], 'links are ignored and clean text passes');
  const bad = (text) => agents.hardCheck({ ...base, data: { ...base.data, captions: { ...base.data.captions, instagram: text } } });
  for (const t of ['Only $99 a month', 'Saves 10 hours a week', 'Book 3x more jobs', 'Guaranteed replies', 'Our clients say it works', 'Affordable plans', '40% more leads']) {
    assert.ok(bad(t).length > 0, `should catch: ${t}`);
  }
  assert.ok(agents.similarity('Missed calls answered by text for clinics', 'Missed calls answered by text for dentists') >= 0.75);
}

// ---------------------------------------------------------------- sign-in tokens
{
  const secret = 'test-secret';
  const t = createLoginToken('sales@automationworks.ca', secret, NOW.getTime());
  assert.equal(readToken(t, secret, 'login', NOW.getTime()).email, 'sales@automationworks.ca');
  assert.equal(readToken(t, secret, 'session', NOW.getTime()), null, 'a login link is not a session');
  assert.equal(readToken(t, secret, 'login', NOW.getTime() + 16 * 60000), null, 'expires after 15 minutes');
  assert.equal(readToken(t, 'other', 'login', NOW.getTime()), null, 'wrong secret');
  assert.equal(readToken(createLoginToken('someone@else.com', secret, NOW.getTime()), secret, 'login', NOW.getTime()), null, 'not on the allow list');
  assert.equal(readToken(t.replace(/.$/, (c) => (c === 'A' ? 'B' : 'A')), secret, 'login', NOW.getTime()), null, 'tampered');
}

// ---------------------------------------------------------------- API routes
function call(handler, { method = 'GET', path, body, headers = {} }) {
  const req = body === undefined ? Readable.from([]) : Readable.from([JSON.stringify(body)]);
  Object.assign(req, { method, url: path, headers: { host: 'www.automationworks.ca', ...headers } });
  return new Promise((resolve) => {
    const res = { statusCode: 0, headers: {}, setHeader(k, v) { this.headers[k.toLowerCase()] = v; }, end(b) { resolve({ status: this.statusCode, headers: this.headers, body: b ? JSON.parse(b) : null }); } };
    handler(req, res);
  });
}
{
  const store = createMemoryStore();
  const sent = [];
  const env = { DASHBOARD_SECRET: 's3cret', CRON_SECRET: 'cron', DATABASE_URL: 'memory', RESEND_API_KEY: 'k' };
  const handler = createMarketingHandler({
    env, now,
    getStore: () => store,
    getBudget: (s) => createBudget({ store: s, now }),
    getPipeline: (s, b) => createPipeline({ store: s, budget: b, now, env: {}, client: fakeClient({ ideas: () => ({ ideas: [IDEA(1), IDEA(2)] }), script: SCRIPT, review: () => ({ pass: true, problems: [] }) }) }),
    sendEmail: async (m) => { sent.push(m); return { sent: true }; },
  });

  assert.equal((await call(handler, { path: '/api/marketing/state/' })).status, 401);
  assert.equal((await call(handler, { path: '/api/marketing/tick/' })).status, 401);
  assert.equal((await call(handler, { path: '/api/marketing/tick/', headers: { authorization: 'Bearer nope' } })).status, 401);
  assert.equal((await call(handler, { path: '/api/marketing/render-jobs/' })).status, 401);
  assert.deepEqual((await call(handler, { path: '/api/marketing/render-pending/', headers: { authorization: 'Bearer cron' } })).body, { count: 0 });

  // Login: same answer for any address; only the allowed one gets an email.
  let r = await call(handler, { method: 'POST', path: '/api/marketing/login/', body: { email: 'stranger@example.com' }, headers: { 'content-type': 'application/json' } });
  assert.equal(r.status, 200); assert.equal(sent.length, 0);
  r = await call(handler, { method: 'POST', path: '/api/marketing/login/', body: { email: 'Sales@AutomationWorks.ca' }, headers: { 'content-type': 'application/json' } });
  assert.equal(r.status, 200); assert.equal(sent.length, 1);
  assert.match(sent[0].link, /^https:\/\/www\.automationworks\.ca\/api\/marketing\/verify\/\?t=/);
  r = await call(handler, { method: 'POST', path: '/api/marketing/login/', body: { email: 'sales@automationworks.ca' }, headers: { origin: 'https://evil.test' } });
  assert.equal(r.status, 403);

  // Following the link sets a session cookie.
  r = await call(handler, { path: new URL(sent[0].link).pathname + new URL(sent[0].link).search });
  assert.equal(r.status, 302);
  assert.match(r.headers['set-cookie'], new RegExp(`^${COOKIE}=.+HttpOnly; Secure; SameSite=Lax`));
  const cookie = r.headers['set-cookie'].split(';')[0];
  assert.equal((await call(handler, { path: '/api/marketing/verify/?t=bad' })).headers.location, '/dashboard/?signin=expired');

  // A pass from the Clips menu signs a team member in; anything else goes back to the sign-in page.
  {
    const shared = 'x'.repeat(40);
    const clipsHandler = createMarketingHandler({ env: { ...env, DASHBOARD_HANDOFF_SECRET: shared }, now, getStore: () => store, getBudget: (s) => createBudget({ store: s, now }), getPipeline: () => ({}) });
    const pass = (email, secretUsed = shared, kind = 'handoff', ttl = 60_000) => createToken({ kind, email }, secretUsed, ttl, now().getTime());
    const open = (t) => call(clipsHandler, { path: `/api/marketing/handoff/?t=${encodeURIComponent(t)}` });
    r = await open(pass('sales@automationworks.ca'));
    assert.equal(r.status, 302); assert.equal(r.headers.location, '/dashboard/');
    assert.match(r.headers['set-cookie'], new RegExp(`^${COOKIE}=.+HttpOnly; Secure; SameSite=Lax`));
    const passCookie = r.headers['set-cookie'].split(';')[0];
    assert.equal((await call(clipsHandler, { path: '/api/marketing/state/', headers: { cookie: passCookie } })).status, 200);
    for (const bad of [pass('client@example.com'), pass('sales@automationworks.ca', 'y'.repeat(40)), pass('sales@automationworks.ca', shared, 'login'), pass('sales@automationworks.ca', shared, 'handoff', -1), 'nonsense']) {
      r = await open(bad);
      assert.equal(r.headers.location, '/dashboard/?signin=expired');
      assert.equal(r.headers['set-cookie'], undefined);
    }
    // Without the shared secret set, no pass works.
    r = await call(handler, { path: `/api/marketing/handoff/?t=${encodeURIComponent(pass('sales@automationworks.ca'))}` });
    assert.equal(r.headers.location, '/dashboard/?signin=expired');
  }

  // The scheduler proposes ideas; the owner sees them and approves one.
  r = await call(handler, { path: '/api/marketing/tick/', headers: { authorization: 'Bearer cron' } });
  assert.equal(r.status, 200);
  r = await call(handler, { path: '/api/marketing/state/', headers: { cookie } });
  assert.equal(r.status, 200);
  assert.equal(r.body.email, 'sales@automationworks.ca');
  assert.equal(r.body.videos.length, 2);
  assert.equal(r.body.spend.monthlyCap, usdToMicros(200));
  assert.ok(r.body.spend.today > 0 && r.body.spend.services.find((x) => x.key === 'claude').today === r.body.spend.today);
  assert.equal(r.body.agents.length, 6);
  const id = r.body.videos[0].id;
  r = await call(handler, { method: 'POST', path: '/api/marketing/decide/', body: { videoId: id, decision: 'approve' }, headers: { cookie, origin: 'https://www.automationworks.ca' } });
  assert.equal(r.status, 200); assert.equal(r.body.video.stage, 'script');
  r = await call(handler, { method: 'POST', path: '/api/marketing/decide/', body: { videoId: id, decision: 'approve' }, headers: { cookie, origin: 'https://evil.test' } });
  assert.equal(r.status, 403, 'cross-site posts are refused');

  // Settings: cap bounds, pause, manual charge.
  assert.equal((await call(handler, { method: 'POST', path: '/api/marketing/settings/', body: { monthlyCapUsd: 0 }, headers: { cookie } })).status, 400);
  assert.equal((await call(handler, { method: 'POST', path: '/api/marketing/settings/', body: { monthlyCapUsd: 250, paused: true, charge: { service: 'posting', usd: 29, note: 'Composio Pro' } }, headers: { cookie } })).status, 200);
  r = await call(handler, { path: '/api/marketing/state/', headers: { cookie } });
  assert.equal(r.body.paused, true);
  assert.equal(r.body.spend.monthlyCapUsd, 250);
  assert.equal(r.body.spend.services.find((x) => x.key === 'posting').month, usdToMicros(29));
}

// ---------------------------------------------------------------- tracked free-audit links
{
  const tracked = [];
  const saved = [];
  const handler = createHandler({ ready: () => true, count: async () => 0, save: async (p, r) => saved.push(r), track: async (r) => tracked.push(r.source_video) });
  const lead = { name: 'Sam', email: 'sam@example.com', business: 'Sample Bistro', industry: 'Restaurant or takeout', package: 'Free website & automation audit', challenge: 'FREE AUDIT REQUEST', consent: true };
  const post = (body) => call(handler, { method: 'POST', path: '/api/consultations/', body, headers: { 'content-type': 'application/json' } });
  assert.equal((await post({ ...lead, source_video: 'V7K2QX' })).status, 201);
  assert.equal(saved[0].source_video, 'V7K2QX'); assert.deepEqual(tracked, ['V7K2QX']);
  assert.equal((await post({ ...lead, email: 'b@example.com', source_video: '<script>' })).status, 201);
  assert.equal(saved[1].source_video, undefined, 'bad codes are dropped, the lead still saves');
  assert.equal(tracked.length, 1);
  const failing = createHandler({ ready: () => true, count: async () => 0, save: async () => {}, track: async () => { throw new Error('db down'); } });
  assert.equal((await call(failing, { method: 'POST', path: '/', body: { ...lead, source_video: 'V7K2QX' }, headers: { 'content-type': 'application/json' } })).status, 201, 'attribution failure never fails the lead');
}

console.log('Marketing dashboard tests passed.');
