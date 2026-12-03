// Postgres (Neon) storage for the marketing dashboard. Same interface as store-memory.js.
import { neon } from '@neondatabase/serverless';
import { SCHEMA_STATEMENTS } from './schema.js';

const ACTIVE = ['idea_review', 'script', 'produce', 'qc', 'compliance', 'final_review', 'scheduled'];

const toVideo = (r) => r && ({
  id: r.id, code: r.code, stage: r.stage, status: r.status, title: r.title, service: r.service, industry: r.industry,
  data: r.data || {}, rewrites: r.rewrites, createdDay: r.created_day,
  createdAt: new Date(r.created_at).toISOString(), updatedAt: new Date(r.updated_at).toISOString(),
});

const toLesson = (r) => ({
  id: String(r.id), text: r.text, status: r.status, source: r.source, videoId: r.video_id, note: r.note, stage: r.stage, reason: r.reason,
  createdAt: new Date(r.created_at).toISOString(), updatedAt: new Date(r.updated_at).toISOString(),
});

/** Neon's HTTP driver as { run, tx }: run(text, params) -> rows; tx([[text, params], ...]) -> rows per statement. */
function neonDriver(url) {
  const sql = neon(url);
  return {
    run: (text, params = []) => sql.query(text, params),
    tx: (statements) => sql.transaction(statements.map(([text, params = []]) => sql.query(text, params))),
  };
}

/**
 * @param {string} [url] Neon connection string
 * @param {{ driver?: { run: Function, tx: Function } }} [options] another driver (tests use an in-process Postgres)
 */
export function createPgStore(url = process.env.DATABASE_URL, { driver } = {}) {
  if (!driver && !url) throw new Error('DATABASE_URL is not set');
  const db = driver || neonDriver(url);
  // Create the tables the first time this database is used (once per server start). Every statement
  // is "if not exists", so a database made by an older version gets just the newer tables.
  let ready;
  const init = () => (ready ||= (async () => {
    const [row] = await db.run("select to_regclass('public.mk_qc_shots') as t");
    if (!row?.t) for (const statement of SCHEMA_STATEMENTS) await db.run(statement);
  })().catch((error) => { ready = undefined; throw error; }));
  const q = async (text, params = []) => { await init(); return db.run(text, params); };

  return {
    async createVideo(v) {
      await q(
        `insert into mk_videos (id, code, stage, status, title, service, industry, data, rewrites, created_day)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [v.id, v.code, v.stage, v.status, v.title, v.service, v.industry, JSON.stringify(v.data || {}), v.rewrites || 0, v.createdDay],
      );
      return this.getVideo(v.id);
    },
    async getVideo(id) {
      const rows = await q('select * from mk_videos where id = $1', [id]);
      return toVideo(rows[0]) || null;
    },
    async updateVideo(id, patch) {
      const cur = await this.getVideo(id);
      if (!cur) return null;
      const next = { ...cur, ...patch, data: patch.data ? { ...cur.data, ...patch.data } : cur.data };
      await q(
        `update mk_videos set stage=$2, status=$3, title=$4, data=$5, rewrites=$6, updated_at=now() where id=$1`,
        [id, next.stage, next.status, next.title, JSON.stringify(next.data), next.rewrites],
      );
      return this.getVideo(id);
    },
    async listVideos({ sinceDay } = {}) {
      const rows = await q(
        `select * from mk_videos where stage = any($1) or created_day >= $2 order by created_at asc limit 400`,
        [ACTIVE, sinceDay || '9999-12-31'],
      );
      return rows.map(toVideo);
    },
    async countIdeasForDay(day) {
      const rows = await q('select count(*)::int as n from mk_videos where created_day = $1', [day]);
      return rows[0].n;
    },
    async recentTitles(limit = 40, { approvedOnly = false } = {}) {
      const skip = approvedOnly ? ['rejected', 'idea_review'] : ['rejected'];
      const rows = await q('select title from mk_videos where stage <> all($2) order by created_at desc limit $1', [limit, skip]);
      return rows.map((r) => r.title);
    },

    async addEvent(e) {
      await q('insert into mk_events (video_id, agent, text) values ($1,$2,$3)', [e.videoId || null, e.agent, String(e.text).slice(0, 500)]);
    },
    async recentEvents(limit = 40) {
      const rows = await q('select video_id, agent, text, at from mk_events order by at desc, id desc limit $1', [limit]);
      return rows.map((r) => ({ videoId: r.video_id, agent: r.agent, text: r.text, at: new Date(r.at).toISOString() }));
    },
    async videoEvents(videoIds) {
      if (!videoIds.length) return [];
      const rows = await q('select video_id, agent, text, at from mk_events where video_id = any($1) order by at asc, id asc', [videoIds]);
      return rows.map((r) => ({ videoId: r.video_id, agent: r.agent, text: r.text, at: new Date(r.at).toISOString() }));
    },

    /** Atomically reserve `micros` if it fits under both caps. Returns the ledger id or null. */
    async reserve({ service, agent, videoId, micros, day, month, dailyCap, monthlyCap, detail = '' }) {
      await init();
      const results = await db.tx([
        ['select pg_advisory_xact_lock(812104)'],
        [
          `insert into mk_ledger (service, agent, video_id, day, month, micros, status, detail)
           select $1::text, $2::text, $3::text, $4::text, $5::text, $6::bigint, 'reserved', $7::text
           where (select coalesce(sum(micros), 0) from mk_ledger where day = $4::text) + $6::bigint <= $8::bigint
             and (select coalesce(sum(micros), 0) from mk_ledger where month = $5::text) + $6::bigint <= $9::bigint
           returning id`,
          [service, agent, videoId || null, day, month, micros, detail, dailyCap, monthlyCap],
        ],
      ]);
      const row = results[1][0];
      return row ? String(row.id) : null;
    },
    async settle(id, micros, detail) {
      await q(`update mk_ledger set micros=$2, status='settled', detail=coalesce($3, detail) where id=$1`, [id, Math.max(0, Math.round(micros)), detail ?? null]);
    },
    async addCharge({ service, agent, micros, day, month, detail }) {
      await q(`insert into mk_ledger (service, agent, day, month, micros, status, detail) values ($1,$2,$3,$4,$5,'settled',$6)`, [service, agent, day, month, micros, detail || '']);
    },
    async spendTotals(day, month) {
      const rows = await q(
        `select service,
                coalesce(sum(micros) filter (where day = $1),0)::bigint as day,
                coalesce(sum(micros),0)::bigint as month
           from mk_ledger where month = $2 group by service`,
        [day, month],
      );
      const byService = {};
      let d = 0, m = 0;
      for (const r of rows) { byService[r.service] = { day: Number(r.day), month: Number(r.month) }; d += Number(r.day); m += Number(r.month); }
      return { day: d, month: m, byService };
    },
    async videoSpend(videoIds) {
      if (!videoIds.length) return {};
      const rows = await q('select video_id, sum(micros)::bigint as micros from mk_ledger where video_id = any($1) group by video_id', [videoIds]);
      return Object.fromEntries(rows.map((r) => [r.video_id, Number(r.micros)]));
    },
    async averageVideoCost(sinceIso) {
      const rows = await q(
        `select avg(t.micros)::bigint as avg from (
           select l.video_id, sum(l.micros) as micros from mk_ledger l join mk_videos v on v.id = l.video_id
           where v.stage = 'posted' and v.updated_at >= $1 group by l.video_id) t`,
        [sinceIso],
      );
      return rows[0]?.avg == null ? null : Number(rows[0].avg);
    },

    async setAgent(key, a) {
      await q(
        `insert into mk_agents (key, status, task, progress, video_id, updated_at) values ($1,$2,$3,$4,$5,now())
         on conflict (key) do update set status=$2, task=$3, progress=$4, video_id=$5, updated_at=now()`,
        [key, a.status, a.task || '', Math.round(a.progress || 0), a.videoId || null],
      );
    },
    async listAgents() {
      const rows = await q('select * from mk_agents');
      return rows.map((r) => ({ key: r.key, status: r.status, task: r.task, progress: r.progress, videoId: r.video_id, updatedAt: new Date(r.updated_at).toISOString() }));
    },

    async getSetting(key, fallback) {
      const rows = await q('select value from mk_settings where key = $1', [key]);
      return rows.length ? rows[0].value : fallback;
    },
    async setSetting(key, value) {
      await q('insert into mk_settings (key, value) values ($1,$2) on conflict (key) do update set value=$2', [key, JSON.stringify(value)]);
    },

    async claimDmReply(commentId, videoId) {
      const rows = await q('insert into mk_dm_replies (comment_id, video_id) values ($1,$2) on conflict do nothing returning comment_id', [commentId, videoId || null]);
      return rows.length > 0;
    },
    async releaseDmReply(commentId) { await q('delete from mk_dm_replies where comment_id = $1', [commentId]); },

    async addLead(code, reference) {
      await q('insert into mk_leads (video_code, reference) values ($1,$2)', [code, reference]);
    },
    async leadCounts() {
      const rows = await q('select video_code, count(*)::int as n from mk_leads group by video_code');
      return Object.fromEntries(rows.map((r) => [r.video_code, r.n]));
    },

    async addLesson(l) {
      const rows = await q(
        `insert into mk_lessons (text, status, source, video_id, note, stage, reason) values ($1,$2,$3,$4,$5,$6,$7) returning *`,
        [l.text || '', l.status, l.source, l.videoId || null, l.note || '', l.stage || '', l.reason || ''],
      );
      return toLesson(rows[0]);
    },
    async getLesson(id) {
      if (!/^\d+$/.test(String(id))) return null;
      const rows = await q('select * from mk_lessons where id = $1', [String(id)]);
      return rows[0] ? toLesson(rows[0]) : null;
    },
    async updateLesson(id, patch) {
      if (!/^\d+$/.test(String(id))) return null;
      const rows = await q(
        `update mk_lessons set text = coalesce($2, text), status = coalesce($3, status), reason = coalesce($4, reason), updated_at = now()
         where id = $1 returning *`,
        [String(id), patch.text ?? null, patch.status ?? null, patch.reason ?? null],
      );
      return rows[0] ? toLesson(rows[0]) : null;
    },
    async listLessons({ statuses, limit = 200 } = {}) {
      const rows = statuses
        ? await q('select * from mk_lessons where status = any($1) order by id asc limit $2', [statuses, limit])
        : await q('select * from mk_lessons order by id asc limit $1', [limit]);
      return rows.map(toLesson);
    },

    async addQcShots(list) {
      for (const r of list) {
        await q(
          'insert into mk_qc_shots (video_id, scene, attempt, pass, categories, detail, day) values ($1,$2,$3,$4,$5,$6,$7)',
          [r.videoId, r.scene, r.attempt, Boolean(r.pass), JSON.stringify(r.categories || []), String(r.detail || '').slice(0, 500), r.day],
        );
      }
    },
    async qcStats(fromDay, toDay = '9999-12-31') {
      const [t] = await q('select count(*)::int as shots, count(*) filter (where not pass)::int as failed from mk_qc_shots where day >= $1 and day < $2', [fromDay, toDay]);
      const cats = await q(
        `select c as category, count(*)::int as n from mk_qc_shots, jsonb_array_elements_text(categories) as c
          where not pass and day >= $1 and day < $2 group by c`,
        [fromDay, toDay],
      );
      return { shots: t.shots, failed: t.failed, byCategory: Object.fromEntries(cats.map((r) => [r.category, r.n])) };
    },
    async recentQcFailures(limit = 10) {
      const rows = await q('select * from mk_qc_shots where not pass order by at desc, id desc limit $1', [limit]);
      return rows.map((r) => ({ videoId: r.video_id, scene: r.scene, attempt: r.attempt, pass: r.pass, categories: r.categories || [], detail: r.detail, day: r.day, at: new Date(r.at).toISOString() }));
    },

    /** Returns true if this caller now holds the named lock for `ms` milliseconds. */
    async tryLock(name, ms) {
      const rows = await q(
        `insert into mk_locks (name, until) values ($1, now() + ($2 || ' milliseconds')::interval)
         on conflict (name) do update set until = excluded.until where mk_locks.until < now()
         returning name`,
        [name, String(ms)],
      );
      return rows.length > 0;
    },
    async unlock(name) {
      await q('delete from mk_locks where name = $1', [name]);
    },
  };
}
