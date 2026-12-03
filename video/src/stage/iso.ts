// The stage's one perspective: a fixed isometric projection, so every object drawn for it shares
// the same angle, proportions and light, whatever the story. World units: x runs to the lower
// right of the screen, y to the lower left, z straight up. Light comes from the upper left: tops
// are brightest, faces looking down-left (the "left" faces) are a little darker, faces looking
// down-right (the "right" faces) darkest. Shadows fall to the right.

export const COS = Math.cos(Math.PI / 6);
export const SIN = 0.5;

export type V3 = [number, number, number?];

/** World point to stage (pre-camera) screen point. */
export const P = (x: number, y: number, z = 0): [number, number] => [(x - y) * COS, (x + y) * SIN - z];
export const pts = (list: V3[]) => list.map(([x, y, z]) => P(x, y, z || 0).map((n) => n.toFixed(2)).join(',')).join(' ');

/** SVG matrices that lay flat artwork (text, screens, labels) on a face. Origin = the face's top-left as you read it. */
export const onTop = (x: number, y: number, z: number) => { const [a, b] = P(x, y, z); return `matrix(${COS},${SIN},${-COS},${SIN},${a},${b})`; };
export const onLeft = (x: number, y: number, z: number) => { const [a, b] = P(x, y, z); return `matrix(${COS},${SIN},0,1,${a},${b})`; };
export const onRight = (x: number, y: number, z: number) => { const [a, b] = P(x, y, z); return `matrix(${COS},${-SIN},0,1,${a},${b})`; };

export const LIGHT = { top: 1, left: 0.8, right: 0.6 };

// ------------------------------------------------------------------ colour

const hex = (h: string) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = (r: number, g: number, b: number) => `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
export const mix = (a: string, b: string, t: number) => { const x = hex(a), y = hex(b); return toHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); };
export const shade = (c: string, k: number) => { const x = hex(c); return toHex(x[0] * k, x[1] * k, x[2] * k); };

// ------------------------------------------------------------------ time

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const lin = (t: number, a: number, b: number) => clamp01((t - a) / Math.max(1e-6, b - a));
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
export const easeIn = (x: number) => x * x * x;
/** 0 → 1 between frames a and b, eased in and out. */
export const io = (t: number, a: number, b: number) => easeInOut(lin(t, a, b));
export const out = (t: number, a: number, b: number) => easeOut(lin(t, a, b));
/** A small overshoot for things that land or pop in (1 at rest). */
export const settle = (t: number, at: number, len = 12) => {
  const x = (t - at) / len;
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return 1 + Math.sin(x * Math.PI) * 0.12 * (1 - x) - Math.pow(1 - x, 3);
};

// ------------------------------------------------------------------ keyframes

export interface Key<T> { at: number; v: T; ease?: 'io' | 'out' | 'in' | 'lin' }

const curve = { io: easeInOut, out: easeOut, in: easeIn, lin: (x: number) => x };

/** Value of a keyframed number at frame t (held before the first key and after the last). */
export function track(keys: Key<number>[], t: number, log = false) {
  if (!keys.length) return 0;
  if (t <= keys[0].at) return keys[0].v;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (t <= b.at) {
      const k = curve[b.ease || 'io'](lin(t, a.at, b.at));
      return log ? Math.exp(Math.log(a.v) + (Math.log(b.v) - Math.log(a.v)) * k) : a.v + (b.v - a.v) * k;
    }
  }
  return keys[keys.length - 1].v;
}

/** A point along a quadratic arc from a to b that rises `lift` units at its middle. */
export function arc(a: [number, number, number], b: [number, number, number], lift: number, k: number): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k + Math.sin(Math.PI * k) * lift];
}

/** A point at fraction k (0..1) along a smooth path through waypoints (Catmull-Rom, even speed by length). */
export function along(points: [number, number, number][], k: number): [number, number, number] {
  const seg = (i: number, u: number): [number, number, number] => {
    const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(points.length - 1, i + 2)];
    const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
    return [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1]), f(p0[2], p1[2], p2[2], p3[2])];
  };
  const lens = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1], p[2] - points[i][2]));
  const total = lens.reduce((a, b) => a + b, 0);
  let d = clamp01(k) * total;
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) return seg(i, clamp01(d / lens[i]));
    d -= lens[i];
  }
  return points[points.length - 1];
}

/** Stable pseudo-random 0..1 for decoration. */
export const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
