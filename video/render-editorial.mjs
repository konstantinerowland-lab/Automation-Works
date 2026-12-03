// Local/CI preview of the original editorial sample. No agent, voice API or production DB calls.
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { bundle } from '@remotion/bundler';
import { ensureBrowser, renderMedia, renderStill, selectComposition } from '@remotion/renderer';

const here = fileURLToPath(new URL('.', import.meta.url));
await mkdir(join(here, 'out/editorial'), { recursive: true });
await cp(join(here, '../public/fonts'), join(here, 'public/fonts'), { recursive: true });
console.log('Checking browser');
await ensureBrowser();
console.log('Bundling compositions');
const serveUrl = await bundle({ entryPoint: join(here, 'src/index.ts'), publicDir: join(here, 'public'), enableCaching: false });
console.log('Selecting composition');
const chromiumOptions = { gl: process.platform === 'linux' ? 'swangle' : 'angle' };
const inputProps = process.argv.includes('--preview') ? { previewPixelRatio: 0.5 } : {};
const composition = await selectComposition({ serveUrl, id: 'EditorialDemand', chromiumOptions, inputProps });
const plan = JSON.parse(await readFile(join(here, 'src/stage/samples/editorial-demand.json'), 'utf8'));
let at = 0;
const storyboard = [];
if (!process.argv.includes('--skip-stills')) for (const [i, b] of plan.beats.entries()) {
  const frames = Math.round((b.audio.to - b.audio.from + (b.hold || 0)) * 30);
  const middle = Math.min(composition.durationInFrames - 1, at + Math.round(frames * 0.45));
  const output = join(here, `out/editorial/${String(i).padStart(2, '0')}-${b.shot}.jpg`);
  await renderStill({ serveUrl, composition, frame: middle, output, imageFormat: 'jpeg', scale: 0.5, chromiumOptions, inputProps });
  storyboard.push({ shot: b.shot, start: at / 30, seconds: frames / 30, narration: b.narration, frame: middle });
  at += frames;
  console.log(`Checked frame: ${b.id} (${b.shot})`);
}
if (!process.argv.includes('--skip-stills')) await writeFile(join(here, 'out/editorial/storyboard.json'), JSON.stringify(storyboard, null, 2));
if (!process.argv.includes('--stills-only')) {
  await renderMedia({ serveUrl, composition, codec: 'h264', audioCodec: 'aac', outputLocation: join(here, 'out/editorial/editorial-demand.mp4'), crf: 19, concurrency: 2, chromiumOptions, inputProps, scale: process.argv.includes('--preview') ? 0.5 : 1, onProgress: ({ renderedFrames }) => { if (renderedFrames % 150 === 0) console.log(`Rendered ${renderedFrames}/${composition.durationInFrames} frames`); } });
  console.log('Rendered out/editorial/editorial-demand.mp4');
}
