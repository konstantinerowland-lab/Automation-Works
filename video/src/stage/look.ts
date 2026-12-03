// The stage's look: muted greys on near-black, one accent. The accent (brand orange) is kept for the
// one thing the story is about at that moment (the customer's yes, a booking); nothing decorative
// uses it. `night` runs 0 (day) to 1 (night) and blends every colour, so time can pass on screen.
import { mix } from './iso';

export const ACCENT = '#ff5b1f';
export const INK = '#0b0c0e';

export interface Look {
  night: number;
  bg: string; bgGlow: string;
  ground: string; groundLine: string; road: string; roadLine: string; walk: string;
  wall: string; wallIn: string; floor: string; roof: string; trim: string;
  glass: string; window: string; windowLit: number; lamp: number;
  tree: string; trunk: string;
  paper: string; text: string; dim: string;
  shadow: number;
}

const DAY = {
  bg: '#1b1e22', bgGlow: '#3a3f46', ground: '#4b5049', groundLine: '#565b54', road: '#34373b', roadLine: '#8b8e90', walk: '#62655f',
  wall: '#8c8e8c', wallIn: '#a29d95', floor: '#7a6f63', roof: '#55595e', trim: '#c9c6bf', glass: '#7d8a94', window: '#9fb0bb',
  tree: '#55644f', trunk: '#4a4038', paper: '#f1ede5', text: '#17181b', dim: '#6b6f74',
};
const NIGHT = {
  bg: '#0b0c0e', bgGlow: '#1f2328', ground: '#1d201e', groundLine: '#262a27', road: '#151719', roadLine: '#4a4d50', walk: '#272a2a',
  wall: '#3d4044', wallIn: '#4b4640', floor: '#3e3730', roof: '#25282c', trim: '#6c6a66', glass: '#1c2229', window: '#e9c98f',
  tree: '#222a22', trunk: '#2a2420', paper: '#e9e3d6', text: '#17181b', dim: '#5d6166',
};

export function look(night: number): Look {
  const n = Math.max(0, Math.min(1, night));
  const out = { night: n, windowLit: n, lamp: n, shadow: 0.55 - n * 0.2 } as Look;
  for (const k of Object.keys(DAY) as (keyof typeof DAY)[]) (out as unknown as Record<string, string>)[k] = mix(DAY[k], NIGHT[k], n);
  return out;
}
