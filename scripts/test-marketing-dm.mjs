// Tests the "Comment AUDIT" private replies: keyword matching, one reply per comment, the 7-day
// window, the links, what is left alone (our own comments, ones already answered, long remarks),
// the public "sent" line, errors, the token, the open route, and that the database is touched only
// when there is a new comment to answer (Neon's free plan counts the hours it is awake).
// Uses a fake Instagram, so nothing is sent.
// Run: npm test
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { asksFor, isRequest, keywords, replyText, dmLink, publicReplyText, replyToComments, refreshToken, answerCommentsIfDue, resetMemory } from '../lib/marketing/instagram-dm.js';
import { createMemoryStore } from '../lib/marketing/store-memory.js';
import { createMarketingHandler } from '../lib/marketing/handler.js';

for (const t of ['AUDIT', 'audit', 'Audit!', 'audit please', 'AUDIT 🙌', 'I want an audit']) assert.ok(asksFor(t), `"${t}" asks for the link`);
for (const t of ['auditor', 'auditing', '', 'love this', 'P']) assert.ok(!asksFor(t), `"${t}" does not`);
assert.ok(asksFor('Free!', 'FREE') && !asksFor('freedom', 'FREE'));
assert.deepEqual(keywords({}), ['AUDIT', 'FREE']);
assert.deepEqual(keywords({ IG_DM_WORDS: ' audit , .* ' }), ['audit'], 'only plain words are accepted');
assert.ok(isRequest('Audit'));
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
assert.equal(publicReplyText({ id: 'c1', username: 'pat' }), publicReplyText({ id: 'c1', username: 'pat' }));

const now = new Date('2026-12-15T12:00:00Z');
const ENV = { IG_USER_ID: '178', IG_ACCESS_TOKEN: 'test-token' };
const ME = 'automationworks.ca';

/** A fake Instagram: a post made by the dashboard (M1), one posted by hand (M2), an old one (M0). Public replies show up under their comment. */
function fakeInstagram({ failDm = null, token = 'test-token' } = {}) {
  const calls = { dms: [], publics: [], reads: 0 };
  const byMedia = {
    M1: [
      { id: 'c1', text: 'AUDIT', username: 'pat', timestamp: '2026-12-14T10:00:00Z' },
      { id: 'c2', text: 'great video', username: 'sam', timestamp: '2026-12-14T10:00:00Z' },
      { id: 'c3', text: 'audit!', username: 'lee', timestamp: '2026-12-01T10:00:00Z' }, // older than 7 days
      { id: 'c4', text: 'What\'s your left turn? 👇 (Comment AUDIT for a free business audit.)', username: ME, timestamp: '2026-12-14T09:00:00Z' },
      { id: 'c5', text: 'Audit', username: 'max', timestamp: '2026-12-14T11:00:00Z', replies: { data: [{ username: ME, id: 'r1' }] } }, // answered by hand
      { id: 'c6', text: 'Audit', username: 'ana', timestamp: '2026-12-14T11:00:00Z', replies: { data: [{ username: 'someone_else', id: 'r2' }] } },
    ],
    M2: [{ id: 'c7', text: 'free please', username: 'jo', timestamp: '2026-12-15T10:00:00Z' }],
  };
  const all = () => Object.values(byMedia).flat();
  const fetchImpl = async (url, init) => {
    const u = new URL(url);
    assert.equal(u.host, 'graph.instagram.com');
    if (init?.method !== 'POST') calls.reads++;
    const used = init?.headers?.authorization?.replace('Bearer ', '') ?? u.searchParams.get('access_token');
    if (u.pathname !== '/refresh_access_token' && used !== token) return new Response(JSON.stringify({ error: { message: 'Error validating access token', code: 190 } }), { status: 400 });
    if (init?.method === 'POST') {
      const body = JSON.parse(init.body);
      if (u.pathname.endsWith('/messages')) {
        const err = failDm && failDm(body);
        if (err) return new Response(JSON.stringify({ error: err.error }), { status: err.status });
        calls.dms.push(body);
        return new Response(JSON.stringify({ recipient_id: 'r', message_id: 'm' }));
      }
      if (u.pathname.endsWith('/replies')) {
        const id = u.pathname.split('/').at(-2);
        calls.publics.push({ comment: id, ...body });
        const c = all().find((x) => x.id === id);
        c.replies = { data: [...(c.replies?.data || []), { username: ME, id: `p${calls.publics.length}` }] };
        return new Response(JSON.stringify({ id: 'x' }));
      }
      throw new Error(`unexpected POST ${u.pathname}`);
    }
    if (u.pathname.endsWith('/me')) return new Response(JSON.stringify({ user_id: '178', username: ME }));
    if (u.pathname.endsWith('/178/media')) return new Response(JSON.stringify({ data: [
      { id: 'M1', timestamp: '2026-12-13T12:00:00Z' }, { id: 'M2', timestamp: '2026-12-14T12:00:00Z' }, { id: 'M0', timestamp: '2026-10-01T12:00:00Z' },
    ] }));
    const m = u.pathname.match(/\/(M\d)\/comments$/);
    if (m) {
      assert.notEqual(m[1], 'M0', 'an old post should not be read');
      return new Response(JSON.stringify({ data: structuredClone(byMedia[m[1]] || []) }));
    }
    throw new Error(`unexpected GET ${u.pathname}`);
  };
  return { fetchImpl, calls, setToken: (t) => { token = t; } };
}

/** A store that counts every call, standing in for the database. */
async function countingStore() {
  const inner = createMemoryStore();
  await inner.createVideo({ id: 'v1', code: 'V7K2QX', stage: 'posted', status: 'done', title: 't', service: 's', industry: 'i', createdDay: '2026-12-12', data: { instagram: { mediaId: 'M1', postedAt: '2026-12-13T12:00:00Z' } } });
  const counter = { n: 0 };
  const store = new Proxy(inner, { get: (o, k) => (typeof o[k] === 'function' ? (...a) => { counter.n++; return o[k](...a); } : o[k]) });
  return { store, counter };
}

// off until set up: no Instagram, no database
{
  resetMemory();
  const { fetchImpl, calls } = fakeInstagram();
  const { store, counter } = await countingStore();
  assert.deepEqual(await replyToComments({ store, env: {}, fetch: fetchImpl, now: () => now }), { sent: 0, skipped: 0, failed: 0 });
  assert.equal(await answerCommentsIfDue({ store, env: {}, fetch: fetchImpl, now: () => now }), null);
  assert.equal(calls.reads + calls.dms.length + counter.n, 0);
}

// the real run: three requests answered, the rest left alone; then the database sleeps
{
  resetMemory();
  const { store, counter } = await countingStore();
  const { fetchImpl, calls } = fakeInstagram();
  const r1 = await replyToComments({ store, env: ENV, fetch: fetchImpl, now: () => now });
  assert.equal(r1.sent, 3, 'c1, c6 and c7');
  assert.equal(r1.byHand, 1, 'c5 was answered by hand');
  assert.equal(r1.publicReplies, 3);
  assert.equal(r1.usedDatabase, true);
  assert.deepEqual(calls.dms.map((d) => d.recipient.comment_id), ['c1', 'c6', 'c7']);
  assert.equal(calls.dms[0].message.text, replyText('V7K2QX'), 'the dashboard\'s video keeps its tracked link');
  assert.equal(calls.dms[2].message.text, replyText(), 'a post made by hand gets the plain link');
  assert.match(calls.publics[0].message, /^@pat /);

  const before = counter.n;
  const r2 = await replyToComments({ store, env: ENV, fetch: fetchImpl, now: () => now });
  assert.equal(r2.sent, 0, 'never twice for the same comment');
  assert.equal(r2.usedDatabase, false);
  assert.equal(counter.n, before, 'nothing new: the database is not touched');

  resetMemory(); // a fresh server knows nothing, and still leaves the database alone: the "sent" replies say it
  const r3 = await replyToComments({ store, env: ENV, fetch: fetchImpl, now: () => now });
  assert.equal(r3.sent + (r3.usedDatabase ? 1 : 0), 0);
  assert.equal(counter.n, before);
}

// without the public line, a fresh server asks the database once per answered comment, then remembers
{
  resetMemory();
  const { store, counter } = await countingStore();
  const { fetchImpl, calls } = fakeInstagram();
  const env = { ...ENV, IG_PUBLIC_REPLY: '0', IG_DM_MAX_PER_RUN: '2' };
  assert.equal((await replyToComments({ store, env, fetch: fetchImpl, now: () => now })).sent, 2, 'the cap');
  assert.equal(calls.publics.length, 0);
  assert.equal((await replyToComments({ store, env, fetch: fetchImpl, now: () => now })).sent, 1, 'the third goes out next time');
  const n = counter.n;
  assert.equal((await replyToComments({ store, env, fetch: fetchImpl, now: () => now })).usedDatabase, false, 'remembered on this server');
  resetMemory();
  assert.equal((await replyToComments({ store, env, fetch: fetchImpl, now: () => now })).sent, 0);
  assert.ok(counter.n > n, 'a fresh server checks the database');
  const m = counter.n;
  assert.equal((await replyToComments({ store, env, fetch: fetchImpl, now: () => now })).usedDatabase, false);
  assert.equal(counter.n, m);
}

// trouble with our access stops the run and is retried; a refusal for one comment is not retried
{
  resetMemory();
  const { store } = await countingStore();
  let mode = 'limit';
  const { fetchImpl, calls } = fakeInstagram({ failDm: (body) => {
    if (mode === 'limit') return { status: 400, error: { message: 'Application request limit reached', code: 4 } };
    if (mode === 'one' && body.recipient.comment_id === 'c1') return { status: 400, error: { message: 'This user cannot be messaged', code: 100 } };
    return null;
  } });
  const f1 = await replyToComments({ store, env: ENV, fetch: fetchImpl, now: () => now });
  assert.deepEqual([f1.sent, f1.failed, f1.refused], [0, 1, 0], 'stopped at the first one');
  mode = 'one';
  const f2 = await replyToComments({ store, env: ENV, fetch: fetchImpl, now: () => now });
  assert.deepEqual([f2.sent, f2.failed, f2.refused], [2, 0, 1], 'c1 refused, the others sent');
  mode = 'ok';
  resetMemory();
  const f3 = await replyToComments({ store, env: ENV, fetch: fetchImpl, now: () => now });
  assert.equal(f3.sent, 0, 'the refused comment is not tried again, even by a fresh server');
  assert.equal(calls.publics.length, 2, 'no public "sent" for the one that was refused');
}

// the token: refreshed weekly on the agents' round; a server holding the old one finds the new one in the database
{
  resetMemory();
  const { store } = await countingStore();
  let refreshed = 0;
  const refresher = async (url) => { refreshed++; assert.match(url, /refresh_access_token\?grant_type=ig_refresh_token&access_token=/); return new Response(JSON.stringify({ access_token: `fresh-${refreshed}`, expires_in: 5184000 })); };
  assert.equal(await refreshToken({ store, env: ENV, fetch: refresher, now: () => now }), 'fresh-1');
  assert.equal(await refreshToken({ store, env: ENV, fetch: refresher, now: () => new Date(now.getTime() + 86400000) }), 'fresh-1', 'not again within the week');
  assert.equal(await refreshToken({ store, env: ENV, fetch: refresher, now: () => new Date(now.getTime() + 8 * 86400000) }), 'fresh-2');

  resetMemory(); // another server, still on IG_ACCESS_TOKEN, which Instagram no longer takes
  const { fetchImpl, calls } = fakeInstagram({ token: 'fresh-2' });
  const r = await replyToComments({ store, env: ENV, fetch: fetchImpl, now: () => now });
  assert.equal(r.sent, 3, 'carried on with the refreshed token');
  assert.equal(calls.dms.length, 3);

  resetMemory(); // a new IG_ACCESS_TOKEN from the owner wins over what was kept
  assert.equal(await refreshToken({ store, env: { ...ENV, IG_ACCESS_TOKEN: 'brand-new' }, fetch: async () => new Response('{}', { status: 400 }), now: () => now }), 'brand-new');
}

// the open route: no key, one check every 50 seconds, cached by the CDN, 10 minutes' pause after a failure
{
  resetMemory();
  const { store, counter } = await countingStore();
  const { fetchImpl, calls, setToken } = fakeInstagram();
  let clock = now;
  const handler = createMarketingHandler({ getStore: () => store, getBudget: () => ({}), getPipeline: () => ({}), env: { ...ENV, DATABASE_URL: 'x', CRON_SECRET: 'cron-secret' }, now: () => clock, igFetch: fetchImpl });
  const call = async (headers = {}) => {
    const req = Object.assign(Readable.from([]), { method: 'GET', url: '/api/marketing/replies/', headers: { host: 'www.automationworks.ca', ...headers } });
    const res = { statusCode: 0, headers: {}, body: '', setHeader(k, v) { this.headers[k.toLowerCase()] = v; }, end(b) { this.body = b || ''; } };
    await handler(req, res);
    return { status: res.statusCode, body: JSON.parse(res.body || '{}'), headers: res.headers };
  };
  const first = await call();
  assert.equal(first.status, 200);
  assert.deepEqual(first.body, { ok: true });
  assert.equal(first.headers['cache-control'], 'public, max-age=0, s-maxage=50');
  assert.equal(calls.dms.length, 3);
  const reads = calls.reads;
  await call();
  assert.equal(calls.reads, reads, 'a second call inside 50 seconds does nothing');
  clock = new Date(now.getTime() + 60000);
  const n = counter.n;
  await call();
  assert.ok(calls.reads > reads, 'a minute later it checks again');
  assert.equal(counter.n, n, 'and leaves the database asleep');
  const keyed = await call({ authorization: 'Bearer cron-secret' });
  assert.deepEqual([keyed.body.on, keyed.body.ran, keyed.body.sent], [true, true, 0]);
  assert.equal(keyed.headers['cache-control'], 'no-store');
  assert.equal(JSON.stringify(first.body).includes('test-token'), false);

  // a broken token: logged once, then 10 minutes without checks
  setToken('something-else');
  clock = new Date(now.getTime() + 2 * 60000);
  await call();
  const failLogs = async () => (await store.recentEvents(400)).filter((e) => /Could not/.test(e.text)).length;
  assert.equal(await failLogs(), 1, 'the failure is logged');
  const after = calls.reads;
  clock = new Date(now.getTime() + 5 * 60000);
  await call();
  assert.equal(calls.reads, after, 'paused after a failure');
  clock = new Date(now.getTime() + 13 * 60000);
  await call();
  assert.ok(calls.reads > after, 'checks again after 10 minutes');
  assert.equal(await failLogs(), 1, 'the same failure is not logged again within the hour');
}

console.log('marketing dm tests passed');
