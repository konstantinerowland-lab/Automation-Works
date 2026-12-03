// The stage camera and the contract a sequence fulfils.
import type React from 'react';
import { P, track, type Key } from './iso';
import type { VisualPlan } from './plan';

export const FOCUS_Y = 1010;

/** Camera: the stage point at the frame's focus, and zoom. */
export interface Cam { x: number; y: number; zoom: number }
export const camAt = (keys: Key<Cam>[], t: number): Cam => ({
  x: track(keys.map((k) => ({ ...k, v: k.v.x })), t),
  y: track(keys.map((k) => ({ ...k, v: k.v.y })), t),
  zoom: track(keys.map((k) => ({ ...k, v: k.v.zoom })), t, true),
});
/** A camera anchor looking at a world point. */
export const aim = (x: number, y: number, z: number, zoom: number): Cam => { const [a, b] = P(x, y, z); return { x: a, y: b, zoom }; };
/** World point to screen pixels under a camera. */
export const screen = (cam: Cam, x: number, y: number, z = 0): [number, number] => { const [a, b] = P(x, y, z); return [(a - cam.x) * cam.zoom + 540, (b - cam.y) * cam.zoom + FOCUS_Y]; };

export type Sfx = 'pop' | 'tick' | 'ding' | 'buzz' | 'whoosh' | 'rise' | 'ring' | 'printer' | 'cash' | 'hit' | 'typing' | 'paper';

export interface SequenceFrame { world: React.ReactNode; overlay: React.ReactNode; cam: Cam; night: number }
export interface StageSequence {
  /** Named camera framings the plan's beats refer to. */
  anchors: Record<string, Cam>;
  /** Cue names the plan must map to spoken words. */
  cues: readonly string[];
  /** Cast keys (names, messages) the plan must supply. */
  cast: readonly string[];
  /** Beat ids the sequence plays, in order (one per story role); absent = free-form beats. */
  roles?: readonly string[];
  frame: (t: number, plan: VisualPlan, cue: Record<string, number>) => SequenceFrame;
  sfx: (plan: VisualPlan, cue: Record<string, number>) => [Sfx, number, number][];
}

