// Tests the stage template's plan contract: the sequence catalog matches the sequences drawn in
// video/src/stage, the sample plan passes the checks, and the checks catch what they should.
// Run: npm test
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STAGE_SEQUENCES, VISUAL_PLAN_SCHEMA, checkVisualPlan, timePlan } from '../lib/marketing/visual-plan.js';
import { creativeDirector } from '../lib/marketing/agents.js';
import { createMemoryStore } from '../lib/marketing/store-memory.js';
import { createBudget } from '../lib/marketing/budget.js';
import { createRenderQueue } from '../lib/marketing/render-queue.js';

const read = (p) => readFileSync(new URL(`../video/src/stage/${p}`, import.meta.url), 'utf8');
const list = (src, name) => [...src.match(new RegExp(`const ${name} = \\[([^\\]]+)\\]`))[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);

// the catalog and the drawn sequences agree
for (const [name, file, exp] of [['quote-goes-cold', 'quoteGoesCold.tsx', 'quoteGoesCold'], ['quiet-yes', 'quietYes.tsx', 'quietYes']]) {
  const seqSrc = read(`sequences/${file}`);
  const seq = STAGE_SEQUENCES[name];
  assert.deepEqual([...seqSrc.matchAll(/^ {2}(\w+): aim\(/gm)].map((m) => m[1]), seq.anchors, `${name}: anchors match the sequence`);
  assert.deepEqual(list(seqSrc, 'CUES'), seq.cues, `${name}: cues match the sequence`);
  assert.deepEqual(list(seqSrc, 'CAST'), seq.cast, `${name}: cast keys match the sequence`);
  if (seq.roles) assert.deepEqual(list(seqSrc, 'ROLES'), Object.keys(seq.roles), `${name}: roles match the sequence`);
  assert.ok(read('sequences/index.ts').includes(`'${name}': ${exp}`), `${name} is registered`);
}

// the sample plan is valid
const plan = JSON.parse(read('samples/plumber.json'));
assert.deepEqual(checkVisualPlan(plan), [], 'sample plan passes');
assert.equal(VISUAL_PLAN_SCHEMA.properties.sequence.enum[0], 'quote-goes-cold');
assert.ok(VISUAL_PLAN_SCHEMA.properties.sequence.enum.includes('none'), 'the director can say no sequence fits');

// Editorial plans use a flexible shot vocabulary, populated screens and every narrated scene.
const editorial = JSON.parse(read('samples/editorial-demand.json'));
const editorialScenes = editorial.beats.map((b) => ({ voiceover: b.narration, audioUrl: b.audioUrl, audioFrom: b.audio.from, voiceSeconds: b.audio.to - b.audio.from }));
assert.deepEqual(checkVisualPlan(editorial, { scenes: editorialScenes }), []);
assert.deepEqual(list(read('sequences/editorialDemand.tsx'), 'EDITORIAL_SHOTS'), STAGE_SEQUENCES['editorial-demand'].shots);
assert.ok(read('sequences/index.ts').includes("'editorial-demand': editorialDemand"));
{
  const bad = structuredClone(editorial);
  bad.beats.forEach((b) => { b.shot = 'phone'; b.composition = 'close'; delete b.screen; });
  bad.beats[1].id = bad.beats[0].id;
  const problems = checkVisualPlan(bad, { scenes: editorialScenes }).join(' | ');
  for (const pattern of [/four distinct/, /both close and wide/, /last editorial shot/, /three consecutive/, /screen title and body/, /ids must be present and unique/]) assert.match(problems, pattern);
  const skipped = structuredClone(editorial); skipped.beats.splice(3, 1);
  assert.match(checkVisualPlan(skipped, { scenes: editorialScenes }).join(' '), /every narrated scene exactly once/);
  const overflow = structuredClone(editorial);
  overflow.beats.find((b) => b.shot === 'phone').screen.body = 'x'.repeat(126);
  delete overflow.beats.find((b) => b.shot === 'flow').screen.next;
  assert.match(checkVisualPlan(overflow).join(' '), /body exceeds 125/);
  assert.match(checkVisualPlan(overflow).join(' '), /flow needs screen.next/);
}

// the whole one-minute story: one beat per role, each playing its script scene word for word
const full = JSON.parse(read('samples/plumber-full.json'));
const scenes = full.beats.map((b) => ({ voiceover: b.narration, audioUrl: 'https://x/take.mp3', audioFrom: b.audio.from, voiceSeconds: b.audio.to - b.audio.from }));
assert.deepEqual(checkVisualPlan(full, { scenes }), [], 'full sample plan passes');
{
  const bad = structuredClone(full);
  [bad.beats[1], bad.beats[2]] = [bad.beats[2], bad.beats[1]];
  bad.tally.each = 1000;
  bad.quote.items[0][1] = 800;
  bad.beats[0].narration = 'Something else entirely.';
  const p = checkVisualPlan(bad, { scenes }).join(' | ');
  assert.match(p, /roles in order/);
  assert.match(p, /story order/);
  assert.match(p, /word for word/);
  assert.match(p, /tally adds up to \$3000/);
  assert.match(p, /items add up to \$1300/);
  const noTally = structuredClone(full); delete noTally.tally;
  assert.match(checkVisualPlan(noTally).join(' '), /needs a tally/);
}
// the revenue cards add up to what's said (each is their average); openings and holds are checked
{
  const cards = structuredClone(full);
  cards.tally.cards[2].amount = 1000;
  cards.opening = 'somewhere';
  cards.hooks[0].opening = 'nowhere';
  cards.beats[5].hold = 3;
  const p = checkVisualPlan(cards).join(' | ');
  assert.match(p, /quote cards add up to \$3700, not \$3600/);
  assert.match(p, /Opening "somewhere"/);
  assert.match(p, /opening "nowhere"/);
  assert.match(p, /hold must be 0 to 1.5/);
  assert.equal(full.tally.cards.reduce((n, c) => n + c.amount, 0), full.tally.count * full.tally.each, 'sample cards add up');
  assert.equal(full.hooks.length, 5, 'five hooks written');
  assert.ok(Object.keys(STAGE_SEQUENCES['quiet-yes'].openings).includes(full.opening));
  const seqSrc = read('sequences/quietYes.tsx');
  assert.deepEqual(list(seqSrc, 'OPENINGS'), Object.keys(STAGE_SEQUENCES['quiet-yes'].openings), 'openings match the sequence');
}
// timing comes from the narration: each beat plays its scene's stretch of the take
{
  const timed = timePlan({ ...full, audioUrl: '' }, scenes.map((s, i) => (i === 4 ? { ...s, audioUrl: 'https://x/line5.mp3', audioFrom: 0 } : s)));
  assert.equal(timed.audioUrl, 'https://x/take.mp3');
  assert.deepEqual(timed.beats[3].audio, full.beats[3].audio);
  assert.equal(timed.beats[4].audioUrl, 'https://x/line5.mp3');
  assert.equal(timed.beats[4].audio.from, 0);
  assert.equal(timePlan(full, scenes.map((s, i) => (i === 2 ? { ...s, audioUrl: null } : s))), null, 'untimed scene: no plan');
}

// the creative director: valid plan back, retries once with the problems, falls back to null
{
  const answer = (body) => async (params) => ({ model: params.model, stop_reason: 'end_turn', usage: { input_tokens: 4000, output_tokens: 3000 }, content: [{ type: 'text', text: JSON.stringify(typeof body === 'function' ? body(params) : body) }] });
  const run = async (body, direction = 'scenes', scriptScenes = scenes, recentPlans = []) => {
    const store = createMemoryStore();
    const budget = createBudget({ store, now: () => new Date('2026-12-03T15:00:00Z') });
    const calls = [];
    const create = async (params) => { calls.push(params); return answer(body)(params); };
    const client = { messages: { create }, beta: { messages: { create } } };
    const video = { id: 'v1', title: full.title, industry: 'Contractors and construction', data: { business: 'Northside Plumbing' } };
    const r = await creativeDirector({ budget, video, scenes: scriptScenes, direction, recentPlans, client });
    return { r, calls };
  };
  const { beats, ...rest } = full;
  const answerPlan = { ...rest, beats: beats.map(({ audio, phrases, ...b }) => b) };
  delete answerPlan.audioUrl; delete answerPlan.music;
  let { r, calls } = await run(answerPlan);
  assert.equal(r.plan.sequence, 'quiet-yes');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].model, 'claude-sonnet-5-5', 'the director runs on Sonnet');
  assert.match(calls[0].messages[0].content, /Write three different treatments/);
  assert.match(calls[0].messages[0].content, /never state or invent what AutomationWorks charges/);
  assert.match(calls[0].messages[0].content, /Directing rules:\n- The town is the foundation/, 'the director gets the directing rules');
  assert.match(calls[0].messages[0].content, /write five one-sentence hooks/);
  assert.match(calls[0].messages[0].content, /unseen-yes: /, 'and the openings');
  ({ r, calls } = await run({ ...answerPlan, cues: { ...answerPlan.cues, marks: 'misread:hello' } }));
  assert.equal(r.plan, null);
  assert.equal(calls.length, 2, 'one retry');
  assert.match(calls[1].messages[0].content, /"hello" isn't spoken/);
  ({ r, calls } = await run({ ...answerPlan, sequence: 'none', beats: [] }));
  assert.equal(r.plan, null);
  assert.match(r.reason, /No stage sequence/);
  ({ r, calls } = await run(editorial, 'editorial', editorialScenes));
  assert.equal(r.plan.sequence, 'editorial-demand');
  assert.equal(calls.length, 1);
  assert.match(calls[0].messages[0].content, /cover EVERY narrated scene/);
  assert.doesNotMatch(calls[0].messages[0].content, /### quiet-yes/);
  ({ r, calls } = await run(editorial, 'editorial', editorialScenes, [editorial]));
  assert.equal(r.plan, null, 'repeated shot order receives one retry, then falls back');
  assert.match(calls[1].messages[0].content, /repeats a recent video/);
  ({ r, calls } = await run(answerPlan, 'editorial'));
  assert.equal(r.plan, null, 'a valid old plan cannot silently replace the selected profile');
  assert.match(calls[1].messages[0].content, /selected story direction/);
}

// the checks catch problems
const broken = structuredClone(plan);
broken.beats[0].camera.to = 'moon';
broken.beats[1].tag = 'Cosy kitchen table in the evening';
broken.cues.check = 'c:hello';
delete broken.cast.checkIn;
broken.alternatives = [];
const problems = checkVisualPlan(broken).join(' | ');
assert.match(problems, /camera to "moon"/);
assert.match(problems, /tag "Cosy kitchen table/);
assert.match(problems, /"hello" isn't spoken/);
assert.match(problems, /Cast "checkIn"/);
assert.match(problems, /Three treatments/);
assert.deepEqual(checkVisualPlan({ sequence: 'nope' }), ['Unknown sequence "nope".']);

// no production labels in the finished video: every tag in the sample is a day or time
for (const b of plan.beats) if (b.tag) assert.ok(b.tag.split(' ').length <= 4, b.tag);

// a directed story renders on the stage; one without a plan keeps the scene template
{
  const store = createMemoryStore();
  const mk = (id, visualPlan) => store.createVideo({ id, code: `V${id}0000`.slice(0, 6), stage: 'produce', status: 'render_queued', title: 'T', service: 'Operations automation', industry: 'Contractors and construction', data: { style: 'story', scenes, visualPlan } });
  await mk('A', timePlan(full, scenes));
  await mk('B', null);
  await mk('C', timePlan(editorial, editorialScenes));
  const queue = createRenderQueue({ store, now: () => new Date('2026-12-03T15:00:00Z'), env: { VIDEOS_READ_WRITE_TOKEN: 'vercel_blob_rw_x' }, generateToken: async (o) => `tok:${o.pathname}` });
  const jobs = await queue.jobs({ limit: 5 });
  const a = jobs.find((j) => j.id === 'A'), b = jobs.find((j) => j.id === 'B');
  assert.equal(a.composition, 'StageStory');
  assert.equal(a.plan.sequence, 'quiet-yes');
  assert.ok(a.plan.music?.url, 'the story music bed goes with the plan');
  assert.equal(a.frameUploads.length > 0, true, 'stills for the shot check');
  assert.equal(b.composition, 'StoryExplainer');
  const c = jobs.find((j) => j.id === 'C');
  assert.equal(c.composition, 'StageStory');
  assert.equal(c.plan.sequence, 'editorial-demand');
  assert.equal(c.plan.beats.find((b) => b.shot === 'flow').screen.next, 'Thursday · 3:00 PM');
}

console.log('Stage plan tests passed.');
