// Moves videos through the line:
//   idea_review (you) -> script -> compliance -> produce -> qc -> final_review (you) -> scheduled -> posted
// A shot that fails the quality check (qc) is rewritten and re-made once (back through compliance and
// production) before it reaches you. Every agent reads the playbook of lessons (lessons.js).
// `tick()` runs on a schedule (and right after you approve something). It does as many steps as fit
// in its time budget, one video step at a time, and stops the moment the spending cap is reached.
import { randomUUID } from 'node:crypto';
import { DAILY_TARGET, EXTRA_IDEAS, IDEAS_HOUR, MAX_REWRITES, MODELS, QC, LEARNING, qcMaxTokens } from './config.js';
import { localParts } from './time.js';
import { CapReachedError, claudeMaxMicros, imageMaxMicros } from './budget.js';
import { loadPlaybook, cleanLesson } from './lessons.js';
import * as realAgents from './agents.js';
import * as realVoice from './voice.js';
import { startRender as realStartRender } from './render-trigger.js';
import * as realFal from './fal.js';
import { CARTOON, EXPLAINER, STORY, STYLES, STYLE_NAMES, LOOK_SETTINGS, cleanPlan, castPrompt, cartoonRemainingMaxMicros, cartoonRedoMaxMicros, isHttpsUrl } from './styles.js';
import { pickStoryTrack, isStoryTrack, RECENT_TRACKS_KEPT } from './music.js';
import { PICTURE_KINDS, BUILT_IN_PICTURES, PICTURE_MOTION, isPictureRef, picturePrompt, spoken, storyBackdrops, backdropPrompt } from './story.js';

export const STAGE_NAMES = {
  idea_review: 'Your review 1', script: 'Script', compliance: 'Compliance', produce: 'Production', qc: 'Shot check',
  final_review: 'Your review 2', scheduled: 'Scheduled', posted: 'Posted', rejected: 'Rejected', failed: 'Needs attention',
};

/**
 * How long a narration line lasts, in seconds: MiniMax reports it; ElevenLabs returns word
 * timestamps (the last word's end). Null when neither is there (the renderer then measures the file).
 */
export function spokenSeconds(o) {
  const ms = Number(o?.duration_ms);
  if (ms > 0) return ms / 1000;
  const words = takeWords(o);
  if (words.length) { const last = words.at(-1).end; if (last > 0 && last < 120) return Math.round(last * 1000) / 1000; }
  let end = 0;
  const walk = (x, depth = 0) => {
    if (!x || typeof x !== 'object' || depth > 4) return;
    if (Array.isArray(x)) { for (const y of x) walk(y, depth + 1); return; }
    for (const [k, v] of Object.entries(x)) {
      if (/^end(_time|Time|_s|_seconds)?$/.test(k) && Number.isFinite(Number(v))) end = Math.max(end, Number(v));
      else if (typeof v === 'object') walk(v, depth + 1);
    }
  };
  walk(o?.timestamps);
  return end > 0 && end < 120 ? Math.round(end * 1000) / 1000 : null;
}

/** A number from a field that may be missing (null and '' are not 0). */
const numOr = (v) => (v === undefined || v === null || v === '' ? NaN : Number(v));
const hasWord = (t) => /[\p{L}\p{N}]/u.test(String(t));

/**
 * A take's word timings as [{ text, start, end }] in seconds, whatever the provider calls the fields.
 * fal's ElevenLabs v4 sends character timings in chunks that can split a word ("$" | "672"), so
 * characters are joined into one stream first and cut into words at the spaces.
 */
export function takeWords(o) {
  const out = [];
  const chars = [];
  const walk = (x, depth = 0) => {
    if (!x || typeof x !== 'object' || depth > 4) return;
    if (Array.isArray(x)) { for (const y of x) walk(y, depth + 1); return; }
    const cs = x.characters ?? x.chars;
    const starts = x.character_start_times_seconds ?? x.character_start_times ?? x.start_times;
    const ends = x.character_end_times_seconds ?? x.character_end_times ?? x.end_times;
    if (Array.isArray(cs) && Array.isArray(starts) && Array.isArray(ends)) {
      cs.forEach((c, i) => chars.push({ c: String(c), start: numOr(starts[i]), end: numOr(ends[i]) }));
      return;
    }
    const text = x.text ?? x.word;
    const start = numOr(x.start ?? x.start_time ?? x.startTime ?? x.start_s ?? x.startSeconds);
    const end = numOr(x.end ?? x.end_time ?? x.endTime ?? x.end_s ?? x.endSeconds);
    if (typeof text === 'string' && Number.isFinite(start) && Number.isFinite(end)) { out.push({ text, start, end }); return; }
    for (const v of Object.values(x)) if (v && typeof v === 'object') walk(v, depth + 1);
  };
  walk(o?.timestamps ?? o?.wordTimings ?? o?.alignment);
  let word = null;
  for (const ch of chars) {
    if (/\s/.test(ch.c)) { if (word) out.push(word); word = null; continue; }
    if (!Number.isFinite(ch.start) || !Number.isFinite(ch.end)) continue;
    if (word) { word.text += ch.c; word.end = ch.end; } else word = { text: ch.c, start: ch.start, end: ch.end };
  }
  if (word) out.push(word);
  return out.filter((w) => hasWord(w.text)).sort((a, b) => a.start - b.start);
}

/**
 * Cuts one continuous take into the scenes' lines by word count: where each line starts in the file
 * and how long it lasts (with a short tail that never reaches the next line). Null when the words
 * don't match the script, so the caller records the lines one by one instead.
 */
export function splitTake(words, texts) {
  const counts = texts.map((t) => String(t).split(/\s+/).filter(hasWord).length);
  if (!words.length || counts.some((c) => !c) || counts.reduce((a, b) => a + b, 0) !== words.length) return null;
  const parts = [];
  let k = 0;
  for (const c of counts) { parts.push(words.slice(k, k + c)); k += c; }
  const r = (x) => Math.round(x * 1000) / 1000;
  let cut = 0; // where the previous line's stretch ended, so no sound plays twice
  return parts.map((w, i) => {
    const nextStart = i < parts.length - 1 ? parts[i + 1][0].start : Infinity;
    const from = Math.max(cut, w[0].start - 0.05);
    const to = Math.max(from + 0.3, Math.min(w.at(-1).end + 0.15, nextStart - 0.02));
    cut = to;
    return { from: r(from), seconds: r(to - from) };
  });
}

// The first 10 are used first; the rest fill in on days with more than 10 videos.
const SLOTS = ['09:00', '10:30', '12:00', '13:30', '15:00', '16:30', '18:00', '19:30', '20:30', '21:30', '08:15', '11:15', '14:15', '17:15', '22:15', '07:30', '12:45', '15:45', '18:45', '22:45'];
const INSTAGRAM_PER_DAY = 4;

/** YYYY-MM-DD, `n` days before `day`. */
const dayMinus = (day, n) => new Date(Date.parse(`${day}T12:00:00Z`) - n * 86400000).toISOString().slice(0, 10);
const postedDay = (v) => (v.data.postedAt || v.data.slot || '').slice(0, 10);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function createPipeline({ store, budget, now = () => new Date(), agents = realAgents, voice = realVoice, startRender = realStartRender, fal = realFal, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), env = process.env, client }) {
  const log = (agent, text, videoId) => store.addEvent({ agent, text, videoId });
  const setAgent = (key, status, task = '', progress = 0, videoId = null) => store.setAgent(key, { status, task, progress, videoId });

  async function isPaused() {
    return Boolean(await store.getSetting('paused', false));
  }

  /** Stop everything for the rest of the day or month, and say why. */
  async function onCap(error, agentKey, video) {
    const label = error.which === 'monthly' ? 'Monthly spending cap reached' : 'Daily spending cap reached';
    if (video) await store.updateVideo(video.id, { status: 'paused_cap' });
    await setAgent(agentKey, 'paused', `Paused: ${label.toLowerCase()}`);
    await log(agentKey, `${label}. Nothing more will be spent until ${error.which === 'monthly' ? 'next month or you raise the cap' : 'tomorrow'}.`, video?.id);
  }

  const loadPlan = async () => cleanPlan(await store.getSetting('video_plan', null));
  /** A link the owner set on the dashboard, else the env var, else ''. */
  async function look(which) {
    const { setting, env: name } = LOOK_SETTINGS[which];
    const v = await store.getSetting(setting, '');
    return isHttpsUrl(v) ? v : isHttpsUrl(env[name]) ? env[name] : '';
  }

  // ------------------------------------------------------------ steps

  /** Story ideas the Strategist has planned that the story editor hasn't read yet (today's only). */
  async function ideaDrafts() {
    const drafts = await store.getSetting('idea_drafts', null);
    return drafts && drafts.day === localParts(now()).day && Array.isArray(drafts.ideas) && drafts.ideas.length ? drafts : null;
  }

  /**
   * Plans ideas in two steps, one model call each, so neither runs into the server's time limit:
   * the Strategist drafts them (kept in the idea_drafts setting), then the story editor scores them,
   * rewrites the weak ones and they go to your review. Returns 'drafted' or 'done'.
   */
  async function proposeIdeas() {
    const { day } = localParts(now());
    const plan = await loadPlan();
    const playbook = await loadPlaybook(store);
    const drafts = await ideaDrafts();
    let ideas;
    let cartoons;
    let style = plan.mainStyle;
    if (drafts) {
      ({ ideas, cartoons } = drafts);
      style = drafts.style || style;
      await setAgent('strategist', 'working', 'The story editor is sharpening today’s ideas', 60);
      const before = ideas.slice(cartoons);
      const stories = await agents.editIdeas({ budget, ideas: before, playbook, client });
      if (stories === before) await log('strategist', 'The story editor could not read the ideas this time, so they go to your review as the Strategist wrote them');
      const rewritten = stories.filter((x, i) => x.title !== before[i].title).length;
      ideas = [...ideas.slice(0, cartoons), ...stories];
      if (rewritten) await log('strategist', `The story editor rewrote ${plural(rewritten, 'weak idea')} before your review`);
      await store.setSetting('idea_drafts', null);
    } else {
      const count = plan.videosPerDay + EXTRA_IDEAS;
      cartoons = Math.min(plan.cartoonsPerDay, count);
      await setAgent('strategist', 'working', `Planning ${count} ideas for today`, 20);
      const recentTitles = await store.recentTitles(40);
      const learnings = await store.getSetting('analyst_learnings', '');
      ideas = await agents.strategist({ budget, count, cartoons, mainStyle: plan.mainStyle, recentTitles, learnings, playbook, client });
      // The story editor reads the story ideas next, in a step of its own, before you see them.
      if (plan.mainStyle === 'story' && agents.editIdeas && ideas.length > cartoons) {
        await store.setSetting('idea_drafts', { day, ideas, cartoons, style: plan.mainStyle });
        await log('strategist', `Planned ${plural(ideas.length, 'idea')}. The story editor reads them next`);
        await setAgent('strategist', 'working', 'The story editor is sharpening today’s ideas', 50);
        return 'drafted';
      }
    }
    for (const [i, idea] of ideas.entries()) {
      const id = randomUUID();
      await store.createVideo({
        id, code: agents.newVideoCode(), stage: 'idea_review', status: 'waiting_you', title: idea.title,
        service: idea.service, industry: idea.industry, createdDay: day,
        data: {
          hook: idea.hook, shows: idea.shows, format: idea.format, gag: idea.gag || '', arc: idea.arc || '', hookStyle: idea.hookStyle || '', style: i < cartoons ? 'cartoon' : style, notes: [],
          thesis: idea.thesis || '', beats: idea.beats || '', twist: idea.twist || '', payoff: idea.payoff || '', editorScore: idea.editorScore ?? null,
        },
      });
    }
    await log('strategist', `Proposed ${ideas.length} ideas for your review${cartoons ? ` (${Math.min(cartoons, ideas.length)} as cartoons)` : ''}`);
    await setAgent('strategist', 'waiting', `${ideas.length} ideas waiting for your review`, 100);
    return 'done';
  }

  /** Starts the GitHub run that keeps the agents working (it carries on while there is work). */
  async function startWorker() {
    try {
      const r = await startRender({ store, env, now });
      if (r.started) await log('producer', 'Started the agents’ run to carry on');
      return r;
    } catch (error) {
      await log('producer', `Could not start the agents’ run right away (${error.message}). The schedule will pick it up.`);
      return { error: error.message };
    }
  }

  /** Logs one story-editor round in plain words. */
  async function logEditorRound(e, videoId) {
    const low = Object.entries(e.scores || {}).sort((a, b) => a[1] - b[1]).slice(0, 2).map(([k, v]) => `${k.replace('_', ' ')} ${v}`).join(', ');
    const outcome = e.kept === 'earlier' ? `. Its rewrite broke a rule checked in code (${e.broke}), so the earlier version is kept` : e.rewrote ? '. Rewrote it' : '. Passed';
    await log('scriptwriter', `Story editor, round ${e.round}: lowest scores ${low}${outcome}${e.notes ? ` (${e.notes})` : ''}`, videoId);
  }

  /**
   * A story is written in steps, one model call each, so none runs into the server's time limit:
   * the draft, then up to EDIT_ROUNDS story-editor rounds (each scores it and rewrites it if weak).
   */
  const EDIT_ROUNDS = 2;
  async function writeStory(video) {
    await store.updateVideo(video.id, { status: 'working' });
    const draft = video.data.draft;
    if (!draft) {
      await setAgent('scriptwriter', 'working', video.title, 30, video.id);
      await log('scriptwriter', video.rewrites ? 'Rewriting the story after review notes' : 'Started the story', video.id);
      const s = await agents.scriptwriter({ budget, video, playbook: await loadPlaybook(store), client });
      await store.updateVideo(video.id, { status: 'queued', data: { draft: s, editor: [] } });
      await log('scriptwriter', 'Wrote the first draft. The story editor reads it next', video.id);
      return true;
    }
    const history = video.data.editor || [];
    const last = history[history.length - 1];
    const finished = last && (!last.rewrote || history.length >= EDIT_ROUNDS);
    if (!finished && agents.editStory) {
      await setAgent('scriptwriter', 'working', `Story editor: ${video.title}`, 60, video.id);
      const r = await agents.editStory({ budget, video, script: draft, playbook: await loadPlaybook(store), client, rounds: 1, firstRound: history.length + 1 });
      const e = r.history[0];
      if (e) {
        await logEditorRound(e, video.id);
        const editor = [...history, e];
        const done = !e.rewrote || editor.length >= EDIT_ROUNDS;
        // A rewrite after the last round is kept: the editor wrote it to fix what it found.
        if (!done) {
          await store.updateVideo(video.id, { status: 'queued', data: { draft: r.script, editor } });
          return true;
        }
        return finishStory(video, r.script, editor);
      }
      // The editor's answer could not be used: keep the draft as it is.
    }
    return finishStory(video, draft, history);
  }

  async function finishStory(video, s, editor) {
    const links = { instagram: agents.auditLink(video.code, 'instagram'), tiktok: agents.auditLink(video.code, 'tiktok'), youtube: agents.auditLink(video.code, 'youtube') };
    await store.updateVideo(video.id, {
      stage: 'compliance', status: 'queued',
      data: { scenes: s.scenes, captions: s.captions, hashtags: s.hashtags, durationSeconds: s.durationSeconds, links, business: s.business, editor, draft: null, backdrops: [] },
    });
    const pictures = storyBackdrops(s.scenes).length;
    await log('scriptwriter', `Finished the story and captions (about ${s.durationSeconds} s, ${s.scenes.length} scenes, ${plural(pictures, 'story picture')})`, video.id);
    await setAgent('scriptwriter', 'idle', 'Waiting for the next approved idea');
    return true;
  }

  async function writeScript(video) {
    if (video.data.style === 'story') return writeStory(video);
    await store.updateVideo(video.id, { status: 'working' });
    await setAgent('scriptwriter', 'working', video.title, 30, video.id);
    await log('scriptwriter', video.rewrites ? 'Rewriting the script after review notes' : 'Started the script', video.id);
    const s = await agents.scriptwriter({ budget, video, playbook: await loadPlaybook(store), client });
    const links = { instagram: agents.auditLink(video.code, 'instagram'), tiktok: agents.auditLink(video.code, 'tiktok'), youtube: agents.auditLink(video.code, 'youtube') };
    await store.updateVideo(video.id, {
      stage: 'compliance', status: 'queued',
      data: { scenes: s.scenes, captions: s.captions, hashtags: s.hashtags, durationSeconds: s.durationSeconds, links, ...(video.data.style === 'cartoon' ? { cta: s.cta, character: s.character, setting: s.setting } : {}) },
    });
    await log('scriptwriter', `Finished the script and captions (about ${s.durationSeconds} s)`, video.id);
    await setAgent('scriptwriter', 'idle', 'Waiting for the next approved idea');
  }

  async function check(video) {
    await store.updateVideo(video.id, { status: 'working' });
    await setAgent('compliance', 'working', `Checking: ${video.title}`, 50, video.id);
    // Compare only with videos you approved (not with today's other pending ideas).
    const recentTitles = await store.recentTitles(60, { approvedOnly: true });
    const result = await agents.compliance({ budget, video, recentTitles, playbook: await loadPlaybook(store), client });
    if (result.pass) {
      await store.updateVideo(video.id, { stage: 'produce', status: 'queued', data: { compliance: { pass: true, checkedBy: result.checkedBy } } });
      await log('compliance', 'Passed the rules check', video.id);
    } else if (video.rewrites >= MAX_REWRITES) {
      await store.updateVideo(video.id, { stage: 'failed', status: 'done', data: { compliance: { pass: false, problems: result.problems } } });
      await log('compliance', `Failed the rules check ${video.rewrites + 1} times. Set aside for you to look at.`, video.id);
    } else {
      const notes = [...(video.data.notes || []), ...result.problems.map((p) => ({ from: 'Compliance', forScript: true, text: `${p.where}: "${p.quote}" breaks the rule "${p.rule}". ${p.fix || ''}`.trim() }))];
      await store.updateVideo(video.id, { stage: 'script', status: 'sent_back', rewrites: video.rewrites + 1, data: { notes, compliance: { pass: false, problems: result.problems } } });
      await log('compliance', `Sent back: ${result.problems[0].rule}`, video.id);
    }
    await setAgent('compliance', 'idle', 'Waiting for the next script');
  }

  async function produce(video) {
    const style = video.data.style;
    return style === 'cartoon' ? produceCartoon(video) : style === 'story' ? produceStory(video) : produceExplainer(video);
  }

  /**
   * The illustrated explainer shows one drawn character per industry. It is drawn once (a vector
   * illustration on fal), saved in the "cast" and reused by every later explainer in that industry.
   * Returns the character's URL, '' while it is being drawn, or null if there is none to show.
   */
  async function castFor(video) {
    if (video.data.characterUrl) return video.data.characterUrl;
    const cast = (await store.getSetting('cast', {})) || {};
    if (isHttpsUrl(cast[video.industry])) {
      await store.updateVideo(video.id, { data: { characterUrl: cast[video.industry] } });
      return cast[video.industry];
    }
    const opts = { key: env.FAL_KEY };
    const job = video.data.castJob;
    if (job) {
      let r;
      try { r = await fal.collect(job, opts); } catch (error) {
        await budget.settle(job.ledgerId, 0);
        await store.updateVideo(video.id, { data: { castJob: null, castSkipped: true } });
        await log('producer', `Could not draw the character (${error.message}). Making it without one`, video.id);
        return null;
      }
      if (!r.done) return now().getTime() - Date.parse(job.at) > 15 * 60 * 1000 ? (await settleStuck(video, job, { castJob: null, castSkipped: true }), null) : '';
      const url = r.output?.images?.[0]?.url;
      await budget.settle(job.ledgerId, url ? job.micros : 0, `character for ${video.industry}`);
      if (!isHttpsUrl(url)) { await store.updateVideo(video.id, { data: { castJob: null, castSkipped: true } }); return null; }
      await store.setSetting('cast', { ...cast, [video.industry]: url });
      await store.updateVideo(video.id, { data: { castJob: null, characterUrl: url } });
      await log('producer', `Drew the ${video.industry.toLowerCase()} character. Every explainer in this industry will reuse it`, video.id);
      return url;
    }
    if (video.data.castSkipped) return null;
    const micros = Math.ceil(EXPLAINER.castUsd * 1e6);
    const ledgerId = await budget.hold({ service: 'images', agent: 'producer', videoId: video.id, maxMicros: micros, detail: `character for ${video.industry}` });
    try {
      const sub = await fal.submit(EXPLAINER.castModel, { prompt: castPrompt(video.industry), style: 'vector_illustration' }, opts);
      await store.updateVideo(video.id, { data: { castJob: { ...sub, ledgerId, micros, at: now().toISOString() } } });
    } catch (error) {
      // The character is a nice-to-have: without it the explainer is still made.
      await budget.settle(ledgerId, 0);
      await store.updateVideo(video.id, { data: { castSkipped: true } });
      await log('producer', `Could not draw the character (${error.message}). Making it without one`, video.id);
      return null;
    }
    return '';
  }

  async function settleStuck(video, job, data) {
    await budget.settle(job.ledgerId, 0);
    await store.updateVideo(video.id, { data });
  }

  async function produceExplainer(video) {
    const c = agents.connections(env);
    if (!(c.voice && c.render)) {
      if (video.status !== 'waiting_setup') {
        await store.updateVideo(video.id, { status: 'waiting_setup' });
        await log('producer', 'Ready to make, waiting for the video tools to be connected', video.id);
      }
      await setAgent('producer', 'setup', 'Waiting for the voice (fal) and video storage to be connected');
      return false;
    }
    // Voice lines go to fal's queue and are collected on a later round, so a slow voice never
    // blocks or times out. Each line's cost is reserved when it is sent and settled when it returns.
    const scenes = [...(video.data.scenes || [])];
    const opts = { key: env.FAL_KEY };
    const pass = async () => {
    if (scenes.some((s) => !s.audioUrl && !s.voiceJob)) await log('producer', 'Recording the voiceover', video.id);
    for (let i = 0; i < scenes.length; i++) {
      const s = scenes[i];
      if (s.audioUrl) continue;
      if (s.voiceJob) {
        let result;
        try {
          result = await fal.collect(s.voiceJob, opts);
        } catch (error) {
          await budget.settle(s.voiceJob.ledgerId, 0);
          scenes[i] = { ...s, voiceJob: null };
          await log('producer', `A voice line failed and will be resent: ${error.message}`, video.id);
          continue;
        }
        if (!result.done) {
          // Stuck in fal's queue for over 15 minutes: give up on that job and send it again.
          if (now().getTime() - Date.parse(s.voiceJob.at) > 15 * 60 * 1000) {
            await budget.settle(s.voiceJob.ledgerId, 0);
            scenes[i] = { ...s, voiceJob: null };
            }
          continue;
        }
        const url = voice.audioUrlFrom(result.output);
        await budget.settle(s.voiceJob.ledgerId, url ? s.voiceJob.micros : 0, `voiceover, scene ${i + 1}`);
        scenes[i] = { ...s, voiceJob: null, audioUrl: url || undefined };
        continue;
      }
      const micros = voice.voiceCostMicros(s.voiceover);
      const ledgerId = await budget.hold({ service: 'voice', agent: 'producer', videoId: video.id, maxMicros: micros, detail: `voiceover, scene ${i + 1}` });
      try {
        const job = await fal.submit(voice.MODEL, voice.voiceInput(s.voiceover), opts);
        scenes[i] = { ...s, voiceJob: { ...job, ledgerId, micros, at: now().toISOString() } };
      } catch (error) {
        await budget.settle(ledgerId, 0);
        throw error;
      }
    }
      // Save after every pass so a job (and its reserved cost) is never lost if this round is cut short.
      await store.updateVideo(video.id, { data: { scenes } });
    };
    // The industry's character is drawn alongside the voice (only the first time).
    let character = await castFor(video);
    await pass();
    // Most lines finish in a few seconds: check back briefly before handing over to the next round.
    for (let wait = 0; wait < 6 && (scenes.some((x) => !x.audioUrl) || character === ''); wait++) {
      await sleep(3000);
      await pass();
      if (character === '') character = await castFor(await store.getVideo(video.id));
    }
    const done = scenes.filter((s) => s.audioUrl).length;
    await store.updateVideo(video.id, { status: 'queued', data: { scenes } });
    await setAgent('producer', 'working', `Recording voiceover: ${done} of ${scenes.length} lines ready`, 20 + Math.round((done / Math.max(1, scenes.length)) * 50), video.id);
    if (done < scenes.length || character === '') return 'waiting';
    await store.updateVideo(video.id, { status: 'render_queued' });
    await log('producer', 'Voiceover done. Queued for rendering', video.id);
    await setAgent('producer', 'working', 'Waiting for the render', 75, video.id);
    return true;
  }

  // ------------------------------------------------------------ cartoon episodes

  /**
   * One paid fal job tied to a spot in the video's data (a shot's frame, clip or voice line, the
   * character sheet, the music). Its cost is reserved when it is sent and settled when it returns.
   * Returns 'done', 'running' or 'failed' (failed: it will be sent again; after 3 tries the video
   * is set aside).
   */
  async function falStep(holder, name, { model, input, usd, service, detail, pick, extra }, videoId) {
    const opts = { key: env.FAL_KEY };
    if (holder[`${name}Url`]) return 'done';
    const job = holder[`${name}Job`];
    if (job) {
      let r;
      try { r = await fal.collect(job, opts); } catch (error) {
        await budget.settle(job.ledgerId, 0);
        holder[`${name}Job`] = null;
        holder[`${name}Tries`] = (holder[`${name}Tries`] || 0) + 1;
        await log('producer', `${detail} failed (${error.message})${holder[`${name}Tries`] < 3 ? '. Trying again' : ''}`, videoId);
        return 'failed';
      }
      if (!r.done) {
        if (now().getTime() - Date.parse(job.at) > 20 * 60 * 1000) {
          await budget.settle(job.ledgerId, 0);
          holder[`${name}Job`] = null;
          holder[`${name}Tries`] = (holder[`${name}Tries`] || 0) + 1;
          return 'failed';
        }
        return 'running';
      }
      const url = pick(r.output);
      await budget.settle(job.ledgerId, isHttpsUrl(url) ? job.micros : 0, detail);
      holder[`${name}Job`] = null;
      if (!isHttpsUrl(url)) { holder[`${name}Tries`] = (holder[`${name}Tries`] || 0) + 1; return 'failed'; }
      holder[`${name}Url`] = url;
      if (extra) Object.assign(holder, extra(r.output));
      return 'done';
    }
    if ((holder[`${name}Tries`] || 0) >= 3) return 'failed';
    const micros = Math.ceil(usd * 1e6) + 1;
    const ledgerId = await budget.hold({ service, agent: 'producer', videoId, maxMicros: micros, detail });
    try {
      holder[`${name}Job`] = { ...(await fal.submit(model, input, opts)), ledgerId, micros, at: now().toISOString() };
    } catch (error) {
      await budget.settle(ledgerId, 0);
      throw error;
    }
    return 'running';
  }

  async function produceCartoon(video) {
    const c = agents.connections(env);
    const styleRef = await look('styleRef');
    if (!(c.voice && c.render) || !styleRef) {
      const why = !styleRef ? 'Add the cartoon look (a reference picture link) under Video mix' : 'Waiting for fal and video storage to be connected';
      if (video.status !== 'waiting_setup') {
        await store.updateVideo(video.id, { status: 'waiting_setup' });
        await log('producer', `Ready to animate, but can't start yet: ${why.toLowerCase()}`, video.id);
      }
      await setAgent('producer', 'setup', why, 0, video.id);
      return false;
    }
    const plan = await loadPlan();
    const houseTrack = await look('music');
    const d = video.data;

    // Start only if the whole episode fits in what is left of today's and this month's cap, so a
    // half-made cartoon never sits waiting for tomorrow's budget.
    if (!d.cartoon?.started) {
      const need = cartoonRemainingMaxMicros(video, { quality: plan.quality, music: !houseTrack });
      const st = await budget.status();
      const left = Math.min(st.dailyCap - st.today, st.monthlyCap - st.monthTotal);
      if (need > left) {
        const usd = (m) => `$${(m / 1e6).toFixed(2)}`;
        if (video.status !== 'waiting_budget') {
          await store.updateVideo(video.id, { status: 'waiting_budget', data: { budgetNeed: need } });
          await log('producer', `This cartoon needs about ${usd(need)} and ${usd(Math.max(0, left))} is left ${st.dailyCap - st.today <= st.monthlyCap - st.monthTotal ? 'today' : 'this month'}. It waits for budget (or switch it to an explainer)`, video.id);
        }
        await setAgent('producer', 'waiting', `Cartoon waiting for budget (needs ${usd(need)})`, 0, video.id);
        return 'waiting';
      }
    }

    const scenes = (d.scenes || []).map((s) => ({ ...s }));
    const cartoon = { ...(d.cartoon || {}), started: true, quality: d.cartoon?.quality || plan.quality };
    const clipRate = CARTOON.clipUsdPerSecond[cartoon.quality] ?? CARTOON.clipUsdPerSecond['480p'];
    const look_ = `Flat 2D cartoon, clean lines, the exact drawing style, colours and character design of the reference sheet. Vertical 9:16 frame. Setting: ${d.setting || ''}. No words, letters, numbers or logos anywhere; screens are blank or glowing.`;
    const vid = video.id;
    if (!d.cartoon?.started) await log('producer', `Started the cartoon (${cartoon.quality}): drawing the character sheet`, vid);

    const pass = async () => {
      const results = [];
      try {
      results.push(await falStep(cartoon, 'sheet', {
        model: CARTOON.imageModel, usd: CARTOON.imageUsd, service: 'images', detail: 'character sheet',
        input: { prompt: `Character sheet in exactly the same flat 2D cartoon style as the reference image, for a new character: ${d.character || 'the main character'}. Front view, side view and three expressions on a plain light background. No text.`, image_urls: [styleRef], aspect_ratio: '16:9', resolution: '1K', output_format: 'jpeg', num_images: 1 },
        pick: (o) => o?.images?.[0]?.url,
      }, vid));
      for (const [i, s] of scenes.entries()) {
        if (cartoon.sheetUrl) {
          results.push(await falStep(s, 'still', {
            model: CARTOON.imageModel, usd: CARTOON.imageUsd, service: 'images', detail: `frame for shot ${i + 1}`,
            input: { prompt: `${s.still}\n\nMain character (same as the character sheet): ${d.character || ''}\n${look_}`, image_urls: [cartoon.sheetUrl, styleRef], aspect_ratio: '9:16', resolution: '1K', output_format: 'jpeg', num_images: 1 },
            pick: (o) => o?.images?.[0]?.url,
          }, vid));
        } else results.push('running');
        if (s.stillUrl) {
          results.push(await falStep(s, 'clip', {
            model: CARTOON.clipModel, usd: CARTOON.shotSeconds * clipRate, service: 'clips', detail: `animated shot ${i + 1}`,
            input: { prompt: `${s.motion}. Keep the flat 2D cartoon style and the same character. One continuous shot, no cuts, no text.`, image_url: s.stillUrl, duration: String(CARTOON.shotSeconds), resolution: cartoon.quality, aspect_ratio: '9:16', generate_audio: false },
            pick: (o) => o?.video?.url,
          }, vid));
        } else results.push('running');
        if (s.voiceover) {
          results.push(await falStep(s, 'audio', {
            model: CARTOON.voiceModel, usd: s.voiceover.length / 1000 * CARTOON.voiceUsdPerKChars, service: 'voice', detail: `narration, shot ${i + 1}`,
            input: { prompt: s.voiceover, voice_setting: { voice_id: CARTOON.voiceId, speed: 1 }, output_format: 'url' },
            pick: (o) => o?.audio?.url, extra: (o) => ({ voiceSeconds: Number(o?.duration_ms) / 1000 || null }),
          }, vid));
        }
      }
      if (d.cta) {
        results.push(await falStep(cartoon, 'cta', {
          model: CARTOON.voiceModel, usd: d.cta.length / 1000 * CARTOON.voiceUsdPerKChars, service: 'voice', detail: 'narration, end card',
          input: { prompt: d.cta, voice_setting: { voice_id: CARTOON.voiceId, speed: 1 }, output_format: 'url' },
          pick: (o) => o?.audio?.url, extra: (o) => ({ ctaSeconds: Number(o?.duration_ms) / 1000 || null }),
        }, vid));
      }
      if (houseTrack) cartoon.musicUrl = houseTrack;
      else {
        results.push(await falStep(cartoon, 'music', {
          model: CARTOON.musicModel, usd: CARTOON.musicUsd, service: 'music', detail: 'music',
          input: { prompt: CARTOON.musicPrompt, negative_prompt: 'vocals, singing, low quality' },
          pick: (o) => o?.audio?.url,
        }, vid));
      }
      } finally {
        // Saved even if the cap stops this pass, so a sent job (and its reserved cost) is never lost.
        await store.updateVideo(vid, { data: { scenes, cartoon } });
      }
      return results;
    };

    let results = await pass();
    for (let wait = 0; wait < 4 && results.includes('running') && !results.includes('failed'); wait++) {
      await sleep(3000);
      results = await pass();
    }
    const stuck = [cartoon, ...scenes].some((h) => ['sheet', 'still', 'clip', 'audio', 'cta', 'music'].some((n) => (h[`${n}Tries`] || 0) >= 3));
    if (stuck) {
      await store.updateVideo(vid, { stage: 'failed', status: 'done', data: { scenes, cartoon } });
      await log('producer', 'A part of the cartoon failed 3 times, so it was set aside for you. Nothing more will be spent on it', vid);
      await setAgent('producer', 'idle', 'Waiting for the next checked script');
      return true;
    }
    const frames = scenes.filter((s) => s.stillUrl).length;
    const clips = scenes.filter((s) => s.clipUrl).length;
    const lines = scenes.filter((s) => s.voiceover);
    const voiced = lines.filter((s) => s.audioUrl).length;
    await setAgent('producer', 'working', `Cartoon: ${frames}/${scenes.length} frames, ${clips}/${scenes.length} shots, ${voiced}/${lines.length} lines`, 15 + Math.round(((frames + clips * 2 + voiced) / Math.max(1, scenes.length * 3 + lines.length)) * 60), vid);
    const ready = cartoon.sheetUrl && clips === scenes.length && voiced === lines.length && (!d.cta || cartoon.ctaUrl) && cartoon.musicUrl;
    if (!ready) {
      await store.updateVideo(vid, { status: 'queued' });
      return 'waiting';
    }
    await store.updateVideo(vid, { status: 'render_queued' });
    await log('producer', 'All shots, narration and music are ready. Queued for rendering', vid);
    await setAgent('producer', 'working', 'Waiting for the render', 75, vid);
    return true;
  }

  // ------------------------------------------------------------ story explainers

  /**
   * The street and place pictures a story shows, from the industry's picture pack. Each picture is
   * drawn once per industry (its job lives in the shared pack, so two stories never draw it twice)
   * and reused by every later story. A picture that fails 3 times is left out: the template draws a
   * plain version instead. Returns { pictures, waiting }.
   */
  async function storyPictures(video) {
    const need = [...new Set((video.data.scenes || []).map((s) => PICTURE_KINDS[s.kind]).filter(Boolean))];
    if (!need.length) return { pictures: {}, waiting: false };
    const pack = (await store.getSetting('story_pictures', {})) || {};
    const entry = { ...(pack[video.industry] || {}) };
    const built = BUILT_IN_PICTURES[video.industry] || {};
    const pictures = {};
    let waiting = false;
    try {
      for (const kind of need) {
        if (isPictureRef(entry[`${kind}Url`])) { pictures[kind] = entry[`${kind}Url`]; continue; }
        if (isPictureRef(built[kind])) { pictures[kind] = built[kind]; continue; }
        if ((entry[`${kind}Tries`] || 0) >= 3) continue;
        const r = await falStep(entry, kind, {
          model: STORY.pictureModel, usd: STORY.pictureUsd, service: 'images', detail: `${kind} picture for ${video.industry.toLowerCase()} (reused by every story)`,
          input: { prompt: picturePrompt(video.industry, kind), aspect_ratio: '9:16', resolution: '1K', output_format: 'jpeg', num_images: 1 },
          pick: (o) => o?.images?.[0]?.url,
        }, video.id);
        if (r === 'done') {
          pictures[kind] = entry[`${kind}Url`];
          await log('producer', `Drew the ${kind} picture for ${video.industry.toLowerCase()}. Every story in this industry will reuse it`, video.id);
        } else if (r === 'running' || (entry[`${kind}Tries`] || 0) < 3) waiting = true;
      }
      // Living pictures: animate each picture once, when today's budget has room to spare. The video
      // never waits for this; it uses the still until the clip exists.
      for (const kind of need) {
        const source = isHttpsUrl(entry[`${kind}Url`]) ? entry[`${kind}Url`] : isHttpsUrl(built[`${kind}Source`]) ? built[`${kind}Source`] : '';
        const name = `${kind}Clip`;
        if (!source || isHttpsUrl(entry[`${name}Url`]) || (entry[`${name}Tries`] || 0) >= 3) continue;
        if (!entry[`${name}Job`]) {
          const usd = STORY.clipSeconds * CARTOON.clipUsdPerSecond['480p'];
          const st = await budget.status();
          const left = Math.min(st.dailyCap - st.today, st.monthlyCap - st.monthTotal);
          if (left - usd * 1e6 < STORY.clipReserveUsd * 1e6) continue;
        }
        const r = await falStep(entry, name, {
          model: CARTOON.clipModel, usd: STORY.clipSeconds * CARTOON.clipUsdPerSecond['480p'], service: 'clips', detail: `living ${kind} picture for ${video.industry.toLowerCase()} (reused by every story)`,
          input: { prompt: PICTURE_MOTION[kind], image_url: source, duration: String(STORY.clipSeconds), resolution: '480p', aspect_ratio: '9:16', generate_audio: false },
          pick: (o) => o?.video?.url,
        }, video.id);
        if (r === 'done') await log('producer', `Animated the ${kind} picture for ${video.industry.toLowerCase()}. Later stories in this industry will use it`, video.id);
      }
      for (const kind of need) if (isHttpsUrl(entry[`${kind}ClipUrl`])) pictures[`${kind}Clip`] = entry[`${kind}ClipUrl`];
    } finally {
      const latest = (await store.getSetting('story_pictures', {})) || {};
      await store.setSetting('story_pictures', { ...latest, [video.industry]: entry });
    }
    return { pictures, waiting };
  }

  /**
   * The pictures drawn for this story (its moments and backdrops): one per different backdrop
   * sentence, at most MAX_BACKDROPS. A picture that fails 3 times is left out (the scene shows the
   * dark grid instead). Returns { urls: { sentence: url }, waiting }.
   */
  async function storyBackdropPictures(video) {
    const wanted = storyBackdrops(video.data.scenes || []);
    if (!wanted.length) return { urls: {}, waiting: false };
    const list = (video.data.backdrops || []).filter((b) => wanted.includes(b.text));
    for (const text of wanted) if (!list.some((b) => b.text === text)) list.push({ text });
    const urls = {};
    let waiting = false;
    try {
      for (const [i, b] of list.entries()) {
        const r = await falStep(b, 'pic', {
          model: STORY.backdropModel, usd: STORY.backdropUsd, service: 'images', detail: `story picture ${i + 1}`,
          input: { prompt: backdropPrompt(b.text, video.industry), image_size: { width: 1024, height: 1792 }, output_format: 'jpeg', num_images: 1 },
          pick: (o) => o?.images?.[0]?.url,
        }, video.id);
        if (r === 'done') urls[b.text] = b.picUrl;
        else if (r === 'running' || (b.picTries || 0) < 3) waiting = true;
      }
    } finally {
      await store.updateVideo(video.id, { data: { backdrops: list } });
    }
    return { urls, waiting };
  }

  /** The narrator's request, in the shape each voice engine expects (the same settings as the first mock). */
  const storyVoiceInput = (text) => (STORY.voiceEngine === 'minimax'
    ? { prompt: text, voice_setting: { voice_id: STORY.voiceId, speed: 1.05 }, output_format: 'url' }
    : { text, voice: STORY.voiceId, stability: 0.5, similarity_boost: 0.75, timestamps: true, language_code: 'en' });

  /** Narration (one line per scene, so captions stay in sync) and the industry's pictures, then the render. */
  async function produceStory(video) {
    const c = agents.connections(env);
    if (!(c.voice && c.render)) {
      if (video.status !== 'waiting_setup') {
        await store.updateVideo(video.id, { status: 'waiting_setup' });
        await log('producer', 'Ready to make, waiting for the video tools to be connected', video.id);
      }
      await setAgent('producer', 'setup', 'Waiting for the voice (fal) and video storage to be connected');
      return false;
    }
    const vid = video.id;
    const scenes = (video.data.scenes || []).map((s) => ({ ...s }));
    // ElevenLabs reads the whole story in one continuous take (it flows like a real read), which is
    // then cut into the scenes' lines by its word timings. Lines rewritten later, or a take that
    // can't be cut, are recorded one by one.
    const take = { ...(video.data.take || {}) };
    const lines = scenes.filter((s) => spoken(s.voiceover));
    const wantTake = STORY.voiceEngine !== 'minimax' && !take.settled && !scenes.some((s) => s.audioUrl || s.audioJob);
    if (!scenes.some((s) => s.audioUrl || s.audioJob) && !take.audioJob) await log('producer', 'Recording the narration', vid);
    let pics = { pictures: {}, waiting: false };
    let backdropUrls = {};
    const pass = async () => {
      const results = [];
      try {
        if (wantTake && !take.settled) {
          const script = lines.map((s) => spoken(s.voiceover)).join(' ');
          const r = await falStep(take, 'audio', {
            model: STORY.voiceModel, usd: script.length / 1000 * STORY.voiceUsdPerKChars, service: 'voice', detail: 'narration (one take)',
            input: storyVoiceInput(script),
            pick: (o) => o?.audio?.url, extra: (o) => ({ parts: splitTake(takeWords(o), lines.map((s) => spoken(s.voiceover))) }),
          }, vid);
          if (r === 'running') { results.push(r); return results; }
          if (r === 'done' && take.parts) {
            lines.forEach((s, i) => Object.assign(s, { audioUrl: take.audioUrl, audioFrom: take.parts[i].from, voiceSeconds: take.parts[i].seconds }));
          } else if (r === 'done') {
            await log('producer', "The narration take didn't match the script word for word, so the lines are being recorded one by one", vid);
          }
          if (r === 'done' || (take.audioTries || 0) >= 3) take.settled = true;
          else { results.push(r); return results; }
        }
        for (const [i, s] of scenes.entries()) {
          const text = spoken(s.voiceover);
          if (!text) continue;
          results.push(await falStep(s, 'audio', {
            model: STORY.voiceModel, usd: text.length / 1000 * STORY.voiceUsdPerKChars, service: 'voice', detail: `narration, scene ${i + 1}`,
            input: storyVoiceInput(text),
            pick: (o) => o?.audio?.url, extra: (o) => ({ voiceSeconds: spokenSeconds(o) }),
          }, vid));
        }
      } finally {
        await store.updateVideo(vid, { data: { scenes, take } });
      }
      const latest = await store.getVideo(vid);
      pics = await storyPictures(latest);
      const own = await storyBackdropPictures(latest);
      backdropUrls = own.urls;
      pics.waiting = pics.waiting || own.waiting;
      return results;
    };
    let results = await pass();
    for (let wait = 0; wait < 4 && (results.includes('running') || pics.waiting) && !results.includes('failed'); wait++) {
      await sleep(3000);
      results = await pass();
    }
    if (scenes.some((s) => (s.audioTries || 0) >= 3)) {
      await store.updateVideo(vid, { stage: 'failed', status: 'done', data: { scenes } });
      await log('producer', 'A narration line failed 3 times, so the video was set aside for you. Nothing more will be spent on it', vid);
      await setAgent('producer', 'idle', 'Waiting for the next checked script');
      return true;
    }
    const voiced = lines.filter((s) => s.audioUrl).length;
    await setAgent('producer', 'working', `Story: ${voiced} of ${lines.length} narration lines ready${pics.waiting ? ', drawing the pictures' : ''}`, 20 + Math.round((voiced / Math.max(1, lines.length)) * 50), vid);
    if (voiced < lines.length || pics.waiting) {
      await store.updateVideo(vid, { status: 'queued', data: { picturesPending: pics.waiting } });
      return 'waiting';
    }
    for (const s of scenes) s.backdropUrl = (s.backdrop && backdropUrls[s.backdrop]) || null;
    const drawn = Object.keys(backdropUrls).length;
    if (drawn) await log('producer', `Drew ${plural(drawn, 'picture')} for this story's moments`, vid);
    // Each story gets its own music bed from the rotation (kept if it already has one, so a re-render sounds the same).
    let music = isStoryTrack(video.data.music) ? video.data.music : '';
    if (!music) {
      const recent = await store.getSetting('story_music_recent', []);
      music = pickStoryTrack(recent);
      await store.setSetting('story_music_recent', [music, ...(Array.isArray(recent) ? recent : []).filter((u) => u !== music)].slice(0, RECENT_TRACKS_KEPT));
    }
    await store.updateVideo(vid, { status: 'render_queued', data: { scenes, pictures: pics.pictures, picturesPending: false, music } });
    await log('producer', 'Narration done. Queued for rendering', vid);
    await setAgent('producer', 'working', 'Waiting for the render', 75, vid);
    return true;
  }

  // ------------------------------------------------------------ quality check (after rendering)

  /** Worst-case cost of redoing `failedCount` shots: rewrite, rules check, new voice lines, second check. */
  function redoMaxMicros(failedCount, imageCount) {
    return claudeMaxMicros(MODELS.scriptwriter, 14000, 3000)
      + claudeMaxMicros(MODELS.compliance, 14000, 2000)
      + failedCount * voice.voiceCostMicros('x'.repeat(400))
      + claudeMaxMicros(MODELS.qc, 14000, qcMaxTokens(imageCount / QC.framesPerShot)) + imageMaxMicros(MODELS.qc, imageCount, QC.imageMaxTokens);
  }

  async function toFinalReview(video, data, message) {
    await store.updateVideo(video.id, { stage: 'final_review', status: 'waiting_you', data });
    await log('compliance', message, video.id);
    await setAgent('compliance', 'idle', 'Waiting for the next script or video');
  }

  async function qualityCheck(video) {
    await store.updateVideo(video.id, { status: 'working' });
    const attempt = (video.data.qcAttempts || 0) + 1;
    const byScene = new Map();
    for (const f of video.data.qcFrames || []) (byScene.get(f.scene) || byScene.set(f.scene, []).get(f.scene)).push(f.url);
    const shots = [...byScene].sort((a, b) => a[0] - b[0]).map(([scene, frames]) => ({ scene, frames: frames.slice(0, QC.framesPerShot) }));
    if (!shots.length) {
      await toFinalReview(video, { qc: { attempt, skipped: true } }, 'No frames came back from the render, so the shot check was skipped. Ready for your review');
      return true;
    }
    await setAgent('compliance', 'working', `Checking ${plural(shots.length, 'shot')}: ${video.title}`, 60, video.id);
    const playbook = await loadPlaybook(store);
    let results;
    try {
      results = await agents.qcShots({ budget, video, shots, playbook, client });
    } catch (error) {
      if (error instanceof CapReachedError) throw error;
      // A check that keeps failing (for example frames Claude can't open) must not hold the video forever.
      const errors = (video.data.qcErrors || 0) + 1;
      if (errors < 3) { await store.updateVideo(video.id, { data: { qcErrors: errors } }); throw error; }
      await toFinalReview(video, { qc: { attempt, skipped: true }, qcErrors: errors }, `The shot check failed ${errors} times (${error.message}), so it was skipped. Ready for your review`);
      return true;
    }
    const { day } = localParts(now());
    await store.addQcShots(results.map((r) => ({
      videoId: video.id, scene: r.scene, attempt, pass: r.pass, day,
      categories: [...new Set(r.problems.map((p) => p.category))], detail: r.problems.map((p) => p.detail).join(' | '),
    })));
    const failed = results.filter((r) => !r.pass);
    const qc = { attempt, checkedAt: now().toISOString(), shots: results };
    if (!failed.length) {
      await toFinalReview(video, { qc: { ...qc, pass: true } }, `All ${plural(results.length, 'shot')} passed the shot check. Ready for your review`);
      return true;
    }
    const which = `Shot${failed.length === 1 ? '' : 's'} ${failed.map((f) => f.scene).join(', ')}`;
    const kinds = [...new Set(failed.flatMap((f) => f.problems.map((p) => agents.QC_CATEGORY_NAMES[p.category] || p.category)))].join(', ').toLowerCase();

    // Redo once, and only if the whole redo fits in what is left of today's and this month's cap.
    let fits = false;
    if (attempt <= QC.maxRedos) {
      const st = await budget.status();
      const left = Math.min(st.dailyCap - st.today, st.monthlyCap - st.monthTotal);
      fits = redoMaxMicros(failed.length, shots.length * QC.framesPerShot) + (video.data.style === 'cartoon' ? cartoonRedoMaxMicros(failed.length, video.data.cartoon?.quality) : 0) <= left;
    }
    if (!fits) {
      const why = attempt > QC.maxRedos ? 'still has problems after one redo' : 'failed the shot check and was not redone because today’s budget can’t cover a redo';
      await toFinalReview(video, { qc: { ...qc, pass: false } }, `${which} ${why} (${kinds}). Flagged for your review`);
      return true;
    }
    await log('compliance', `${which} failed the shot check (${kinds}). Redoing once`, video.id);
    const fixes = await agents.fixScenes({ budget, video, failures: failed, playbook, client });
    if (!fixes.length) {
      await toFinalReview(video, { qc: { ...qc, pass: false } }, `${which} failed the shot check and could not be rewritten (${kinds}). Flagged for your review`);
      return true;
    }
    const scenes = [...(video.data.scenes || [])];
    for (const { scene, ...fields } of fixes) {
      const old = scenes[scene - 1];
      // Keep the recorded voice line if the words did not change; otherwise it is recorded again.
      scenes[scene - 1] = { ...fields, ...(old.audioUrl && fields.voiceover === old.voiceover ? { audioUrl: old.audioUrl, audioFrom: old.audioFrom, voiceSeconds: old.voiceSeconds } : {}) };
    }
    const notes = [...(video.data.notes || []), ...failed.map((f) => ({ from: 'Shot check', forScript: true, text: `Shot ${f.scene}: ${f.problems.map((p) => p.detail).join('; ')}` }))];
    await store.updateVideo(video.id, { stage: 'compliance', status: 'queued', data: { scenes, notes, qc: { ...qc, pass: false, redoing: true }, qcAttempts: attempt, qcFrames: [] } });
    await log('scriptwriter', `Rewrote ${which.toLowerCase()} after the shot check. Sending it through the rules check and production again`, video.id);
    await setAgent('compliance', 'idle', 'Waiting for the next script or video');
    return true;
  }

  // ------------------------------------------------------------ learning

  /** Turn your review notes into proposed lessons (you approve them before they join the playbook). */
  async function draftLessons() {
    const drafts = await store.listLessons({ statuses: ['drafting'], limit: 3 });
    if (!drafts.length) return false;
    const playbook = await loadPlaybook(store);
    for (const d of drafts) {
      const video = d.videoId ? await store.getVideo(d.videoId) : null;
      await setAgent('analyst', 'working', 'Turning your review note into a lesson', 50, d.videoId);
      let r;
      try {
        r = await agents.proposeLesson({ budget, note: d.note, stage: d.stage, video, playbook, client });
      } catch (error) {
        if (error instanceof CapReachedError) throw error;
        // Don't retry forever: keep the note visible so you can write the lesson yourself.
        await store.updateLesson(d.id, { status: 'skipped', reason: `Could not draft a lesson (${error.message})` });
        await log('analyst', `Could not draft a lesson from your note: ${error.message}`, d.videoId);
        continue;
      }
      if (r.general) {
        await store.updateLesson(d.id, { status: 'proposed', text: cleanLesson(r.lesson), reason: r.reason });
        await log('analyst', 'Drafted a lesson from your note. Approve it to add it to the playbook', d.videoId);
      } else {
        await store.updateLesson(d.id, { status: 'skipped', reason: r.reason });
        await log('analyst', `No general lesson in your note: ${r.reason}`, d.videoId);
      }
    }
    return true;
  }

  /** Once a day, write what performed best from real posts (leads and any platform numbers). */
  async function runAnalyst() {
    const { day } = localParts(now());
    if ((await store.getSetting('analyst_last_day', '')) === day) return false;
    const cutoff = dayMinus(day, LEARNING.analystMinAgeDays);
    const posted = (await store.listVideos({ sinceDay: dayMinus(day, 45) }))
      .filter((v) => v.stage === 'posted' && postedDay(v) && postedDay(v) <= cutoff);
    if (posted.length < LEARNING.analystMinPosts) return false;
    await store.setSetting('analyst_last_day', day); // once a day, even if the call fails
    await setAgent('analyst', 'working', `Reading results of ${plural(posted.length, 'posted video')}`, 50);
    const leads = await store.leadCounts();
    const rows = posted.slice(-30).map((v) => ({
      title: v.title, service: v.service, industry: v.industry, hook: v.data.hook || '', format: v.data.format || '',
      style: v.data.style || 'explainer', arc: v.data.arc || '', hookStyle: v.data.hookStyle || '',
      postedDay: postedDay(v), platforms: v.data.platforms || [], leads: leads[v.code] || 0, metrics: v.data.metrics || null,
    }));
    const r = await agents.analyst({ budget, rows, playbook: await loadPlaybook(store), client });
    if (!r.learnings.length) {
      await log('analyst', 'Learnings not updated: every line quoted a number that is not in the data');
      return true;
    }
    await store.setSetting('analyst_learnings', r.learnings.map((l) => `- ${l}`).join('\n'));
    await store.setSetting('analyst_learnings_at', now().toISOString());
    await log('analyst', `Updated what performed best from ${plural(rows.length, 'posted video')}${r.dropped.length ? ` (left out ${plural(r.dropped.length, 'line')} that quoted numbers not in the data)` : ''}`);
    return true;
  }

  async function publish(video) {
    const c = agents.connections(env);
    if (!c.posting) {
      if (video.status !== 'waiting_setup') {
        await store.updateVideo(video.id, { status: 'waiting_setup' });
        await log('publisher', 'Approved and scheduled. Waiting for Composio to be connected before posting', video.id);
      }
      await setAgent('publisher', 'setup', 'Waiting for posting accounts (Composio) to be connected');
      return false;
    }
    return false;
  }

  // ------------------------------------------------------------ your decisions

  async function nextSlots(count) {
    const { day } = localParts(now());
    const all = await store.listVideos({ sinceDay: day });
    const taken = new Set(all.filter((v) => v.stage === 'scheduled' || v.stage === 'posted').map((v) => v.data.slot));
    return SLOTS.filter((s) => !taken.has(`${day} ${s}`)).slice(0, count).map((s) => `${day} ${s}`);
  }

  /**
   * Switch a video between the cartoon and the explainer before it is made. A video already past
   * its script is written again for the new style (the two scripts differ).
   */
  async function setStyle(videoId, style) {
    if (!STYLES.includes(style)) throw Object.assign(new Error('Choose story, explainer or cartoon.'), { status: 400 });
    const video = await store.getVideo(videoId);
    if (!video) throw Object.assign(new Error('That video no longer exists.'), { status: 404 });
    const was = video.data.style || 'explainer';
    if (was === style) return video;
    const startedCartoon = video.data.cartoon?.started;
    const recorded = (video.data.scenes || []).some((s) => s.voiceJob || s.audioUrl || s.audioJob);
    // In production, only a video that hasn't started (waiting for budget or setup) can switch, so
    // no paid job in flight is ever dropped.
    const editable = video.stage === 'idea_review'
      || (['script', 'compliance'].includes(video.stage) && video.status !== 'working')
      || (video.stage === 'produce' && ['waiting_budget', 'waiting_setup'].includes(video.status) && !startedCartoon && !recorded);
    if (!editable) throw Object.assign(new Error('This video is already being made, so its style can’t change now.'), { status: 409 });
    if (video.stage === 'idea_review') {
      await store.updateVideo(video.id, { data: { style } });
    } else {
      // Drop the old script and any recorded lines: the new style needs its own script.
      await store.updateVideo(video.id, { stage: 'script', status: 'queued', data: { style, scenes: null, cta: null, character: null, setting: null, business: null, pictures: null, compliance: null, cartoon: null, draft: null, editor: null, backdrops: null, music: null } });
    }
    await log('you', `Switched to ${STYLE_NAMES[style].toLowerCase()}${video.stage === 'idea_review' ? '' : '. The script will be written again'}`, video.id);
    return store.getVideo(video.id);
  }

  async function decide(videoId, decision, note = '', style) {
    if (style && decision === 'approve') await setStyle(videoId, style);
    const video = await store.getVideo(videoId);
    if (!video) throw new Error('That video no longer exists.');
    if (decision === 'rerender' && video.stage !== 'final_review') throw new Error('Only a finished video can be rendered again.');
    const clean = String(note || '').trim().slice(0, 500);
    const notes = clean ? [...(video.data.notes || []), { from: 'You', forScript: true, text: clean }] : video.data.notes || [];

    if (video.stage === 'idea_review') {
      if (decision === 'approve') {
        await store.updateVideo(video.id, { stage: 'script', status: 'queued', data: { notes } });
        await log('you', `Approved the idea${clean ? ' with a note' : ''}`, video.id);
      } else {
        await store.updateVideo(video.id, { stage: 'rejected', status: 'done', data: { notes } });
        await log('you', `Rejected the idea${clean ? `: ${clean}` : ''}`, video.id);
      }
    } else if (video.stage === 'final_review') {
      if (decision === 'approve') {
        const [slot] = await nextSlots(1);
        const { day } = localParts(now());
        const scheduledToday = (await store.listVideos({ sinceDay: day })).filter((v) => (v.stage === 'scheduled' || v.stage === 'posted') && v.data.platforms?.includes('instagram')).length;
        const platforms = scheduledToday < INSTAGRAM_PER_DAY ? ['instagram', 'tiktok', 'youtube'] : ['tiktok', 'youtube'];
        await store.updateVideo(video.id, { stage: 'scheduled', status: 'queued', data: { slot: slot || null, platforms } });
        await log('you', `Approved the final video${slot ? ` for ${slot.slice(11)}` : ''}`, video.id);
      } else if (decision === 'rerender') {
        // Same script, pictures, narration and music: only the render (free) and the shot check run
        // again, so a fix to the video template reaches a finished video without a paid rewrite.
        await store.updateVideo(video.id, { stage: 'produce', status: 'render_queued', data: { notes, qcFrames: [], qcErrors: 0 } });
        await log('you', `Asked for a fresh render with the latest template (no rewrite)${clean ? `: ${clean}` : ''}`, video.id);
      } else {
        await store.updateVideo(video.id, { stage: 'script', status: 'sent_back', rewrites: video.rewrites, data: { notes } });
        await log('you', `Sent the video back${clean ? `: ${clean}` : ''}`, video.id);
      }
    } else {
      throw new Error('This video is not waiting for your review.');
    }
    // A note on a rejection or send-back may hold a lesson for every future video: the Analyst
    // drafts one on the next round, and it waits for your approval before joining the playbook.
    if (clean && decision === 'reject') await store.addLesson({ status: 'drafting', source: 'review', videoId: video.id, note: clean, stage: video.stage });
    return store.getVideo(video.id);
  }

  /**
   * Holds approved videos before anything is spent on making them (stage script or compliance), so
   * you can watch one finish before the rest go ahead, and lets them go again. A video in the middle
   * of a step can't be held until that step ends. Returns { changed, busy }.
   */
  const HOLDABLE = ['queued', 'sent_back', 'paused_cap'];
  async function holdVideos(videoIds, hold = true) {
    let changed = 0, busy = 0;
    for (const id of [...new Set(videoIds)].slice(0, 50)) {
      const v = await store.getVideo(String(id));
      if (!v || !['script', 'compliance'].includes(v.stage)) continue;
      if (hold && HOLDABLE.includes(v.status)) {
        await store.updateVideo(v.id, { status: 'held', data: { heldFrom: v.status } });
        await log('you', 'Put on hold', v.id);
        changed++;
      } else if (hold && v.status === 'working') busy++;
      else if (!hold && v.status === 'held') {
        await store.updateVideo(v.id, { status: HOLDABLE.includes(v.data.heldFrom) ? v.data.heldFrom : 'queued', data: { heldFrom: null } });
        await log('you', 'Let it go ahead', v.id);
        changed++;
      }
    }
    return { changed, busy };
  }

  /**
   * Sends videos that were already made (waiting for your final review, scheduled but not posted,
   * or set aside) back to the Strategist's desk as ideas, in today's main style. The made video, its
   * script and checks are cleared from the dashboard (files already in storage are left alone); the
   * idea, its hook and your notes stay. Returns how many went back.
   */
  async function returnToIdeas(videoIds) {
    const plan = await loadPlan();
    const made = ['final_review', 'scheduled', 'failed'];
    let back = 0;
    for (const id of [...new Set(videoIds)].slice(0, 50)) {
      const v = await store.getVideo(String(id));
      if (!v || !made.includes(v.stage)) continue;
      await store.updateVideo(v.id, {
        stage: 'idea_review', status: 'waiting_you', rewrites: 0,
        data: {
          style: plan.mainStyle, scenes: null, cta: null, character: null, characterUrl: null, setting: null, business: null,
          pictures: null, picturesPending: null, compliance: null, cartoon: null, take: null, captions: null, hashtags: null,
          durationSeconds: null, links: null, slot: null, platforms: null, previewUrl: null, videoSeconds: null, renderedAt: null,
          qc: null, qcFrames: null, qcAttempts: null, qcErrors: null, renderAttempts: null, renderStartedAt: null, budgetNeed: null,
          draft: null, editor: null, backdrops: null, music: null,
        },
      });
      back++;
    }
    if (back) await log('you', `Sent ${plural(back, 'finished video')} back to the Strategist's ideas, to be made again as ${STYLE_NAMES[plan.mainStyle].toLowerCase()}s`);
    return back;
  }

  /**
   * Has the Strategist rewrite waiting ideas as story ideas on the same topics (issue-first title and
   * hook, a story arc each, spread across the batch), and sets them to the story style. Cartoon ideas
   * keep their style. Returns how many were rewritten.
   */
  async function rewriteIdeasAsStories(videoIds) {
    const ideas = [];
    for (const id of [...new Set(videoIds)].slice(0, 30)) {
      const v = await store.getVideo(String(id));
      if (v && v.stage === 'idea_review' && v.data.style !== 'cartoon') ideas.push(v);
    }
    if (!ideas.length) return 0;
    await setAgent('strategist', 'working', `Rewriting ${plural(ideas.length, 'idea')} as stories`, 30);
    const out = await agents.restoryIdeas({
      budget, client, playbook: await loadPlaybook(store),
      ideas: ideas.map((v) => ({ title: v.title, service: v.service, industry: v.industry, hook: v.data.hook, shows: v.data.shows })),
    });
    let done = 0;
    const seen = new Set();
    for (const x of out) {
      const v = ideas[x.n - 1];
      if (seen.has(v.id)) continue;
      seen.add(v.id);
      await store.updateVideo(v.id, {
        title: String(x.title).slice(0, 120),
        data: { hook: String(x.hook).slice(0, 200), shows: String(x.shows || v.data.shows).slice(0, 400), arc: x.arc, hookStyle: x.hookStyle, style: 'story', format: '30 to 50 s story explainer' },
      });
      await log('strategist', `Rewritten as a story: "${String(x.title).slice(0, 120)}" (was "${v.title}")`, v.id);
      done++;
    }
    const waiting = (await store.listVideos({})).filter((v) => v.stage === 'idea_review').length;
    await setAgent('strategist', 'waiting', `${plural(waiting, 'idea')} waiting for your review`, 100);
    return done;
  }

  /** Approve several ideas at once (the "approve all" button). Returns how many were approved. */
  async function approveIdeas(videoIds) {
    let approved = 0;
    for (const id of [...new Set(videoIds)].slice(0, 30)) {
      const v = await store.getVideo(String(id));
      if (!v || v.stage !== 'idea_review') continue;
      await store.updateVideo(v.id, { stage: 'script', status: 'queued' });
      approved++;
    }
    if (approved) await log('you', `Approved ${plural(approved, 'idea')} at once`);
    return approved;
  }

  // ------------------------------------------------------------ the loop

  /**
   * One round of agent work. `worker` is the GitHub run, which keeps calling this (and rendering)
   * while videos are in progress; other callers (the dashboard) start that run when there is work.
   * Returns { done, inProgress, problems }: how many videos the agents can still move along, and
   * how many steps hit an error this round.
   */
  const LONG_STEP_START_MS = 30_000;
  async function tick({ budgetMs = 90_000, worker = false } = {}) {
    const started = Date.now();
    const done = [];
    let problems = 0;
    if (await isPaused()) {
      for (const a of ['strategist', 'scriptwriter', 'producer', 'compliance', 'publisher', 'analyst']) await setAgent(a, 'paused', 'Paused by you');
      return { paused: true, done };
    }
    if (!(await store.tryLock('tick', budgetMs + 210_000))) return { busy: true, done };
    try {
      const { day, hour } = localParts(now());
      const status = await budget.status();
      if (status.dailyStopped || status.monthlyStopped) {
        await onCap({ which: status.monthlyStopped ? 'monthly' : 'daily' }, 'strategist');
        return { capped: true, done };
      }

      // Learning first, so today's ideas already use it.
      for (const [step, what] of [[runAnalyst, 'update what performed best'], [draftLessons, 'draft lessons from your notes']]) {
        try {
          if (await step()) done.push(step === runAnalyst ? 'analyst' : 'lessons');
        } catch (error) {
          if (error instanceof CapReachedError) { await onCap(error, 'analyst'); return { capped: true, done }; }
          await log('analyst', `Could not ${what}: ${error.message}`);
          await setAgent('analyst', 'error', error.message);
        }
      }

      // Today's ideas, or the story editor's pass over ideas the Strategist has drafted.
      if ((hour >= IDEAS_HOUR && (await store.countIdeasForDay(day)) === 0) || (await ideaDrafts())) {
        try {
          let r = await proposeIdeas();
          // The editor's pass is a long call of its own: carry on in this round only if there is time.
          if (r === 'drafted' && Date.now() - started < budgetMs / 3) r = await proposeIdeas();
          done.push(r === 'drafted' ? 'ideas drafted' : 'ideas');
        } catch (error) {
          if (error instanceof CapReachedError) { await onCap(error, 'strategist'); return { capped: true, done }; }
          await log('strategist', `Could not plan ideas: ${error.message}`);
          await setAgent('strategist', 'error', error.message);
        }
      }

      const order = [
        ['script', writeScript, 'scriptwriter'],
        ['compliance', check, 'compliance'],
        ['produce', produce, 'producer'],
        ['qc', qualityCheck, 'compliance'],
        ['scheduled', publish, 'publisher'],
      ];
      let progressed = true;
      const failedThisRound = new Set(); // a step that failed waits for the next round instead of retrying at once
      while (progressed && Date.now() - started < budgetMs) {
        progressed = false;
        const videos = await store.listVideos({ sinceDay: day });
        for (const [stage, step, agentKey] of order) {
          if (Date.now() - started >= budgetMs) break;
          const video = videos.find((v) => v.stage === stage && !failedThisRound.has(v.id) && ['queued', 'sent_back', 'paused_cap', 'working', ...(stage === 'produce' ? ['waiting_budget', 'waiting_setup'] : [])].includes(v.status));
          if (!video) continue;
          // Writing or editing a story is one long Opus call (a few minutes at most): it starts only
          // early in a round, so it finishes inside the function's 300 s. The next round picks it up.
          if (stage === 'script' && video.data.style === 'story' && Date.now() - started > LONG_STEP_START_MS) continue;
          try {
            const moved = await step(video);
            if (moved === 'waiting') failedThisRound.add(video.id);
            else if (moved !== false) { progressed = true; done.push(`${agentKey}:${video.id}`); }
          } catch (error) {
            if (error instanceof CapReachedError) { await onCap(error, agentKey, video); return { capped: true, done }; }
            failedThisRound.add(video.id);
            problems++;
            await store.updateVideo(video.id, { status: 'queued' });
            await log(agentKey, `Hit a problem and will retry: ${error.message}`, video.id);
            await setAgent(agentKey, 'error', error.message, 0, video.id);
          }
        }
      }
      // Idle agents with nothing queued say so.
      const videos = await store.listVideos({ sinceDay: day });
      const waitingIdeas = videos.filter((v) => v.stage === 'idea_review').length;
      if (waitingIdeas) await setAgent('strategist', 'waiting', `${waitingIdeas} idea${waitingIdeas === 1 ? '' : 's'} waiting for your review`, 100);
      else if (hour < IDEAS_HOUR) await setAgent('strategist', 'idle', `Next ideas at ${IDEAS_HOUR}:00`);
      else if ((await store.countIdeasForDay(day)) > 0) await setAgent('strategist', 'idle', 'Today’s ideas are done');
      if (!videos.some((v) => v.stage === 'script')) await setAgent('scriptwriter', 'idle', 'Waiting for an approved idea');
      if (!videos.some((v) => v.stage === 'compliance' || v.stage === 'qc')) await setAgent('compliance', 'idle', 'Waiting for a script or a finished video');
      if (!videos.some((v) => v.stage === 'produce')) await setAgent('producer', 'idle', 'Waiting for a checked script');
      else if (videos.every((v) => v.stage !== 'produce' || v.status === 'waiting_budget')) await setAgent('producer', 'waiting', 'Cartoon waiting for budget');
      else if (videos.some((v) => v.stage === 'produce' && (v.status === 'render_queued' || v.status === 'rendering'))) await setAgent('producer', 'working', 'Waiting for the render', 80);
      if (!videos.some((v) => v.stage === 'scheduled')) await setAgent('publisher', 'idle', 'Waiting for an approved video');
      const proposed = (await store.listLessons({ statuses: ['proposed'] })).length;
      const learnedAt = await store.getSetting('analyst_learnings_at', null);
      if (proposed) await setAgent('analyst', 'waiting', `${plural(proposed, 'lesson')} waiting for your OK`, 100);
      else if (learnedAt) await setAgent('analyst', 'idle', `Learnings updated ${learnedAt.slice(0, 10)}`);
      else await setAgent('analyst', 'idle', `Starts reporting after ${LEARNING.analystMinPosts} posts have been live ${LEARNING.analystMinAgeDays} days`);
      // Videos the agents can still move along (not waiting for you, budget or setup).
      const inProgress = videos.filter((v) => ['script', 'compliance', 'produce', 'qc'].includes(v.stage) && !['waiting_budget', 'waiting_setup', 'paused_cap', 'waiting_you', 'held'].includes(v.status)).length
        + ((await ideaDrafts()) ? 1 : 0);
      if (worker) {
        // The GitHub run is alive and will keep going while there is work: no need to start another.
        await store.setSetting('render_dispatched_at', now().toISOString());
      } else if (inProgress) {
        // Start the GitHub run now (it keeps working, rendering and checking until these videos reach
        // your review) rather than waiting for GitHub's schedule, which runs late or not at all.
        try {
          const r = await startRender({ store, env, now });
          if (r.started) await log('producer', 'Started the agents’ run to finish the videos in progress');
        } catch (error) {
          await log('producer', `Could not start the agents’ run right away (${error.message}). The schedule will pick it up.`);
        }
      }
      return { done, inProgress, problems };
    } finally {
      await store.unlock('tick');
    }
  }

  return { tick, decide, approveIdeas, holdVideos, returnToIdeas, rewriteIdeasAsStories, setStyle, proposeIdeas, startWorker, qualityCheck, draftLessons, runAnalyst };
}
