// Generates the template's sound effects from scratch (pure maths, no samples), so there is nothing to license.
// Run: node make-sfx.mjs   -> writes public/sfx/*.wav
import { mkdirSync, writeFileSync } from 'node:fs';

const RATE = 44100;
const out = new URL('./public/sfx/', import.meta.url);
mkdirSync(out, { recursive: true });

function wav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((v, i) => data.writeInt16LE(Math.max(-1, Math.min(1, v)) * 32767 | 0, i * 2));
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8); h.write('fmt ', 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(RATE, 24);
  h.writeUInt32LE(RATE * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}
const make = (seconds, fn) => Array.from({ length: Math.round(seconds * RATE) }, (_, i) => fn(i / RATE, seconds));
let seed = 7;
const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;

// Whoosh: noise through a sweeping one-pole low-pass, swelling then fading.
{
  let y = 0;
  const s = make(0.45, (t, d) => {
    const cutoff = 0.02 + 0.25 * Math.sin(Math.PI * t / d);
    y += cutoff * (noise() - y);
    return y * Math.sin(Math.PI * t / d) ** 1.5 * 1.6;
  });
  writeFileSync(new URL('whoosh.wav', out), wav(s));
}
// Pop: short pitch-dropping sine blip (message bubble appearing).
writeFileSync(new URL('pop.wav', out), wav(make(0.12, (t) => Math.sin(2 * Math.PI * (900 - 2500 * t) * t) * Math.exp(-t * 38) * 0.8)));
// Tick: tiny click (checkmark).
writeFileSync(new URL('tick.wav', out), wav(make(0.06, (t) => (Math.sin(2 * Math.PI * 2200 * t) + 0.4 * noise()) * Math.exp(-t * 120) * 0.6)));
// Ding: two bell partials (notification / success).
writeFileSync(new URL('ding.wav', out), wav(make(1.1, (t) => (Math.sin(2 * Math.PI * 1318.5 * t) * 0.6 + Math.sin(2 * Math.PI * 1975.5 * t) * 0.3 + Math.sin(2 * Math.PI * 2637 * t) * 0.12) * Math.exp(-t * 4.5) * 0.7)));
// Buzz: phone vibrating in two pulses.
writeFileSync(new URL('buzz.wav', out), wav(make(1.2, (t) => {
  const on = (t % 0.6) < 0.38 ? 1 : 0;
  return on * (Math.sin(2 * Math.PI * 155 * t) * 0.7 + Math.sin(2 * Math.PI * 310 * t) * 0.25) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 9 * t)) * 0.55;
})));
// Rise: soft upward sweep for the hook.
writeFileSync(new URL('rise.wav', out), wav(make(0.7, (t, d) => Math.sin(2 * Math.PI * (220 + 900 * (t / d) ** 2) * t) * (t / d) * 0.35)));
// Ring: a phone ringing (two-tone 440 + 480 Hz, two short rings).
writeFileSync(new URL('ring.wav', out), wav(make(1.4, (t) => {
  const on = (t < 0.45 || (t > 0.65 && t < 1.1)) ? 1 : 0;
  const env = on * Math.min(1, (t % 0.65) * 40) * 0.5;
  return env * (Math.sin(2 * Math.PI * 440 * t) + Math.sin(2 * Math.PI * 480 * t)) * 0.5 * (0.75 + 0.25 * Math.sin(2 * Math.PI * 20 * t));
})));
// Printer: a receipt printer chattering (fast clicks over a motor hum).
writeFileSync(new URL('printer.wav', out), wav(make(0.9, (t, d) => {
  const click = (t * 38) % 1 < 0.18 ? noise() * 0.5 : 0;
  const hum = Math.sin(2 * Math.PI * 95 * t) * 0.18 + Math.sin(2 * Math.PI * 190 * t) * 0.08;
  return (click + hum) * Math.min(1, t * 20) * Math.min(1, (d - t) * 10);
})));
// Cash: a bright register "ka-ching" (a click, then two bell partials).
writeFileSync(new URL('cash.wav', out), wav(make(1.0, (t) => {
  const click = t < 0.03 ? noise() * (1 - t / 0.03) * 0.7 : 0;
  const bell = t > 0.06 ? (Math.sin(2 * Math.PI * 2093 * t) * 0.5 + Math.sin(2 * Math.PI * 3136 * t) * 0.3 + Math.sin(2 * Math.PI * 4186 * t) * 0.12) * Math.exp(-(t - 0.06) * 5) : 0;
  return click + bell * 0.75;
})));
// Hit: a soft low thump for big numbers and the logo.
writeFileSync(new URL('hit.wav', out), wav(make(0.6, (t) => (Math.sin(2 * Math.PI * (120 - 140 * t) * t) * 0.9 + noise() * 0.25 * Math.exp(-t * 60)) * Math.exp(-t * 9))));
// Typing: a few quick key taps.
writeFileSync(new URL('typing.wav', out), wav(make(0.9, (t) => {
  const k = (t * 11) % 1;
  return k < 0.06 ? (noise() * 0.6 + Math.sin(2 * Math.PI * 1800 * t) * 0.3) * (1 - k / 0.06) : 0;
})));
// Paper: a short paper slide.
{
  let y = 0;
  writeFileSync(new URL('paper.wav', out), wav(make(0.3, (t, d) => {
    y += 0.35 * (noise() - y);
    return (noise() - y) * Math.sin(Math.PI * t / d) * 0.45;
  })));
}
console.log('Sound effects written to public/sfx/');
