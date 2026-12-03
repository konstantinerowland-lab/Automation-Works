// Local only: renders the WorldProof composition and a few stills.
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { fileURLToPath } from 'node:url';
const HERE = fileURLToPath(new URL('.', import.meta.url));
const out = process.argv[2];
const stillsOnly = process.argv.includes('--stills');
const serveUrl = await bundle({ entryPoint: HERE + 'src/index.ts', publicDir: HERE + 'public' });
const composition = await selectComposition({ serveUrl, id: 'WorldProof', inputProps: {} });
for (const f of [20, 100, 145, 190, 250, 292]) {
  await renderStill({ serveUrl, composition, frame: f, output: `${out}/still-${f}.jpg`, imageFormat: 'jpeg', jpegQuality: 80, scale: 0.5 });
}
if (!stillsOnly) await renderMedia({ serveUrl, composition, codec: 'h264', outputLocation: `${out}/world-proof.mp4`, crf: 18 });
console.log('done');
