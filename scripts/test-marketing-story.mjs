// Tests the story explainer (the main format): its cost estimate, the code checks on figures and on
// where the company shows up, story production (one narration take, no pictures: the template draws
// an illustrated world), "approve all" and the render job.
// In-memory store, fake Claude and fake fal, so nothing is spent or sent. Run: npm test
import assert from 'node:assert/strict';
import { createMemoryStore } from '../lib/marketing/store-memory.js';
import { createBudget } from '../lib/marketing/budget.js';
import { createPipeline, spokenSeconds, takeWords, splitTake } from '../lib/marketing/pipeline.js';
import { judgeTrack, STORY_MUSIC_PROMPT, STORY_MUSIC_RULE, STORY_MUSIC_TRACKS, pickStoryTrack } from '../lib/marketing/music.js';
import { existsSync } from 'node:fs';
import { createRenderQueue } from '../lib/marketing/render-queue.js';
import { hardCheck } from '../lib/marketing/agents.js';
import { buildState } from '../lib/marketing/state.js';
import { CARTOON, STORY, estimate, cleanPlan } from '../lib/marketing/styles.js';
import { figuresCheck, brandPlacementCheck, storyFigures, spoken, cleanScene } from '../lib/marketing/story.js';
import { STORY_SETS, SET_IDS, pickSet, pickSets } from '../lib/marketing/story-sets.js';
import { readFileSync, readdirSync } from 'node:fs';

const NOW = new Date('2026-12-01T15:00:00Z'); // 10:00 in Toronto
const now = () => NOW;
const ENV = { FAL_KEY: 'k', VIDEOS_READ_WRITE_TOKEN: 'vercel_blob_rw_x' };
const voice = { voiceCostMicros: (t) => t.length * 20, MODEL: 'fal-ai/kokoro/american-english', voiceInput: (t) => ({ prompt: t }), audioUrlFrom: (o) => o.audio.url };

const L = (text, amount = 0, flag = '') => ({ text, amount, flag });
const COUCH = 'A person on a couch at seven in the evening holding a phone to their ear, takeout menus on the coffee table.';
const DRIVER = 'A delivery driver waiting by a busy takeout counter at dusk, bags piling up behind the glass.';
/** The "Friday night" mock as a script: the issue first, AutomationWorks only in the last part. */
const STORY_SCRIPT = () => ({
  durationSeconds: 44, business: 'Marigold Kitchen',
  scenes: [
    { kind: 'number', voiceover: 'This takeout spot lost [$672] in one Friday night.', label: 'gone in one Friday night', lines: [], count: 0, amount: 672 },
    { kind: 'street', voiceover: "It's [seven] o'clock. You're hungry, so you [call.]", label: 'Marigold Kitchen', lines: [L('Thai takeout · Fri 7:00 PM')], count: 0, amount: 0 },
    { kind: 'call', voiceover: 'It rings. And [rings.] [Nobody] picks up.', label: 'Marigold Kitchen', lines: [L('No answer', 0, 'bad')], count: 0, amount: 48, backdrop: COUCH },
    { kind: 'place', voiceover: "[Inside,] the phone hasn't [stopped] ringing.", label: 'Right now', lines: [L('Phone: 4 callers waiting', 0, 'bad'), L('Cook: plating 6 orders')], count: 0, amount: 0, backdrop: 'ignored: the place scene shows its own picture' },
    { kind: 'moment', voiceover: 'Out front, a [driver] is already waiting.', label: 'Fri · 7:12 PM', lines: [], count: 0, amount: 0, backdrop: DRIVER },
    { kind: 'checkout', voiceover: 'So you order on a delivery [app] instead.', label: 'Checkout · delivery app', lines: [L('2× Pad thai', 32), L('Spring rolls', 9), L('Thai iced tea', 7)], count: 0, amount: 0, backdrop: COUCH },
    { kind: 'receipt', voiceover: 'Same [food,] but the app keeps a [cut] of every order.', label: 'Delivery app payout', lines: [L('Customer paid for food', 48), L('Kept by the app', -14.4, 'highlight')], count: 0, amount: 0 },
    { kind: 'tally', voiceover: '[14] missed calls on one Friday is more than [$600] gone.', label: 'Friday night', lines: [L('Missed calls'), L('Average order')], count: 14, amount: 48 },
    { kind: 'fix', voiceover: 'At [AutomationWorks,] we set up an assistant that picks up when you [can’t.]', label: 'Missed-call assistant', lines: [L('Answers every call'), L('Takes the order')], count: 0, amount: 0 },
    { kind: 'share', voiceover: 'Know someone who runs a [restaurant?] [Send] this to them.', label: 'Dana', lines: [], count: 0, amount: 0 },
  ],
  captions: { instagram: 'Ever wondered why the phone just rings out? Book a free audit at the link in our bio.', tiktok: 'Why nobody picks up on a Friday. Book a free audit at the link in our bio.', youtubeTitle: 'Why nobody picks up on a Friday night', youtubeDescription: 'The story of one busy takeout spot.' },
  hashtags: { instagram: ['#restaurant'], tiktok: ['#smallbusiness'] },
});

/** The Strategist's story rewrite: one entry per numbered idea, plus a stray number it must ignore. */
const RESTORY = (text) => {
  const n = Number(text.match(/Rewrite these (\d+) video ideas/)[1]);
  const arcs = ['customer_view', 'three_signs', 'myth_fact', 'before_after'];
  return { ideas: [...Array.from({ length: n }, (_, i) => ({ n: i + 1, title: `Why the phone rings out ${i + 1}`, hook: 'POV: you call and nobody picks up.', shows: 'A customer calls, it rings out, they order elsewhere; the fix at the end.', arc: arcs[i % arcs.length], hookStyle: 'pov' })), { n: 99, title: 'Stray', hook: 'Stray', shows: '', arc: 'money_leak', hookStyle: 'number' }] };
};

function fakeClient({ ideas, script = STORY_SCRIPT, restory = RESTORY }) {
  const calls = [];
  const respond = async (params) => {
    const text = typeof params.messages[0].content === 'string' ? params.messages[0].content : '';
    const kind = (Array.isArray(params.messages[0].content) && /^Check the finished video/.test(params.messages[0].content[0]?.text || '')) ? 'qc' : { 18000: 'ideas', 6000: text.startsWith('Propose') ? 'ideas' : 'script', 7000: 'restory', 15000: 'story', 2000: 'review', 3000: 'fix', 1200: 'lesson', 1500: 'analyst' }[params.max_tokens];
    calls.push({ kind, text, system: params.system });
    const body = kind === 'ideas' ? ideas() : kind === 'restory' ? restory(text) : kind === 'story' ? script(text) : kind === 'review' ? { pass: true, problems: [] } : {};
    return { model: params.model, stop_reason: 'end_turn', usage: { input_tokens: 3000, output_tokens: 600 }, content: [{ type: 'text', text: JSON.stringify(body) }] };
  };
  return { calls, of: (k) => calls.filter((c) => c.kind === k), messages: { create: respond }, beta: { messages: { create: respond } } };
}

const IDEAS = (n, industry = 'Restaurants and takeout') => () => ({ ideas: ['Why nobody picks up on a Friday night', 'The order that never reached the kitchen', 'Where the delivery app money goes', 'The table that was never booked'].slice(0, n).map((title, i) => ({ title, service: 'Operations automation', industry, hook: 'This takeout spot lost a whole Friday night.', shows: 'Calls ringing out, a delivery app order, the money lost.', format: '40 s story', gag: '', arc: ['money_leak', 'customer_view', 'three_signs', 'myth_fact'][i], hookStyle: 'number' })) });

/** Fake fal: each job finishes on its second status check; outputs shaped like each model's. */
function fakeFal() {
  const jobs = new Map();
  const submits = [];
  let n = 0;
  // fal's ElevenLabs v4 returns character timings (as in a live test), with a pause after punctuation.
  const timings = (text) => {
    let t = 0;
    const chunk = { characters: [], character_start_times_seconds: [], character_end_times_seconds: [] };
    for (const c of text) { chunk.characters.push(c); chunk.character_start_times_seconds.push(t); t += /[.?!,]/.test(c) ? 0.5 : 0.06; chunk.character_end_times_seconds.push(t); }
    return [chunk];
  };
  const out = (model, id, input) => {
    if (model === CARTOON.clipModel) return { video: { url: `https://fal.media/clip/${id}.mp4` } };
    if (model === STORY.voiceModel) return STORY.voiceEngine === 'minimax' ? { audio: { url: `https://fal.media/vo/${id}.mp3` }, duration_ms: 2600 }
      : { audio: { url: `https://fal.media/vo/${id}.mp3` }, timestamps: timings(input.text) };
    return { audio: { url: `https://fal.media/a/${id}.wav` } };
  };
  return {
    submits,
    submit: async (model, input) => { const id = `r${++n}`; submits.push({ model, input, id }); jobs.set(id, { model, input, checks: 0 }); return { requestId: id, statusUrl: id, responseUrl: id }; },
    collect: async (job) => { const j = jobs.get(job.statusUrl); j.checks++; return j.checks < 2 ? { done: false } : { done: true, output: out(j.model, job.statusUrl, j.input) }; },
  };
}

function setup({ ideas = IDEAS(2), cap, plan } = {}) {
  const store = createMemoryStore();
  const budget = createBudget({ store, now });
  const fal = fakeFal();
  const client = fakeClient({ ideas });
  const pipeline = createPipeline({ store, budget, now, client, env: ENV, voice, fal, sleep: async () => {}, startRender: async () => ({ started: true }) });
  const init = async () => {
    if (cap) await store.setSetting('monthly_cap_usd', cap);
    if (plan) await store.setSetting('video_plan', plan);
  };
  return { store, budget, fal, client, pipeline, init };
}

/** Tick until every video has left production (or give up). */
async function runUntilMade(t, max = 12) {
  for (let i = 0; i < max; i++) {
    await t.pipeline.tick();
    const vs = await t.store.listVideos({ sinceDay: '2026-12-01' });
    if (vs.filter((v) => v.stage !== 'idea_review').every((v) => v.stage === 'produce' && v.status === 'render_queued')) return vs;
  }
  return t.store.listVideos({ sinceDay: '2026-12-01' });
}

// ---------------------------------------------------------------- cost and plan
{
  const e = estimate('story');
  assert.ok(e.total > 500_000 && e.total < 700_000, `a story costs about 60 cents: written by Opus and edited, then narrated (got ${e.total})`);
  assert.deepEqual(Object.keys(e.parts).sort(), ['check', 'voice', 'writing'], 'no pictures are paid for: the template draws the world');
  assert.ok(e.total * 10 > 5_000_000 && e.total * 10 < 7_000_000, '10 stories a day cost about $6');
  assert.equal(cleanPlan(null).mainStyle, 'story', 'stories are the main style');
}

// ---------------------------------------------------------------- narration length from either engine
{
  assert.equal(spokenSeconds({ duration_ms: 3200 }), 3.2, 'MiniMax reports the length');
  assert.equal(spokenSeconds({ timestamps: [{ text: 'a', start: 0, end: 1.2 }, { text: 'b', start: 1.3, end: 2.75 }] }), 2.75, 'ElevenLabs: the last word ends it');
  assert.equal(spokenSeconds({ timestamps: { words: [{ word: 'a', start_time: 0, end_time: 1.9 }] } }), 1.9);
  assert.equal(spokenSeconds({ audio: { url: 'x' } }), null, 'unknown: the renderer measures the file');

  // The story music rotation: every bed ships with the template, and no two stories in a row share one.
  const urls = STORY_MUSIC_TRACKS.map((x) => x.url);
  assert.ok(urls.length >= 5 && new Set(urls).size === urls.length, 'several different beds');
  assert.ok(urls.every((u) => existsSync(new URL(`../video/public/${u.replace('static:', '')}`, import.meta.url))), 'every bed is in video/public');
  assert.equal(pickStoryTrack([]), urls[0]);
  assert.equal(pickStoryTrack([urls[0]]), urls[1], 'a bed nobody used lately comes first');
  assert.equal(pickStoryTrack([...urls].reverse()), urls[0], 'when all were used, the one used longest ago');
  assert.equal(pickStoryTrack([urls[2], urls[1], urls[0], urls[4], urls[3]]), urls[3]);

  // The music rule: dark detuned saw texture, a motif, a strong opening, no vocals or drops, a business licence.
  const fullLicense = { business: true, monetized: true, ads: true, platforms: ['Instagram', 'TikTok', 'YouTube', 'Facebook', 'LinkedIn'] };
  const good = { tags: ['dark synthwave', 'detuned saw', 'ominous', 'hypnotic'], introSeconds: 1, vocals: 'none', drop: false, motif: true, bpm: 88 };
  assert.equal(judgeTrack({ ...good, license: fullLicense }).verdict, 'use');
  assert.equal(judgeTrack(good).verdict, 'reference-only', 'no licence, reference only');
  assert.match(judgeTrack({ ...good, license: { ...fullLicense, platforms: ['YouTube'] } }).reasons[0], /instagram, tiktok, facebook, linkedin/);
  assert.equal(judgeTrack({ ...good, tags: ['happy ukulele', 'synth'] }).verdict, 'reject', 'playful beds are out');
  assert.equal(judgeTrack({ ...good, vocals: 'lyrics' }).verdict, 'reject');
  assert.equal(judgeTrack({ ...good, drop: true }).verdict, 'reject');
  assert.equal(judgeTrack({ ...good, introSeconds: 12 }).verdict, 'reject', 'a long intro is out...');
  assert.equal(judgeTrack({ ...good, introSeconds: 12, startAt: 24, license: fullLicense }).verdict, 'use', '...unless a strong start point is given');
  assert.equal(judgeTrack({ tags: 'dark detuned synth, eerie' }).verdict, 'needs-listening', 'unknowns are checked by ear, never guessed');
  assert.match(STORY_MUSIC_PROMPT, /detuned/); assert.ok(STORY_MUSIC_RULE.mustHave.length >= 4);

  // Cutting a one-take narration into lines (shaped like ElevenLabs' real word timings).
  const words = takeWords({ timestamps: [
    { text: 'Lost', start: 0, end: 0.3 }, { text: '$672.', start: 0.4, end: 1.1 },
    { text: 'You', start: 1.6, end: 1.7 }, { text: "can't,", start: 1.8, end: 2.2 }, { text: 'and', start: 2.24, end: 2.3 }, { text: 'so', start: 2.4, end: 2.6 }] });
  assert.equal(words.length, 6);
  assert.deepEqual(takeWords({ wordTimings: [{ text: 'Hi', startSeconds: 0, endSeconds: 0.2 }, { text: '—', startSeconds: 0.2, endSeconds: 0.3 }] }), [{ text: 'Hi', start: 0, end: 0.2 }], 'punctuation alone is not a word');
  assert.deepEqual(splitTake(words, ['Lost $672.', "You can't,", 'and so']), [
    { from: 0, seconds: 1.25 }, { from: 1.55, seconds: 0.67 }, { from: 2.22, seconds: 0.53 }], 'each line ends just before the next one starts, and no sound plays twice');
  assert.equal(splitTake(words, ['Lost $672.', 'You']), null, 'words that do not match the script mean recording line by line');

  // fal's Eleven v4 really answers with character timings in chunks that split words (from a live test, Dec 2 2026).
  const falV4 = { timestamps: [
    { characters: [...'This takeout spot '], character_start_times_seconds: [0, 0.15, 0.18, 0.21, 0.24, 0.32, 0.38, 0.44, 0.5, 0.56, 0.587, 0.613, 0.64, 0.72, 0.8, 0.88, 0.96, 1.04], character_end_times_seconds: [0.15, 0.18, 0.21, 0.24, 0.32, 0.38, 0.44, 0.5, 0.56, 0.587, 0.613, 0.64, 0.72, 0.8, 0.88, 0.96, 1.04, 1.12] },
    { characters: [...'lost $'], character_start_times_seconds: [1.12, 1.2, 1.28, 1.36, 1.44, 1.6], character_end_times_seconds: [1.2, 1.28, 1.36, 1.44, 1.6, 2.02] },
    { characters: [...'672'], character_start_times_seconds: [2.02, 2.48, 2.96], character_end_times_seconds: [2.48, 2.96, 3.36] },
    { characters: [...' in one Friday night.'], character_start_times_seconds: [3.36, 3.44, 3.52, 3.6, 3.68, 3.76, 3.84, 3.92, 4, 4.053, 4.107, 4.16, 4.213, 4.267, 4.32, 4.4, 4.464, 4.528, 4.592, 4.656, 4.72], character_end_times_seconds: [3.44, 3.52, 3.6, 3.68, 3.76, 3.84, 3.92, 4, 4.053, 4.107, 4.16, 4.213, 4.267, 4.32, 4.4, 4.464, 4.528, 4.592, 4.656, 4.72, 4.8] },
    { characters: [...' It rings. And rings'], character_start_times_seconds: [4.8, 5.44, 5.52, 5.6, 5.68, 5.92, 5.98, 6.04, 6.1, 6.16, 6.48, 6.8, 6.88, 6.96, 7.04, 7.12, 7.2, 7.32, 7.44, 7.56], character_end_times_seconds: [5.44, 5.52, 5.6, 5.68, 5.92, 5.98, 6.04, 6.1, 6.16, 6.48, 6.8, 6.88, 6.96, 7.04, 7.12, 7.2, 7.32, 7.44, 7.56, 7.68] },
    { characters: ['.'], character_start_times_seconds: [7.68], character_end_times_seconds: [8] }] };
  const v4words = takeWords(falV4);
  assert.deepEqual(v4words.map((w) => w.text), ['This', 'takeout', 'spot', 'lost', '$672', 'in', 'one', 'Friday', 'night.', 'It', 'rings.', 'And', 'rings.'], 'characters are joined across chunks into words');
  assert.deepEqual([v4words[4].start, v4words[4].end], [1.6, 3.36]);
  assert.deepEqual(splitTake(v4words, ['This takeout spot lost $672 in one Friday night.', 'It rings. And rings.']), [{ from: 0, seconds: 4.95 }, { from: 5.39, seconds: 2.76 }], 'a real fal take cuts into its lines');
  assert.equal(spokenSeconds(falV4), 8, 'a single line\'s length comes from its last character');
}

// ---------------------------------------------------------------- figures check
{
  const scenes = STORY_SCRIPT().scenes;
  assert.deepEqual(figuresCheck(scenes), [], 'the mock story’s figures all add up');
  const { money } = storyFigures(scenes);
  assert.ok(money.has(672) && money.has(48) && money.has(14.4), 'totals are worked out in code');
  const wrong = scenes.map((s) => ({ ...s }));
  wrong[0] = { ...wrong[0], voiceover: 'This takeout spot lost [$900] in one Friday night.' };
  assert.ok(figuresCheck(wrong).some((p) => p.where === 'Scene 1' && /match a figure/.test(p.rule)), 'a dollar amount that matches nothing fails');
  const big = scenes.map((s) => (s.kind === 'number' ? { ...s, amount: 700 } : s));
  assert.ok(figuresCheck(big).some((p) => /big number/.test(p.rule)), 'the big number must equal a figure in the story');
  const words = scenes.map((s) => (s.kind === 'tally' ? { ...s, voiceover: 'That is six hundred dollars gone.' } : s));
  assert.ok(figuresCheck(words).some((p) => /digits/.test(p.rule)), 'money in words is refused');
  const hedges = scenes.map((s) => (s.kind === 'tally' ? { ...s, voiceover: 'Almost [$700] gone, about $670 really.' } : s));
  assert.deepEqual(figuresCheck(hedges), [], '"almost" and "about" allow a close figure');
  const tally = scenes.map((s) => (s.kind === 'tally' ? { ...s, count: 0 } : s));
  assert.ok(figuresCheck(tally).some((p) => /tally needs/.test(p.rule)));
}

// ---------------------------------------------------------------- brand placement and the rules check
{
  const scenes = STORY_SCRIPT().scenes;
  assert.deepEqual(brandPlacementCheck(scenes), [], 'the company only shows up at the end');
  const early = scenes.map((s, i) => (i === 1 ? { ...s, voiceover: 'Our assistant answers every call.' } : s));
  assert.equal(brandPlacementCheck(early)[0].where, 'Scene 2', 'the company may not appear in the first two thirds');
  const fixAt = scenes.findIndex((x) => x.kind === 'fix');
  const earlyFix = [scenes[0], { ...scenes[fixAt] }, ...scenes.slice(1, fixAt), ...scenes.slice(fixAt + 1)];
  assert.equal(brandPlacementCheck(earlyFix).length, 1, 'neither may the fix scene');

  const video = (s) => ({ title: 'Why nobody picks up on a Friday night', data: { style: 'story', scenes: s, captions: STORY_SCRIPT().captions } });
  assert.deepEqual(hardCheck(video(scenes)), [], 'a story may show illustrative figures');
  const price = scenes.map((s, i) => (i === 7 ? { ...s, voiceover: 'AutomationWorks sets this up for $99 a month.' } : s));
  assert.ok(hardCheck(video(price)).some((p) => /price of AutomationWorks/.test(p.rule)), 'never a price of our own');
  assert.ok(hardCheck({ ...video(scenes), title: 'The $672 Friday night' }).length > 0, 'titles and captions keep every rule');
}

// ---------------------------------------------------------------- strategist, approve all, production and the render job
{
  const t = setup({ ideas: IDEAS(3) });
  await t.init();
  await t.pipeline.tick();
  const ideas = await t.store.listVideos({ sinceDay: '2026-12-01' });
  assert.equal(ideas.length, 3);
  assert.ok(ideas.every((v) => v.data.style === 'story'), 'every idea is a story by default');
  assert.deepEqual(ideas.map((v) => v.data.arc).sort(), ['customer_view', 'money_leak', 'three_signs'], 'each idea keeps its arc');
  assert.ok(ideas.every((v) => v.data.hookStyle === 'number'));
  const prompt = t.client.of('ideas')[0].text;
  assert.match(prompt, /only at the end|not ads/i, 'ideas are everyday issues first, the company last');

  assert.equal(await t.pipeline.approveIdeas([...ideas.map((v) => v.id), ideas[0].id, 'nope']), 3, 'approve all approves each idea once');
  assert.equal(await t.pipeline.approveIdeas(ideas.map((v) => v.id)), 0, 'already approved ideas are skipped');
  assert.match((await t.store.recentEvents(5)).map((e) => e.text).join('\n'), /Approved 3 ideas at once/);

  const made = await runUntilMade(t);
  const v = made.find((x) => x.id === ideas[0].id);
  const ledger_ = (service) => t.store._ledger.filter((l) => l.service === service);
  assert.equal(v.stage, 'produce'); assert.equal(v.status, 'render_queued');
  assert.equal(v.data.business, 'Marigold Kitchen');
  const voices = t.fal.submits.filter((s) => s.model === STORY.voiceModel);
  assert.equal(voices.length, 3, 'one continuous narration take per story');
  assert.equal(STORY.voiceModel, 'elevenlabs/tts/eleven-v4', 'stories are narrated by ElevenLabs v4 Hale, like the first mock');
  assert.equal(voices[0].input.voice, 'dXtC3XhB9GtPusIpNtQx');
  assert.equal(voices[0].input.similarity_boost, 0.75);
  assert.equal(voices[0].input.timestamps, true, 'word timestamps cut the take into lines');
  assert.ok(voices[0].input.text.startsWith('This takeout spot lost $672 in one Friday night. '), 'the whole story in one read');
  const take = v.data.scenes[0].audioUrl;
  assert.ok(take.startsWith('https://') && v.data.scenes.every((s) => s.audioUrl === take), 'every scene plays its stretch of the one take');
  assert.equal(v.data.scenes[0].audioFrom, 0);
  assert.ok(v.data.scenes.every((s, i) => s.voiceSeconds > 0 && (!i || s.audioFrom >= v.data.scenes[i - 1].audioFrom + v.data.scenes[i - 1].voiceSeconds - 1e-6)), 'lines follow one another without overlapping');
  assert.ok(!voices.some((s) => /[[\]]/.test(s.input.text)), 'the narrator never reads the [key word] markers');
  // No pictures: every scene is drawn by the template's illustrated world, picked from its backdrop sentence.
  assert.deepEqual([...new Set(t.fal.submits.map((s) => s.model))], [STORY.voiceModel], 'a story only pays for its narration');
  assert.equal(ledger_('images').length + ledger_('clips').length, 0, 'nothing is drawn or animated');
  assert.deepEqual(v.data.pictures, {});
  const ledger = ledger_;
  assert.ok(ledger('voice').every((l) => l.status === 'settled'), 'every cost is settled and shows on the dashboard');

  const queue = createRenderQueue({ store: t.store, now, env: ENV, generateToken: async (o) => `tok:${o.pathname}` });
  const jobs = await queue.jobs({ limit: 5 });
  const job = jobs.find((j) => j.id === v.id);
  assert.equal(job.composition, 'StoryExplainer');
  assert.equal(job.business, 'Marigold Kitchen');
  assert.ok(job.trades.length >= 4, 'the share scene names trades in the same industry');
  assert.equal(job.scenes.length, 10);
  assert.equal(job.scenes.find((x) => x.kind === 'moment').backdrop, DRIVER, 'the render gets where each scene happens (it picks the place in the world)');
  assert.equal(job.scenes.find((x) => x.kind === 'fix').backdrop, '');
  assert.equal(job.scenes[0].spoken, 'This takeout spot lost $672 in one Friday night.');
  assert.equal(job.scenes[0].voiceover, 'This takeout spot lost [$672] in one Friday night.', 'the template still sees the key words');
  assert.ok(job.scenes.every((s) => s.audioUrl && s.voiceSeconds && typeof s.audioFrom === 'number'));
  // Music: each story has its own bed, and the render plays it.
  const beds = made.map((x) => x.data.music);
  assert.equal(new Set(beds).size, made.length, 'the three stories each get a different music bed');
  assert.ok(beds.every((b) => STORY_MUSIC_TRACKS.some((x) => x.url === b)));
  assert.equal(job.music.url, v.data.music, 'the render plays the story\'s own bed');
  assert.equal(job.music.volume, STORY.musicVolume);
  const recent = await t.store.getSetting('story_music_recent');
  assert.deepEqual([...recent].sort(), [...beds].sort(), 'the rotation remembers the picks, newest first');
  assert.deepEqual(recent, STORY_MUSIC_TRACKS.slice(0, 3).map((x) => x.url).reverse(), 'picked in list order while none has been used');
}

// ---------------------------------------------------------------- a new industry on a tight budget: still nothing drawn
{
  const t = setup({ ideas: IDEAS(2, 'Real estate'), cap: 40 }); // $40 a month = about $1.29 a day
  await t.init();
  await t.pipeline.tick();
  const ideas = await t.store.listVideos({ sinceDay: '2026-12-01' });
  await t.pipeline.approveIdeas(ideas.map((v) => v.id));
  const made = await runUntilMade(t);
  assert.ok(made.every((v) => v.status === 'render_queued'), 'both stories are made');
  assert.ok(t.fal.submits.every((s) => s.model === STORY.voiceModel), 'only narration, in any industry');
  assert.equal(t.store._ledger.filter((l) => ['images', 'clips'].includes(l.service)).length, 0);
}

// ---------------------------------------------------------------- 10 to 15 a day: the owner sets the count
{
  assert.equal(cleanPlan({ videosPerDay: 15 }).videosPerDay, 15);
  assert.equal(cleanPlan({ videosPerDay: 99 }).videosPerDay, 20, 'at most 20 a day');
  assert.equal(cleanPlan({ videosPerDay: 0 }).videosPerDay, 5, 'nonsense falls back to the default');
  const many = () => ({ ideas: Array.from({ length: 17 }, (_, i) => ({ ...IDEAS(1)().ideas[0], title: `Everyday problem number ${i + 1} ${'abcdefghijklmnopq'[i].repeat(5)}` })) });
  const t = setup({ ideas: many, plan: { mainStyle: 'story', videosPerDay: 15, cartoonsPerDay: 0, quality: '480p' } });
  await t.init();
  await t.pipeline.tick();
  assert.match(t.client.of('ideas')[0].text, /\b17\b/, '15 a day means 17 ideas (two spare)');
  assert.equal((await t.store.listVideos({ sinceDay: '2026-12-01' })).length, 17);
}

// ---------------------------------------------------------------- the owner can keep illustrated explainers as the main style
{
  const t = setup({ ideas: IDEAS(2), plan: { mainStyle: 'explainer', cartoonsPerDay: 0, quality: '480p' } });
  await t.init();
  await t.pipeline.tick();
  const ideas = await t.store.listVideos({ sinceDay: '2026-12-01' });
  assert.ok(ideas.every((v) => v.data.style === 'explainer'));
}

// ---------------------------------------------------------------- finished videos go back to the Strategist's desk
{
  const t = setup({ ideas: IDEAS(2) });
  await t.init();
  await t.pipeline.tick();
  const [a, b] = await t.store.listVideos({ sinceDay: '2026-12-01' });
  // Pretend both were made the old way: illustrated explainers waiting for the final review / set aside.
  const made = { style: 'explainer', scenes: [{ voiceover: 'Old line', audioUrl: 'https://fal.media/vo/x.mp3' }], previewUrl: 'https://x.public.blob.vercel-storage.com/v.mp4', qc: { pass: true }, captions: { instagram: 'x' }, compliance: { pass: true }, slot: null };
  await t.store.updateVideo(a.id, { stage: 'final_review', status: 'waiting_you', rewrites: 1, data: made });
  await t.store.updateVideo(b.id, { stage: 'script', status: 'queued', data: { style: 'explainer' } });
  assert.equal(await t.pipeline.returnToIdeas([a.id, a.id, b.id, 'nope']), 1, 'only made videos go back, once each');
  const back = await t.store.getVideo(a.id);
  assert.equal(back.stage, 'idea_review'); assert.equal(back.status, 'waiting_you'); assert.equal(back.rewrites, 0);
  assert.equal(back.data.style, 'story', 'it will be made again in the main style');
  assert.equal(back.title, a.title); assert.equal(back.data.hook, a.data.hook, 'the idea and its hook stay');
  assert.ok(!back.data.scenes && !back.data.previewUrl && !back.data.qc && !back.data.captions && !back.data.compliance, 'the made video is cleared');
  assert.equal((await t.store.getVideo(b.id)).stage, 'script', 'a video still being made is left alone');
  assert.match((await t.store.recentEvents(3)).map((e) => e.text).join('\n'), /Sent 1 finished video back to the Strategist's ideas/);
}

// ---------------------------------------------------------------- waiting ideas are rewritten as story ideas
{
  const t = setup({ ideas: IDEAS(3) });
  await t.init();
  await t.pipeline.tick();
  const [a, b, c] = await t.store.listVideos({ sinceDay: '2026-12-01' });
  await t.store.updateVideo(a.id, { title: 'Takeout Order Status Texts', data: { style: 'explainer', arc: '', hookStyle: '', hook: 'Your order texts itself.' } });
  await t.store.updateVideo(b.id, { data: { style: 'cartoon' } });
  await t.store.updateVideo(c.id, { stage: 'script', status: 'queued' });
  assert.equal(await t.pipeline.rewriteIdeasAsStories([a.id, a.id, b.id, c.id, 'nope']), 1, 'only waiting, non-cartoon ideas, once each');
  const call = t.client.of('restory')[0];
  assert.match(call.text, /Takeout Order Status Texts/); assert.match(call.text, /never about AutomationWorks/);
  const r = await t.store.getVideo(a.id);
  assert.equal(r.title, 'Why the phone rings out 1'); assert.equal(r.data.hook, 'POV: you call and nobody picks up.');
  assert.equal(r.data.arc, 'customer_view'); assert.equal(r.data.hookStyle, 'pov'); assert.equal(r.data.style, 'story');
  assert.equal(r.service, a.service); assert.equal(r.industry, a.industry); assert.equal(r.stage, 'idea_review');
  assert.equal((await t.store.getVideo(b.id)).data.style, 'cartoon', 'a cartoon idea is left alone');
  assert.match((await t.store.recentEvents(5)).map((e) => e.text).join('\n'), /Rewritten as a story: "Why the phone rings out 1" \(was "Takeout Order Status Texts"\)/);
  assert.equal(await t.pipeline.rewriteIdeasAsStories([c.id]), 0, 'nothing to rewrite, no call');
  assert.equal(t.client.of('restory').length, 1);
}

// ---------------------------------------------------------------- the story editor sharpens ideas and scripts
{
  // A client that answers the idea editor (16000 tokens) and the story editor (17000) as scripted.
  const editRounds = [];
  const ideaEdits = [];
  const base = fakeClient({ ideas: IDEAS(3) });
  const strong = (over = {}) => ({ hook: 9, immersion: 9, escalation: 9, hidden_loss: 9, twist: 9, reframe: 9, ending: 9, visuals: 9, voice: 9, ...over });
  const better = () => ({ ...STORY_SCRIPT(), scenes: [{ kind: 'number', voiceover: 'The busiest takeout spot on your street could be [losing] money.', label: 'gone in one Friday night', lines: [], count: 0, amount: 672 }, ...STORY_SCRIPT().scenes.slice(1)] });
  const respond = async (params) => {
    const text = params.messages[0].content;
    if (params.max_tokens === 16000) {
      ideaEdits.push({ text, model: params.model });
      const body = { ideas: [{ n: 1, score: 5, weakest: 'plain complaint', title: 'Why the busiest kitchen loses Friday', hook: 'The busiest kitchen on your street could be losing money.', shows: 'x', thesis: 'Busy looks like winning; the calls nobody answers cost more than the orders.', beats: 'rings out → app order → app cut → 14 calls', twist: 'more ads bring more calls nobody answers', payoff: 'Sometimes it is the busiest way to lose money.' }, { n: 2, score: 9, weakest: '', title: 'KEEP', hook: 'KEEP', shows: '', thesis: '', beats: '', twist: '', payoff: '' }, { n: 7, score: 1, title: 'Stray', hook: 'Stray' }] };
      return { model: params.model, stop_reason: 'end_turn', usage: { input_tokens: 3000, output_tokens: 600 }, content: [{ type: 'text', text: JSON.stringify(body) }] };
    }
    if (params.max_tokens === 17000) {
      editRounds.push({ text, model: params.model });
      const body = editRounds.length === 1
        ? { scores: strong({ hook: 5, twist: 6 }), notes: 'The hook is a complaint; there is no twist.', rewrite: true, script: better() }
        : { scores: strong(), notes: '', rewrite: false, script: better() };
      return { model: params.model, stop_reason: 'end_turn', usage: { input_tokens: 3000, output_tokens: 600 }, content: [{ type: 'text', text: JSON.stringify(body) }] };
    }
    return base.messages.create(params);
  };
  const client = { messages: { create: respond }, beta: { messages: { create: respond } } };
  const store = createMemoryStore();
  const budget = createBudget({ store, now });
  const pipeline = createPipeline({ store, budget, now, client, env: ENV, voice, fal: fakeFal(), sleep: async () => {}, startRender: async () => ({ started: true }) });
  await store.setSetting('video_plan', { mainStyle: 'story', cartoonsPerDay: 0, quality: '480p' });
  // A slow round (the Strategist's call takes minutes in production): the drafts wait for the editor.
  const slow = await pipeline.tick({ budgetMs: 0 });
  assert.deepEqual(slow.done, ['ideas drafted']);
  assert.equal((await store.listVideos({ sinceDay: '2026-12-01' })).length, 0, 'nothing reaches your review before the editor reads it');
  assert.equal(ideaEdits.length, 0);
  assert.equal(slow.inProgress, 1, 'the agents\' run keeps going while the drafts wait');
  assert.match((await store.recentEvents(5)).map((e) => e.text).join('\n'), /Planned 3 ideas. The story editor reads them next/);
  await pipeline.tick();
  assert.equal(await store.getSetting('idea_drafts', null), null, 'the drafts are cleared once edited');
  const ideas = await store.listVideos({ sinceDay: '2026-12-01' });
  assert.equal(ideas.length, 3);
  assert.equal(ideaEdits.length, 1, 'the story editor reads the day\'s ideas once');
  assert.equal(ideaEdits[0].model, 'claude-opus-5-5');
  assert.match(ideaEdits[0].text, /counterintuitive/);
  const [first, second] = ideas;
  assert.equal(first.title, 'Why the busiest kitchen loses Friday', 'a weak idea is rewritten');
  assert.match(first.data.thesis, /Busy looks like winning/); assert.match(first.data.twist, /more ads/); assert.equal(first.data.editorScore, 5);
  assert.equal(second.title, 'KEEP', 'the editor returns every idea in its final form');
  const card = (await buildState({ store, budget, now, env: ENV })).videos.find((x) => x.id === first.id);
  assert.match(card.thesis, /Busy looks like winning/, 'the dashboard shows the story\'s spine for your review');
  assert.match(card.twist, /more ads/); assert.match(card.payoff, /busiest way to lose money/); assert.equal(card.editorScore, 5);
  assert.match((await store.recentEvents(10)).map((e) => e.text).join('\n'), /The story editor rewrote 2 weak ideas/);

  await pipeline.decide(first.id, 'approve');
  await pipeline.tick();
  const v = await store.getVideo(first.id);
  assert.equal(editRounds.length, 2, 'rewritten once, then passed');
  assert.ok(editRounds.every((r) => r.model === 'claude-opus-5-5'));
  assert.match(editRounds[0].text, /Rubric:[\s\S]*hidden_loss/); assert.match(editRounds[0].text, /Thesis: Busy looks like winning/);
  assert.match(v.data.scenes[0].voiceover, /busiest takeout spot/, 'the rewritten script is the one that goes on');
  assert.equal(v.data.editor.length, 2); assert.equal(v.data.editor[0].low, 5); assert.equal(v.data.editor[0].rewrote, true);
  assert.match((await store.recentEvents(30)).map((e) => e.text).join('\n'), /Story editor, round 1: lowest scores hook 5, twist 6. Rewrote it/);
}

// ---------------------------------------------------------------- an editor answer that can't be used changes nothing
{
  const { editStory } = await import('../lib/marketing/agents.js');
  const store = createMemoryStore();
  const budget = createBudget({ store, now });
  const bad = async (params) => ({ model: params.model, stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 10 }, content: [{ type: 'text', text: JSON.stringify({ scores: { hook: 3 }, notes: 'x', rewrite: true, script: { scenes: [] } }) }] });
  const client = { messages: { create: bad }, beta: { messages: { create: bad } } };
  const script = { business: 'Marigold Kitchen', ...STORY_SCRIPT() };
  const r = await editStory({ budget, video: { id: 'x', title: 'T', service: 'Operations automation', industry: 'Restaurants and takeout', code: 'VABCDE', data: { hook: 'h', shows: 's' } }, script, client });
  assert.equal(r.script, script, 'a broken rewrite is ignored');
  assert.equal(r.history.length, 1);
}

// ---------------------------------------------------------------- hold approved stories until you've seen one
{
  const t = setup({ ideas: IDEAS(3) });
  await t.init();
  await t.pipeline.tick();
  const ideas = await t.store.listVideos({ sinceDay: '2026-12-01' });
  await t.pipeline.approveIdeas(ideas.map((v) => v.id));
  const [first, ...rest] = ideas;
  assert.deepEqual(await t.pipeline.holdVideos(rest.map((v) => v.id)), { changed: 2, busy: 0 });
  assert.ok((await Promise.all(rest.map((v) => t.store.getVideo(v.id)))).every((v) => v.status === 'held'));
  for (let i = 0; i < 12; i++) await t.pipeline.tick();
  assert.equal((await t.store.getVideo(first.id)).status, 'render_queued', 'the one you want to see is made');
  const held = await Promise.all(rest.map((v) => t.store.getVideo(v.id)));
  assert.ok(held.every((v) => v.stage === 'script' && v.status === 'held' && !v.data.draft), 'the held ones wait, with nothing spent on them');
  assert.equal(t.client.of('story').length, 1, 'only one story was written');
  const r = await t.pipeline.tick();
  assert.equal(r.inProgress, 1, 'only the video waiting for its render counts; held ones don\'t keep the run going');
  assert.deepEqual(await t.pipeline.holdVideos(rest.map((v) => v.id), false), { changed: 2, busy: 0 });
  assert.ok((await Promise.all(rest.map((v) => t.store.getVideo(v.id)))).every((v) => v.status === 'queued'), 'let go, they carry on');
  assert.deepEqual(await t.pipeline.holdVideos([first.id]), { changed: 0, busy: 0 }, 'a video already being made is not held');
}

// ---------------------------------------------------------------- render a finished video again with the latest template
{
  const t = setup({ ideas: IDEAS(1) });
  await t.init();
  await t.pipeline.tick();
  const [idea] = await t.store.listVideos({ sinceDay: '2026-12-01' });
  await assert.rejects(t.pipeline.decide(idea.id, 'rerender'), /Only a finished video/, 'an idea is not rendered (or rejected) by a re-render');
  assert.equal((await t.store.getVideo(idea.id)).stage, 'idea_review');
  await t.pipeline.approveIdeas([idea.id]);
  for (let i = 0; i < 12; i++) await t.pipeline.tick();
  const queue = createRenderQueue({ store: t.store, now, env: ENV, generateToken: async (o) => `tok:${o.pathname}` });
  const [first] = await queue.jobs();
  await queue.done(idea.id, { url: 'https://x.public.blob.vercel-storage.com/videos/a-1.mp4', seconds: 60, frames: [] });
  const made = await t.store.getVideo(idea.id);
  assert.equal(made.stage, 'final_review');
  const calls = t.client.calls.length;
  const spent = (await t.budget.status()).today;
  const lessons = (await t.store.listLessons()).length;
  await t.pipeline.decide(idea.id, 'rerender', 'Fresh template please');
  const again = await t.store.getVideo(idea.id);
  assert.equal(again.stage, 'produce');
  assert.equal(again.status, 'render_queued');
  assert.deepEqual(again.data.scenes, made.data.scenes, 'same script');
  assert.equal(again.data.music, made.data.music, 'same music');
  const [job] = await queue.jobs();
  assert.equal(job.pathname, first.pathname.replace('-1.mp4', '-2.mp4'), 'a new file, so the earlier cut stays');
  assert.deepEqual(job.scenes, first.scenes, 'rendered from the same scenes and narration');
  assert.equal(t.client.calls.length, calls, 'no Claude call');
  assert.equal((await t.budget.status()).today, spent, 'nothing spent');
  assert.equal((await t.store.listLessons()).length, lessons, 'a re-render note is not a lesson');
}

// ---------------------------------------------------------------- the shot check has room for a long story
{
  const { qcMaxTokens } = await import('../lib/marketing/config.js');
  assert.ok(qcMaxTokens(18) >= 7000, 'an 18-shot story gets room to answer (2,500 was cut off)');
  assert.ok(qcMaxTokens(6) >= 2500, 'never less than before');
  assert.equal(qcMaxTokens(200), 16000, 'capped');
}

// ---------------------------------------------------------------- figures written in a card count (two real stories, Dec 2 2026)
{
  const { figuresCheck } = await import('../lib/marketing/story.js');
  const L = (text, amount = 0, flag = '') => ({ text, amount, flag });
  // "9 update emails" is shown on the office's status card; the story was sent back three times for it.
  const engineer = [
    { kind: 'number', count: 9, amount: 0, label: "'Any update?' emails today", lines: [], voiceover: 'The fastest-replying engineer is the one running late.' },
    { kind: 'place', label: 'Right now · 2:20 PM', lines: [L('Marco: replying to emails', 0, 'bad'), L('Update emails so far today: 9')], voiceover: 'Yours is the [ninth] email like that today.' },
  ];
  assert.deepEqual(figuresCheck(engineer), [], 'a number in a card\'s text is a figure on screen');
  // Three unopened requests on the calendar, then "3 customers went elsewhere".
  const catering = [
    { kind: 'calendar', label: 'Catering requests · March', lines: [L('Mar 6 · Lunch for 25 · unopened'), L('Mar 14 · Party for 30 · unopened'), L('Mar 20 · Lunch for 40 · unopened')], voiceover: 'The [third] request this month.' },
    { kind: 'number', count: 3, amount: 0, label: 'customers who went elsewhere', lines: [], voiceover: 'Three customers ordered somewhere else.' },
  ];
  assert.deepEqual(figuresCheck(catering), [], 'the entries on a calendar count');
  // Still caught: a big number nothing shows, a clock time, a big number vouching for itself.
  assert.equal(figuresCheck([...catering, { kind: 'number', count: 2, amount: 0, label: 'lost', lines: [], voiceover: 'x' }]).length, 1);
  assert.equal(figuresCheck([{ kind: 'moment', label: 'Tuesday · 2:05 PM', lines: [], voiceover: 'x' }, { kind: 'number', count: 5, amount: 0, label: 'x', lines: [], voiceover: 'x' }]).length, 1, 'a clock time is not a figure');
  assert.equal(figuresCheck([{ kind: 'number', count: 7, amount: 0, label: '7 calls', lines: [], voiceover: 'x' }]).length, 1, 'a big number can\'t vouch for itself');
  // Money written on a card counts, and the narrator can say it.
  assert.deepEqual(figuresCheck([{ kind: 'moment', label: 'Order', lines: [L('Order total $1,240')], voiceover: 'It came to [$1,240].' }, { kind: 'number', count: 0, amount: 1240, label: 'one order', lines: [], voiceover: 'x' }]), []);
}

// ---------------------------------------------------------------- a rewrite that breaks a figure is set aside
{
  const { editStory } = await import('../lib/marketing/agents.js');
  const store = createMemoryStore();
  const budget = createBudget({ store, now });
  const script = { business: 'Marigold Kitchen', ...STORY_SCRIPT() };
  // The editor "makes the numbers concrete" with a big number nothing else in the story shows.
  const broken = { ...STORY_SCRIPT(), scenes: [{ kind: 'number', voiceover: 'This takeout spot lost [$999] in one Friday night.', label: 'gone in one Friday night', lines: [], count: 0, amount: 999 }, ...STORY_SCRIPT().scenes.slice(1)] };
  const strong = { hook: 9, immersion: 9, escalation: 9, hidden_loss: 9, twist: 9, reframe: 9, ending: 9, visuals: 9, voice: 9 };
  const answer = async (params) => ({ model: params.model, stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 10 }, content: [{ type: 'text', text: JSON.stringify({ scores: { ...strong, hook: 6 }, notes: 'Make the number concrete.', rewrite: true, script: broken }) }] });
  const client = { messages: { create: answer }, beta: { messages: { create: answer } } };
  const video = { id: 'x', title: 'T', service: 'Operations automation', industry: 'Restaurants and takeout', code: 'VABCDE', data: { hook: 'h', shows: 's' } };
  const { storyCodeProblems } = await import('../lib/marketing/agents.js');
  assert.equal(storyCodeProblems(script.scenes).length, 0, 'the draft passes the figures check');
  assert.ok(storyCodeProblems(broken.scenes).length > 0, 'the rewrite does not');
  const r = await editStory({ budget, video, script, client, rounds: 1 });
  assert.equal(r.script, script, 'the earlier version is kept');
  assert.equal(r.history[0].kept, 'earlier');
  assert.match(r.history[0].broke, /Scene 1: The big number must equal a figure shown elsewhere/);
}

// ---------------------------------------------------------------- a spending limit for today only
{
  const store = createMemoryStore();
  const budget = createBudget({ store, now });
  const normal = (await budget.caps()).daily;
  await store.setSetting('daily_cap_override', { day: '2026-12-01', usd: 10 });
  assert.equal((await budget.caps()).daily, 10_000_000, 'today allows $10');
  const tomorrow = createBudget({ store, now: () => new Date('2026-12-02T15:00:00Z') });
  assert.equal((await tomorrow.caps()).daily, normal, 'tomorrow goes back to the monthly share');
}

// ---------------------------------------------------------------- the drawn sets match the catalog
{
  const dir = new URL('../video/src/sets/', import.meta.url);
  const drawn = readdirSync(dir).filter((f) => f.endsWith('.tsx')).flatMap((f) => [...readFileSync(new URL(f, dir), 'utf8').matchAll(/\{ id: '([a-z0-9_]+)'/g)].map((m) => m[1]));
  const catalog = STORY_SETS.filter((x) => !x.id.startsWith('world_')).map((x) => x.id);
  assert.deepEqual([...drawn].sort(), [...catalog].sort(), 'every catalog set is drawn, and every drawn set is in the catalog');
  assert.equal(new Set(SET_IDS).size, SET_IDS.length, 'set ids are unique');
  assert.ok(catalog.length >= 50, 'at least 50 drawn sets');
  // The writer's pick is kept when it exists; older scripts get one from their words.
  assert.equal(cleanScene({ kind: 'moment', voiceover: 'x', set: 'backyard_dig' }).set, 'backyard_dig');
  assert.equal(cleanScene({ kind: 'moment', voiceover: 'x', set: 'made_up' }).set, '');
  assert.equal(pickSet({ kind: 'moment', voiceover: "It's Tuesday. Your [backyard] is dug up for a retaining wall." }, 'Construction and contracting'), 'backyard_dig');
  assert.equal(pickSet({ kind: 'street', voiceover: 'Main street at seven.' }), 'world_street');
  assert.equal(pickSet({ kind: 'chat', voiceover: 'Nothing matches here.', set: 'restaurant_kitchen' }), 'restaurant_kitchen');
  // A scene can cut between up to three sets: the writer's set and also, cleaned of repeats and unknown ids.
  assert.deepEqual(cleanScene({ kind: 'moment', voiceover: 'x', set: 'truck_cab', also: ['crew_morning', 'truck_cab', 'made_up', 'job_site_framing', 'concrete_pour'] }).also, ['crew_morning', 'job_site_framing']);
  assert.deepEqual(cleanScene({ kind: 'moment', voiceover: 'x' }).also, []);
  // The writer's sets come first, then other drawings of the same beat, up to four different ones.
  const texted = pickSets({ kind: 'texts', voiceover: 'x', set: 'truck_cab', also: ['crew_morning'] });
  assert.deepEqual(texted.slice(0, 2), ['truck_cab', 'crew_morning']);
  assert.ok(texted.length === 4 && new Set(texted).size === 4, `a texted beat cuts across four drawings (${texted})`);
  // Another trade's workplace never fills in: a plumber's kitchen table is not a restaurant kitchen.
  const plumber = pickSets({ kind: 'receipt', voiceover: 'He quotes the swap.', backdrop: 'A cosy kitchen table in the evening, two mugs of tea.' }, 'Home services');
  assert.ok(!plumber.some((id) => STORY_SETS.find((x) => x.id === id)?.group === 'food'), `no restaurant sets in a plumbing story (${plumber})`);
  // A moment gets no stock companions: only drawings its own words match.
  const leak = pickSets({ kind: 'moment', voiceover: 'Your water heater starts leaking all over the basement.' }, 'Home services');
  assert.equal(leak[0], 'water_heater');
  assert.ok(leak.every((id) => ['water_heater', 'leaky_sink'].includes(id)), `only matching drawings (${leak})`);
  const several = pickSets({ kind: 'moment', voiceover: 'Your [backyard] is dug up, the excavator parked by the trench, the concrete truck pouring the footing.' }, 'Construction and contracting');
  assert.ok(several.length >= 2 && several.length <= 4 && new Set(several).size === several.length, `a busy line cuts between several sets (${several})`);
  assert.ok(several.every((id) => SET_IDS.includes(id)));
}

// ---------------------------------------------------------------- the stage switch: directed, or the scene template
for (const direction of ['scenes', 'editorial']) {
  const t = setup({ ideas: IDEAS(1) });
  await t.init();
  if (direction === 'scenes') await t.store.setSetting('story_stage', true);
  else await t.store.setSetting('video_plan', { mainStyle: 'story', storyDirection: 'editorial' });
  await t.pipeline.tick();
  const [idea] = await t.store.listVideos({ sinceDay: '2026-12-01' });
  await t.pipeline.approveIdeas([idea.id]);
  const [v] = (await runUntilMade(t)).filter((x) => x.id === idea.id);
  assert.equal(v.status, 'render_queued');
  // the fake director answers with no usable plan: one retry, then the scene template, nothing stuck
  const directed = t.client.calls.filter((c) => /creative director|You direct an original dimensional/.test(c.text));
  assert.equal(directed.length, 2, 'the director gets one retry');
  if (direction === 'editorial') assert.match(directed[0].text, /### editorial-demand/);
  assert.equal(v.data.visualPlan, null);
  assert.match((await t.store.videoEvents([v.id])).map((e) => e.text).join('\n'), /Made with the scene template/);
  assert.ok(t.store._ledger.filter((l) => /creative direction/.test(l.detail || '')).length === 2, 'both attempts are on the spending log');
  const [job] = await createRenderQueue({ store: t.store, now, env: ENV, generateToken: async (o) => `tok:${o.pathname}` }).jobs();
  assert.equal(job.composition, 'StoryExplainer');
}

console.log('Story explainer tests passed.');
