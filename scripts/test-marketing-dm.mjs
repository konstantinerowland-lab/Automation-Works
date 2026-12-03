// Tests the "Comment FREE" private replies: keyword matching, one reply per comment, the 7-day
// window, the tracked link, and that nothing happens until Instagram is set up.
// Run: npm test
import assert from 'node:assert/strict';
import { asksFor, replyText, replyToComments } from '../lib/marketing/instagram-dm.js';
import { createMemoryStore } from '../lib/marketing/store-memory.js';

for (const t of ['FREE', 'free', 'Free!', 'free please', 'FREE 🙌', 'I want it FREE']) assert.ok(asksFor(t), `"${t}" asks for the link`);
for (const t of ['freedom', 'carefree', 'is it free-ish', '', 'love this']) assert.equal(asksFor(t), t === 'is it free-ish', `"${t}"`);

const text = replyText('V7K2QX');
assert.match(text, /free business automation audit/);
assert.match(text, /\/free-audit\/\?v=V7K2QX&utm_source=instagram&utm_medium=social&utm_campaign=aw-videos&utm_content=dm$/);
assert.ok(!/\$\d/.test(text), 'no prices in the reply');

const now = new Date('2026-12-10T12:00:00Z');
const store = createMemoryStore();
await store.createVideo({ id: 'v1', code: 'V7K2QX', stage: 'posted', status: 'done', title: 't', service: 's', industry: 'i', createdDay: '2026-12-08', data: { instagram: { mediaId: 'M1', postedAt: '2026-12-08T12:00:00Z' } } });
await store.createVideo({ id: 'v2', code: 'OLD111', stage: 'posted', status: 'done', title: 't', service: 's', industry: 'i', createdDay: '2026-11-20', data: { instagram: { mediaId: 'M2', postedAt: '2026-11-20T12:00:00Z' } } });

const sent = [];
const fakeFetch = async (url, init) => {
  if (init?.method === 'POST') { sent.push(JSON.parse(init.body)); return new Response(JSON.stringify({ recipient_id: 'r', message_id: 'm' })); }
  if (url.includes('/M2/')) throw new Error('old video should not be read');
  return new Response(JSON.stringify({ data: [
    { id: 'c1', text: 'FREE', timestamp: '2026-12-09T10:00:00Z' },
    { id: 'c2', text: 'great video', timestamp: '2026-12-09T10:00:00Z' },
    { id: 'c3', text: 'free!', timestamp: '2026-12-01T10:00:00Z' },
  ] }));
};

// off until set up
assert.deepEqual(await replyToComments({ store, env: {}, fetch: fakeFetch, now: () => now }), { sent: 0, skipped: 0, failed: 0 });
assert.equal(sent.length, 0);

const env = { IG_USER_ID: '178', IG_ACCESS_TOKEN: 'test-token' };
const r1 = await replyToComments({ store, env, fetch: fakeFetch, now: () => now });
assert.equal(r1.sent, 1, 'one keyword comment inside the window');
assert.deepEqual(sent[0].recipient, { comment_id: 'c1' });
assert.equal(sent[0].message.text, replyText('V7K2QX'));
const r2 = await replyToComments({ store, env, fetch: fakeFetch, now: () => now });
assert.equal(r2.sent, 0, 'never twice for the same comment');

// a failed send is released and retried next time
const s2 = createMemoryStore();
await s2.createVideo({ id: 'v1', code: 'V7K2QX', stage: 'posted', status: 'done', title: 't', service: 's', industry: 'i', createdDay: '2026-12-08', data: { instagram: { mediaId: 'M1', postedAt: '2026-12-08T12:00:00Z' } } });
let fail = true;
const flaky = async (url, init) => (init?.method === 'POST' && fail ? new Response(JSON.stringify({ error: { message: 'temporarily unavailable' } }), { status: 500 }) : fakeFetch(url, init));
const f1 = await replyToComments({ store: s2, env, fetch: flaky, now: () => now });
assert.equal(f1.failed, 1);
fail = false;
const f2 = await replyToComments({ store: s2, env, fetch: flaky, now: () => now });
assert.equal(f2.sent, 1, 'retried after a failure');

console.log('marketing dm tests passed');
