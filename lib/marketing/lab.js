// "Lab": lets the signed-in owner try a short, approved list of fal models (new voices, character
// illustrations, music) while designing version 2 of the videos. Every call is priced from fal's
// published rates, reserved under the spending cap before it runs, and shown under "fal (tests)".
import * as falApi from './fal.js';

const chars = (input, field) => String(input?.[field] ?? '').length;
const perKChars = (usd, field) => (input) => Math.ceil(chars(input, field) / 1000 * usd * 1e6) + 1;
const flat = (usd) => () => Math.ceil(usd * 1e6);

/** Allowed models and their cost (micro-dollars) for a given input, from fal's model pages (Dec 2026). */
export const LAB_MODELS = {
  'fal-ai/kokoro/american-english': perKChars(0.02, 'prompt'),
  'fal-ai/minimax/speech-2.8-hd': perKChars(0.1, 'prompt'),
  'fal-ai/chatterbox/text-to-speech': perKChars(0.025, 'text'),
  'resemble-ai/chatterboxhd/text-to-speech': perKChars(0.04, 'text'),
  'fal-ai/elevenlabs/tts/multilingual-v2': perKChars(0.1, 'text'),
  'fal-ai/elevenlabs/tts/eleven-v3': perKChars(0.1, 'text'),
  'elevenlabs/tts/eleven-v4': perKChars(0.08, 'text'),
  'fal-ai/recraft/v3/text-to-image': (input) => Math.ceil((String(input?.style || '').startsWith('vector') ? 0.08 : 0.04) * 1e6),
  'fal-ai/flux-pro/kontext': (input) => Math.ceil(0.04 * Math.min(4, Math.max(1, Number(input?.num_images) || 1)) * 1e6),
  'fal-ai/bria/background/remove': flat(0.03),
  'fal-ai/stable-audio-25/text-to-audio': flat(0.2),
  'fal-ai/lyria2': flat(0.1),
  'fal-ai/ltx-2.3/text-to-video': (input) => Math.ceil(0.08 * (Number(input?.duration) || 6) * 1e6),
};

export const MAX_LAB_CALL_USD = 1;

export function createLab({ budget, env = process.env, fal = falApi, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  const opts = { key: env.FAL_KEY };

  /** Check a job; settle its reserved cost when it finishes or fails. */
  async function collect(job) {
    try {
      const r = await fal.collect(job, opts);
      if (!r.done) return { pending: true, job };
      await budget.settle(job.ledgerId, job.micros, `lab: ${job.model}`);
      return { done: true, output: r.output };
    } catch (error) {
      await budget.settle(job.ledgerId, 0);
      throw error;
    }
  }

  /** Run one approved model. Waits up to ~35 s; otherwise returns a job to collect later. */
  async function run(model, input) {
    const price = LAB_MODELS[model];
    if (!price) throw Object.assign(new Error('That model is not on the approved list.'), { status: 400 });
    if (!input || typeof input !== 'object' || Array.isArray(input) || JSON.stringify(input).length > 8000) {
      throw Object.assign(new Error('Invalid model input.'), { status: 400 });
    }
    const micros = price(input);
    if (micros > MAX_LAB_CALL_USD * 1e6) throw Object.assign(new Error('That call would cost more than the test limit.'), { status: 400 });
    const ledgerId = await budget.hold({ service: 'lab', agent: 'you', maxMicros: micros, detail: `lab: ${model}` });
    let job;
    try {
      job = { ...(await fal.submit(model, input, opts)), ledgerId, micros, model };
    } catch (error) {
      await budget.settle(ledgerId, 0);
      throw error;
    }
    for (let i = 0; i < 12; i++) {
      const r = await collect(job);
      if (r.done) return r;
      await sleep(3000);
    }
    return { pending: true, job };
  }

  return { run, collect };
}
