// "Comment FREE and we'll DM you a link": answers keyword comments on our own Instagram videos with
// one private reply carrying that video's tracked free-audit link. Uses Instagram's official
// private replies (Instagram API with Instagram Login):
//   https://developers.facebook.com/docs/instagram-platform/private-replies
// Rules from that page this code keeps: one private reply per comment, sent within 7 days of the
// comment; no follow-ups unless the person replies.
//
// Off until the owner sets IG_USER_ID and IG_ACCESS_TOKEN (a long-lived token with
// instagram_business_basic, instagram_business_manage_comments and instagram_business_manage_messages,
// from the owner's own Meta app on Standard Access). Comments are polled from the pipeline tick, so
// no comments webhook (which needs Advanced Access and App Review) is required.
//
// A posted video is answered once the Publisher records data.instagram = { mediaId, postedAt }.
import { auditLink } from './agents.js';

const GRAPH = 'https://graph.instagram.com/v24.0';
const WEEK_MS = 7 * 24 * 3600 * 1000;

/** True when a comment asks for the link: the keyword as a word on its own ("free", "FREE!", "Free please"). */
export function asksFor(text, word = 'FREE') {
  return new RegExp(`(^|[^\\p{L}\\p{N}])${word}([^\\p{L}\\p{N}]|$)`, 'iu').test(String(text || ''));
}

/** The private reply: one short message with the booking link (tagged so audit requests from DMs can be counted). */
export function replyText(code) {
  const link = `${auditLink(code, 'instagram')}&utm_content=dm`;
  return `Here's your link to book your free business automation audit: ${link}`;
}

export const dmEnabled = (env = process.env) => Boolean(env.IG_USER_ID && env.IG_ACCESS_TOKEN);

async function graph(fetchImpl, url, init) {
  const res = await fetchImpl(url, init);
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error) throw new Error(body.error?.message || `Instagram returned ${res.status}`);
  return body;
}

/**
 * Answers new keyword comments on posted Instagram videos from the last 7 days.
 * `store.claimDmReply(commentId, videoId)` returns true only the first time (one reply per comment).
 * Returns { sent, skipped, failed }.
 */
export async function replyToComments({ store, env = process.env, fetch: fetchImpl = fetch, now = () => new Date(), word = 'FREE' }) {
  const result = { sent: 0, skipped: 0, failed: 0 };
  if (!dmEnabled(env)) return result;
  const token = encodeURIComponent(env.IG_ACCESS_TOKEN);
  const since = new Date(now().getTime() - WEEK_MS);
  // videos are made a few days before they post: look back 30 days by creation, then 7 by posting
  const sinceDay = new Date(now().getTime() - 30 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  const videos = (await store.listVideos({ sinceDay })).filter((v) => v.stage === 'posted' && v.data?.instagram?.mediaId && new Date(v.data.instagram.postedAt || 0) >= since);
  for (const v of videos) {
    const url = `${GRAPH}/${encodeURIComponent(v.data.instagram.mediaId)}/comments?fields=id,text,timestamp&limit=100&access_token=${token}`;
    const { data: comments = [] } = await graph(fetchImpl, url);
    for (const c of comments) {
      if (!asksFor(c.text, word) || new Date(c.timestamp) < since) { result.skipped++; continue; }
      if (!(await store.claimDmReply(c.id, v.id))) { result.skipped++; continue; }
      try {
        await graph(fetchImpl, `${GRAPH}/${encodeURIComponent(env.IG_USER_ID)}/messages`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${env.IG_ACCESS_TOKEN}` },
          body: JSON.stringify({ recipient: { comment_id: c.id }, message: { text: replyText(v.code) } }),
        });
        result.sent++;
      } catch (error) {
        // claimed but not delivered: release it so the next tick tries again
        await store.releaseDmReply(c.id);
        result.failed++;
        result.error = error.message;
      }
    }
  }
  return result;
}
