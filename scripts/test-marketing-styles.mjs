// Tests the two video styles: the owner's daily mix, switching a video's style, the cartoon episode
// production (frames, animated shots, narration, music) under the spending cap, and the illustrated
// explainer's character drawn once per industry.
// In-memory store, fake Claude and fake fal, so nothing is spent or sent. Run: npm test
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
import { createBudget } from '../lib/marketing/budget.js';
import { createPipeline } from '../lib/marketing/pipeline.js';
import { createRenderQueue } from '../lib/marketing/render-queue.js';
import { createMarketingHandler } from '../lib/marketing/handler.js';
import { createSessionToken, COOKIE } from '../lib/marketing/auth.js';
import { buildState } from '../lib/marketing/state.js';
import { CARTOON, EXPLAINER, estimate, cleanPlan, cartoonRemainingMaxMicros } from '../lib/marketing/styles.js';

const NOW = new Date('2026-12-01T15:00:00Z'); // 10:00 in Toronto
const now = () => NOW;
const ENV = { FAL_KEY: 'k', VIDEOS_READ_WRITE_TOKEN: 'vercel_blob_rw_x' };
const LOOK = 'https://example.com/look/roofer-sheet.jpg';
const voice = { voiceCostMicros: (t) => t.length * 20, MODEL: 'fal-ai/kokoro/american-english', voiceInput: (t) => ({ prompt: t }), audioUrlFrom: (o) => o.audio.url };

function fakeClient({ ideas, script }) {
  const calls = [];
  const respond = async (params) => {
    const text = typeof params.messages[0].content === 'string' ? params.messages[0].content : '';
    const kind = (Array.isArray(params.messages[0].content) && /^Check the finished video/.test(params.messages[0].content[0]?.text || '')) ? 'qc' : { 18000: 'ideas', 6000: text.startsWith('Propose') ? 'ideas' : 'script', 2000: 'review', 3000: 'fix', 1200: 'lesson', 1500: 'analyst' }[params.max_tokens];
    calls.push({ kind, text });
    const body = kind === 'ideas' ? ideas() : kind === 'script' ? script(text) : kind === 'review' ? { pass: true, problems: [] } : {};
    return { model: params.model, stop_reason: 'end_turn', usage: { input_tokens: 3000, output_tokens: 600 }, content: [{ type: 'text', text: JSON.stringify(body) }] };
  };
  return { calls, of: (k) => calls.filter((c) => c.kind === k), messages: { create: respond }, beta: { messages: { create: respond } } };
}

const IDEAS = (n, industry = 'Construction and contracting') => () => ({ ideas: ['Missed calls answered by text', 'Quote requests sorted overnight', 'Review requests after each job', 'Shipment updates without calls'].slice(0, n).map((title) => ({ title, service: 'Operations automation', industry, hook: 'You missed a call.', shows: 'Missed call, text back, booking.', format: '30 s', gag: 'The phone slides off the roof into a pool.' })) });
const EXPLAINER_SCRIPT = {
  durationSeconds: 20,
  scenes: [
    { voiceover: 'A customer calls while you are on a roof.', onScreen: 'Missed call', visual: 'Phone rings', visualType: 'missed_call', items: ['Homeowner'] },
    { voiceover: 'They get a text back right away.', onScreen: 'Text back', visual: 'SMS', visualType: 'text_message', items: ['Sorry we missed you!'] },
    { voiceover: 'Book a free audit at the link in our bio.', onScreen: 'Free audit', visual: 'Logo', visualType: 'cta', items: [] },
  ],
  captions: { instagram: 'Book a free audit at the link in our bio.', tiktok: 'Book a free audit at the link in our bio.', youtubeTitle: 'Missed call text back', youtubeDescription: 'How it works.' },
  hashtags: { instagram: ['#roofing'], tiktok: ['#automation'] },
};
const CARTOON_SCRIPT = {
  durationSeconds: 19, character: 'A roofer in his 30s, short beard, orange hi-vis vest, grey hoodie.', setting: 'A steep suburban roof on an overcast morning.',
  scenes: [
    { voiceover: '', onScreen: 'Third call this *hour*', visual: 'The phone buzzes in his vest', still: 'Close-up: phone buzzing in the vest pocket, he fumbles with gloves', motion: 'Phone vibrates, gloved hand reaches, slow push in', visualType: 'missed_call', items: ['New customer'] },
    { voiceover: '', onScreen: '', visual: 'The phone skids off the roof', still: 'Wide: phone sliding down the shingles, he lunges', motion: 'Phone slides and drops, he freezes', visualType: 'none', items: [] },
    { voiceover: 'Now every missed call gets a text back.', onScreen: '', visual: 'Homeowner gets a text', still: 'Homeowner on a sofa smiling at a blank glowing phone', motion: 'She smiles, phone glows', visualType: 'text_message', items: ['Sorry we missed you!', 'Thursday works'] },
    { voiceover: 'And the job books itself.', onScreen: '', visual: 'Roofer relaxing', still: 'Roofer sipping coffee on the ridge, relaxed', motion: 'He sips and smiles, gentle pull back', visualType: 'calendar', items: ['Roof quote', 'Thu 2:30 pm'] },
  ],
  cta: 'Want this for your business? Book a free audit at the link in our bio.',
  captions: { instagram: 'Book a free audit at the link in our bio.', tiktok: 'Book a free audit at the link in our bio.', youtubeTitle: 'Missed call text back', youtubeDescription: 'How it works.' },
  hashtags: { instagram: ['#roofing'], tiktok: ['#automation'] },
};
const SCRIPT_BY_STYLE = (text) => (text.startsWith('Write the shot list') ? CARTOON_SCRIPT : EXPLAINER_SCRIPT);

/** Fake fal: each job finishes on its second status check; outputs shaped like each model's. */
function fakeFal({ fail = () => false } = {}) {
  const jobs = new Map();
  const submits = [];
  let n = 0;
  const out = (model, id) => {
    if (model === CARTOON.imageModel || model === EXPLAINER.castModel) return { images: [{ url: `https://fal.media/img/${id}.jpg` }] };
    if (model === CARTOON.clipModel) return { video: { url: `https://fal.media/clip/${id}.mp4` } };
    if (model === CARTOON.voiceModel) return { audio: { url: `https://fal.media/vo/${id}.mp3` }, duration_ms: 3200 };
    return { audio: { url: `https://fal.media/a/${id}.wav` } };
  };
  return {
    submits,
    submit: async (model, input) => { const id = `r${++n}`; submits.push({ model, input, id }); jobs.set(id, { model, input, checks: 0 }); return { requestId: id, statusUrl: id, responseUrl: id }; },
    collect: async (job) => {
      const j = jobs.get(job.statusUrl);
      j.checks++;
      if (fail(j.model, j.input)) throw new Error('fal job failed: model error');
      return j.checks < 2 ? { done: false } : { done: true, output: out(j.model, job.statusUrl) };
    },
  };
}

function setup({ ideas = IDEAS(2), plan, look = LOOK, cap, failFal } = {}) {
  const store = createMemoryStore();
  const budget = createBudget({ store, now });
  const fal = fakeFal({ fail: failFal });
  const client = fakeClient({ ideas, script: SCRIPT_BY_STYLE });
  const pipeline = createPipeline({ store, budget, now, client, env: ENV, voice, fal, sleep: async () => {}, startRender: async () => ({ started: true }) });
  const init = async () => {
    if (plan) await store.setSetting('video_plan', plan);
    if (look) await store.setSetting('cartoon_style_ref', look);
    if (cap) await store.setSetting('monthly_cap_usd', cap);
  };
  return { store, budget, fal, client, pipeline, init };
}
const ledger = (store, service) => store._ledger.filter((l) => l.service === service);

// ---------------------------------------------------------------- estimates and the plan
{
  const c = estimate('cartoon', { quality: '480p' });
  // 7 images x $0.08 + 6 shots x 4 s x $0.1406 + narration + music + writing + check
  assert.equal(c.parts.frames, 560_000);
  assert.equal(c.parts.shots, Math.ceil(6 * 4 * 0.1406 * 1e6));
  assert.ok(c.total > 4_000_000 && c.total < 4_300_000, `cartoon 480p about $4.15 (got ${c.total})`);
  const sharp = estimate('cartoon', { quality: '720p' });
  assert.ok(sharp.total > 7_500_000 && sharp.total < 8_300_000, 'cartoon 720p about $8');
  assert.equal(estimate('cartoon', { music: false }).parts.music, 0, 'a house track means no music cost');
  const e = estimate('explainer');
  assert.ok(e.total < 100_000, 'an explainer costs cents');
  assert.equal(estimate('explainer', { newCast: true }).total - e.total, 80_000, 'a new character adds $0.08 once');
  assert.deepEqual(cleanPlan(null), { mainStyle: 'story', storyDirection: 'scenes', videosPerDay: 5, cartoonsPerDay: 0, quality: '480p' }, 'stories are the main style until the owner picks another mix');
  assert.deepEqual(cleanPlan({ cartoonsPerDay: 99, quality: '4k', mainStyle: 'cartoon' }), { mainStyle: 'story', storyDirection: 'scenes', videosPerDay: 5, cartoonsPerDay: 20, quality: '480p' });
  assert.equal(cleanPlan({ mainStyle: 'explainer' }).mainStyle, 'explainer');
  assert.equal(cleanPlan({ storyDirection: 'editorial' }).storyDirection, 'editorial');
  assert.equal(cleanPlan({ storyDirection: 'unknown' }).storyDirection, 'scenes');
  const editorial = estimate('story', { storyDirection: 'editorial' });
  assert.ok(editorial.parts.directing > 0);
  assert.equal(editorial.total, estimate('story').total + editorial.parts.directing, 'direction is visible in the estimate');
}

// ---------------------------------------------------------------- the daily mix decides each idea's style
{
  const t = setup({ ideas: IDEAS(4), plan: { cartoonsPerDay: 2, quality: '480p' } });
  await t.init();
  await t.pipeline.tick();
  const ideas = (await t.store.listVideos({ sinceDay: '2026-12-01' })).sort((a, b) => a.createdAt?.localeCompare?.(b.createdAt) || 0);
  const styles = ideas.map((v) => v.data.style);
  assert.equal(styles.filter((s) => s === 'cartoon').length, 2, 'two of the ideas are cartoons');
  assert.equal(styles.filter((s) => s === 'explainer').length, 2);
  assert.ok(ideas.every((v) => v.data.gag), 'every idea keeps its gag');
  assert.match(t.client.of('ideas')[0].text, /first 2 have the strongest, most visual gag/);
  const events = (await t.store.recentEvents(10)).map((e) => e.text);
  assert.ok(events.some((x) => /as cartoons/.test(x)));
}

// ---------------------------------------------------------------- switching a video's style
{
  const t = setup({ ideas: IDEAS(2) });
  await t.init();
  await t.pipeline.tick();
  const [a, b] = await t.store.listVideos({ sinceDay: '2026-12-01' });
  assert.equal(a.data.style, 'explainer');
  await t.pipeline.setStyle(a.id, 'cartoon');
  assert.equal((await t.store.getVideo(a.id)).data.style, 'cartoon');
  await assert.rejects(t.pipeline.setStyle(a.id, 'anime'), /Choose story, explainer or cartoon/);
  // Approving with a style sets it too.
  await t.pipeline.decide(b.id, 'approve', '', 'cartoon');
  assert.equal((await t.store.getVideo(b.id)).data.style, 'cartoon');
  // After the script: switching drops the script and writes it again for the new style.
  await t.store.updateVideo(b.id, { stage: 'compliance', status: 'queued', data: { scenes: CARTOON_SCRIPT.scenes, cta: CARTOON_SCRIPT.cta } });
  await t.pipeline.setStyle(b.id, 'explainer');
  const back = await t.store.getVideo(b.id);
  assert.equal(back.stage, 'script'); assert.equal(back.status, 'queued'); assert.equal(back.data.scenes, null); assert.equal(back.data.cta, null);
  // Once a cartoon has started (money spent on it), its style is locked.
  await t.store.updateVideo(b.id, { stage: 'produce', status: 'queued', data: { style: 'cartoon', cartoon: { started: true } } });
  await assert.rejects(t.pipeline.setStyle(b.id, 'explainer'), (e) => e.status === 409);
  // An explainer recording its voice can't switch either (a paid job is in flight).
  await t.store.updateVideo(a.id, { stage: 'produce', status: 'queued', data: { style: 'explainer', scenes: [{ voiceover: 'x', voiceJob: { ledgerId: 1 } }] } });
  await assert.rejects(t.pipeline.setStyle(a.id, 'cartoon'), (e) => e.status === 409);
}

// ---------------------------------------------------------------- a cartoon episode, start to render
{
  const t = setup({ ideas: IDEAS(1), plan: { cartoonsPerDay: 1, quality: '480p' } });
  await t.init();
  await t.pipeline.tick();
  const [idea] = await t.store.listVideos({ sinceDay: '2026-12-01' });
  assert.equal(idea.data.style, 'cartoon');
  await t.pipeline.decide(idea.id, 'approve');
  for (let i = 0; i < 4 && (await t.store.getVideo(idea.id)).status !== 'render_queued'; i++) await t.pipeline.tick();
  const v = await t.store.getVideo(idea.id);
  assert.match(t.client.of('script')[0].text, /^Write the shot list/, 'the Scriptwriter wrote a cartoon shot list');
  assert.equal(v.data.cta, CARTOON_SCRIPT.cta);
  assert.equal(v.data.character, CARTOON_SCRIPT.character);
  assert.equal(v.stage, 'produce'); assert.equal(v.status, 'render_queued');
  assert.ok(v.data.cartoon.sheetUrl && v.data.cartoon.ctaUrl && v.data.cartoon.musicUrl);
  assert.ok(v.data.scenes.every((s) => s.stillUrl && s.clipUrl), 'every shot has its frame and animated clip');
  assert.ok(v.data.scenes.filter((s) => s.voiceover).every((s) => s.audioUrl && s.voiceSeconds === 3.2), 'narration recorded with its length');
  assert.equal(v.data.scenes[0].audioUrl, undefined, 'silent gag shots have no narration');

  // What was sent to fal.
  const sheet = t.fal.submits.find((s) => s.model === CARTOON.imageModel && /Character sheet/.test(s.input.prompt));
  assert.deepEqual(sheet.input.image_urls, [LOOK], 'the character sheet copies the look picture');
  const stills = t.fal.submits.filter((s) => s.model === CARTOON.imageModel && s !== sheet);
  assert.equal(stills.length, 4);
  assert.ok(stills.every((s) => s.input.image_urls[0] === v.data.cartoon.sheetUrl && s.input.aspect_ratio === '9:16' && /No words, letters/.test(s.input.prompt)));
  const clips = t.fal.submits.filter((s) => s.model === CARTOON.clipModel);
  assert.equal(clips.length, 4);
  assert.ok(clips.every((s) => s.input.resolution === '480p' && s.input.duration === '4' && s.input.generate_audio === false && /^https:/.test(s.input.image_url)));
  assert.ok(t.fal.submits.filter((s) => s.model === CARTOON.voiceModel).every((s) => s.input.voice_setting.voice_id === 'Wise_Woman' && s.input.output_format === 'url'));
  assert.equal(t.fal.submits.filter((s) => s.model === CARTOON.musicModel).length, 1);

  // Every reserved cost was settled at fal's price, under its own spending line.
  for (const service of ['images', 'clips', 'voice', 'music']) assert.ok(ledger(t.store, service).every((l) => l.status === 'settled'), `${service} settled`);
  assert.equal(ledger(t.store, 'images').reduce((n, l) => n + l.micros, 0), 5 * Math.ceil(0.08 * 1e6 + 1));
  assert.equal(ledger(t.store, 'clips').reduce((n, l) => n + l.micros, 0), 4 * (Math.ceil(4 * 0.1406 * 1e6) + 1));
  assert.equal(ledger(t.store, 'music').length, 1);

  // The render job asks for the cartoon template with the clips, narration and music.
  const queue = createRenderQueue({ store: t.store, now, env: ENV, generateToken: async (o) => `tok:${o.pathname}` });
  const [job] = await queue.jobs();
  assert.equal(job.composition, 'CartoonEpisode'); assert.equal(job.style, 'cartoon');
  assert.equal(job.scenes.length, 4);
  assert.ok(job.scenes.every((s) => s.clipUrl));
  assert.equal(job.scenes[2].voiceSeconds, 3.2);
  assert.equal(job.cta.text, CARTOON_SCRIPT.cta); assert.ok(job.cta.audioUrl);
  assert.ok(job.music.url);
  assert.equal(job.frameUploads.length, 12, 'three frames per shot for the shot check');
}

// ---------------------------------------------------------------- a house music track means no music is generated
{
  const t = setup({ ideas: IDEAS(1), plan: { cartoonsPerDay: 1, quality: '720p' } });
  await t.init();
  await t.store.setSetting('cartoon_music_url', 'https://example.com/sitcom.mp3');
  await t.pipeline.tick();
  const [idea] = await t.store.listVideos({ sinceDay: '2026-12-01' });
  await t.pipeline.decide(idea.id, 'approve');
  for (let i = 0; i < 4 && (await t.store.getVideo(idea.id)).status !== 'render_queued'; i++) await t.pipeline.tick();
  const v = await t.store.getVideo(idea.id);
  assert.equal(v.status, 'render_queued');
  assert.equal(v.data.cartoon.musicUrl, 'https://example.com/sitcom.mp3');
  assert.equal(t.fal.submits.filter((s) => s.model === CARTOON.musicModel).length, 0);
  assert.ok(t.fal.submits.filter((s) => s.model === CARTOON.clipModel).every((s) => s.input.resolution === '720p'), 'sharper shots when the mix says 720p');
  assert.equal(v.data.cartoon.quality, '720p');
}

// ---------------------------------------------------------------- no look picture: the cartoon waits, spends nothing
{
  const t = setup({ ideas: IDEAS(1), plan: { cartoonsPerDay: 1, quality: '480p' }, look: null });
  await t.init();
  await t.pipeline.tick();
  const [idea] = await t.store.listVideos({ sinceDay: '2026-12-01' });
  await t.pipeline.decide(idea.id, 'approve');
  await t.pipeline.tick();
  const v = await t.store.getVideo(idea.id);
  assert.equal(v.stage, 'produce'); assert.equal(v.status, 'waiting_setup');
  assert.equal(t.fal.submits.length, 0);
  assert.equal((await t.store.listAgents()).find((a) => a.key === 'producer').task, 'Add the cartoon look (a reference picture link) under Video mix');
  // Setting the link later picks it up on the next round.
  await t.store.setSetting('cartoon_style_ref', LOOK);
  await t.pipeline.tick();
  assert.ok(t.fal.submits.length > 0, 'started once the look picture was set');
}

// ---------------------------------------------------------------- not enough budget: waits whole, then can switch
{
  const t = setup({ ideas: IDEAS(1), plan: { cartoonsPerDay: 1, quality: '480p' }, cap: 40 }); // $40 a month = $1.29 a day
  await t.init();
  await t.pipeline.tick();
  const [idea] = await t.store.listVideos({ sinceDay: '2026-12-01' });
  await t.pipeline.decide(idea.id, 'approve');
  await t.pipeline.tick();
  let v = await t.store.getVideo(idea.id);
  assert.equal(v.status, 'waiting_budget');
  assert.ok(v.data.budgetNeed > 2_000_000);
  assert.equal(t.fal.submits.length, 0, 'nothing is started that today can’t finish');
  const events = (await t.store.recentEvents(10)).map((e) => e.text);
  assert.ok(events.some((x) => /needs about \$\d+\.\d\d and \$\d+\.\d\d is left today/.test(x)));
  await t.pipeline.tick();
  assert.equal((await t.store.recentEvents(20)).filter((e) => /needs about/.test(e.text)).length, 1, 'said once, not every round');
  // The owner switches it to an explainer: the script is written again and it goes ahead.
  await t.pipeline.setStyle(idea.id, 'explainer');
  for (let i = 0; i < 3 && (await t.store.getVideo(idea.id)).status !== 'render_queued'; i++) await t.pipeline.tick();
  v = await t.store.getVideo(idea.id);
  assert.equal(v.data.style, 'explainer'); assert.equal(v.status, 'render_queued');
  assert.equal(cartoonRemainingMaxMicros({ data: { scenes: [], cartoon: { sheetUrl: 'x', musicUrl: 'y' } } }), 1, 'nothing left to make costs nothing');
}

// ---------------------------------------------------------------- a part that keeps failing sets the cartoon aside
{
  const t = setup({ ideas: IDEAS(1), plan: { cartoonsPerDay: 1, quality: '480p' }, failFal: (model, input) => model === CARTOON.clipModel && /freezes/.test(input.prompt) });
  await t.init();
  await t.pipeline.tick();
  const [idea] = await t.store.listVideos({ sinceDay: '2026-12-01' });
  await t.pipeline.decide(idea.id, 'approve');
  for (let i = 0; i < 12 && (await t.store.getVideo(idea.id)).stage !== 'failed'; i++) await t.pipeline.tick();
  const v = await t.store.getVideo(idea.id);
  assert.equal(v.stage, 'failed');
  assert.equal(t.fal.submits.filter((s) => s.model === CARTOON.clipModel && /freezes/.test(s.input.prompt)).length, 3, 'tried 3 times, no more');
  assert.ok(t.store._ledger.every((l) => l.status === 'settled'), 'no cost left reserved');
  assert.equal(ledger(t.store, 'clips').filter((l) => l.micros === 0).length, 3, 'failed shots cost nothing');
}

// ---------------------------------------------------------------- explainers: a character per industry, drawn once
{
  const t = setup({ ideas: IDEAS(2) });
  await t.init();
  await t.pipeline.tick();
  const [a, b] = await t.store.listVideos({ sinceDay: '2026-12-01' });
  await t.pipeline.decide(a.id, 'approve');
  await t.pipeline.decide(b.id, 'approve');
  for (let i = 0; i < 4; i++) await t.pipeline.tick();
  const casts = t.fal.submits.filter((s) => s.model === EXPLAINER.castModel);
  assert.equal(casts.length, 1, 'drawn once for the industry');
  assert.equal(casts[0].input.style, 'vector_illustration');
  assert.match(casts[0].input.prompt, /roofer/);
  const cast = await t.store.getSetting('cast', {});
  assert.ok(cast['Construction and contracting']);
  for (const id of [a.id, b.id]) {
    const v = await t.store.getVideo(id);
    assert.equal(v.status, 'render_queued');
    assert.equal(v.data.characterUrl, cast['Construction and contracting']);
  }
  assert.equal(ledger(t.store, 'images').length, 1);
  const queue = createRenderQueue({ store: t.store, now, env: ENV, generateToken: async (o) => `tok:${o.pathname}` });
  const [job] = await queue.jobs({ limit: 1 });
  assert.equal(job.composition, 'ServiceDemoV2'); assert.equal(job.format, 'explainer');
  assert.equal(job.scenes[0].character.mood, 'stressed');
  assert.equal(job.scenes.at(-1).character, null, 'no character on the end card');
  assert.equal(job.music, null);
}

// ---------------------------------------------------------------- the dashboard: mix, links, style, state
{
  const t = setup({ ideas: IDEAS(2), look: null });
  await t.init();
  await t.pipeline.tick();
  const env = { DASHBOARD_SECRET: 's3cret', CRON_SECRET: 'cron', DATABASE_URL: 'memory' };
  const handler = createMarketingHandler({ env, now, getStore: () => t.store, getBudget: (s) => createBudget({ store: s, now }), getPipeline: () => t.pipeline });
  const cookie = `${COOKIE}=${createSessionToken('sales@automationworks.ca', 's3cret', NOW.getTime())}`;
  const post = (action, body) => call(handler, { method: 'POST', path: `/api/marketing/${action}/`, body, headers: { cookie, origin: 'https://www.automationworks.ca' } });

  assert.equal((await post('settings', { plan: { cartoonsPerDay: 3, quality: '720p' } })).status, 200);
  assert.deepEqual(await t.store.getSetting('video_plan'), { mainStyle: 'explainer', storyDirection: 'scenes', videosPerDay: 5, cartoonsPerDay: 3, quality: '720p' }, 'the saved main style is kept when only the cartoons change');
  assert.equal((await post('settings', { plan: { mainStyle: 'story', cartoonsPerDay: 0 } })).status, 200);
  assert.equal((await t.store.getSetting('video_plan')).mainStyle, 'story');
  assert.equal((await post('settings', { plan: { mainStyle: 'cartoon', cartoonsPerDay: 0 } })).status, 400, 'cartoons are a mix-in, not the main style');
  assert.equal((await post('settings', { plan: { storyDirection: 'editorial', cartoonsPerDay: 0 } })).status, 200);
  assert.equal((await post('settings', { plan: { cartoonsPerDay: 3, quality: '720p' } })).status, 200);
  assert.equal((await t.store.getSetting('video_plan')).storyDirection, 'editorial', 'partial settings preserve the chosen direction');
  assert.equal((await post('settings', { plan: { storyDirection: 'unknown', cartoonsPerDay: 0 } })).status, 400);
  assert.equal((await post('settings', { plan: { cartoonsPerDay: -1 } })).status, 400);
  assert.equal((await post('settings', { plan: { cartoonsPerDay: 2, quality: '4k' } })).status, 400);
  assert.equal((await post('settings', { look: { styleRef: 'http://insecure.example/x.jpg' } })).status, 400, 'links must be https');
  assert.equal((await post('settings', { look: { styleRef: LOOK, music: 'https://example.com/m.mp3' } })).status, 200);
  assert.equal(await t.store.getSetting('cartoon_style_ref'), LOOK);
  assert.equal((await post('settings', { look: { music: '' } })).status, 200);
  assert.equal(await t.store.getSetting('cartoon_music_url'), '', 'a link can be removed');

  const [v] = await t.store.listVideos({ sinceDay: '2026-12-01' });
  assert.equal((await post('style', { videoId: v.id, style: 'cartoon' })).status, 200);
  assert.equal((await post('style', { videoId: v.id, style: 'anime' })).status, 400);
  assert.equal((await post('style', { videoId: 'nope', style: 'cartoon' })).status, 404);
  assert.equal((await call(handler, { method: 'POST', path: '/api/marketing/style/', body: { videoId: v.id, style: 'explainer' } })).status, 401, 'signed-in owner only');
  assert.equal((await post('decide', { videoId: v.id, decision: 'approve', style: 'sideways' })).status, 400);

  const state = await buildState({ store: t.store, budget: t.budget, now, env: {} });
  assert.equal(state.videoPlan.cartoonsPerDay, 3); assert.equal(state.videoPlan.quality, '720p');
  assert.equal(state.videoPlan.look.styleRef, LOOK);
  assert.ok(state.videoPlan.perStyle.cartoon720 > state.videoPlan.perStyle.cartoon480);
  assert.ok(state.videoPlan.perStyle.editorial > state.videoPlan.perStyle.story);
  assert.equal(state.videoPlan.perMonth, state.videoPlan.perDay * 31);
  const sv = state.videos.find((x) => x.id === v.id);
  assert.equal(sv.style, 'cartoon');
  assert.ok(sv.estimate > 7_000_000, 'a 720p cartoon is estimated at about $8');
  assert.ok(state.videos.some((x) => x.style === 'explainer' && x.estimate < 200_000));
  assert.ok(state.spend.services.some((s) => s.key === 'clips' && /Seedance/.test(s.name)));
  assert.ok(state.spend.services.some((s) => s.key === 'images') && state.spend.services.some((s) => s.key === 'music'));
}

function call(handler, { method = 'GET', path, body, headers = {} }) {
  const req = body === undefined ? Readable.from([]) : Readable.from([JSON.stringify(body)]);
  Object.assign(req, { method, url: path, headers: { host: 'www.automationworks.ca', ...headers } });
  return new Promise((resolve) => {
    const res = { statusCode: 0, headers: {}, setHeader(k, v) { this.headers[k.toLowerCase()] = v; }, end(b) { resolve({ status: this.statusCode, headers: this.headers, body: b ? JSON.parse(b) : null }); } };
    handler(req, res);
  });
}

console.log('Video style tests passed.');
