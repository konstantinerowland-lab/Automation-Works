// Reusable object behaviours for sequences. The story's recurring object (a paper-plane yes, a
// message, a booking) is a "courier": it moves through legs — fold out of a sheet, hover, fly a
// path, rest somewhere, hop to someone else, vanish — and stays the same identifiable object the
// whole way. Vehicles drive in and out on a track. Messages and tiles pop in, hold and leave.
import type React from 'react';
import { screen, type Cam } from './camera';
import { along, arc, easeInOut, io, lin, settle, track, type Key } from './iso';
import { Fold, PaperPlane, planeOutline } from './overlay';

type P3 = [number, number, number];
type Pt = [number, number];

export type Leg =
  /** A flat sheet (4 world corners) folds into the courier, which lifts to `to3`. */
  | { kind: 'fold'; from: number; to: number; sheet: P3[]; at: P3; lift?: number }
  /** Follows waypoints; `progress` keys (0..1) shape the speed, else even. */
  | { kind: 'fly'; from: number; to: number; path: P3[]; progress?: Key<number>[] }
  /** Sits still (landed), facing `heading` (screen radians). */
  | { kind: 'rest'; from: number; to: number; at: P3; heading: number }
  /** Arcs from a to b; with `vanish` it shrinks away on arrival (taken inside). */
  | { kind: 'hop'; from: number; to: number; a: P3; b: P3 | (() => P3); lift: number; vanish?: boolean };

/** Life of a pop-in element: 0 before `a`, springs to 1, holds, gone 6 frames after `b`. */
export const life = (t: number, a: number, b: number) => Math.min(settle(t, a, 10), 1 - lin(t, b, b + 6));

/** Where a vehicle is along its track, and its wheels' turn. */
export const drive = (t: number, keys: Key<number>[]) => { const x = track(keys, t); return { x, turn: x / 6.6 }; };

/** The courier at frame t: screen-space art for whichever leg is active (null between legs). */
export function Courier({ t, cam, legs, size }: { t: number; cam: Cam; legs: Leg[]; size: number }): React.ReactElement | null {
  const leg = legs.find((l) => t >= l.from && t < l.to);
  if (!leg) return null;
  const at = (p: P3): Pt => screen(cam, p[0], p[1], p[2]);
  const heading = (a: Pt, b: Pt) => Math.atan2(b[1] - a[1], b[0] - a[0]);

  if (leg.kind === 'fold') {
    const k = io(t, leg.from, leg.from + 16);
    const z = leg.at[2] + (leg.lift ?? 13) * io(t, leg.from + 10, leg.to);
    const c = at([leg.at[0], leg.at[1], z]);
    const shape = planeOutline(c[0], c[1], size, -0.5 + 0.15 * Math.sin(t / 7), 0.1);
    return k < 1 ? <Fold sheet={leg.sheet.map(at)} plane={shape} k={k} /> : <PaperPlane outline={shape} shadow={at([leg.at[0] + 5, leg.at[1] - 4, leg.at[2]])} glow={0.5} />;
  }
  if (leg.kind === 'fly') {
    const k = leg.progress ? track(leg.progress, t) : easeInOut(lin(t, leg.from, leg.to));
    const p = along(leg.path, k), pos = at(p), ahead = at(along(leg.path, Math.min(1, k + 0.01)));
    const trail = Array.from({ length: 10 }, (_, i) => at(along(leg.path, Math.max(0, k - i * 0.012))));
    return <PaperPlane outline={planeOutline(pos[0], pos[1], size, heading(pos, ahead), 0.3)} shadow={at([p[0] + p[2] * 0.25, p[1] - p[2] * 0.1, 0])} trail={trail} glow={0.6} />;
  }
  if (leg.kind === 'rest') {
    const pos = at(leg.at);
    return <PaperPlane outline={planeOutline(pos[0], pos[1], size * 0.9, leg.heading, 0)} glow={0.35} />;
  }
  const b = typeof leg.b === 'function' ? leg.b() : leg.b;
  const end = leg.vanish ? leg.to - 6 : leg.to;
  const k = easeInOut(lin(t, leg.from, end));
  const p = arc(leg.a, b, leg.lift, k), pos = at(p), ahead = at(arc(leg.a, b, leg.lift, Math.min(1, k + 0.02)));
  const shrink = leg.vanish ? 1 - lin(t, end, leg.to) : 1;
  if (shrink <= 0) return null;
  const trail = Array.from({ length: 8 }, (_, i) => at(arc(leg.a, b, leg.lift, Math.max(0, k - i * 0.03))));
  return <PaperPlane outline={planeOutline(pos[0], pos[1], size * (0.4 + 0.6 * shrink), heading(pos, ahead), 0.25)} trail={trail} glow={0.6 * shrink} />;
}
