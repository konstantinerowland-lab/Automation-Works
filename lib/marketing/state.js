// Everything the dashboard shows, in one read.
import { AGENTS, SERVICES, DAILY_TARGET, USD } from './config.js';
import { STAGE_NAMES } from './pipeline.js';
import { connections } from './agents.js';

export async function buildState({ store, budget, now = () => new Date(), env = process.env }) {
  const spend = await budget.status();
  const sinceDay = new Date(now().getTime() - 3 * 86400000).toISOString().slice(0, 10);
  const videos = await store.listVideos({ sinceDay });
  const ids = videos.map((v) => v.id);
  const [events, history, perVideo, agentRows, paused, leads, avg] = await Promise.all([
    store.recentEvents(40),
    store.videoEvents(ids),
    store.videoSpend(ids),
    store.listAgents(),
    store.getSetting('paused', false),
    store.leadCounts(),
    store.averageVideoCost(new Date(now().getTime() - 7 * 86400000).toISOString()),
  ]);
  const byAgent = Object.fromEntries(agentRows.map((a) => [a.key, a]));
  const titles = Object.fromEntries(videos.map((v) => [v.id, v.title]));

  return {
    now: now().toISOString(),
    paused: Boolean(paused),
    dailyTarget: DAILY_TARGET,
    connections: connections(env),
    spend: {
      today: spend.today, month: spend.monthTotal, dailyCap: spend.dailyCap, monthlyCap: spend.monthlyCap,
      monthlyCapUsd: spend.monthlyCap / USD, warning: spend.warning, dailyStopped: spend.dailyStopped, monthlyStopped: spend.monthlyStopped,
      averagePerVideo: avg,
      services: Object.entries(SERVICES).map(([key, s]) => ({ key, ...s, today: spend.byService[key]?.day || 0, month: spend.byService[key]?.month || 0 })),
    },
    agents: AGENTS.map((a) => ({ ...a, status: byAgent[a.key]?.status || 'idle', task: byAgent[a.key]?.task || 'Not started yet', progress: byAgent[a.key]?.progress || 0, videoId: byAgent[a.key]?.videoId || null, updatedAt: byAgent[a.key]?.updatedAt || null })),
    videos: videos.map((v) => ({
      id: v.id, code: v.code, stage: v.stage, stageName: STAGE_NAMES[v.stage] || v.stage, status: v.status,
      title: v.title, service: v.service, industry: v.industry, rewrites: v.rewrites, createdDay: v.createdDay, updatedAt: v.updatedAt,
      hook: v.data.hook, shows: v.data.shows, format: v.data.format, scenes: v.data.scenes || null, captions: v.data.captions || null,
      hashtags: v.data.hashtags || null, durationSeconds: v.data.durationSeconds || null, links: v.data.links || null,
      slot: v.data.slot || null, platforms: v.data.platforms || null, compliance: v.data.compliance || null, notes: v.data.notes || [],
      previewUrl: v.data.previewUrl || null,
      cost: perVideo[v.id] || 0, leads: leads[v.code] || 0,
      history: history.filter((e) => e.videoId === v.id).map((e) => ({ agent: e.agent, text: e.text, at: e.at })),
    })),
    events: events.map((e) => ({ ...e, title: e.videoId ? titles[e.videoId] || null : null })),
  };
}
