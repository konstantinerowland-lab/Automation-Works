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

// Story scenes last as long as their narration (with a floor so each animation has room). Same
// numbers as storyFrames() in src/StoryExplainer.tsx.
const STORY_MIN = { tally: 100, checkout: 86, receipt: 80, pile: 80, chat: 84, texts: 84, share: 84, call: 76, number: 66 };
/**
 * Length of an MP3 in seconds from its frame headers (constant bit rate, as the narrators return),
 * for narration lines that came without a length.
 */
function mp3Seconds(buf) {
  let i = 0;
  if (buf.slice(0, 3).toString() === 'ID3') i = 10 + ((buf[6] & 0x7f) << 21 | (buf[7] & 0x7f) << 14 | (buf[8] & 0x7f) << 7 | (buf[9] & 0x7f));
  const KBPS = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
  for (; i < Math.min(buf.length - 4, i + 10000); i++) {
    if (buf[i] === 0xff && (buf[i + 1] & 0xe6) === 0xe2) {
      const kbps = KBPS[buf[i + 2] >> 4];
      if (kbps) return ((buf.length - i) * 8) / (kbps * 1000);
    }
  }
  return 0;
}
async function measureVoice(s) {
  if (s.voiceSeconds || !s.audioUrl) return s;
  const res = await fetch(s.audioUrl);
  if (!res.ok) throw new Error(`Could not download a narration line (${res.status})`);
  const secs = mp3Seconds(Buffer.from(await res.arrayBuffer()));
  return { ...s, voiceSeconds: secs > 0 ? Math.round(secs * 1000) / 1000 : null };
}

const storyFrames = (s) => {
  const words = String(s.spoken || s.voiceover || '').replace(/[[\]]/g, '').trim().split(/\s+/).filter(Boolean).length;
  const voice = s.voiceSeconds ? Math.ceil(s.voiceSeconds * FPS) + 10 : Math.round((words / 2.6) * FPS) + 16;
  return Math.max(STORY_MIN[s.kind] || 60, voice);
};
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
  const editorial = props.sequence === 'editorial-demand';
  const chromiumOptions = editorial ? { gl: process.platform === 'linux' ? 'swiftshader' : 'angle' } : undefined;
  const composition = await selectComposition({ serveUrl, id, inputProps: props, chromiumOptions });
  await renderMedia({ composition, serveUrl, codec: 'h264', outputLocation: outFile, inputProps: props, crf: 20, audioCodec: 'aac', concurrency: editorial ? 2 : 4, chromiumOptions });
  return { seconds: composition.durationInFrames / FPS, composition };
}

/** Where in a shot each sampled still is taken (share of the shot's length, after its entrance animation). */
const STILL_AT = { start: 0.2, middle: 0.5, end: 0.9 };
/** Story scenes settle after the camera arrives, so their first still is taken a little later. */
const STORY_STILL_AT = { start: 0.38, middle: 0.62, end: 0.93 };

/**
 * Where each script scene plays: back to back for the scene templates; for the stage, the beat that
 * plays the scene (beats run back to back, each as long as its stretch of narration). A scene no beat
 * plays has no frames (its stills are skipped).
 */
function sceneSpans(compositionId, props) {
  const spans = [];
  let from = 0;
  if (compositionId === 'StageStory') {
    for (const b of props.beats) {
      const frames = Math.round((b.audio.to - b.audio.from + Math.min(1.5, Math.max(0, b.hold || 0))) * FPS);
      if (Number.isInteger(b.scene)) spans[b.scene] = { start: from, frames };
      from += frames;
    }
    return spans;
  }
  for (const s of props.scenes) { spans.push({ start: from, frames: s.frames }); from += s.frames; }
  return spans;
}

/**
 * Half-size JPEG stills of every shot for the quality check, uploaded with the tokens the dashboard
 * handed out. Any failure here only means the check is skipped; the video itself is still delivered.
 */
async function renderShotStills(serveUrl, composition, props, job) {
  const spans = sceneSpans(composition.id, props);
  const frames = [];
  for (const u of job.frameUploads || []) {
    const span = spans[u.scene - 1];
    if (!span?.frames) continue;
    const at = (composition.id === 'StageStory' || composition.id === 'StoryExplainer' ? STORY_STILL_AT : STILL_AT)[u.at] ?? 0.5;
    const frame = Math.min(composition.durationInFrames - 1, span.start + Math.floor(span.frames * at));
    const output = join(tmpdir(), `${job.code}-s${u.scene}-${u.at}.jpg`);
    await renderStill({ composition, serveUrl, output, inputProps: props, frame, imageFormat: 'jpeg', jpegQuality: 80, scale: 0.5, chromiumOptions: props.sequence === 'editorial-demand' ? { gl: process.platform === 'linux' ? 'swiftshader' : 'angle' } : undefined });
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
    // node render.mjs --sample [CompositionId]   (default: the story explainer). Also writes a still
    // of every scene to out/stills/ so the look can be checked without watching the video.
    const id = process.argv[process.argv.indexOf('--sample') + 1]?.match(/^[A-Z]\w+$/)?.[0] || 'StoryExplainer';
    await mkdir(join(HERE, 'out/stills'), { recursive: true });
    const out = join(HERE, `out/sample-${id}.mp4`);
    let composition = await selectComposition({ serveUrl, id });
    // --voices file.json: { voices: [{ url, seconds, from? }] per scene, music?: { url, volume } } to hear the
    // sample with real narration (scenes are then timed by their lines, as in production).
    const voicesAt = process.argv.indexOf('--voices');
    let inputProps;
    if (voicesAt > 0) {
      const v = JSON.parse(await readFile(process.argv[voicesAt + 1], 'utf8'));
      inputProps = { ...composition.props, music: v.music || composition.props.music,
        scenes: composition.props.scenes.map((s, i) => ({ ...s, frames: 0, audioUrl: v.voices[i]?.url, audioFrom: v.voices[i]?.from ?? null, voiceSeconds: v.voices[i]?.seconds })) };
      composition = await selectComposition({ serveUrl, id, inputProps });
    }
    await renderMedia({ composition, serveUrl, codec: 'h264', outputLocation: out, crf: 20, audioCodec: 'aac', inputProps });
    console.log(`Sample rendered: ${out} (${(composition.durationInFrames / FPS).toFixed(1)} s, ${((await stat(out)).size / 1e6).toFixed(1)} MB)`);
    const scenes = composition.props.scenes || [];
    let from = 0;
    for (const [i, s] of scenes.entries()) {
      for (const [name, share] of Object.entries(STORY_STILL_AT)) {
        const frame = Math.min(composition.durationInFrames - 1, from + Math.floor(s.frames * share));
        await renderStill({ composition, serveUrl, inputProps, output: join(HERE, `out/stills/${String(i + 1).padStart(2, '0')}-${s.kind || 'scene'}-${name}.jpg`), frame, imageFormat: 'jpeg', jpegQuality: 80, scale: 0.5 });
      }
      from += s.frames;
    }
    if (composition.id === 'StoryExplainer') await renderStill({ composition, serveUrl, inputProps, output: join(HERE, 'out/stills/99-end-card.jpg'), frame: composition.durationInFrames - 20, imageFormat: 'jpeg', jpegQuality: 80, scale: 0.5 });
    return;
  }

  for (const job of jobs) {
    try {
      const scenes = [];
      let props;
      if (job.composition === 'StageStory') {
        // A visual plan: its length comes from the plan (calculateMetadata in Root.tsx).
        props = job.plan;
      } else if (job.composition === 'StoryExplainer') {
        for (const raw of job.scenes) {
          const s = await measureVoice(raw);
          scenes.push({ ...s, audioUrl: s.audioUrl || undefined, frames: storyFrames(s) });
        }
        props = { title: job.title, industry: job.industry, business: job.business || '', pictures: job.pictures || {}, trades: job.trades || [], scenes, music: job.music || null };
      } else if (job.composition === 'CartoonEpisode') {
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
