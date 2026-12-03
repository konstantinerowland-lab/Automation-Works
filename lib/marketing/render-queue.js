// The render queue between the dashboard and the GitHub Action that renders videos.
// The Action asks for jobs (with a short-lived upload token for each video), renders them with
// Remotion, uploads the MP4 straight to the public "videos" Blob store, then reports back.
// It also uploads a few still frames of every shot, which the quality check looks at before the
// video reaches your review.
import { generateClientTokenFromReadWriteToken } from '@vercel/blob/client';
import { QC } from './config.js';
import { SHARE_TRADES, spoken } from './story.js';
import { pickSets } from './story-sets.js';
import { STORY, isHttpsUrl } from './styles.js';
import { isStoryTrack } from './music.js';

/** Each scene's sets in order, so a scene without its own doesn't open on the picture the last one used. */
function storySets(scenes, industry) {
  let prev = '';
  return scenes.map((s) => {
    const sets = pickSets(s, industry, prev);
    prev = sets[0];
    return sets;
  });
}

const BLOB_URL = /^https:\/\/[^/]+\.public\.blob\.vercel-storage\.com\//;
const FRAME_AT = ['start', 'middle', 'end'];

const STALE_MS = 40 * 60 * 1000; // a render "in progress" for longer than this is retried
const MAX_ATTEMPTS = 3;

export function createRenderQueue({ store, now = () => new Date(), env = process.env, generateToken = generateClientTokenFromReadWriteToken }) {
  const log = (text, videoId) => store.addEvent({ agent: 'producer', text, videoId });

  /** Claim up to `limit` videos that are ready to render. */
  async function jobs({ limit = 3 } = {}) {
    const t = now().getTime();
    const videos = (await store.listVideos({ sinceDay: '9999' })).filter((v) => v.stage === 'produce' && (
      v.status === 'render_queued' || (v.status === 'rendering' && t - Date.parse(v.data.renderStartedAt || 0) > STALE_MS)
    )).slice(0, limit);
    const out = [];
    for (const v of videos) {
      const attempts = (v.data.renderAttempts || 0) + 1;
      await store.updateVideo(v.id, { status: 'rendering', data: { renderStartedAt: now().toISOString(), renderAttempts: attempts } });
      await store.setAgent('producer', { status: 'working', task: `Rendering: ${v.title}`, progress: 85, videoId: v.id });
      const pathname = `videos/${v.code}-${attempts}.mp4`;
      const uploadToken = await generateToken({
        token: env.VIDEOS_READ_WRITE_TOKEN, pathname, allowedContentTypes: ['video/mp4'],
        maximumSizeInBytes: 80 * 1024 * 1024, validUntil: t + 60 * 60 * 1000, addRandomSuffix: false, allowOverwrite: true,
      });
      // One upload token per still frame (a token is tied to one file name).
      const frameUploads = [];
      const sceneCount = (v.data.scenes || []).length;
      for (let scene = 1; scene <= sceneCount; scene++) {
        for (const at of FRAME_AT.slice(0, QC.framesPerShot)) {
          const framePath = `frames/${v.code}-${attempts}-s${scene}-${at}.jpg`;
          frameUploads.push({
            scene, at, pathname: framePath,
            uploadToken: await generateToken({
              token: env.VIDEOS_READ_WRITE_TOKEN, pathname: framePath, allowedContentTypes: ['image/jpeg'],
              maximumSizeInBytes: 3 * 1024 * 1024, validUntil: t + 60 * 60 * 1000, addRandomSuffix: false, allowOverwrite: true,
            }),
          });
        }
      }
      const style = ['cartoon', 'story'].includes(v.data.style) ? v.data.style : 'explainer';
      const houseTrack = await store.getSetting('cartoon_music_url', '');
      const common = { id: v.id, code: v.code, title: v.title, service: v.service, industry: v.industry, pathname, uploadToken, frameUploads, style };
      const storyMusic = () => ({ url: isHttpsUrl(env.MARKETING_STORY_MUSIC_URL) ? env.MARKETING_STORY_MUSIC_URL : (isStoryTrack(v.data.music) ? v.data.music : STORY.music), volume: STORY.musicVolume });
      if (style === 'story' && v.data.visualPlan?.beats?.length) {
        // Directed for the stage template: the plan carries everything the sequence draws.
        out.push({ ...common, composition: 'StageStory', plan: { ...v.data.visualPlan, music: storyMusic() } });
      } else if (style === 'story') {
        const sets = storySets(v.data.scenes || [], v.industry);
        // Music sits well under the narrator and rises only where nobody is speaking (the template ducks it).
        out.push({
          ...common, composition: 'StoryExplainer', business: v.data.business || '', pictures: v.data.pictures || {},
          trades: SHARE_TRADES[v.industry] || SHARE_TRADES['Restaurants and takeout'],
          scenes: (v.data.scenes || []).map((s, i) => ({
            kind: s.kind, voiceover: s.voiceover || '', spoken: spoken(s.voiceover), label: s.label || '', lines: s.lines || [],
            count: s.count || 0, amount: s.amount || 0, audioUrl: s.audioUrl || null, audioFrom: s.audioFrom ?? null, voiceSeconds: s.voiceSeconds || null,
            backdrop: s.backdrop || '',
            // The sets the scene cuts between; scripts written before sets existed get them from their words.
            sets: sets[i],
          })),
          // The owner's link replaces every bed; otherwise the story's own pick from the rotation.
          music: storyMusic(),
        });
      } else if (style === 'cartoon') {
        const c = v.data.cartoon || {};
        out.push({
          ...common, composition: 'CartoonEpisode',
          scenes: (v.data.scenes || []).map((s) => ({ voiceover: s.voiceover || '', onScreen: s.onScreen || '', visualType: s.visualType || 'none', items: s.items || [], clipUrl: s.clipUrl, audioUrl: s.audioUrl || null, voiceSeconds: s.voiceSeconds || null })),
          cta: { text: v.data.cta || '', audioUrl: c.ctaUrl || null, seconds: c.ctaSeconds || null },
          music: c.musicUrl ? { url: c.musicUrl } : null,
        });
      } else {
        const character = v.data.characterUrl ? { url: v.data.characterUrl } : null;
        const scenes = v.data.scenes || [];
        out.push({
          ...common, composition: 'ServiceDemoV2', format: 'explainer',
          scenes: scenes.map((s, i) => ({
            voiceover: s.voiceover, onScreen: s.onScreen, visualType: s.visualType || 'checklist', items: s.items || [], audioUrl: s.audioUrl || null,
            background: null,
            // The character worries in the first scene and is relieved by the last.
            character: character && s.visualType !== 'cta' ? { ...character, mood: i === 0 ? 'stressed' : i >= scenes.length - 2 ? 'happy' : 'neutral' } : null,
          })),
          music: /^https:\/\//.test(houseTrack || '') ? { url: houseTrack, volume: 0.1 } : null,
        });
      }
    }
    return out;
  }

  /** How many videos are waiting to render (does not claim them). */
  async function pending() {
    const t = now().getTime();
    return (await store.listVideos({ sinceDay: '9999' })).filter((v) => v.stage === 'produce' && (
      v.status === 'render_queued' || (v.status === 'rendering' && t - Date.parse(v.data.renderStartedAt || 0) > STALE_MS)
    )).length;
  }

  /**
   * The render finished. With frames, the video goes to the shot check first; without them (an older
   * render script, or frames that failed to upload) it goes straight to your review as before.
   */
  async function done(id, { url, seconds, frames }) {
    const v = await store.getVideo(id);
    if (!v || v.stage !== 'produce') throw new Error('That video is not being rendered.');
    if (typeof url !== 'string' || !BLOB_URL.test(url)) throw new Error('Unexpected video address.');
    const secs = Math.round(Number(seconds) || 0);
    const sceneCount = (v.data.scenes || []).length;
    const qcFrames = (Array.isArray(frames) ? frames : [])
      .filter((f) => f && Number.isInteger(f.scene) && f.scene >= 1 && f.scene <= sceneCount && typeof f.url === 'string' && BLOB_URL.test(f.url))
      .slice(0, sceneCount * QC.framesPerShot)
      .map((f) => ({ scene: f.scene, at: FRAME_AT.includes(f.at) ? f.at : '', url: f.url }));
    const base = { previewUrl: url, videoSeconds: secs, renderedAt: now().toISOString(), qcFrames };
    if (qcFrames.length) {
      await store.updateVideo(id, { stage: 'qc', status: 'queued', data: base });
      await log(`Finished the video (${secs} s). Checking each shot before your review`, id);
    } else {
      await store.updateVideo(id, { stage: 'final_review', status: 'waiting_you', data: base });
      await log(`Finished the video (${secs} s). Ready for your review`, id);
    }
    await store.setAgent('producer', { status: 'idle', task: 'Waiting for the next checked script', progress: 0 });
    return store.getVideo(id);
  }

  async function failed(id, message) {
    const v = await store.getVideo(id);
    if (!v || v.stage !== 'produce') return null;
    const give = (v.data.renderAttempts || 0) >= MAX_ATTEMPTS;
    await store.updateVideo(id, give ? { stage: 'failed', status: 'done' } : { status: 'render_queued' });
    await log(give ? `The render failed ${MAX_ATTEMPTS} times and was set aside: ${String(message).slice(0, 160)}` : `The render failed and will be retried: ${String(message).slice(0, 160)}`, id);
    return store.getVideo(id);
  }

  return { jobs, pending, done, failed };
}
