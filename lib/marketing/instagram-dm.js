// "Comment AUDIT and we'll DM you the link": answers keyword comments on our own Instagram posts and
// reels with one private reply carrying the free-audit link, then a short public "sent" under the
// comment. Uses Instagram's official private replies (Instagram API with Instagram Login):
//   https://developers.facebook.com/docs/instagram-platform/private-replies
// Rules from that page this code keeps: one private reply per comment, sent within 7 days of the
// comment; no follow-ups unless the person replies.
//
// Off until the owner sets IG_USER_ID and IG_ACCESS_TOKEN (a long-lived token with
// instagram_business_basic, instagram_business_manage_comments and instagram_business_manage_messages,
// from the owner's own Meta app on Standard Access). Comments are polled (the pipeline tick, and the
// `replies` route for a faster pinger), so no comments webhook is required.
//
// Every recent post on the account is answered, however it was posted (the dashboard's Publisher or
// by hand). A video the dashboard posted (data.instagram = { mediaId, postedAt }) gets its own
// tracked link; anything else gets the plain free-audit link.
//
// Settings (all optional):
//   IG_DM_WORDS        comma-separated keywords, default "AUDIT,FREE"
//   IG_PUBLIC_REPLY    "0" turns the public "sent" reply off
//   IG_DM_MAX_PER_RUN  most private replies in one run, default 25
import { createHash } from 'node:crypto';
import { auditLink } from './agents.js';
import { SITE } from './config.js';

const GRAPH = 'https://graph.instagram.com/v27.0';
const DAY_MS = 24 * 3600 * 1000;
const REPLY_WINDOW_MS = 7 * DAY_MS - 3600 * 1000; // Instagram allows 7 days from the comment; keep an hour clear
const MEDIA_WINDOW_MS = 30 * DAY_MS; // posts older than this are no longer read
const MEDIA_LIMIT = 15;
const COMMENT_PAGES = 4; // 4 pages of 50 newest comments per post, per run
const REQUEST_MAX_CHARS = 80; // a longer comment that happens to contain the word is a remark, not a request
const TOKEN_REFRESH_MS = 7 * DAY_MS; // long-lived tokens last 60 days; refreshed weekly
const PING_GAP_MS = 50 * 1000;

const PUBLIC_LINES = ['sent 👍', 'sent, check your DMs 📩', 'just sent it over 🙌', 'sent! It’s in your DMs 👀', 'sent 🔥', 'sent 😎'];

/** True when a comment asks for the link: the keyword as a word on its own ("audit", "AUDIT!", "Audit please"). */
export function asksFor(text, word = 'AUDIT') {
  return new RegExp(`(^|[^\\p{L}\\p{N}])${word}([^\\p{L}\\p{N}]|$)`, 'iu').test(String(text || ''));
}

/** The keywords in use: IG_DM_WORDS, or AUDIT and FREE. Letters and digits only. */
export function keywords(env = process.env) {
  const list = String(env.IG_DM_WORDS || 'AUDIT,FREE').split(',').map((w) => w.trim()).filter((w) => /^[\p{L}\p{N}]{2,30}$/u.test(w));
  return list.length ? list : ['AUDIT'];
}

/** True when a comment is a short request for the link, in any of the keywords. */
export function isRequest(text, words = ['AUDIT', 'FREE']) {
  const t = String(text || '').trim();
  return t.length > 0 && t.length <= REQUEST_MAX_CHARS && words.some((w) => asksFor(t, w));
}

/** The free-audit link for a private reply: tracked to its video when the dashboard made it. */
export function dmLink(code) {
  if (code) return `${auditLink(code, 'instagram')}&utm_content=dm`;
  const q = new URLSearchParams({ utm_source: 'instagram', utm_medium: 'social', utm_campaign: 'aw-shorts', utm_content: 'dm' });
  return `${SITE}/free-audit/?${q}`;
}

/** The private reply: what the audit is (a written review by email, no call) and the link. Never a price or a promise of time. */
export function replyText(code) {
  return `Thanks for watching! Here's your free business audit: ${dmLink(code)}\n\nTell us a bit about your business there (about 2 minutes). We'll review your website, social media and how you handle inquiries, then email you a short list of fixes. No call, no cost.`;
}

/** The public line under the comment, picked by the comment so the same comment always gets the same one. */
export function publicReplyText(comment) {
  const n = createHash('sha256').update(String(comment.id)).digest()[0] % PUBLIC_LINES.length;
  return `${comment.username ? `@${comment.username} ` : ''}${PUBLIC_LINES[n]}`;
}

export const dmEnabled = (env = process.env) => Boolean(env.IG_USER_ID && env.IG_ACCESS_TOKEN);

class GraphError extends Error {
  constructor(message, { status, code } = {}) { super(message); this.status = status; this.code = code; }
}

async function graph(fetchImpl, url, init) {
  let res;
  try { res = await fetchImpl(url, init); } catch (error) { throw new GraphError(`Instagram could not be reached: ${error.message}`, { status: 0 }); }
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error) throw new GraphError(body.error?.message || `Instagram returned ${res.status}`, { status: res.status, code: body.error?.code });
  return body;
}

// Something is wrong with our access or we are being slowed down: nothing about the one comment.
// 190 token, 10 and 200-299 permissions, 4/17/32/613 rate limits, 1/2 Instagram's own trouble.
const stopsTheRun = (e) => e.status === 0 || e.status === 401 || e.status === 429 || e.status >= 500
  || [1, 2, 4, 10, 17, 32, 190, 613].includes(e.code) || (e.code >= 200 && e.code <= 299);

const fingerprint = (token) => createHash('sha256').update(String(token)).digest('hex').slice(0, 16);

/**
 * The token to use: IG_ACCESS_TOKEN, kept fresh. A long-lived token lasts 60 days, so once a week it is
 * refreshed and the fresh one is kept in the `ig_token` setting (tied to the token in the environment:
 * a new IG_ACCESS_TOKEN replaces it).
 */
export async function currentToken({ store, env = process.env, fetch: fetchImpl = fetch, now = () => new Date() }) {
  const seed = fingerprint(env.IG_ACCESS_TOKEN);
  let kept = await store.getSetting('ig_token', null);
  if (!kept || kept.seed !== seed) kept = { seed, token: env.IG_ACCESS_TOKEN, refreshedAt: null, triedAt: null };
  const t = now().getTime();
  const last = Math.max(new Date(kept.refreshedAt || 0).getTime(), new Date(kept.triedAt || 0).getTime());
  if (t - last < TOKEN_REFRESH_MS && (kept.refreshedAt || kept.triedAt)) return kept.token;
  try {
    const r = await graph(fetchImpl, `${GRAPH.replace(/\/v[\d.]+$/, '')}/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(kept.token)}`);
    if (r.access_token) kept = { ...kept, token: r.access_token, refreshedAt: now().toISOString() };
    else kept = { ...kept, triedAt: now().toISOString() };
  } catch {
    // too new to refresh (under a day old) or Instagram is down: use what we have, try again next week
    kept = { ...kept, triedAt: now().toISOString() };
  }
  await store.setSetting('ig_token', kept);
  return kept.token;
}

/** Our own username, so our own comments (the pinned "Comment AUDIT" one) and our replies are recognised. */
async function ownUsername({ store, env, fetchImpl, token }) {
  const kept = await store.getSetting('ig_account', null);
  if (kept && kept.userId === String(env.IG_USER_ID) && kept.username) return kept.username;
  const me = await graph(fetchImpl, `${GRAPH}/me?fields=user_id,username&access_token=${token}`);
  await store.setSetting('ig_account', { userId: String(env.IG_USER_ID), username: me.username });
  return me.username;
}

async function commentsOf(fetchImpl, mediaId, token) {
  const out = [];
  let url = `${GRAPH}/${encodeURIComponent(mediaId)}/comments?fields=id,text,timestamp,username,replies{username}&limit=50&access_token=${token}`;
  for (let page = 0; url && page < COMMENT_PAGES; page++) {
    const body = await graph(fetchImpl, url);
    out.push(...(body.data || []));
    url = body.paging?.next || '';
  }
  return out;
}

/**
 * Answers new keyword comments from the last 7 days on the account's recent posts.
 * `store.claimDmReply(commentId, videoId)` returns true only the first time (one reply per comment).
 * Left alone: our own comments, comments we already replied to by hand, and long remarks.
 * Returns { sent, skipped, failed, refused, byHand, publicReplies } (and `error` with the last problem).
 */
export async function replyToComments({ store, env = process.env, fetch: fetchImpl = fetch, now = () => new Date(), words = keywords(env) }) {
  const result = { sent: 0, skipped: 0, failed: 0 };
  if (!dmEnabled(env)) return result;
  Object.assign(result, { refused: 0, byHand: 0, publicReplies: 0 });
  const maxSends = Math.max(1, Number(env.IG_DM_MAX_PER_RUN) || 25);
  const publicReply = String(env.IG_PUBLIC_REPLY ?? '1') !== '0';
  const rawToken = await currentToken({ store, env, fetch: fetchImpl, now });
  const token = encodeURIComponent(rawToken);
  const post = (path, body) => graph(fetchImpl, `${GRAPH}/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${rawToken}` },
    body: JSON.stringify(body),
  });
  const t = now().getTime();
  const me = String(await ownUsername({ store, env, fetchImpl, token }) || '').toLowerCase();

  // the dashboard's own videos keep their tracked links
  const sinceDay = new Date(t - MEDIA_WINDOW_MS).toISOString().slice(0, 10);
  const tracked = new Map((await store.listVideos({ sinceDay })).filter((v) => v.data?.instagram?.mediaId).map((v) => [String(v.data.instagram.mediaId), v]));

  const { data: media = [] } = await graph(fetchImpl, `${GRAPH}/${encodeURIComponent(env.IG_USER_ID)}/media?fields=id,timestamp&limit=${MEDIA_LIMIT}&access_token=${token}`);
  for (const m of media) {
    if (t - new Date(m.timestamp || 0).getTime() > MEDIA_WINDOW_MS) continue;
    const video = tracked.get(String(m.id));
    for (const c of await commentsOf(fetchImpl, m.id, token)) {
      const mine = String(c.username || '').toLowerCase() === me;
      if (mine || !isRequest(c.text, words) || t - new Date(c.timestamp).getTime() > REPLY_WINDOW_MS) { result.skipped++; continue; }
      if ((c.replies?.data || []).some((r) => String(r.username || '').toLowerCase() === me)) { result.byHand++; continue; }
      if (result.sent >= maxSends) return result; // the rest wait for the next run
      if (!(await store.claimDmReply(c.id, video?.id || `ig:${m.id}`))) { result.skipped++; continue; }
      try {
        await post(`${encodeURIComponent(env.IG_USER_ID)}/messages`, { recipient: { comment_id: c.id }, message: { text: replyText(video?.code) } });
        result.sent++;
      } catch (error) {
        result.error = error.message;
        if (stopsTheRun(error)) {
          // our access or Instagram itself: release the comment and stop, the next run tries again
          await store.releaseDmReply(c.id);
          result.failed++;
          return result;
        }
        // Instagram refused this one comment (the person can't be messaged, the comment is gone):
        // it stays claimed so it isn't tried again every run
        result.refused++;
        continue;
      }
      if (publicReply) {
        try {
          await post(`${encodeURIComponent(c.id)}/replies`, { message: publicReplyText(c) });
          result.publicReplies++;
        } catch (error) {
          result.error = error.message; // the private reply went out; the public line is a nicety
        }
      }
    }
  }
  return result;
}

/** Runs the replies and writes what happened to the dashboard's log. Never throws. */
export async function answerComments({ store, env = process.env, fetch: fetchImpl = fetch, now = () => new Date() }) {
  const log = (text) => store.addEvent({ agent: 'publisher', text });
  try {
    const r = await replyToComments({ store, env, fetch: fetchImpl, now });
    if (r.sent) await log(`Sent the audit link to ${r.sent} Instagram commenter${r.sent === 1 ? '' : 's'}.`);
    if (r.refused) await log(`Instagram would not deliver ${r.refused} private repl${r.refused === 1 ? 'y' : 'ies'}: ${r.error}`);
    if (r.failed) await log(`Could not send Instagram replies: ${r.error}`);
    return r;
  } catch (error) {
    await log(`Could not read Instagram comments: ${error.message}`).catch(() => {});
    return { sent: 0, skipped: 0, failed: 1, error: error.message };
  }
}

/**
 * For the `replies` route: at most one run every 50 seconds however often it is called, so a pinger
 * needs no key. Returns the run's result, or null when it is too soon.
 */
export async function answerCommentsIfDue({ store, env = process.env, fetch: fetchImpl = fetch, now = () => new Date(), force = false }) {
  if (!dmEnabled(env)) return null;
  const last = new Date((await store.getSetting('ig_replies_last', null)) || 0).getTime();
  if (!force && now().getTime() - last < PING_GAP_MS) return null;
  await store.setSetting('ig_replies_last', now().toISOString());
  return answerComments({ store, env, fetch: fetchImpl, now });
}
