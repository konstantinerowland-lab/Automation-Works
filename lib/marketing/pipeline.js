// Moves videos through the line:
//   idea_review (you) -> script -> compliance -> produce -> qc -> final_review (you) -> scheduled -> posted
// A shot that fails the quality check (qc) is rewritten and re-made once (back through compliance and
// production) before it reaches you. Every agent reads the playbook of lessons (lessons.js).
// `tick()` runs on a schedule (and right after you approve something). It does as many steps as fit
// in its time budget, one video step at a time, and stops the moment the spending cap is reached.
import { randomUUID } from 'node:crypto';
import { DAILY_TARGET, EXTRA_IDEAS, IDEAS_HOUR, MAX_REWRITES, MODELS, QC, LEARNING } from './config.js';
import { localParts } from './time.js';
import { CapReachedError, claudeMaxMicros, imageMaxMicros } from './budget.js';
import { loadPlaybook, cleanLesson } from './lessons.js';
import * as realAgents from './agents.js';
import * as realVoice from './voice.js';
import { startRender as realStartRender } from './render-trigger.js';
import * as realFal from './fal.js';

export const STAGE_NAMES = {
  idea_review: 'Your review 1', script: 'Script', compliance: 'Compliance', produce: 'Production', qc: 'Shot check',
  final_review: 'Your review 2', scheduled: 'Scheduled', posted: 'Posted', rejected: 'Rejected', failed: 'Needs attention',
};

const SLOTS = ['09:00', '10:30', '12:00', '13:30', '15:00', '16:30', '18:00', '19:30', '20:30', '21:30'];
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

  // ------------------------------------------------------------ steps

  async function proposeIdeas() {
    const { day } = localParts(now());
    const count = DAILY_TARGET + EXTRA_IDEAS;
    await setAgent('strategist', 'working', `Planning ${count} ideas for today`, 20);
    const recentTitles = await store.recentTitles(40);
    const learnings = await store.getSetting('analyst_learnings', '');
    const playbook = await loadPlaybook(store);
    const ideas = await agents.strategist({ budget, count, recentTitles, learnings, playbook, client });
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
    const s = await agents.scriptwriter({ budget, video, playbook: await loadPlaybook(store), client });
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

  // ------------------------------------------------------------ quality check (after rendering)

  /** Worst-case cost of redoing `failedCount` shots: rewrite, rules check, new voice lines, second check. */
  function redoMaxMicros(failedCount, imageCount) {
    return claudeMaxMicros(MODELS.scriptwriter, 14000, 3000)
      + claudeMaxMicros(MODELS.compliance, 14000, 2000)
      + failedCount * voice.voiceCostMicros('x'.repeat(400))
      + claudeMaxMicros(MODELS.qc, 14000, 2500) + imageMaxMicros(MODELS.qc, imageCount, QC.imageMaxTokens);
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
      fits = redoMaxMicros(failed.length, shots.length * QC.framesPerShot) <= left;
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
      scenes[scene - 1] = { ...fields, ...(old.audioUrl && fields.voiceover === old.voiceover ? { audioUrl: old.audioUrl } : {}) };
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
      } else {
        await store.updateVideo(video.id, { stage: 'script', status: 'sent_back', rewrites: video.rewrites, data: { notes } });
        await log('you', `Sent the video back${clean ? `: ${clean}` : ''}`, video.id);
      }
    } else {
      throw new Error('This video is not waiting for your review.');
    }
    // A note on a rejection or send-back may hold a lesson for every future video: the Analyst
    // drafts one on the next round, and it waits for your approval before joining the playbook.
    if (clean && decision !== 'approve') await store.addLesson({ status: 'drafting', source: 'review', videoId: video.id, note: clean, stage: video.stage });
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
      if (!videos.some((v) => v.stage === 'compliance' || v.stage === 'qc')) await setAgent('compliance', 'idle', 'Waiting for a script or a finished video');
      if (!videos.some((v) => v.stage === 'produce')) await setAgent('producer', 'idle', 'Waiting for a checked script');
      else if (videos.some((v) => v.stage === 'produce' && (v.status === 'render_queued' || v.status === 'rendering'))) await setAgent('producer', 'working', 'Waiting for the render', 80);
      if (!videos.some((v) => v.stage === 'scheduled')) await setAgent('publisher', 'idle', 'Waiting for an approved video');
      const proposed = (await store.listLessons({ statuses: ['proposed'] })).length;
      const learnedAt = await store.getSetting('analyst_learnings_at', null);
      if (proposed) await setAgent('analyst', 'waiting', `${plural(proposed, 'lesson')} waiting for your OK`, 100);
      else if (learnedAt) await setAgent('analyst', 'idle', `Learnings updated ${learnedAt.slice(0, 10)}`);
      else await setAgent('analyst', 'idle', `Starts reporting after ${LEARNING.analystMinPosts} posts have been live ${LEARNING.analystMinAgeDays} days`);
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

  return { tick, decide, proposeIdeas, qualityCheck, draftLessons, runAnalyst };
}
