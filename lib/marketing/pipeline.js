// Moves videos through the line:
//   idea_review (you) -> script -> compliance -> produce -> final_review (you) -> scheduled -> posted
// `tick()` runs on a schedule (and right after you approve something). It does as many steps as fit
// in its time budget, one video step at a time, and stops the moment the spending cap is reached.
import { randomUUID } from 'node:crypto';
import { DAILY_TARGET, EXTRA_IDEAS, IDEAS_HOUR, MAX_REWRITES } from './config.js';
import { localParts } from './time.js';
import { CapReachedError } from './budget.js';
import * as realAgents from './agents.js';
import * as realVoice from './voice.js';
import { startRender as realStartRender } from './render-trigger.js';
import * as realFal from './fal.js';

export const STAGE_NAMES = {
  idea_review: 'Your review 1', script: 'Script', compliance: 'Compliance', produce: 'Production',
  final_review: 'Your review 2', scheduled: 'Scheduled', posted: 'Posted', rejected: 'Rejected', failed: 'Needs attention',
};

const SLOTS = ['09:00', '10:30', '12:00', '13:30', '15:00', '16:30', '18:00', '19:30', '20:30', '21:30'];
const INSTAGRAM_PER_DAY = 4;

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

  // ------------------------------------------------------------ steps

  async function proposeIdeas() {
    const { day } = localParts(now());
    const count = DAILY_TARGET + EXTRA_IDEAS;
    await setAgent('strategist', 'working', `Planning ${count} ideas for today`, 20);
    const recentTitles = await store.recentTitles(40);
    const learnings = await store.getSetting('analyst_learnings', '');
    const ideas = await agents.strategist({ budget, count, recentTitles, learnings, client });
    for (const idea of ideas) {
      const id = randomUUID();
      await store.createVideo({
        id, code: agents.newVideoCode(), stage: 'idea_review', status: 'waiting_you', title: idea.title,
        service: idea.service, industry: idea.industry, createdDay: day,
        data: { hook: idea.hook, shows: idea.shows, format: idea.format, notes: [] },
      });
    }
    await log('strategist', `Proposed ${ideas.length} ideas for your review`);
    await setAgent('strategist', 'waiting', `${ideas.length} ideas waiting for your review`, 100);
  }

  async function writeScript(video) {
    await store.updateVideo(video.id, { status: 'working' });
    await setAgent('scriptwriter', 'working', video.title, 30, video.id);
    await log('scriptwriter', video.rewrites ? 'Rewriting the script after review notes' : 'Started the script', video.id);
    const s = await agents.scriptwriter({ budget, video, client });
    const links = { instagram: agents.auditLink(video.code, 'instagram'), tiktok: agents.auditLink(video.code, 'tiktok'), youtube: agents.auditLink(video.code, 'youtube') };
    await store.updateVideo(video.id, {
      stage: 'compliance', status: 'queued',
      data: { scenes: s.scenes, captions: s.captions, hashtags: s.hashtags, durationSeconds: s.durationSeconds, links },
    });
    await log('scriptwriter', `Finished the script and captions (about ${s.durationSeconds} s)`, video.id);
    await setAgent('scriptwriter', 'idle', 'Waiting for the next approved idea');
  }

  async function check(video) {
    await store.updateVideo(video.id, { status: 'working' });
    await setAgent('compliance', 'working', `Checking: ${video.title}`, 50, video.id);
    // Compare only with videos you approved (not with today's other pending ideas).
    const recentTitles = await store.recentTitles(60, { approvedOnly: true });
    const result = await agents.compliance({ budget, video, recentTitles, client });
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
    await pass();
    // Most lines finish in a few seconds: check back briefly before handing over to the next round.
    for (let wait = 0; wait < 6 && scenes.some((x) => !x.audioUrl); wait++) {
      await sleep(3000);
      await pass();
    }
    const done = scenes.filter((s) => s.audioUrl).length;
    await store.updateVideo(video.id, { status: 'queued', data: { scenes } });
    await setAgent('producer', 'working', `Recording voiceover: ${done} of ${scenes.length} lines ready`, 20 + Math.round((done / Math.max(1, scenes.length)) * 50), video.id);
    if (done < scenes.length) return 'waiting';
    await store.updateVideo(video.id, { status: 'render_queued' });
    await log('producer', 'Voiceover done. Queued for rendering', video.id);
    await setAgent('producer', 'working', 'Waiting for the render', 75, video.id);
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

  async function decide(videoId, decision, note = '') {
    const video = await store.getVideo(videoId);
    if (!video) throw new Error('That video no longer exists.');
    const clean = String(note || '').trim().slice(0, 500);
    const notes = clean ? [...(video.data.notes || []), { from: 'You', forScript: true, text: clean }] : video.data.notes || [];

    if (video.stage === 'idea_review') {
      if (decision === 'approve') {
        await store.updateVideo(video.id, { stage: 'script', status: 'queued', data: { notes } });
        await log('you', `Approved the idea${clean ? ' with a note' : ''}`, video.id);
      } else {
        await store.updateVideo(video.id, { stage: 'rejected', status: 'done', data: { notes } });
        await log('you', 'Rejected the idea', video.id);
      }
    } else if (video.stage === 'final_review') {
      if (decision === 'approve') {
        const [slot] = await nextSlots(1);
        const { day } = localParts(now());
        const scheduledToday = (await store.listVideos({ sinceDay: day })).filter((v) => (v.stage === 'scheduled' || v.stage === 'posted') && v.data.platforms?.includes('instagram')).length;
        const platforms = scheduledToday < INSTAGRAM_PER_DAY ? ['instagram', 'tiktok', 'youtube'] : ['tiktok', 'youtube'];
        await store.updateVideo(video.id, { stage: 'scheduled', status: 'queued', data: { slot: slot || null, platforms } });
        await log('you', `Approved the final video${slot ? ` for ${slot.slice(11)}` : ''}`, video.id);
      } else {
        await store.updateVideo(video.id, { stage: 'script', status: 'sent_back', rewrites: video.rewrites, data: { notes } });
        await log('you', `Sent the video back${clean ? `: ${clean}` : ''}`, video.id);
      }
    } else {
      throw new Error('This video is not waiting for your review.');
    }
    return store.getVideo(video.id);
  }

  // ------------------------------------------------------------ the loop

  async function tick({ budgetMs = 45_000 } = {}) {
    const started = Date.now();
    const done = [];
    if (await isPaused()) {
      for (const a of ['strategist', 'scriptwriter', 'producer', 'compliance', 'publisher', 'analyst']) await setAgent(a, 'paused', 'Paused by you');
      return { paused: true, done };
    }
    if (!(await store.tryLock('tick', budgetMs + 15_000))) return { busy: true, done };
    try {
      const { day, hour } = localParts(now());
      const status = await budget.status();
      if (status.dailyStopped || status.monthlyStopped) {
        await onCap({ which: status.monthlyStopped ? 'monthly' : 'daily' }, 'strategist');
        return { capped: true, done };
      }

      if (hour >= IDEAS_HOUR && (await store.countIdeasForDay(day)) === 0) {
        try {
          await proposeIdeas();
          done.push('ideas');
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
        ['scheduled', publish, 'publisher'],
      ];
      let progressed = true;
      const failedThisRound = new Set(); // a step that failed waits for the next round instead of retrying at once
      while (progressed && Date.now() - started < budgetMs) {
        progressed = false;
        const videos = await store.listVideos({ sinceDay: day });
        for (const [stage, step, agentKey] of order) {
          if (Date.now() - started >= budgetMs) break;
          const video = videos.find((v) => v.stage === stage && !failedThisRound.has(v.id) && ['queued', 'sent_back', 'paused_cap', 'working'].includes(v.status));
          if (!video) continue;
          try {
            const moved = await step(video);
            if (moved === 'waiting') failedThisRound.add(video.id);
            else if (moved !== false) { progressed = true; done.push(`${agentKey}:${video.id}`); }
          } catch (error) {
            if (error instanceof CapReachedError) { await onCap(error, agentKey, video); return { capped: true, done }; }
            failedThisRound.add(video.id);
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
      if (!videos.some((v) => v.stage === 'compliance')) await setAgent('compliance', 'idle', 'Waiting for a script');
      if (!videos.some((v) => v.stage === 'produce')) await setAgent('producer', 'idle', 'Waiting for a checked script');
      else if (videos.some((v) => v.stage === 'produce' && (v.status === 'render_queued' || v.status === 'rendering'))) await setAgent('producer', 'working', 'Waiting for the render', 80);
      if (!videos.some((v) => v.stage === 'scheduled')) await setAgent('publisher', 'idle', 'Waiting for an approved video');
      await setAgent('analyst', 'idle', 'Starts reporting after the first posts go live');
      // Anything waiting for a render or a voice line? Start the GitHub run now (it renders and runs
      // another agent round) rather than waiting for GitHub's schedule.
      if (videos.some((v) => v.stage === 'produce' && (v.status === 'render_queued' || (v.data.scenes || []).some((x) => x.voiceJob)))) {
        try {
          const r = await startRender({ store, env, now });
          if (r.started) await log('producer', 'Started the video render');
        } catch (error) {
          await log('producer', `Could not start the render right away (${error.message}). The schedule will pick it up.`);
        }
      }
      return { done };
    } finally {
      await store.unlock('tick');
    }
  }

  return { tick, decide, proposeIdeas };
}
