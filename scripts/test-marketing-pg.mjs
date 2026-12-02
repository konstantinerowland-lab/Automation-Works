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

console.log('Postgres store tests passed.');
