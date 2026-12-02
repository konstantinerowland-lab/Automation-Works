// Dashboard sign-in: an emailed one-time link (sent with Resend), then a signed session cookie.
// Only addresses in DASHBOARD_EMAILS (default sales@automationworks.ca) can sign in.
import { createHmac, timingSafeEqual } from 'node:crypto';

export const COOKIE = 'aw_dash';
const LINK_TTL_MS = 15 * 60 * 1000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export const allowedEmails = () =>
  (process.env.DASHBOARD_EMAILS || 'sales@automationworks.ca').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);

const b64 = (s) => Buffer.from(s).toString('base64url');
const sign = (data, secret) => createHmac('sha256', secret).update(data).digest('base64url');

export function createToken(payload, secret, ttlMs, now = Date.now()) {
  const body = b64(JSON.stringify({ ...payload, exp: now + ttlMs }));
  return `${body}.${sign(body, secret)}`;
}

export function readToken(token, secret, kind, now = Date.now()) {
  if (!secret || typeof token !== 'string' || token.length > 2000) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = Buffer.from(sign(body, secret));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
    if (payload.kind !== kind || typeof payload.exp !== 'number' || payload.exp < now) return null;
    if (!allowedEmails().includes(String(payload.email).toLowerCase())) return null;
    return payload;
  } catch {
    return null;
  }
}

export const createLoginToken = (email, secret, now) => createToken({ kind: 'login', email }, secret, LINK_TTL_MS, now);
export const createSessionToken = (email, secret, now) => createToken({ kind: 'session', email }, secret, SESSION_TTL_MS, now);

export function sessionCookie(token, { clear = false } = {}) {
  const maxAge = clear ? 0 : Math.floor(SESSION_TTL_MS / 1000);
  return `${COOKIE}=${clear ? '' : token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

export function readSession(req, secret) {
  const raw = String(req.headers.cookie || '');
  const match = raw.split(';').map((c) => c.trim()).find((c) => c.startsWith(COOKIE + '='));
  return match ? readToken(match.slice(COOKIE.length + 1), secret, 'session') : null;
}

export async function sendLoginEmail({ email, link, apiKey, from, fetchImpl = fetch }) {
  if (!apiKey) return { skipped: 'RESEND_API_KEY is not set' };
  const res = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: from || 'AutomationWorks Dashboard <leads@automationworks.ca>',
      to: [email],
      subject: 'Your sign-in link for the marketing dashboard',
      text: `Open this link to sign in to the AutomationWorks marketing dashboard. It expires in 15 minutes.\n\n${link}\n\nIf you didn't ask for this, ignore this email.`,
      html: `<p>Open this link to sign in to the AutomationWorks marketing dashboard. It expires in 15 minutes.</p><p><a href="${link}">Sign in to the dashboard</a></p><p style="color:#5b5449">If you didn't ask for this, ignore this email.</p>`,
    }),
  });
  if (!res.ok) throw new Error(`Resend responded ${res.status}`);
  return { sent: true };
}
