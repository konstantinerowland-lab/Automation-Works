// Everything the dashboard shows, in one read.
import { AGENTS, SERVICES, DAILY_TARGET, USD } from './config.js';
import { STAGE_NAMES } from './pipeline.js';
import { connections, QC_CATEGORIES, QC_CATEGORY_NAMES } from './agents.js';
import { ensureSeeded } from './lessons.js';
import { localParts, daysInMonth } from './time.js';
import { STYLES, STYLE_NAMES, LOOK_SETTINGS, cleanPlan, estimate, isHttpsUrl } from './styles.js';
import { PICTURE_KINDS, BUILT_IN_PICTURES, isPictureRef, spoken } from './story.js';

const dayMinus = (day, n) => new Date(Date.parse(`${day}T12:00:00Z`) - n * 86400000).toISOString().slice(0, 10);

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
  await ensureSeeded(store);
  const { day } = localParts(now());
  const [lessons, thisWeek, lastWeek, last30, recentFailures, learnings, learnedAt] = await Promise.all([
    store.listLessons(),
    store.qcStats(dayMinus(day, 6)),
    store.qcStats(dayMinus(day, 13), dayMinus(day, 6)),
    store.qcStats(dayMinus(day, 29)),
    store.recentQcFailures(8),
    store.getSetting('analyst_learnings', ''),
    store.getSetting('analyst_learnings_at', null),
  ]);
  const [rawPlan, styleRef, musicUrl, cast, pictureRaw] = await Promise.all([
    store.getSetting('video_plan', null),
    store.getSetting(LOOK_SETTINGS.styleRef.setting, ''),
    store.getSetting(LOOK_SETTINGS.music.setting, ''),
    store.getSetting('cast', {}),
    store.getSetting('story_pictures', {}),
  ]);
  const picturePack = pictureRaw || {};
  /** Story pictures an industry still has to draw (each is drawn once, then reused). */
  const missingPictures = (industry, kinds = Object.values(PICTURE_KINDS)) => kinds
    .filter((k) => !isPictureRef(picturePack[industry]?.[`${k}Url`]) && !isPictureRef(BUILT_IN_PICTURES[industry]?.[k])).length;
  const plan = cleanPlan(rawPlan);
  const houseTrack = isHttpsUrl(musicUrl) || isHttpsUrl(env[LOOK_SETTINGS.music.env]);
  const castSet = cast || {};
  const styleOf = (v) => (['cartoon', 'story'].includes(v.data.style) ? v.data.style : 'explainer');
  const est = (v) => {
    const style = styleOf(v);
    const shots = (v.data.scenes || []).length || undefined;
    if (style === 'story') {
      const scenes = v.data.scenes || [];
      const kinds = scenes.length ? [...new Set(scenes.map((s) => PICTURE_KINDS[s.kind]).filter(Boolean))] : undefined;
      const chars = scenes.length ? scenes.reduce((n, s) => n + spoken(s.voiceover).length, 0) : undefined;
      return estimate('story', { chars, newPictures: missingPictures(v.industry, kinds) }).total;
    }
    return estimate(style, { quality: v.data.cartoon?.quality || plan.quality, music: !houseTrack, shots, newCast: style === 'explainer' && !isHttpsUrl(castSet[v.industry]) }).total;
  };
  const perStyle = {
    story: estimate('story').total,
    explainer: estimate('explainer').total,
    cartoon480: estimate('cartoon', { quality: '480p', music: !houseTrack }).total,
    cartoon720: estimate('cartoon', { quality: '720p', music: !houseTrack }).total,
  };
  const cartoonEach = plan.quality === '720p' ? perStyle.cartoon720 : perStyle.cartoon480;
  const target = plan.videosPerDay;
  const cartoonsToday = Math.min(plan.cartoonsPerDay, target);
  const mainEach = perStyle[plan.mainStyle] ?? perStyle.story;
  const perDay = cartoonsToday * cartoonEach + (target - cartoonsToday) * mainEach;
  const byAgent = Object.fromEntries(agentRows.map((a) => [a.key, a]));
  const titles = Object.fromEntries(videos.map((v) => [v.id, v.title]));

  return {
    now: now().toISOString(),
    paused: Boolean(paused),
    dailyTarget: target,
    connections: connections(env),
    videoPlan: {
      mainStyle: plan.mainStyle, videosPerDay: plan.videosPerDay, cartoonsPerDay: plan.cartoonsPerDay, quality: plan.quality, perStyle,
      perDay, perMonth: perDay * daysInMonth(now()),
      // How many cartoons fit in one day's share of the cap alongside the explainers.
      cartoonsThatFit: Math.max(0, Math.floor((spend.dailyCap - target * mainEach) / Math.max(1, cartoonEach - mainEach))),
      look: { styleRef: isHttpsUrl(styleRef) ? styleRef : '', music: isHttpsUrl(musicUrl) ? musicUrl : '', styleRefFromEnv: isHttpsUrl(env[LOOK_SETTINGS.styleRef.env]), musicFromEnv: isHttpsUrl(env[LOOK_SETTINGS.music.env]) },
      styles: STYLES.map((key) => ({ key, name: STYLE_NAMES[key] })),
      cast: Object.entries(castSet).filter(([, url]) => isHttpsUrl(url)).map(([industry, url]) => ({ industry, url })),
      // The story pictures drawn so far (drawn once per industry, reused by every story).
      pictures: Object.entries(picturePack).flatMap(([industry, e]) => Object.values(PICTURE_KINDS)
        .filter((k) => isHttpsUrl(e?.[`${k}Url`])).map((k) => ({ industry, kind: k, url: e[`${k}Url`] }))),
    },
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
      style: styleOf(v), estimate: est(v), arc: v.data.arc || '', hookStyle: v.data.hookStyle || '', business: v.data.business || '', gag: v.data.gag || '', budgetNeed: v.data.budgetNeed || null,
      hook: v.data.hook, shows: v.data.shows, format: v.data.format,
      thesis: v.data.thesis || '', beats: v.data.beats || '', twist: v.data.twist || '', payoff: v.data.payoff || '', editorScore: v.data.editorScore ?? null, scenes: v.data.scenes || null, captions: v.data.captions || null,
      hashtags: v.data.hashtags || null, durationSeconds: v.data.durationSeconds || null, links: v.data.links || null,
      slot: v.data.slot || null, platforms: v.data.platforms || null, compliance: v.data.compliance || null, notes: v.data.notes || [],
      previewUrl: v.data.previewUrl || null, qc: v.data.qc || null,
      cost: perVideo[v.id] || 0, leads: leads[v.code] || 0,
      history: history.filter((e) => e.videoId === v.id).map((e) => ({ agent: e.agent, text: e.text, at: e.at })),
    })),
    events: events.map((e) => ({ ...e, title: e.videoId ? titles[e.videoId] || null : null })),
    learning: {
      lessons: lessons.filter((l) => l.status !== 'drafting').map((l) => ({ id: l.id, text: l.text, status: l.status, source: l.source, note: l.note, reason: l.reason, videoId: l.videoId, updatedAt: l.updatedAt })),
      drafting: lessons.filter((l) => l.status === 'drafting').length,
      analyst: { learnings, updatedAt: learnedAt },
      qc: {
        categories: QC_CATEGORIES.map((key) => ({ key, name: QC_CATEGORY_NAMES[key], thisWeek: thisWeek.byCategory[key] || 0, lastWeek: lastWeek.byCategory[key] || 0, last30: last30.byCategory[key] || 0 })),
        thisWeek: { shots: thisWeek.shots, failed: thisWeek.failed },
        lastWeek: { shots: lastWeek.shots, failed: lastWeek.failed },
        last30: { shots: last30.shots, failed: last30.failed },
        recent: recentFailures.map((f) => ({ ...f, title: titles[f.videoId] || null })),
      },
    },
  };
}
