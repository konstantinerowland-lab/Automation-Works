// The render queue between the dashboard and the GitHub Action that renders videos.
// The Action asks for jobs (with a short-lived upload token for each video), renders them with
// Remotion, uploads the MP4 straight to the public "videos" Blob store, then reports back.
import { generateClientTokenFromReadWriteToken } from '@vercel/blob/client';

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
      out.push({
        id: v.id, code: v.code, title: v.title, service: v.service, industry: v.industry, pathname, uploadToken,
        scenes: (v.data.scenes || []).map((s) => ({ voiceover: s.voiceover, onScreen: s.onScreen, visualType: s.visualType || 'checklist', items: s.items || [], audioUrl: s.audioUrl || null })),
      });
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

  async function done(id, { url, seconds }) {
    const v = await store.getVideo(id);
    if (!v || v.stage !== 'produce') throw new Error('That video is not being rendered.');
    if (typeof url !== 'string' || !/^https:\/\/[^/]+\.public\.blob\.vercel-storage\.com\//.test(url)) throw new Error('Unexpected video address.');
    const secs = Math.round(Number(seconds) || 0);
    await store.updateVideo(id, { stage: 'final_review', status: 'waiting_you', data: { previewUrl: url, videoSeconds: secs, renderedAt: now().toISOString() } });
    await log(`Finished the video (${secs} s). Ready for your review`, id);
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
