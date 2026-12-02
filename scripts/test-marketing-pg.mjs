// Runs every query of the Postgres store against a real Postgres engine (PGlite, in memory),
// so SQL mistakes are caught here instead of on Neon. Fake Claude client: nothing is spent.
// Run: npm test
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { createPgStore } from '../lib/marketing/store-pg.js';
import { createBudget, CapReachedError, usdToMicros } from '../lib/marketing/budget.js';
import { createPipeline } from '../lib/marketing/pipeline.js';
import { buildState } from '../lib/marketing/state.js';

const pg = new PGlite();
const driver = {
  run: async (text, params = []) => (await pg.query(text, params)).rows,
  tx: (statements) => pg.transaction(async (tx) => {
    const out = [];
    for (const [text, params = []] of statements) out.push((await tx.query(text, params)).rows);
    return out;
  }),
};
const store = createPgStore(undefined, { driver });
const NOW = new Date('2026-12-01T15:00:00Z');
const now = () => NOW;
const budget = createBudget({ store, now });

// Tables are created on first use.
assert.equal(await store.getSetting('paused', false), false);
await store.setSetting('paused', false);

// Reservations: strict, settled to the real cost, refused past the cap.
await store.setSetting('monthly_cap_usd', 31);
await budget.charge({ service: 'claude', agent: 't', maxMicros: usdToMicros(0.5) }, async () => ({ value: 1, micros: usdToMicros(0.2) }));
await assert.rejects(budget.charge({ service: 'clips', agent: 't', maxMicros: usdToMicros(0.9) }, async () => ({ value: 1, micros: 1 })), CapReachedError);
let s = await budget.status();
assert.equal(s.today, usdToMicros(0.2));
assert.equal(s.byService.claude.day, usdToMicros(0.2));
await store.setSetting('monthly_cap_usd', 200);

// Full pipeline on real SQL.
const TITLES = ['Missed calls answered by text', 'Quote requests sorted overnight', 'Review requests after each job'];
const respond = async (params) => {
  const p = params.messages[0].content;
  const body = p.startsWith('Propose')
    ? { ideas: TITLES.map((title) => ({ title, service: 'Operations automation', industry: 'Home services', hook: 'Hook.', shows: 'Steps.', format: '30 s demo' })) }
    : params.max_tokens === 2000
      ? { pass: true, problems: [] }
      : { durationSeconds: 30, scenes: [{ voiceover: 'A reply goes out.', onScreen: 'Reply', visual: 'Phone' }], captions: { instagram: 'Book a free audit at the link in our bio.', tiktok: 'Book a free audit at the link in our bio.', youtubeTitle: 'Auto replies', youtubeDescription: 'How it works.' }, hashtags: { instagram: ['#a'], tiktok: ['#b'] } };
  return { model: params.model, stop_reason: 'end_turn', usage: { input_tokens: 1000, output_tokens: 500 }, content: [{ type: 'text', text: JSON.stringify(body) }] };
};
const client = { messages: { create: respond }, beta: { messages: { create: respond } } };
const pipeline = createPipeline({ store, budget, now, client, env: {} });

let r = await pipeline.tick();
assert.deepEqual(r.done, ['ideas']);
const ideas = await store.listVideos({ sinceDay: '2026-12-01' });
assert.equal(ideas.length, 3);
assert.equal(await store.countIdeasForDay('2026-12-01'), 3);
await pipeline.decide(ideas[0].id, 'approve', 'Short hook');
await pipeline.decide(ideas[1].id, 'reject');
r = await pipeline.tick();
const v = await store.getVideo(ideas[0].id);
assert.equal(v.stage, 'produce');
assert.equal(v.status, 'waiting_setup');
assert.deepEqual(v.data.notes, [{ from: 'You', forScript: true, text: 'Short hook' }]);
assert.ok((await store.recentTitles(10, { approvedOnly: true })).includes(TITLES[0]));

// Lock, leads, manual charges, agents and the dashboard state all work on real SQL.
assert.equal(await store.tryLock('x', 5000), true);
assert.equal(await store.tryLock('x', 5000), false);
await store.unlock('x');
await store.addLead(v.code, 'AW-12345678');
await store.addCharge({ service: 'posting', agent: 'you', micros: usdToMicros(29), day: '2026-12-01', month: '2026-12', detail: 'plan' });
const state = await buildState({ store, budget, now, env: {} });
assert.equal(state.videos.find((x) => x.id === v.id).leads, 1);
assert.ok(state.videos.find((x) => x.id === v.id).cost > 0);
assert.equal(state.spend.services.find((x) => x.key === 'posting').month, usdToMicros(29));
assert.ok(state.events.length > 3);
assert.equal(state.agents.find((a) => a.key === 'producer').status, 'setup');

// Lessons loop tables: lessons (with the seed list) and shot-check rows, on real SQL.
const seeded = state.learning.lessons.filter((l) => l.status === 'active' && l.source === 'seed');
assert.equal(seeded.length, 5, 'the seed lessons are added on first read');
const draft = await store.addLesson({ status: 'drafting', source: 'review', videoId: v.id, note: 'Too much text', stage: 'idea_review' });
assert.equal(draft.status, 'drafting'); assert.equal(draft.note, 'Too much text');
const up = await store.updateLesson(draft.id, { status: 'proposed', text: 'Keep screen text short.', reason: 'General.' });
assert.equal(up.text, 'Keep screen text short.'); assert.equal(up.status, 'proposed');
assert.equal((await store.updateLesson(draft.id, { status: 'active' })).text, 'Keep screen text short.', 'unchanged fields stay');
assert.equal((await store.getLesson(draft.id)).status, 'active');
assert.equal(await store.getLesson('nope'), null);
assert.equal((await store.listLessons({ statuses: ['active'] })).length, 6);
await store.addQcShots([
  { videoId: v.id, scene: 1, attempt: 1, pass: true, categories: [], detail: '', day: '2026-12-01' },
  { videoId: v.id, scene: 2, attempt: 1, pass: false, categories: ['garbled_text', 'continuity'], detail: 'Scrambled text', day: '2026-12-01' },
  { videoId: v.id, scene: 2, attempt: 2, pass: false, categories: ['garbled_text'], detail: 'Still scrambled', day: '2026-11-20' },
]);
assert.deepEqual(await store.qcStats('2026-11-25'), { shots: 2, failed: 1, byCategory: { garbled_text: 1, continuity: 1 } });
assert.deepEqual(await store.qcStats('2026-11-01', '2026-11-25'), { shots: 1, failed: 1, byCategory: { garbled_text: 1 } });
const recent = await store.recentQcFailures(5);
assert.equal(recent.length, 2); assert.deepEqual(recent[0].categories, ['garbled_text']);
const state2 = await buildState({ store, budget, now, env: {} });
assert.equal(state2.learning.qc.categories.find((c) => c.key === 'garbled_text').thisWeek, 1);
assert.equal(state2.learning.qc.categories.find((c) => c.key === 'garbled_text').last30, 2);

// A database made by an older version (no lessons tables yet) gets them on first use.
{
  const old = new PGlite();
  await old.query('create table mk_locks (name text primary key, until timestamptz not null)');
  const oldStore = createPgStore(undefined, { driver: {
    run: async (text, params = []) => (await old.query(text, params)).rows,
    tx: (statements) => old.transaction(async (tx) => { const out = []; for (const [t, p = []] of statements) out.push((await tx.query(t, p)).rows); return out; }),
  } });
  assert.equal((await oldStore.addLesson({ status: 'active', source: 'you', text: 'A lesson.' })).text, 'A lesson.');
  assert.equal((await oldStore.qcStats('2026-01-01')).shots, 0);
}

console.log('Postgres store tests passed.');
