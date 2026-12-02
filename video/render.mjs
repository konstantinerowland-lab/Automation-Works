// Renders queued dashboard videos with Remotion, uploads them, and reports back.
// Run by .github/workflows/marketing-tick.yml with SITE_URL and CRON_SECRET set.
//   node render.mjs            render every queued job
//   node render.mjs --sample   render the built-in sample to out/sample.mp4 (no network calls except the browser download)
import { mkdir, readFile, stat, cp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition, ensureBrowser } from '@remotion/renderer';
import { put } from '@vercel/blob/client';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const FPS = 30;
const SITE = (process.env.SITE_URL || 'https://www.automationworks.ca').replace(/\/$/, '');
const SECRET = process.env.CRON_SECRET;

/** Length of a WAV file in seconds, read from its header. */
export function wavSeconds(buf) {
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') return null;
  let off = 12, byteRate = 0;
  while (off + 8 <= buf.length) {
    const id = buf.toString('ascii', off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    if (id === 'fmt ') byteRate = buf.readUInt32LE(off + 16);
    if (id === 'data') return byteRate ? Math.min(size, buf.length - off - 8) / byteRate : null;
    off += 8 + size + (size % 2);
  }
  return null;
}

const CLIP_FRAMES = 4 * FPS; // cartoon shots are 4 s clips
const estimateFrames = (text) => Math.max(75, Math.round((text.trim().split(/\s+/).length / 2.6) * FPS) + 18);

async function sceneFrames(scene) {
  if (!scene.audioUrl) return estimateFrames(scene.voiceover);
  const res = await fetch(scene.audioUrl);
  if (!res.ok) throw new Error(`Could not download the voiceover (${res.status})`);
  const secs = wavSeconds(Buffer.from(await res.arrayBuffer()));
  return secs ? Math.ceil(secs * FPS) + 14 : estimateFrames(scene.voiceover);
}

async function api(action, body) {
  const res = await fetch(`${SITE}/api/marketing/${action}/`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${SECRET}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${action} failed (${res.status}): ${data.error || ''}`);
  return data;
}

async function renderOne(serveUrl, props, outFile, id = 'ServiceDemo') {
  const composition = await selectComposition({ serveUrl, id, inputProps: props });
  await renderMedia({ composition, serveUrl, codec: 'h264', outputLocation: outFile, inputProps: props, crf: 20, audioCodec: 'aac', concurrency: 4 });
  return { seconds: composition.durationInFrames / FPS, composition };
}

/** Where in a shot each sampled still is taken (share of the shot's length, after its entrance animation). */
const STILL_AT = { start: 0.2, middle: 0.5, end: 0.9 };

/**
 * Half-size JPEG stills of every shot for the quality check, uploaded with the tokens the dashboard
 * handed out. Any failure here only means the check is skipped; the video itself is still delivered.
 */
async function renderShotStills(serveUrl, composition, props, job) {
  const starts = [];
  let from = 0;
  for (const s of props.scenes) { starts.push(from); from += s.frames; }
  const frames = [];
  for (const u of job.frameUploads || []) {
    const scene = props.scenes[u.scene - 1];
    if (!scene) continue;
    const frame = Math.min(composition.durationInFrames - 1, starts[u.scene - 1] + Math.floor(scene.frames * (STILL_AT[u.at] ?? 0.5)));
    const output = join(tmpdir(), `${job.code}-s${u.scene}-${u.at}.jpg`);
    await renderStill({ composition, serveUrl, output, inputProps: props, frame, imageFormat: 'jpeg', jpegQuality: 80, scale: 0.5 });
    const blob = await put(u.pathname, await readFile(output), { access: 'public', token: u.uploadToken, contentType: 'image/jpeg' });
    frames.push({ scene: u.scene, at: u.at, url: blob.url });
  }
  return frames;
}

async function main() {
  const sample = process.argv.includes('--sample');
  let jobs = [];
  if (!sample) {
    if (!SECRET) throw new Error('CRON_SECRET is not set');
    jobs = (await api('render-jobs')).jobs || [];
    console.log(`${jobs.length} video(s) to render.`);
    if (!jobs.length) return;
  }
  await ensureBrowser();
  // The template's own assets (sound effects) live in video/public; the site's fonts are copied in.
  await cp(join(HERE, '../public/fonts'), join(HERE, 'public/fonts'), { recursive: true });
  const serveUrl = await bundle({ entryPoint: join(HERE, 'src/index.ts'), publicDir: join(HERE, 'public') });

  if (sample) {
    await mkdir(join(HERE, 'out'), { recursive: true });
    const out = join(HERE, 'out/sample.mp4');
    const composition = await selectComposition({ serveUrl, id: 'ServiceDemo' });
    await renderMedia({ composition, serveUrl, codec: 'h264', outputLocation: out, crf: 20 });
    console.log(`Sample rendered: ${out} (${(composition.durationInFrames / FPS).toFixed(1)} s, ${((await stat(out)).size / 1e6).toFixed(1)} MB)`);
    return;
  }

  for (const job of jobs) {
    try {
      const scenes = [];
      let props;
      if (job.composition === 'CartoonEpisode') {
        // A shot lasts its 4 s clip, or longer if its narration needs it (the clip then plays slower).
        for (const s of job.scenes) scenes.push({ ...s, frames: Math.max(CLIP_FRAMES, s.voiceSeconds ? Math.ceil(s.voiceSeconds * FPS) + 12 : 0) });
        const ctaFrames = Math.max(90, job.cta?.seconds ? Math.ceil(job.cta.seconds * FPS) + 30 : 0);
        props = { title: job.title, service: job.service, industry: job.industry, scenes, cta: { ...job.cta, frames: ctaFrames }, music: job.music };
      } else {
        for (const s of job.scenes) scenes.push({ ...s, audioUrl: s.audioUrl || undefined, frames: await sceneFrames(s) });
        props = job.composition === 'ServiceDemoV2'
          ? { format: job.format || 'explainer', title: job.title, service: job.service, industry: job.industry, scenes, music: job.music || null }
          : { title: job.title, service: job.service, industry: job.industry, scenes };
      }
      const outFile = join(tmpdir(), `${job.code}.mp4`);
      const { seconds, composition } = await renderOne(serveUrl, props, outFile, job.composition || 'ServiceDemo');
      const blob = await put(job.pathname, await readFile(outFile), { access: 'public', token: job.uploadToken, contentType: 'video/mp4', multipart: true });
      const frames = await renderShotStills(serveUrl, composition, props, job).catch((error) => {
        console.error(`Stills for the shot check failed for ${job.code} (the check will be skipped):`, error?.message || error);
        return [];
      });
      await api('render-done', { id: job.id, url: blob.url, seconds, frames });
      console.log(`Rendered ${job.code} (${seconds.toFixed(1)} s)`);
    } catch (error) {
      console.error(`Render failed for ${job.code}:`, error?.message || error);
      await api('render-failed', { id: job.id, error: String(error?.message || error) }).catch(() => {});
    }
  }
}

main().catch((error) => { console.error(error?.message || error); process.exit(1); });
