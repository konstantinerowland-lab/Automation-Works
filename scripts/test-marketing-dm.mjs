// Tests the "Comment AUDIT" private replies: keyword matching, one reply per comment, the 7-day
// window, the links, what is left alone (our own comments, ones answered by hand, long remarks),
// the public "sent" line, errors, the token refresh, the open route's 50-second gap, and that nothing
// happens until Instagram is set up. Uses a fake Instagram, so nothing is sent.
// Run: npm test
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { asksFor, isRequest, keywords, replyText, dmLink, publicReplyText, replyToComments, currentToken, answerCommentsIfDue } from '../lib/marketing/instagram-dm.js';
import { createMemoryStore } from '../lib/marketing/store-memory.js';
import { createMarketingHandler } from '../lib/marketing/handler.js';

for (const t of ['AUDIT', 'audit', 'Audit!', 'audit please', 'AUDIT 🙌', 'I want an audit']) assert.ok(asksFor(t), `"${t}" asks for the link`);
for (const t of ['auditor', 'auditing', '', 'love this', 'P']) assert.ok(!asksFor(t), `"${t}" does not`);
assert.ok(asksFor('Free!', 'FREE') && !asksFor('freedom', 'FREE'));
assert.deepEqual(keywords({}), ['AUDIT', 'FREE']);
assert.deepEqual(keywords({ IG_DM_WORDS: ' audit , .* ' }), ['audit'], 'only plain words are accepted');
assert.ok(isRequest('Audit'), 'a short request');
assert.ok(!isRequest('Wdym they never turn left, what if the house is on the left side of the road? Is this an audit of anything at all'), 'a long remark is not a request');
assert.ok(!isRequest('Good ad'));

const text = replyText('V7K2QX');
assert.match(text, /free business audit/);
assert.match(text, /\/free-audit\/\?v=V7K2QX&utm_source=instagram&utm_medium=social&utm_campaign=aw-videos&utm_content=dm\n/);
assert.match(dmLink(), /\/free-audit\/\?utm_source=instagram&utm_medium=social&utm_campaign=aw-shorts&utm_content=dm$/);
assert.ok(!/\$\d/.test(text), 'no prices in the reply');
assert.ok(!/book|appointment|within \d/i.test(text), 'no booking or promised time');
assert.ok(Buffer.byteLength(text) <= 1000, 'inside Instagram\'s 1000-byte limit');
assert.match(publicReplyText({ id: 'c1', username: 'pat' }), /^@pat \S/);
assert.equal(publicReplyText({ id: 'c1', username: 'pat' }), publicReplyText({ id: 'c1', username: 'pat' }), 'the same comment always gets the same line');

const now = new Date('2026-12-15T12:00:00Z');
const ENV = { IG_USER_ID: '178', IG_ACCESS_TOKEN: 'test-token' };

/** A fake Instagram: two posts (one made by the dashboard, one posted by hand) and an old one. */
function fakeInstagram({ failDm = null, comments } = {}) {
  const calls = { dms: [], publics: [], reads: [], refreshes: 0 };
  const byMedia = comments || {
    M1: [
      { id: 'c1', text: 'AUDIT', username: 'pat', timestamp: '2026-12-14T10:00:00Z' },
      { id: 'c2', text: 'great video', username: 'sam', timestamp: '2026-12-14T10:00:00Z' },
      { id: 'c3', text: 'audit!', username: 'lee', timestamp: '2026-12-01T10:00:00Z' }, // older than 7 days
      { id: 'c4', text: 'What\'s your left turn? 👇 (Comment AUDIT for a free business audit.)', username: 'automationworks.ca', timestamp: '2026-12-14T09:00:00Z' },
      { id: 'c5', text: 'Audit', username: 'max', timestamp: '2026-12-14T11:00:00Z', replies: { data: [{ username: 'automationworks.ca', id: 'r1' }] } }, // answered by hand
      { id: 'c6', text: 'Audit', username: 'ana', timestamp: '2026-12-14T11:00:00Z', replies: { data: [{ username: 'someone_else', id: 'r2' }] } },
    ],
    M2: [{ id: 'c7', text: 'free please', username: 'jo', timestamp: '2026-12-15T10:00:00Z' }],
  };
  const fetchImpl = async (url, init) => {
    const u = new URL(url);
    assert.equal(u.host, 'graph.instagram.com');
    if (init?.method === 'POST') {
      const body = JSON.parse(init.body);
      assert.equal(init.headers.authorization, 'Bearer test-token');
      if (u.pathname.endsWith('/messages')) {
        const err = failDm && failDm(body);
        if (err) return new Response(JSON.stringify({ error: err.error }), { status: err.status });
        calls.dms.push(body);
        return new Response(JSON.stringify({ recipient_id: 'r', message_id: 'm' }));
      }
      if (u.pathname.endsWith('/replies')) { calls.publics.push({ comment: u.pathname.split('/').at(-2), ...body }); return new Response(JSON.stringify({ id: 'x' })); }
      throw new Error(`unexpected POST ${u.pathname}`);
    }
    if (u.pathname === '/refresh_access_token') { calls.refreshes++; return new Response(JSON.stringify({ error: { message: 'too new', code: 100 } }), { status: 400 }); }
    if (u.pathname.endsWith('/me')) return new Response(JSON.stringify({ user_id: '178', username: 'automationworks.ca' }));
    if (u.pathname.endsWith('/178/media')) return new Response(JSON.stringify({ data: [
      { id: 'M1', timestamp: '2026-12-13T12:00:00Z' }, { id: 'M2', timestamp: '2026-12-14T12:00:00Z' }, { id: 'M0', timestamp: '2026-10-01T12:00:00Z' },
    ] }));
    const m = u.pathname.match(/\/(M\d)\/comments$/);
    if (m) {
      if (m[1] === 'M0') throw new Error('an old post should not be read');
      calls.reads.push(m[1]);
      return new Response(JSON.stringify({ data: byMedia[m[1]] || [] }));
    }
    throw new Error(`unexpected GET ${u.pathname}`);
  };
  return { fetchImpl, calls };
}

async function storeWithVideo() {
  const store = createMemoryStore();
  await store.createVideo({ id: 'v1', code: 'V7K2QX', stage: 'posted', status: 'done', title: 't', service: 's', industry: 'i', createdDay: '2026-12-12', data: { instagram: { mediaId: 'M1', postedAt: '2026-12-13T12:00:00Z' } } });
  return store;
}

// off until set up
{
  const { fetchImpl, calls } = fakeInstagram();
  assert.deepEqual(await replyToComments({ store: await storeWithVideo(), env: {}, fetch: fetchImpl, now: () => now }), { sent: 0, skipped: 0, failed: 0 });
  assert.equal(calls.dms.length, 0);
  assert.equal(await answerCommentsIfDue({ store: createMemoryStore(), env: {}, fetch: fetchImpl, now: () => now }), null);
}

// the real run: three requests answered, the rest left alone
{
  const store = await storeWithVideo();
  const { fetchImpl, calls } = fakeInstagram();
  const r1 = await replyToComments({ store, env: ENV, fetch: fetchImpl, now: () => now });
  assert.equal(r1.sent, 3, 'c1, c6 and c7');
  assert.equal(r1.byHand, 1, 'c5 was answered by hand');
  assert.equal(r1.publicReplies, 3);
  assert.deepEqual(calls.dms.map((d) => d.recipient.comment_id), ['c1', 'c6', 'c7']);
  assert.equal(calls.dms[0].message.text, replyText('V7K2QX'), 'the dashboard\'s video keeps its tracked link');
  assert.equal(calls.dms[2].message.text, replyText(), 'a post made by hand gets the plain link');
  assert.deepEqual(calls.publics.map((p) => p.comment), ['c1', 'c6', 'c7']);
  assert.match(calls.publics[0].message, /^@pat /);
  const r2 = await replyToComments({ store, env: ENV, fetch: fetchImpl, now: () => now });
  assert.equal(r2.sent, 0, 'never twice for the same comment');
  assert.equal(calls.dms.length, 3);
}

// the public line can be turned off; the cap holds the rest for the next run
{
  const { fetchImpl, calls } = fakeInstagram();
  const store = await storeWithVideo();
  const r = await replyToComments({ store, env: { ...ENV, IG_PUBLIC_REPLY: '0', IG_DM_MAX_PER_RUN: '2' }, fetch: fetchImpl, now: () => now });
  assert.equal(r.sent, 2);
  assert.equal(calls.publics.length, 0);
  const again = await replyToComments({ store, env: { ...ENV, IG_PUBLIC_REPLY: '0' }, fetch: fetchImpl, now: () => now });
  assert.equal(again.sent, 1, 'the third goes out on the next run');
}

// trouble with our access stops the run and is retried; a refusal for one comment is not retried
{
  const store = await storeWithVideo();
  let mode = 'token';
  const { fetchImpl, calls } = fakeInstagram({ failDm: (body) => {
    if (mode === 'token') return { status: 400, error: { message: 'Invalid OAuth access token', code: 190 } };
    if (mode === 'one' && body.recipient.comment_id === 'c1') return { status: 400, error: { message: 'This user cannot be messaged', code: 100 } };
    return null;
  } });
  const f1 = await replyToComments({ store, env: ENV, fetch: fetchImpl, now: () => now });
  assert.deepEqual([f1.sent, f1.failed, f1.refused], [0, 1, 0], 'stopped at the first one');
  mode = 'one';
  const f2 = await replyToComments({ store, env: ENV, fetch: fetchImpl, now: () => now });
  assert.deepEqual([f2.sent, f2.failed, f2.refused], [2, 0, 1], 'c1 refused, the others sent');
  mode = 'ok';
  const f3 = await replyToComments({ store, env: ENV, fetch: fetchImpl, now: () => now });
  assert.equal(f3.sent, 0, 'the refused comment is not tried again');
  assert.equal(calls.publics.length, 2, 'no public "sent" for the one that was refused');
}

// the token: refreshed weekly, the fresh one kept, a new IG_ACCESS_TOKEN replaces it
{
  const store = createMemoryStore();
  let refreshed = 0;
  const fetchImpl = async (url) => { refreshed++; assert.match(url, /refresh_access_token\?grant_type=ig_refresh_token&access_token=/); return new Response(JSON.stringify({ access_token: `fresh-${refreshed}`, expires_in: 5184000 })); };
  assert.equal(await currentToken({ store, env: ENV, fetch: fetchImpl, now: () => now }), 'fresh-1');
  assert.equal(await currentToken({ store, env: ENV, fetch: fetchImpl, now: () => new Date(now.getTime() + 86400000) }), 'fresh-1', 'not again within the week');
  assert.equal(await currentToken({ store, env: ENV, fetch: fetchImpl, now: () => new Date(now.getTime() + 8 * 86400000) }), 'fresh-2');
  assert.equal(await currentToken({ store, env: { ...ENV, IG_ACCESS_TOKEN: 'brand-new' }, fetch: async () => new Response('{}', { status: 400 }), now: () => now }), 'brand-new');
}

// the open route: no key needed, one run every 50 seconds, says nothing about what it did
{
  const store = await storeWithVideo();
  const { fetchImpl, calls } = fakeInstagram();
  let clock = now;
  const handler = createMarketingHandler({ getStore: () => store, getBudget: () => ({}), getPipeline: () => ({}), env: { ...ENV, DATABASE_URL: 'x', CRON_SECRET: 'cron-secret' }, now: () => clock, igFetch: fetchImpl });
  const call = async (headers = {}) => {
    const req = Object.assign(Readable.from([]), { method: 'GET', url: '/api/marketing/replies/', headers: { host: 'www.automationworks.ca', ...headers } });
    const res = { statusCode: 0, headers: {}, body: '', setHeader(k, v) { this.headers[k] = v; }, end(b) { this.body = b || ''; } };
    await handler(req, res);
    return { status: res.statusCode, body: JSON.parse(res.body || '{}') };
  };
  const first = await call();
  assert.deepEqual(first, { status: 200, body: { ok: true } });
  assert.equal(calls.dms.length, 3);
  const reads = calls.reads.length;
  await call();
  assert.equal(calls.reads.length, reads, 'a second call inside 50 seconds does nothing');
  clock = new Date(now.getTime() + 60000);
  await call();
  assert.ok(calls.reads.length > reads, 'a minute later it runs again');
  assert.equal(calls.dms.length, 3, 'and still sends nothing twice');
  const keyed = await call({ authorization: 'Bearer cron-secret' });
  assert.equal(keyed.body.on, true);
  assert.equal(keyed.body.ran, true, 'with the key it runs at once');
  assert.equal(keyed.body.sent, 0);
  assert.equal(JSON.stringify(first.body).includes('test-token'), false);
}

console.log('marketing dm tests passed');
