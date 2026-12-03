// Primitives every stage asset is built from: shaded boxes, flat quads, gable roofs, soft shadows
// and glows. Shading comes from LIGHT in iso.ts, so nothing is lit by hand.
import type React from 'react';
import { LIGHT, P, pts, shade } from './iso';

/** Shared SVG defs: soft-shadow blur and a warm glow. Render once inside the stage's <svg>. */
export const StageDefs = () => (
  <defs>
    <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" /></filter>
    <filter id="softer" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8" /></filter>
    <radialGradient id="glow"><stop offset="0" stopColor="#ffd9a0" stopOpacity="0.9" /><stop offset="0.45" stopColor="#ffb866" stopOpacity="0.32" /><stop offset="1" stopColor="#ff9a40" stopOpacity="0" /></radialGradient>
    <radialGradient id="screenGlow"><stop offset="0" stopColor="#cfe3ff" stopOpacity="0.8" /><stop offset="1" stopColor="#cfe3ff" stopOpacity="0" /></radialGradient>
    <radialGradient id="accentGlow"><stop offset="0" stopColor="#ff5b1f" stopOpacity="0.75" /><stop offset="1" stopColor="#ff5b1f" stopOpacity="0" /></radialGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity="0.22" /><stop offset="0.5" stopColor="#ffffff" stopOpacity="0.04" /><stop offset="1" stopColor="#ffffff" stopOpacity="0.12" /></linearGradient>
  </defs>
);

export interface BoxProps {
  x: number; y: number; z?: number; w: number; d: number; h: number; c: string;
  top?: string; left?: string; right?: string; edge?: string; opacity?: number;
  hide?: ('top' | 'left' | 'right')[];
}

/** A shaded box. Only the three faces the camera can see are drawn. */
export function Box({ x, y, z = 0, w, d, h, c, top, left, right, edge, opacity = 1, hide = [] }: BoxProps) {
  const T: [number, number, number][] = [[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]];
  const L: [number, number, number][] = [[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]];
  const R: [number, number, number][] = [[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]];
  const s = edge ? { stroke: edge, strokeWidth: 0.35, strokeLinejoin: 'round' as const } : {};
  return (
    <g opacity={opacity}>
      {!hide.includes('left') && <polygon points={pts(L)} fill={left || shade(c, LIGHT.left)} {...s} />}
      {!hide.includes('right') && <polygon points={pts(R)} fill={right || shade(c, LIGHT.right)} {...s} />}
      {!hide.includes('top') && <polygon points={pts(T)} fill={top || c} {...s} />}
    </g>
  );
}

/** A flat quad lying on the ground or a table top (z fixed). */
export const Flat = ({ x, y, z = 0, w, d, fill, opacity, stroke, sw }: { x: number; y: number; z?: number; w: number; d: number; fill: string; opacity?: number; stroke?: string; sw?: number }) => (
  <polygon points={pts([[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]])} fill={fill} opacity={opacity} stroke={stroke} strokeWidth={sw} />
);

/** A soft contact shadow for a footprint, pushed toward the light's far side (screen right). */
export const Shadow = ({ x, y, z = 0, w, d, k = 6, opacity = 0.5, soft = 'soft' }: { x: number; y: number; z?: number; w: number; d: number; k?: number; opacity?: number; soft?: 'soft' | 'softer' }) => (
  <polygon points={pts([[x + k, y - k * 0.4, z], [x + w + k, y - k * 0.4, z], [x + w + k, y + d - k * 0.4, z], [x + k, y + d - k * 0.4, z]])} fill="#000" opacity={opacity} filter={`url(#${soft})`} />
);

/** A gable roof over a w × d box whose ridge runs along x. */
export function Roof({ x, y, z, w, d, rise, c, over = 3 }: { x: number; y: number; z: number; w: number; d: number; rise: number; c: string; over?: number }) {
  const x0 = x - over, x1 = x + w + over, y0 = y - over, y1 = y + d + over, ym = y + d / 2;
  return (
    <g>
      {/* far slope (faces up and away: catches the most light) */}
      <polygon points={pts([[x0, y0, z - 2], [x1, y0, z - 2], [x1, ym, z + rise], [x0, ym, z + rise]])} fill={shade(c, 1.12)} />
      {/* gable end (faces lower right) */}
      <polygon points={pts([[x + w, y, z], [x + w, y + d, z], [x + w, ym, z + rise]])} fill={shade(c, 0.95)} />
      {/* front slope (faces lower left) */}
      <polygon points={pts([[x0, ym, z + rise], [x1, ym, z + rise], [x1, y1, z - 2], [x0, y1, z - 2]])} fill={shade(c, 0.82)} />
      <polyline points={pts([[x0, y1, z - 2], [x1, y1, z - 2]])} stroke={shade(c, 0.5)} strokeWidth={0.8} fill="none" />
      <polyline points={pts([[x0, ym, z + rise], [x1, ym, z + rise]])} stroke={shade(c, 1.3)} strokeWidth={0.7} fill="none" />
    </g>
  );
}

/** A warm pool of light on the ground (street lamps, a pendant over a table). */
export const Pool = ({ x, y, z = 0, r, opacity }: { x: number; y: number; z?: number; r: number; opacity: number }) => {
  const [a, b] = P(x, y, z);
  return opacity > 0.01 ? <ellipse cx={a} cy={b} rx={r * 1.15} ry={r * 0.66} fill="url(#glow)" opacity={opacity} style={{ mixBlendMode: 'screen' } as React.CSSProperties} /> : null;
};

/** A window on a left-facing wall (y fixed at the wall's face). */
export function WindowL({ x, y, z, w, h, lit, frame }: { x: number; y: number; z: number; w: number; h: number; lit: number; frame: string }) {
  return (
    <g>
      <polygon points={pts([[x - 0.8, y, z - 0.8], [x + w + 0.8, y, z - 0.8], [x + w + 0.8, y, z + h + 0.8], [x - 0.8, y, z + h + 0.8]])} fill={frame} />
      <polygon points={pts([[x, y, z], [x + w, y, z], [x + w, y, z + h], [x, y, z + h]])} fill="#20262c" />
      <polygon points={pts([[x, y, z], [x + w, y, z], [x + w, y, z + h], [x, y, z + h]])} fill="#f2c77e" opacity={lit * 0.92} />
      <polyline points={pts([[x + w / 2, y, z], [x + w / 2, y, z + h]])} stroke={frame} strokeWidth={0.7} />
    </g>
  );
}

/** A window on a right-facing wall (x fixed at the wall's face). */
export function WindowR({ x, y, z, w, h, lit, frame }: { x: number; y: number; z: number; w: number; h: number; lit: number; frame: string }) {
  return (
    <g>
      <polygon points={pts([[x, y + 0.8, z - 0.8], [x, y - w - 0.8, z - 0.8], [x, y - w - 0.8, z + h + 0.8], [x, y + 0.8, z + h + 0.8]])} fill={frame} />
      <polygon points={pts([[x, y, z], [x, y - w, z], [x, y - w, z + h], [x, y, z + h]])} fill="#1a2026" />
      <polygon points={pts([[x, y, z], [x, y - w, z], [x, y - w, z + h], [x, y, z + h]])} fill="#e9bb70" opacity={lit * 0.8} />
      <polyline points={pts([[x, y - w / 2, z], [x, y - w / 2, z + h]])} stroke={frame} strokeWidth={0.7} />
    </g>
  );
}
