// Tests the "lessons loop": the playbook in every prompt, lessons drafted from review notes (and
// only added once approved), the shot check after rendering with one capped redo, and the Analyst
// writing learnings from real posts without invented numbers.
// In-memory store and a fake Claude client, so nothing is spent or sent. Run: npm test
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
import { createBudget, usdToMicros } from '../lib/marketing/budget.js';
import { createPipeline } from '../lib/marketing/pipeline.js';
import { createRenderQueue } from '../lib/marketing/render-queue.js';
import { createMarketingHandler } from '../lib/marketing/handler.js';
import { createSessionToken, COOKIE } from '../lib/marketing/auth.js';
import { buildState } from '../lib/marketing/state.js';
import { SEED_LESSONS, loadPlaybook } from '../lib/marketing/lessons.js';
import * as agents from '../lib/marketing/agents.js';

const NOW = new Date('2026-12-01T15:00:00Z'); // 10:00 in Toronto
const now = () => NOW;
const BLOB = 'https://abc.public.blob.vercel-storage.com';

// Fake Claude: each kind of call is told apart by its max_tokens (and the ideas prompt).
function fakeClient(answers) {
  const calls = [];
  const kindOf = (p) => {
    const text = typeof p.messages[0].content === 'string' ? p.messages[0].content : '';
    return (Array.isArray(p.messages[0].content) && /^Check the finished video/.test(p.messages[0].content[0]?.text || '')) ? 'qc' : { 18000: 'ideas', 6000: text.startsWith('Propose') ? 'ideas' : 'script', 2000: 'review', 1200: 'lesson', 3000: 'fix', 1500: 'analyst' }[p.max_tokens];
  };
  const respond = async (params) => {
    const kind = kindOf(params);
    calls.push({ kind, params });
    const body = answers[kind](params, calls.filter((c) => c.kind === kind).length);
    return { model: params.model, stop_reason: 'end_turn', usage: { input_tokens: 3000, output_tokens: 600 }, content: [{ type: 'text', text: JSON.stringify(body) }] };
  };
  const of = (kind) => calls.filter((c) => c.kind === kind);
  return { calls, of, messages: { create: respond }, beta: { messages: { create: respond } } };
}

const IDEAS = (n = 3) => ({ ideas: ['Missed calls answered by text', 'Quote requests sorted overnight', 'Review requests after each job', 'Shipment updates without phone calls', 'Booking links in Instagram replies'].slice(0, n).map((title) => ({ title, service: 'Operations automation', industry: 'Home services', hook: 'You missed a call.', shows: 'Missed call, text back, booking.', format: '30 s animated demo' })) });
const SCRIPT = () => ({
  durationSeconds: 30,
  scenes: [
    { voiceover: 'A customer calls while you are on a roof.', onScreen: 'Missed call', visual: 'Phone rings on a roof', visualType: 'missed_call', items: ['Homeowner'] },
    { voiceover: 'They get a text back right away.', onScreen: 'Text back', visual: 'SMS thread', visualType: 'text_message', items: ['Hi, sorry we missed you!', 'Can you come Thursday?'] },
    { voiceover: 'Book a free audit at the link in our bio.', onScreen: 'Free audit', visual: 'Logo end card', visualType: 'cta', items: [] },
  ],
  captions: { instagram: 'Book a free audit at the link in our bio.', tiktok: 'Missed call text back. Book a free audit at the link in our bio.', youtubeTitle: 'Missed call text back', youtubeDescription: 'How it works.' },
  hashtags: { instagram: ['#roofing'], tiktok: ['#automation'] },
});
const PASS = () => ({ pass: true, problems: [] });

const voice = { voiceCostMicros: (t) => t.length * 20, MODEL: 'fal-ai/kokoro/american-english', voiceInput: (t) => ({ prompt: t }), audioUrlFrom: (o) => o.audio.url };
function fakeFal() {
  const spoken = [];
  let n = 0;
  return {
    spoken,
    submit: async (m, input) => { if (m === voice.MODEL) spoken.push(input.prompt); n++; return { requestId: `r${n}`, statusUrl: `r${n}`, responseUrl: `r${n}` }; },
    collect: async (job) => ({ done: true, output: { audio: { url: `https://v3.fal.media/files/a/${job.statusUrl}.wav` } } }),
  };
}
const ENV = { FAL_KEY: 'k', VIDEOS_READ_WRITE_TOKEN: 'vercel_blob_rw_x' };

/** Frames as the render script reports them, three per shot. */
const framesFor = (code, attempt, scenes) => Array.from({ length: scenes }, (_, i) => ['start', 'middle', 'end'].map((at) => ({ scene: i + 1, at, url: `${BLOB}/frames/${code}-${attempt}-s${i + 1}-${at}.jpg` }))).flat();

// ---------------------------------------------------------------- playbook in every prompt
{
  const store = createMemoryStore();
  const budget = createBudget({ store, now });
  const client = fakeClient({ ideas: () => IDEAS(1), script: SCRIPT, review: PASS });
  const pipeline = createPipeline({ store, budget, now, client, env: {} });
  await pipeline.tick();
  const lessons = await store.listLessons();
  assert.equal(lessons.length, SEED_LESSONS.length, 'the seed lessons are added once');
  assert.ok(lessons.every((l) => l.status === 'active' && l.source === 'seed'));
  const [idea] = await store.listVideos({ sinceDay: '2026-12-01' });
  await pipeline.decide(idea.id, 'approve');
  await pipeline.tick();
  for (const kind of ['ideas', 'script', 'review']) {
    const system = client.of(kind)[0].params.system;
    assert.match(system, /^You work on the marketing team of AutomationWorks/, 'brand rules stay first (cached)');
    assert.match(system, /Playbook: lessons learned/, `${kind} call includes the playbook`);
    assert.ok(system.includes('code overlays') && system.includes('logo end card'), `${kind} call includes the seed lessons`);
  }
  // Removing every lesson does not bring the seed list back.
  for (const l of lessons) await store.updateLesson(l.id, { status: 'retired' });
  assert.equal(await loadPlaybook(store), '');
  assert.equal((await store.listLessons()).length, SEED_LESSONS.length);
  assert.equal(agents.systemWith(''), agents.systemWith(undefined));
}

// ---------------------------------------------------------------- lessons from your notes (approved before use)
{
  const store = createMemoryStore();
  const budget = createBudget({ store, now });
  let lessonAnswer = () => ({ general: true, lesson: 'Keep phone-screen text to one short line so it reads in two seconds.', reason: 'The note is about text density, which applies to every video.' });
  const client = fakeClient({ ideas: () => IDEAS(3), script: SCRIPT, review: PASS, lesson: (...a) => lessonAnswer(...a) });
  const pipeline = createPipeline({ store, budget, now, client, env: {} });
  await pipeline.tick();
  const ideas = await store.listVideos({ sinceDay: '2026-12-01' });

  await pipeline.decide(ideas[0].id, 'approve', 'Keep it short'); // an approval note is for this video only
  await pipeline.decide(ideas[1].id, 'reject', 'Way too much text on the phone screen, nobody can read it');
  await pipeline.decide(ideas[2].id, 'reject'); // no note, no lesson
  let drafts = await store.listLessons({ statuses: ['drafting'] });
  assert.equal(drafts.length, 1);
  assert.equal(drafts[0].stage, 'idea_review');
  assert.equal(drafts[0].videoId, ideas[1].id);

  const r = await pipeline.tick();
  assert.ok(r.done.includes('lessons'));
  const lessonCall = client.of('lesson')[0].params;
  assert.match(lessonCall.messages[0].content, /rejected the idea with this note:\n"Way too much text/);
  assert.match(lessonCall.system, /Playbook/);
  let [proposed] = await store.listLessons({ statuses: ['proposed'] });
  assert.match(proposed.text, /one short line/);
  assert.equal((await loadPlaybook(store)).includes('one short line'), false, 'a proposed lesson is not used until you approve it');
  assert.equal((await store.listAgents()).find((a) => a.key === 'analyst').status, 'waiting');
  assert.ok((await store.recentEvents(20)).some((e) => e.agent === 'analyst' && /Approve it to add it/.test(e.text)));
  // Every lesson call went through the spending cap.
  assert.ok(store._ledger.some((l) => l.agent === 'analyst' && l.service === 'claude' && l.status === 'settled'));

  // A note with nothing general in it is skipped, and an error never retries forever.
  lessonAnswer = () => ({ general: false, lesson: '', reason: 'Only about this one video.' });
  await store.addLesson({ status: 'drafting', source: 'review', note: 'Wrong industry for today', stage: 'idea_review' });
  await pipeline.tick();
  assert.equal((await store.listLessons({ statuses: ['skipped'] }))[0].reason, 'Only about this one video.');
  lessonAnswer = () => { throw new Error('boom'); };
  await store.addLesson({ status: 'drafting', source: 'review', note: 'Logo is too small', stage: 'final_review' });
  await pipeline.tick();
  assert.equal((await store.listLessons({ statuses: ['drafting'] })).length, 0);
  assert.match((await store.listLessons({ statuses: ['skipped'] })).at(-1).reason, /Could not draft/);

  // The dashboard: approve (with your edit), then the next prompt includes it.
  const env = { DASHBOARD_SECRET: 's3cret', CRON_SECRET: 'cron', DATABASE_URL: 'memory' };
  const handler = createMarketingHandler({ env, now, getStore: () => store, getBudget: (s) => createBudget({ store: s, now }), getPipeline: () => pipeline });
  const cookie = `${COOKIE}=${createSessionToken('sales@automationworks.ca', 's3cret', NOW.getTime())}`;
  const post = (body) => call(handler, { method: 'POST', path: '/api/marketing/lessons/', body, headers: { cookie, origin: 'https://www.automationworks.ca' } });
  assert.equal((await post({ op: 'approve', id: proposed.id, text: 'too short' })).status, 400, 'a lesson needs a few words');
  assert.equal((await post({ op: 'approve', id: proposed.id, text: 'Keep phone-screen text to one short line.' })).status, 200);
  assert.equal((await post({ op: 'approve', id: proposed.id })).status, 409, 'cannot approve twice');
  assert.ok((await loadPlaybook(store)).includes('Keep phone-screen text to one short line.'));
  const skipped = (await store.listLessons({ statuses: ['skipped'] }))[0];
  assert.equal((await post({ op: 'approve', id: skipped.id })).status, 400, 'a skipped note needs your wording');
  assert.equal((await post({ op: 'approve', id: skipped.id, text: 'Match the industry to the day’s plan before scripting.' })).status, 200);
  assert.equal((await post({ op: 'add', text: 'Show the phone screen up close whenever a message arrives.' })).status, 200);
  const active = await store.listLessons({ statuses: ['active'] });
  assert.equal(active.length, SEED_LESSONS.length + 3);
  assert.equal((await post({ op: 'edit', id: active[0].id, text: 'Never ask image or video models for readable text.' })).status, 200);
  assert.equal((await store.getLesson(active[0].id)).text, 'Never ask image or video models for readable text.');
  assert.equal((await post({ op: 'retire', id: active[1].id })).status, 200);
  assert.equal((await loadPlaybook(store)).includes(SEED_LESSONS[1]), false);
  assert.equal((await post({ op: 'restore', id: active[1].id })).status, 200);
  assert.ok((await loadPlaybook(store)).includes(SEED_LESSONS[1]));
  assert.equal((await post({ op: 'delete', id: active[1].id })).status, 400);
  assert.equal((await post({ op: 'retire', id: '999' })).status, 404);
  assert.equal((await call(handler, { method: 'POST', path: '/api/marketing/lessons/', body: { op: 'add', text: 'x'.repeat(40) } })).status, 401, 'signed-in owner only');
  assert.equal((await call(handler, { method: 'POST', path: '/api/marketing/lessons/', body: { op: 'add', text: 'x'.repeat(40) }, headers: { cookie, origin: 'https://evil.test' } })).status, 403);
  for (let i = (await store.listLessons({ statuses: ['active'] })).length; i < 30; i++) await post({ op: 'add', text: `Lesson number ${i} for the cap test.` });
  assert.equal((await post({ op: 'add', text: 'One more lesson past the limit.' })).status, 400, 'the playbook stays short');

  // A note on a sent-back final video is drafted too.
  const v = await store.getVideo(ideas[0].id);
  await store.updateVideo(v.id, { stage: 'final_review', status: 'waiting_you' });
  await pipeline.decide(v.id, 'reject', 'The punchline is lost in the wide shot');
  assert.equal((await store.listLessons({ statuses: ['drafting'] }))[0].stage, 'final_review');
  assert.equal((await store.getVideo(v.id)).stage, 'script');

  const state = await buildState({ store, budget, now, env: {} });
  assert.equal(state.learning.drafting, 1);
  assert.ok(state.learning.lessons.some((l) => l.status === 'active' && l.source === 'you'));
  assert.equal(state.learning.lessons.some((l) => l.status === 'drafting'), false);
}

// ---------------------------------------------------------------- shot check after rendering
async function finishedVideo({ qc, fix = () => ({ scenes: [] }) }) {
  const store = createMemoryStore();
  const budget = createBudget({ store, now });
  const fal = fakeFal();
  const client = fakeClient({ ideas: () => IDEAS(1), script: SCRIPT, review: PASS, qc, fix });
  const pipeline = createPipeline({ store, budget, now, client, env: ENV, voice, fal, sleep: async () => {}, startRender: async () => ({ started: true }) });
  await pipeline.tick();
  const [idea] = await store.listVideos({ sinceDay: '2026-12-01' });
  await pipeline.decide(idea.id, 'approve');
  await pipeline.tick();
  assert.equal((await store.getVideo(idea.id)).status, 'render_queued');
  const tokens = [];
  const queue = createRenderQueue({ store, now, env: ENV, generateToken: async (o) => { tokens.push(o); return `tok:${o.pathname}`; } });
  return { store, budget, client, pipeline, queue, tokens, fal, id: idea.id };
}
const SHOT_PASS = (p) => ({ shots: [1, 2, 3].map((scene) => ({ scene, pass: true, problems: [] })) });
const SHOT2_GARBLED = () => ({ shots: [
  { scene: 1, pass: true, problems: [] },
  { scene: 2, pass: false, problems: [{ category: 'garbled_text', detail: 'Second message reads "Cna yuo coem Thrusday"' }] },
  { scene: 3, pass: true, problems: [] },
] });
const FIX2 = () => ({ scenes: [{ scene: 2, voiceover: 'They get a short text back right away.', onScreen: 'Text back', visual: 'SMS thread, one short reply', visualType: 'text_message', items: ['Sorry we missed you!'] }] });

{
  // Frames are handed out with the render job and reported back; a passing video goes to your review.
  const t = await finishedVideo({ qc: SHOT_PASS });
  const [job] = await t.queue.jobs();
  assert.equal(job.frameUploads.length, 9, 'three stills per shot');
  assert.deepEqual(job.frameUploads[0], { scene: 1, at: 'start', pathname: `frames/${job.code}-1-s1-start.jpg`, uploadToken: `tok:frames/${job.code}-1-s1-start.jpg` });
  assert.ok(t.tokens.filter((o) => o.pathname.startsWith('frames/')).every((o) => o.allowedContentTypes[0] === 'image/jpeg' && o.maximumSizeInBytes <= 3 * 1024 * 1024));
  const frames = [...framesFor(job.code, 1, 3), { scene: 9, at: 'start', url: `${BLOB}/x.jpg` }, { scene: 1, at: 'start', url: 'https://evil.test/x.jpg' }];
  let v = await t.queue.done(t.id, { url: `${BLOB}/videos/${job.code}-1.mp4`, seconds: 30, frames });
  assert.equal(v.stage, 'qc');
  assert.equal(v.data.qcFrames.length, 9, 'unknown shots and other hosts are ignored');
  await t.pipeline.tick();
  v = await t.store.getVideo(t.id);
  assert.equal(v.stage, 'final_review'); assert.equal(v.status, 'waiting_you');
  assert.equal(v.data.qc.pass, true);
  const qcCall = t.client.of('qc')[0].params;
  assert.equal(qcCall.model, 'claude-haiku-5-5');
  assert.match(qcCall.system, /Playbook/);
  const images = qcCall.messages[0].content.filter((b) => b.type === 'image');
  assert.equal(images.length, 9);
  assert.equal(images[0].source.type, 'url');
  assert.ok(qcCall.messages[0].content.some((b) => b.type === 'text' && b.text.includes('"Can you come Thursday?"')), 'the check knows the intended text');
  const qcRow = t.store._ledger.find((l) => l.service === 'qc');
  assert.ok(qcRow && qcRow.status === 'settled' && qcRow.agent === 'compliance', 'the check is charged under its own line');
  const stats = await t.store.qcStats('2026-11-01');
  assert.deepEqual(stats, { shots: 3, failed: 0, byCategory: {} });
  // An old render script that sends no frames still reaches your review.
  const t2 = await finishedVideo({ qc: SHOT_PASS });
  const [job2] = await t2.queue.jobs();
  assert.equal((await t2.queue.done(t2.id, { url: `${BLOB}/videos/${job2.code}-1.mp4`, seconds: 30 })).stage, 'final_review');
  assert.equal(t2.client.of('qc').length, 0);
  // A check that keeps failing is retried, then skipped so the video still reaches you.
  const t3 = await finishedVideo({ qc: () => { throw new Error('unreadable'); } });
  const [job3] = await t3.queue.jobs();
  await t3.queue.done(t3.id, { url: `${BLOB}/videos/${job3.code}-1.mp4`, seconds: 30, frames: framesFor(job3.code, 1, 3) });
  await t3.pipeline.tick();
  assert.equal((await t3.store.getVideo(t3.id)).stage, 'qc', 'retried on the next round');
  await t3.pipeline.tick(); await t3.pipeline.tick();
  const v3 = await t3.store.getVideo(t3.id);
  assert.equal(v3.stage, 'final_review'); assert.equal(v3.data.qc.skipped, true);
  assert.equal(t3.client.of('qc').length, 3);
}

{
  // A failed shot is rewritten and re-made once; if it fails again it is flagged for you, not looped.
  const t = await finishedVideo({ qc: SHOT2_GARBLED, fix: FIX2 });
  let [job] = await t.queue.jobs();
  await t.queue.done(t.id, { url: `${BLOB}/videos/${job.code}-1.mp4`, seconds: 30, frames: framesFor(job.code, 1, 3) });
  const before = await t.store.getVideo(t.id);
  assert.equal(t.fal.spoken.length, 3);
  await t.pipeline.tick();
  let v = await t.store.getVideo(t.id);
  assert.equal(t.client.of('fix').length, 1);
  assert.match(t.client.of('fix')[0].params.messages[0].content, /Shot 2: garbled_text: Second message reads/);
  // ...back through compliance and production, re-recording only the changed line, then rendered again.
  assert.equal(v.stage, 'produce'); assert.equal(v.status, 'render_queued');
  assert.equal(v.data.qcAttempts, 1);
  assert.deepEqual(v.data.scenes[1].items, ['Sorry we missed you!']);
  assert.equal(v.data.scenes[0].audioUrl, before.data.scenes[0].audioUrl, 'unchanged voice lines are kept');
  assert.equal(t.fal.spoken.length, 4, 'only the rewritten line is recorded again');
  assert.equal(t.fal.spoken[3], 'They get a short text back right away.');
  assert.ok(v.data.notes.some((n) => n.from === 'Shot check' && /Thrusday/.test(n.text)));
  assert.equal(t.client.of('review').length, 2, 'the rewrite was rules-checked again');
  [job] = await t.queue.jobs();
  assert.equal(job.frameUploads[0].pathname, `frames/${job.code}-2-s1-start.jpg`);
  await t.queue.done(t.id, { url: `${BLOB}/videos/${job.code}-2.mp4`, seconds: 30, frames: framesFor(job.code, 2, 3) });
  await t.pipeline.tick();
  v = await t.store.getVideo(t.id);
  assert.equal(v.stage, 'final_review', 'after one redo it goes to you');
  assert.equal(v.data.qc.pass, false); assert.equal(v.data.qc.attempt, 2);
  assert.equal(t.client.of('fix').length, 1, 'never redone twice');
  assert.ok((await t.store.recentEvents(30)).some((e) => /still has problems after one redo \(garbled or cut-off text\)/.test(e.text)));
  const stats = await t.store.qcStats('2026-11-01');
  assert.deepEqual(stats, { shots: 6, failed: 2, byCategory: { garbled_text: 2 } });
  const state = await buildState({ store: t.store, budget: t.budget, now, env: ENV });
  assert.equal(state.learning.qc.categories.find((c) => c.key === 'garbled_text').thisWeek, 2);
  assert.equal(state.learning.qc.thisWeek.failed, 2);
  assert.equal(state.learning.qc.recent[0].scene, 2);
  assert.equal(state.videos.find((x) => x.id === t.id).qc.attempt, 2);
  assert.ok(state.spend.services.find((s) => s.key === 'qc').today > 0, 'shot-check spend shows on the dashboard');
}

{
  // No redo when what is left of today's cap can't cover the whole redo.
  const t = await finishedVideo({ qc: SHOT2_GARBLED, fix: FIX2 });
  const [job] = await t.queue.jobs();
  await t.queue.done(t.id, { url: `${BLOB}/videos/${job.code}-1.mp4`, seconds: 30, frames: framesFor(job.code, 1, 3) });
  // Leave 3 US cents of today's cap: enough for the check itself, not for a rewrite and a second check.
  const st = await t.budget.status();
  await t.store.addCharge({ service: 'posting', agent: 'you', micros: st.dailyCap - st.today - 30_000, day: st.day, month: st.month, detail: 'test' });
  await t.pipeline.tick();
  const v = await t.store.getVideo(t.id);
  assert.equal(v.stage, 'final_review');
  assert.equal(t.client.of('fix').length, 0);
  assert.ok((await t.store.recentEvents(30)).some((e) => /not redone because today’s budget/.test(e.text)));
  const s = await t.budget.status();
  assert.ok(s.today <= s.dailyCap, 'never above the daily cap');
}

// ---------------------------------------------------------------- Analyst: real posts only
{
  const store = createMemoryStore();
  const budget = createBudget({ store, now });
  const client = fakeClient({
    ideas: () => IDEAS(1), script: SCRIPT, review: PASS,
    analyst: () => ({ learnings: ['Home services videos brought 3 audit requests; the others brought 0.', 'Hooks that open on a missed call did 40% better.', 'Data is still thin: 5 videos.'] }),
  });
  const pipeline = createPipeline({ store, budget, now, client, env: {} });
  const post = async (i, day, code) => store.createVideo({
    id: `p${i}`, code, stage: 'posted', status: 'done', title: `Posted ${i}`, service: 'Operations automation', industry: i === 0 ? 'Home services' : 'Real estate',
    createdDay: day, data: { hook: 'Hook', format: '30 s', slot: `${day} 09:00`, platforms: ['tiktok'] },
  });
  for (let i = 0; i < 4; i++) await post(i, '2026-11-27', `VPOST${i}`);
  await post(9, '2026-12-01', 'VPOST9'); // posted today: too fresh to judge
  await pipeline.tick();
  assert.equal(client.of('analyst').length, 0, 'not enough settled posts yet: nothing is written or spent');
  assert.equal(await store.getSetting('analyst_learnings', ''), '');
  assert.match((await store.listAgents()).find((a) => a.key === 'analyst').task, /Starts reporting after 5 posts/);

  await post(4, '2026-11-28', 'VPOST4');
  for (let n = 0; n < 3; n++) await store.addLead('VPOST0', `AW-${n}`);
  await store.setSetting('analyst_last_day', '');
  // A new day, before the ideas: the Analyst runs first and the Strategist reads the result.
  const pipeline2 = createPipeline({ store, budget, now: () => new Date('2026-12-02T15:00:00Z'), client, env: {} });
  await pipeline2.tick();
  assert.equal(client.of('analyst').length, 1);
  const table = client.of('analyst')[0].params.messages[0].content;
  assert.match(table, /"leads":3/);
  assert.equal((table.match(/"title":/g) || []).length, 5);
  const learnings = await store.getSetting('analyst_learnings', '');
  assert.match(learnings, /brought 3 audit requests/);
  assert.equal(learnings.includes('40%'), false, 'a line with an invented number is dropped');
  assert.match(learnings, /thin: 5 videos/, 'the count of videos is a real number');
  assert.match(client.of('ideas').at(-1).params.messages[0].content, /What performed best recently, from the Analyst:\n- Home services videos brought 3/);
  assert.ok((await store.recentEvents(20)).some((e) => /left out 1 line that quoted numbers not in the data/.test(e.text)));
  await pipeline2.tick();
  assert.equal(client.of('analyst').length, 1, 'once a day');
  assert.deepEqual(agents.numbersIn('3 of 12 shots, 1,200 views'), ['3', '12', '1200']);
}

// ---------------------------------------------------------------- helpers
function call(handler, { method = 'GET', path, body, headers = {} }) {
  const req = body === undefined ? Readable.from([]) : Readable.from([JSON.stringify(body)]);
  Object.assign(req, { method, url: path, headers: { host: 'www.automationworks.ca', ...headers } });
  return new Promise((resolve) => {
    const res = { statusCode: 0, headers: {}, setHeader(k, v) { this.headers[k.toLowerCase()] = v; }, end(b) { resolve({ status: this.statusCode, headers: this.headers, body: b ? JSON.parse(b) : null }); } };
    handler(req, res);
  });
}

assert.equal(usdToMicros(1), 1_000_000);
console.log('Lessons loop tests passed.');
