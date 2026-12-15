// One Vercel Function for the whole dashboard: /api/marketing/<action>.
//   Public:   POST login, GET verify, POST logout
//   Signed in: GET state, POST decide, POST style, POST settings, POST lessons, POST work
//   Scheduler: GET|POST tick  (Authorization: Bearer CRON_SECRET)
//   Instagram replies: GET replies  (open, at most one run every 50 s; with CRON_SECRET it runs at once)
import { timingSafeEqual } from 'node:crypto';
import { STYLES, MAIN_STYLES, STYLE_NAMES, QUALITIES, LOOK_SETTINGS, MAX_VIDEOS_PER_DAY, cleanPlan, isHttpsUrl } from './styles.js';
import { allowedEmails, createLoginToken, createSessionToken, readToken, readSession, sessionCookie, sendLoginEmail } from './auth.js';
import { buildState } from './state.js';
import { usdToMicros } from './budget.js';
import { localParts } from './time.js';
import { SERVICES } from './config.js';
import { createRenderQueue } from './render-queue.js';
import { cleanKey } from './voice.js';
import { createLab } from './lab.js';
import { CapReachedError } from './budget.js';
import { cleanLesson, ensureSeeded } from './lessons.js';
import { LEARNING } from './config.js';
import { dmEnabled, answerCommentsIfDue } from './instagram-dm.js';

const json = (res, status, data, headers = {}) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(JSON.stringify(data));
};

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let raw = typeof req.body === 'string' ? req.body : '';
  if (!raw) for await (const chunk of req) { raw += chunk; if (raw.length > 20000) throw new Error('too large'); }
  return raw ? JSON.parse(raw) : {};
}

const sameOrigin = (req) => {
  const origin = req.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === req.headers.host; } catch { return false; }
};

const safeEqual = (a, b) => {
  const A = Buffer.from(String(a)), B = Buffer.from(String(b));
  return A.length === B.length && timingSafeEqual(A, B);
};

/**
 * @param {object} deps
 * @param {() => object} deps.getStore
 * @param {(store) => object} deps.getBudget
 * @param {(store, budget) => object} deps.getPipeline
 * @param {object} [deps.env]
 * @param {Function} [deps.sendEmail]
 * @param {(store) => object} [deps.getRenderQueue]
 */
export function createMarketingHandler({ getStore, getBudget, getPipeline, getRenderQueue = (store) => createRenderQueue({ store, env }), env = process.env, sendEmail = sendLoginEmail, now = () => new Date(), igFetch = fetch }) {
  return async function handler(req, res) {
    const url = new URL(req.url || '/', `https://${req.headers.host || 'localhost'}`);
    const action = (req.query && req.query.action) || url.pathname.split('/').filter(Boolean).pop();
    const secret = env.DASHBOARD_SECRET;
    const method = req.method || 'GET';

    try {
      // Instagram "Comment AUDIT" replies. Anyone may call it: it only answers our own commenters, at
      // most once every 50 seconds per server, and Vercel's CDN keeps the answer for 50 seconds so
      // repeated calls don't even start the function. The database is woken only for a new AUDIT
      // comment. With CRON_SECRET it runs at once and says what it did.
      if (action === 'replies') {
        if (!env.DATABASE_URL) return json(res, 503, { error: 'Database is not connected.' });
        const keyed = Boolean(env.CRON_SECRET) && safeEqual(String(req.headers.authorization || ''), `Bearer ${env.CRON_SECRET}`);
        const r = await answerCommentsIfDue({ store: getStore(), env, now, fetch: igFetch, force: keyed });
        if (keyed) return json(res, 200, { ok: true, on: dmEnabled(env), ran: Boolean(r), ...(r || {}) });
        return json(res, 200, { ok: true }, { 'Cache-Control': 'public, max-age=0, s-maxage=50' });
      }

      // Scheduler and render worker (GitHub Actions), authorised with CRON_SECRET.
      if (['tick', 'render-pending', 'render-jobs', 'render-done', 'render-failed'].includes(action)) {
        const auth = String(req.headers.authorization || '');
        if (!env.CRON_SECRET || !safeEqual(auth, `Bearer ${env.CRON_SECRET}`)) return json(res, 401, { error: 'Unauthorized.' });
        if (!env.DATABASE_URL) return json(res, 503, { error: 'Database is not connected.' });
        const store = getStore();
        if (action === 'tick') {
          // The GitHub run says it is the worker, so the round doesn't start yet another run.
          const worker = String(req.headers['x-marketing-worker'] || '') === '1';
          // A step may take a couple of minutes (the story writer and editor), and the function may run
          // 300 s: new steps start only in the first 90 s.
          const result = await getPipeline(store, getBudget(store)).tick({ budgetMs: 90_000, worker });
          return json(res, 200, { ok: true, ...result });
        }
        const queue = getRenderQueue(store);
        if (action === 'render-pending') return json(res, 200, { count: env.VIDEOS_READ_WRITE_TOKEN ? await queue.pending() : 0 });
        if (action === 'render-jobs') return json(res, 200, { jobs: env.VIDEOS_READ_WRITE_TOKEN ? await queue.jobs() : [] });
        if (method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
        const body = await readBody(req);
        if (action === 'render-done') {
          const v = await queue.done(String(body.id || ''), { url: body.url, seconds: body.seconds, frames: body.frames });
          return json(res, 200, { ok: true, stage: v.stage });
        }
        await queue.failed(String(body.id || ''), String(body.error || 'unknown error'));
        return json(res, 200, { ok: true });
      }

      if (!secret) return json(res, 503, { error: 'The dashboard is not set up yet (DASHBOARD_SECRET is missing).' });

      if (action === 'login') {
        if (method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
        if (!sameOrigin(req)) return json(res, 403, { error: 'Invalid request origin.' });
        const body = await readBody(req);
        const email = String(body.email || '').trim().toLowerCase().slice(0, 254);
        // Same answer whether or not the address is allowed, so the list can't be probed.
        if (allowedEmails().includes(email)) {
          const token = createLoginToken(email, secret, now().getTime());
          const link = `https://${req.headers.host}/api/marketing/verify/?t=${encodeURIComponent(token)}`;
          try {
            const r = await sendEmail({ email, link, apiKey: env.RESEND_API_KEY, from: env.DASHBOARD_EMAIL_FROM });
            if (r.skipped) console.warn('Dashboard login email skipped:', r.skipped);
          } catch (error) {
            console.error('Dashboard login email failed:', error?.message || error);
          }
        }
        return json(res, 200, { ok: true });
      }

      if (action === 'verify') {
        const payload = readToken(url.searchParams.get('t'), secret, 'login', now().getTime());
        if (!payload) {
          res.statusCode = 302;
          res.setHeader('Location', '/dashboard/?signin=expired');
          return res.end();
        }
        res.statusCode = 302;
        res.setHeader('Set-Cookie', sessionCookie(createSessionToken(payload.email, secret, now().getTime())));
        res.setHeader('Location', '/dashboard/');
        res.setHeader('Cache-Control', 'no-store');
        return res.end();
      }

      // From the AutomationWorks Clips menu: a one-minute pass for a team member who is already signed in there,
      // signed with the secret the two sites share. Only addresses in DASHBOARD_EMAILS get in.
      if (action === 'handoff') {
        const shared = env.DASHBOARD_HANDOFF_SECRET || '';
        const payload = shared.length >= 32 ? readToken(url.searchParams.get('t'), shared, 'handoff', now().getTime()) : null;
        res.statusCode = 302;
        res.setHeader('Cache-Control', 'no-store');
        if (!payload) {
          res.setHeader('Location', '/dashboard/?signin=expired');
          return res.end();
        }
        res.setHeader('Set-Cookie', sessionCookie(createSessionToken(payload.email, secret, now().getTime())));
        res.setHeader('Location', '/dashboard/');
        return res.end();
      }

      if (action === 'logout') {
        if (method !== 'POST' || !sameOrigin(req)) return json(res, 403, { error: 'Not allowed.' });
        return json(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie('', { clear: true }) });
      }

      // Everything below needs a signed-in owner.
      const session = readSession(req, secret);
      if (!session) return json(res, 401, { error: 'Please sign in.' });
      if (method !== 'GET' && !sameOrigin(req)) return json(res, 403, { error: 'Invalid request origin.' });
      if (!env.DATABASE_URL) return json(res, 503, { error: 'The database is not connected yet (DATABASE_URL is missing).', email: session.email });
      const store = getStore();
      const budget = getBudget(store);

      if (action === 'state') {
        if (method !== 'GET') return json(res, 405, { error: 'Method not allowed.' });
        return json(res, 200, { email: session.email, ...(await buildState({ store, budget, now, env })) });
      }

      if (action === 'decide') {
        if (method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
        const body = await readBody(req);
        if (!['approve', 'reject', 'rerender'].includes(body.decision)) return json(res, 400, { error: 'Choose approve, reject or rerender.' });
        if (body.style !== undefined && !STYLES.includes(body.style)) return json(res, 400, { error: 'Choose story, explainer or cartoon.' });
        const pipeline = getPipeline(store, budget);
        const video = await pipeline.decide(String(body.videoId || ''), body.decision, body.note, body.style);
        // A fresh render waits for the agents' run, so start it now rather than on the next schedule.
        if (body.decision === 'rerender') await pipeline.startWorker();
        return json(res, 200, { ok: true, video: { id: video.id, stage: video.stage, status: video.status } });
      }

      if (action === 'approve-ideas') {
        // "Approve all": several ideas in one go.
        if (method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
        const body = await readBody(req);
        if (!Array.isArray(body.videoIds) || !body.videoIds.length) return json(res, 400, { error: 'No ideas chosen.' });
        const approved = await getPipeline(store, budget).approveIdeas(body.videoIds.map(String));
        return json(res, 200, { ok: true, approved });
      }

      if (action === 'hold') {
        // Approved videos wait (or go ahead again) before anything is spent on making them.
        if (method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
        const body = await readBody(req);
        if (!Array.isArray(body.videoIds) || !body.videoIds.length) return json(res, 400, { error: 'No videos chosen.' });
        const r = await getPipeline(store, budget).holdVideos(body.videoIds.map(String), body.hold !== false);
        return json(res, 200, { ok: true, ...r });
      }

      if (action === 'back-to-ideas') {
        // Finished videos go back to the Strategist's desk as ideas, to be made again in the main style.
        if (method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
        const body = await readBody(req);
        if (!Array.isArray(body.videoIds) || !body.videoIds.length) return json(res, 400, { error: 'No videos chosen.' });
        const back = await getPipeline(store, budget).returnToIdeas(body.videoIds.map(String));
        return json(res, 200, { ok: true, back });
      }

      if (action === 'new-ideas') {
        // The Strategist plans a fresh set of ideas now (even if today's are done), through the story editor.
        if (method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
        try {
          // The Strategist drafts them here; the story editor's pass runs in the agents' run (a long
          // call of its own), which this starts.
          const pipeline = getPipeline(store, budget);
          const step = await pipeline.proposeIdeas();
          if (step === 'drafted') await pipeline.startWorker();
          return json(res, 200, { ok: true, step });
        } catch (error) {
          return json(res, 409, { error: error.message || 'Could not plan new ideas.' });
        }
      }

      if (action === 'rewrite-ideas') {
        // Waiting ideas planned as explainers are rewritten by the Strategist as story ideas on the same topics.
        if (method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
        const body = await readBody(req);
        if (!Array.isArray(body.videoIds) || !body.videoIds.length) return json(res, 400, { error: 'No ideas chosen.' });
        try {
          const rewritten = await getPipeline(store, budget).rewriteIdeasAsStories(body.videoIds.map(String));
          return json(res, 200, { ok: true, rewritten });
        } catch (error) {
          return json(res, 409, { error: error.message || 'Could not rewrite the ideas.' });
        }
      }

      if (action === 'style') {
        // Switch one video between the cartoon and the explainer before it is made.
        if (method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
        const body = await readBody(req);
        try {
          const video = await getPipeline(store, budget).setStyle(String(body.videoId || ''), body.style);
          return json(res, 200, { ok: true, video: { id: video.id, stage: video.stage, status: video.status } });
        } catch (error) {
          if (error.status) return json(res, error.status, { error: error.message });
          throw error;
        }
      }

      if (action === 'settings') {
        if (method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
        const body = await readBody(req);
        if (typeof body.paused === 'boolean') {
          await store.setSetting('paused', body.paused);
          await store.addEvent({ agent: 'you', text: body.paused ? 'Paused all agents' : 'Resumed all agents' });
        }
        if (body.monthlyCapUsd !== undefined) {
          const cap = Number(body.monthlyCapUsd);
          if (!Number.isFinite(cap) || cap < 1 || cap > 5000) return json(res, 400, { error: 'Enter a monthly cap between 1 and 5000 USD.' });
          await store.setSetting('monthly_cap_usd', Math.round(cap * 100) / 100);
          await store.addEvent({ agent: 'you', text: `Changed the monthly spending cap to ${cap.toFixed(2)} USD` });
        }
        if (body.dailyCapTodayUsd !== undefined) {
          // A limit for today only; tomorrow goes back to the monthly cap's daily share.
          const cap = Number(body.dailyCapTodayUsd);
          if (!Number.isFinite(cap) || cap < 1 || cap > 100) return json(res, 400, { error: 'Enter a limit for today between 1 and 100 USD.' });
          await store.setSetting('daily_cap_override', { day: localParts(now()).day, usd: Math.round(cap * 100) / 100 });
          await store.addEvent({ agent: 'you', text: `Set today's spending limit to ${cap.toFixed(2)} USD` });
        }
        if (body.plan !== undefined) {
          // How many of each day's ideas are cartoons, and how sharp the cartoon shots are.
          const plan = cleanPlan(body.plan);
          const n = Number(body.plan?.cartoonsPerDay);
          if (!Number.isInteger(n) || n < 0 || n > 20 || (body.plan?.quality && !QUALITIES.includes(body.plan.quality))) return json(res, 400, { error: 'Choose 0 to 20 cartoons a day and a quality of 480p or 720p.' });
          if (body.plan?.mainStyle !== undefined && !MAIN_STYLES.includes(body.plan.mainStyle)) return json(res, 400, { error: 'Choose story or illustrated explainers as the main style.' });
          const perDay = body.plan?.videosPerDay;
          if (perDay !== undefined && !(Number.isInteger(perDay) && perDay >= 1 && perDay <= MAX_VIDEOS_PER_DAY)) return json(res, 400, { error: `Choose 1 to ${MAX_VIDEOS_PER_DAY} videos a day.` });
          // Keep the saved main style when only the cartoon count changes.
          const saved = cleanPlan(await store.getSetting('video_plan', null));
          const next = { ...plan, mainStyle: body.plan?.mainStyle ?? saved.mainStyle, videosPerDay: perDay ?? saved.videosPerDay };
          await store.setSetting('video_plan', next);
          await store.addEvent({ agent: 'you', text: `Set the video mix: ${next.videosPerDay} a day, ${STYLE_NAMES[next.mainStyle].toLowerCase()}s, ${next.cartoonsPerDay} cartoon${next.cartoonsPerDay === 1 ? '' : 's'} a day (${next.quality})` });
        }
        if (body.look !== undefined) {
          // Links: the picture every cartoon copies the look from, and an optional house music track.
          for (const [key, label] of [['styleRef', 'cartoon look'], ['music', 'house music track']]) {
            if (body.look?.[key] === undefined) continue;
            const v = String(body.look[key] || '').trim();
            if (v && !isHttpsUrl(v)) return json(res, 400, { error: `The ${label} must be an https:// link.` });
            await store.setSetting(LOOK_SETTINGS[key].setting, v);
            await store.addEvent({ agent: 'you', text: v ? `Set the ${label}` : `Removed the ${label}` });
          }
        }
        if (body.charge) {
          // A cost paid outside the agents (for example a monthly plan), so the total stays complete.
          const { service, usd, note } = body.charge;
          const amount = Number(usd);
          if (!SERVICES[service] || !Number.isFinite(amount) || amount <= 0 || amount > 5000) return json(res, 400, { error: 'Choose a service and an amount.' });
          const { day, month } = localParts(now());
          await store.addCharge({ service, agent: 'you', micros: usdToMicros(amount), day, month, detail: String(note || 'Added by hand').slice(0, 200) });
          await store.addEvent({ agent: 'you', text: `Recorded a ${SERVICES[service].name} charge of ${amount.toFixed(2)} USD` });
        }
        return json(res, 200, { ok: true });
      }

      if (action === 'lessons') {
        // The playbook: approve or dismiss proposed lessons, edit, retire, restore or add your own.
        if (method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
        const body = await readBody(req);
        const op = String(body.op || '');
        const text = body.text === undefined ? undefined : cleanLesson(body.text);
        if (text !== undefined && text.length < 10) return json(res, 400, { error: 'Write the lesson in at least a few words.' });
        await ensureSeeded(store);
        const active = async () => (await store.listLessons({ statuses: ['active'] })).length;
        if (op === 'add') {
          if (!text) return json(res, 400, { error: 'Write the lesson first.' });
          if ((await active()) >= LEARNING.maxActiveLessons) return json(res, 400, { error: `The playbook holds ${LEARNING.maxActiveLessons} lessons. Retire one first.` });
          await store.addLesson({ text, status: 'active', source: 'you' });
          await store.addEvent({ agent: 'you', text: 'Added a lesson to the playbook' });
          return json(res, 200, { ok: true });
        }
        const lesson = await store.getLesson(String(body.id || ''));
        if (!lesson) return json(res, 404, { error: 'That lesson no longer exists.' });
        const allowed = { approve: ['proposed', 'skipped'], dismiss: ['proposed'], edit: ['active', 'proposed'], retire: ['active'], restore: ['retired', 'dismissed'] };
        if (!allowed[op]) return json(res, 400, { error: 'Unknown lesson action.' });
        if (!allowed[op].includes(lesson.status)) return json(res, 409, { error: 'That lesson has changed. Refresh and try again.' });
        if ((op === 'approve' || op === 'restore') && (await active()) >= LEARNING.maxActiveLessons) return json(res, 400, { error: `The playbook holds ${LEARNING.maxActiveLessons} lessons. Retire one first.` });
        if (op === 'approve' && !(text || lesson.text)) return json(res, 400, { error: 'Write the lesson first.' });
        if (op === 'edit' && !text) return json(res, 400, { error: 'Write the lesson first.' });
        const next = { approve: 'active', dismiss: 'dismissed', edit: lesson.status, retire: 'retired', restore: 'active' }[op];
        await store.updateLesson(lesson.id, { status: next, ...(text ? { text } : {}) });
        const said = { approve: 'Approved a lesson for the playbook', dismiss: 'Dismissed a proposed lesson', edit: 'Edited a lesson', retire: 'Retired a lesson from the playbook', restore: 'Put a lesson back in the playbook' }[op];
        await store.addEvent({ agent: 'you', text: said, videoId: lesson.videoId });
        return json(res, 200, { ok: true });
      }

      if (action === 'check-keys') {
        // Shows the SHAPE of saved keys (never their secret part) so a wrong paste can be spotted.
        const shape = (k) => (k ? { saved: true, length: k.length, keyId: k.includes(':') ? k.split(':')[0].slice(0, 12) : null, hasSecretPart: k.includes(':') } : { saved: false });
        return json(res, 200, { fal: { ...shape(env.FAL_KEY), usedLength: env.FAL_KEY ? cleanKey(env.FAL_KEY).length : 0 }, claude: { saved: Boolean(env.ANTHROPIC_API_KEY) }, videoStore: { saved: Boolean(env.VIDEOS_READ_WRITE_TOKEN) }, renderTrigger: { saved: Boolean(env.GITHUB_DISPATCH_TOKEN) } });
      }

      if (action === 'lab' || action === 'lab-collect') {
        if (method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
        if (!env.FAL_KEY) return json(res, 503, { error: 'fal is not connected.' });
        const body = await readBody(req);
        const lab = createLab({ budget, env });
        try {
          const result = action === 'lab' ? await lab.run(String(body.model || ''), body.input) : await lab.collect(body.job || {});
          return json(res, 200, result);
        } catch (error) {
          if (error instanceof CapReachedError) return json(res, 402, { error: error.message });
          return json(res, error.status || 502, { error: error.message || 'The test failed.' });
        }
      }

      if (action === 'work') {
        // Lets the dashboard move things along right after you approve something.
        if (method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
        const result = await getPipeline(store, budget).tick({ budgetMs: 90_000 });
        return json(res, 200, { ok: true, ...result });
      }

      return json(res, 404, { error: 'Unknown action.' });
    } catch (error) {
      console.error('Marketing dashboard error:', error?.message || error);
      return json(res, 500, { error: /^(This video|That video|Unexpected video)/.test(error?.message || '') ? error.message : 'Something went wrong. Please try again.' });
    }
  };
}
