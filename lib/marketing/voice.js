// Voiceover with the open-source Kokoro model on fal (https://fal.ai/models/fal-ai/kokoro/american-english).
// Billed per character, so the exact cost is known before the call: it is reserved and settled
// through the spending cap like every other paid step.
import { UNIT_RATES } from './config.js';

export const VOICE = process.env.MARKETING_VOICE || 'am_michael';
const ENDPOINT = 'https://fal.run/fal-ai/kokoro/american-english';

/** USD per million characters -> micro-dollars per character is the same number. */
export const voiceCostMicros = (text) => Math.ceil(String(text).length * UNIT_RATES.voicePerMillionChars);

/** Returns the URL of a WAV file with `text` spoken. */
export async function speak(text, { key = process.env.FAL_KEY, voice = VOICE, fetchImpl = fetch, timeoutMs = 45_000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(ENDPOINT, {
      method: 'POST',
      headers: { Authorization: `Key ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: text, voice, speed: 1.05 }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Voice service responded ${res.status}`);
    const body = await res.json();
    const url = body?.audio?.url;
    if (!url) throw new Error('Voice service returned no audio');
    return url;
  } finally {
    clearTimeout(timer);
  }
}
