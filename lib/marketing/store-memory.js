// In-memory storage with the same interface as store-pg.js. Used by tests and local previews.
const ACTIVE = new Set(['idea_review', 'script', 'produce', 'qc', 'compliance', 'final_review', 'scheduled']);
const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));

export function createMemoryStore() {
  const videos = new Map();
  const events = [];
  const ledger = [];
  const agents = new Map();
  const settings = new Map();
  const leads = [];
  const locks = new Map();
  const lessons = [];
  const qcShots = [];
  const dmReplies = new Set();
  let seq = 0;
  const stamp = () => new Date(Date.now() + seq++).toISOString();

  return {
    _ledger: ledger,
    async createVideo(v) {
      const now = stamp();
      videos.set(v.id, clone({ rewrites: 0, data: {}, ...v, createdAt: now, updatedAt: now }));
      return this.getVideo(v.id);
    },
    async getVideo(id) { return clone(videos.get(id)) || null; },
    async updateVideo(id, patch) {
      const cur = videos.get(id);
      if (!cur) return null;
      videos.set(id, clone({ ...cur, ...patch, data: patch.data ? { ...cur.data, ...patch.data } : cur.data, updatedAt: stamp() }));
      return this.getVideo(id);
    },
    async listVideos({ sinceDay } = {}) {
      return [...videos.values()].filter((v) => ACTIVE.has(v.stage) || v.createdDay >= (sinceDay || '9999-12-31')).map(clone);
    },
    async countIdeasForDay(day) { return [...videos.values()].filter((v) => v.createdDay === day).length; },
    async recentTitles(limit = 40, { approvedOnly = false } = {}) {
      const skip = approvedOnly ? ['rejected', 'idea_review'] : ['rejected'];
      return [...videos.values()].filter((v) => !skip.includes(v.stage)).slice(-limit).map((v) => v.title);
    },

    async addEvent(e) { events.push({ videoId: e.videoId || null, agent: e.agent, text: String(e.text), at: stamp() }); },
    async recentEvents(limit = 40) { return events.slice(-limit).reverse().map(clone); },
    async videoEvents(ids) { return events.filter((e) => ids.includes(e.videoId)).map(clone); },

    async reserve({ service, agent, videoId, micros, day, month, dailyCap, monthlyCap, detail = '' }) {
      const d = ledger.filter((l) => l.day === day).reduce((s, l) => s + l.micros, 0);
      const m = ledger.filter((l) => l.month === month).reduce((s, l) => s + l.micros, 0);
      if (d + micros > dailyCap || m + micros > monthlyCap) return null;
      const id = String(ledger.length + 1);
      ledger.push({ id, service, agent, videoId: videoId || null, day, month, micros, status: 'reserved', detail });
      return id;
    },
    async settle(id, micros, detail) {
      const row = ledger.find((l) => l.id === id);
      if (row) Object.assign(row, { micros: Math.max(0, Math.round(micros)), status: 'settled', detail: detail ?? row.detail });
    },
    async addCharge({ service, agent, micros, day, month, detail }) {
      ledger.push({ id: String(ledger.length + 1), service, agent, videoId: null, day, month, micros, status: 'settled', detail: detail || '' });
    },
    async spendTotals(day, month) {
      const byService = {};
      let d = 0, m = 0;
      for (const l of ledger.filter((x) => x.month === month)) {
        const s = (byService[l.service] ||= { day: 0, month: 0 });
        s.month += l.micros; m += l.micros;
        if (l.day === day) { s.day += l.micros; d += l.micros; }
      }
      return { day: d, month: m, byService };
    },
    async videoSpend(ids) {
      const out = {};
      for (const l of ledger) if (l.videoId && ids.includes(l.videoId)) out[l.videoId] = (out[l.videoId] || 0) + l.micros;
      return out;
    },
    async averageVideoCost() {
      const posted = [...videos.values()].filter((v) => v.stage === 'posted').map((v) => v.id);
      if (!posted.length) return null;
      const spend = await this.videoSpend(posted);
      return Math.round(posted.reduce((s, id) => s + (spend[id] || 0), 0) / posted.length);
    },

    async setAgent(key, a) { agents.set(key, { key, status: a.status, task: a.task || '', progress: Math.round(a.progress || 0), videoId: a.videoId || null, updatedAt: stamp() }); },
    async listAgents() { return [...agents.values()].map(clone); },

    async getSetting(key, fallback) { return settings.has(key) ? clone(settings.get(key)) : fallback; },
    async setSetting(key, value) { settings.set(key, clone(value)); },

    async addLead(code, reference) { leads.push({ code, reference }); },
    async leadCounts() {
      const out = {};
      for (const l of leads) out[l.code] = (out[l.code] || 0) + 1;
      return out;
    },

    async addLesson(l) {
      const at = stamp();
      const row = { id: String(lessons.length + 1), text: l.text || '', status: l.status, source: l.source, videoId: l.videoId || null, note: l.note || '', stage: l.stage || '', reason: l.reason || '', createdAt: at, updatedAt: at };
      lessons.push(row);
      return clone(row);
    },
    async getLesson(id) { return clone(lessons.find((l) => l.id === String(id))) || null; },
    async updateLesson(id, patch) {
      const row = lessons.find((l) => l.id === String(id));
      if (!row) return null;
      for (const k of ['text', 'status', 'reason']) if (patch[k] !== undefined) row[k] = patch[k];
      row.updatedAt = stamp();
      return clone(row);
    },
    async listLessons({ statuses, limit = 200 } = {}) {
      return lessons.filter((l) => !statuses || statuses.includes(l.status)).slice(0, limit).map(clone);
    },

    async addQcShots(rows) {
      for (const r of rows) qcShots.push({ videoId: r.videoId, scene: r.scene, attempt: r.attempt, pass: Boolean(r.pass), categories: r.categories || [], detail: r.detail || '', day: r.day, at: stamp() });
    },
    async qcStats(fromDay, toDay = '9999-12-31') {
      const rows = qcShots.filter((r) => r.day >= fromDay && r.day < toDay);
      const byCategory = {};
      for (const r of rows) if (!r.pass) for (const c of r.categories) byCategory[c] = (byCategory[c] || 0) + 1;
      return { shots: rows.length, failed: rows.filter((r) => !r.pass).length, byCategory };
    },
    async recentQcFailures(limit = 10) {
      return qcShots.filter((r) => !r.pass).slice(-limit).reverse().map(clone);
    },

    async claimDmReply(commentId) { if (dmReplies.has(commentId)) return false; dmReplies.add(commentId); return true; },
    async releaseDmReply(commentId) { dmReplies.delete(commentId); },
    async tryLock(name, ms) {
      const until = locks.get(name);
      if (until && until > Date.now()) return false;
      locks.set(name, Date.now() + ms);
      return true;
    },
    async unlock(name) { locks.delete(name); },
  };
}
