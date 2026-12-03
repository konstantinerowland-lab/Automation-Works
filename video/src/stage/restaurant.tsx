// Restaurant artwork for the stage, in the same projection and light as assets.tsx: a dining table
// (empty with a reserved card, or with diners), a host stand, a street-front shop with an awning
// and a lit window, and a standing person who can walk. Nothing here knows about a story.
import type React from 'react';
import { P, onLeft, pts, shade } from './iso';
import type { Look } from './look';
import { Box, Flat, Pool, Shadow } from './parts';
import { Figure } from './assets';

const SKIN = '#c8a68a';

/** A small "Reserved" tent card standing on a surface (billboard), facing the camera. */
export function ReservedCard({ x, y, z, s = 1 }: { x: number; y: number; z: number; s?: number }) {
  const [a, b] = P(x, y, z);
  return (
    <g>
      <path d={`M ${a - 5 * s} ${b} L ${a - 4 * s} ${b - 6 * s} L ${a + 4 * s} ${b - 6 * s} L ${a + 5 * s} ${b} Z`} fill="#f3eee4" stroke="#b9b2a6" strokeWidth={0.35} />
      <path d={`M ${a + 4 * s} ${b - 6 * s} L ${a + 5 * s} ${b} L ${a + 6.6 * s} ${b - 1} Z`} fill="#c9c2b5" />
      <rect x={a - 3 * s} y={b - 3.6 * s} width={6 * s} height={0.9 * s} fill="#4a4e55" />
    </g>
  );
}

/** A candle in a glass on a table: a warm point of light (at night) that says "someone is dining". */
const Candle = ({ x, y, z, lit }: { x: number; y: number; z: number; lit: number }) => {
  const [a, b] = P(x, y, z);
  return (
    <g>
      <rect x={a - 1.3} y={b - 3.2} width={2.6} height={3.2} rx={0.5} fill="#e8d9b8" opacity={0.85} />
      {lit > 0 && <circle cx={a} cy={b - 3.8} r={1} fill="#ffe2a2" opacity={lit} />}
      {lit > 0 && <circle cx={a} cy={b - 3} r={7} fill="url(#glow)" opacity={lit * 0.8} style={{ mixBlendMode: 'screen' } as React.CSSProperties} />}
    </g>
  );
};

/** A plate (flat ellipse) on a table top. */
const Plate = ({ x, y, z }: { x: number; y: number; z: number }) => {
  const [a, b] = P(x, y, z);
  return <g><ellipse cx={a} cy={b} rx={3.4} ry={1.9} fill="#efeae0" /><ellipse cx={a} cy={b} rx={2} ry={1.1} fill="#d9d2c4" /></g>;
};

export interface TableProps {
  x: number; y: number; L: Look;
  /** Shirt colours of whoever is seated (0–2 people), in the two chairs behind the table. */
  diners?: string[];
  /** 0..1: the reserved card on the table. */
  reserved?: number;
  /** 0..1: a warm glow on the table (pendant light), stronger when someone is there. */
  light?: number;
}

/**
 * A square two-seat table: chairs behind it (so the diners face the camera), plates and a candle
 * when people are there, a reserved card when it's waiting. Top at z = 24.
 */
export function DiningTable({ x, y, L, diners = [], reserved = 0, light = 1 }: TableProps) {
  const z = 24, w = 22, wood = shade(L.floor, 1.45), cloth = shade(L.paper, 0.97);
  const chairs: [number, number][] = [[x + 6, y - 13], [x - 13, y + 6]];
  const busy = diners.length > 0;
  return (
    <g>
      <Shadow x={x} y={y} w={w} d={w} k={6} opacity={L.shadow * 0.8} />
      <Pool x={x + w / 2} y={y + w / 2} r={busy ? 30 : 22} opacity={L.lamp * light * (busy ? 0.6 : 0.3)} />
      {chairs.map(([cx, cy], i) => (
        <g key={i}>
          <Box x={cx} y={cy} w={10} d={10} h={12} c={shade(wood, 0.62)} />
          {i === 0 ? <Box x={cx} y={cy - 1.5} w={10} d={1.5} h={28} c={shade(wood, 0.62)} /> : <Box x={cx - 1.5} y={cy} w={1.5} d={10} h={28} c={shade(wood, 0.62)} />}
          {diners[i] && <Figure x={cx + 5} y={cy + 5} z={12} c={diners[i]} hair={i ? '#5a4232' : '#2b2622'} seated s={1.15} />}
        </g>
      ))}
      <Box x={x + w / 2 - 1.5} y={y + w / 2 - 1.5} w={3} d={3} h={z - 2} c={shade(wood, 0.5)} />
      <Box x={x - 1} y={y - 1} z={z - 2} w={w + 2} d={w + 2} h={2} c={cloth} edge={shade(cloth, 0.7)} />
      {busy && <><Plate x={x + 9} y={y + 6} z={z + 0.1} /><Plate x={x + 6} y={y + 12} z={z + 0.1} /></>}
      <Candle x={x + 14} y={y + 14} z={z} lit={busy ? L.lamp : 0} />
      {reserved > 0 && <g opacity={reserved}><ReservedCard x={x + 12} y={y + 15} z={z} s={1.6} /></g>}
      <Pendant x={x + w / 2} y={y + w / 2} L={L} on={busy ? 1 : 0.35} />
    </g>
  );
}

/** A host stand with a lamp and the open reservation book on it. */
export function HostStand({ x, y, L }: { x: number; y: number; L: Look }) {
  const wood = shade(L.floor, 0.95);
  const [la, lb] = P(x + 10, y + 4, 40);
  return (
    <g>
      <Shadow x={x} y={y} w={14} d={9} k={5} opacity={L.shadow} />
      <Box x={x} y={y} w={14} d={9} h={30} c={wood} edge={shade(wood, 0.6)} />
      <Flat x={x + 2} y={y + 1.5} z={30.1} w={10} d={6.5} fill={L.paper} />
      <polyline points={pts([[x + 7, y + 1.5, 30.2], [x + 7, y + 8, 30.2]])} stroke="#b9b2a6" strokeWidth={0.4} />
      <line x1={la} y1={lb} x2={la} y2={lb + 9} stroke="#2b2e33" strokeWidth={0.6} />
      <ellipse cx={la} cy={lb} rx={2.6} ry={1.3} fill={L.lamp > 0.3 ? '#ffe2a8' : '#8a8680'} />
      <circle cx={la} cy={lb + 6} r={12} fill="url(#glow)" opacity={L.lamp * 0.5} style={{ mixBlendMode: 'screen' } as React.CSSProperties} />
    </g>
  );
}

/**
 * A shop front on a street: a box building whose left face (y + d, facing the road) has a big lit
 * window, a door, an awning and a painted sign. `glow` 0..1 warms the window (open, busy).
 */
export function Storefront({ x, y, w, d, h = 56, L, name, awning = '#6b3f35', glow = 1, doorAt = 0.7 }: {
  x: number; y: number; w: number; d: number; h?: number; L: Look; name: string; awning?: string; glow?: number; doorAt?: number;
}) {
  const wall = shade(L.wall, 0.95);
  const fy = y + d;
  const dx = x + w * doorAt;
  const lit = Math.max(L.windowLit, 0.25) * glow;
  return (
    <g>
      <Shadow x={x} y={y} w={w} d={d} k={16} opacity={L.shadow} soft="softer" />
      <Box x={x} y={y} w={w} d={d} h={h} c={wall} />
      {/* parapet and roof edge */}
      <Box x={x - 1} y={y - 1} z={h} w={w + 2} d={d + 2} h={3} c={shade(L.roof, 1.1)} />
      {/* shop window */}
      <polygon points={pts([[x + 8, fy, 6], [dx - 6, fy, 6], [dx - 6, fy, 30], [x + 8, fy, 30]])} fill="#20262c" />
      <polygon points={pts([[x + 8, fy, 6], [dx - 6, fy, 6], [dx - 6, fy, 30], [x + 8, fy, 30]])} fill="#f0c47c" opacity={lit * 0.9} />
      {/* silhouettes of diners behind the glass */}
      {[0.22, 0.48, 0.72].map((k, i) => { const [a, b] = P(x + 8 + (dx - 14 - x) * k, fy, 6); return <ellipse key={i} cx={a} cy={b - 13} rx={3.2} ry={4} fill="#3a2a22" opacity={lit * 0.55} />; })}
      <polyline points={pts([[x + 8, fy, 18], [dx - 6, fy, 18]])} stroke={shade(L.trim, 0.8)} strokeWidth={0.6} />
      {/* door */}
      <polygon points={pts([[dx, fy, 0], [dx + 12, fy, 0], [dx + 12, fy, 26], [dx, fy, 26]])} fill={shade(awning, 0.7)} />
      <polygon points={pts([[dx + 2, fy, 10], [dx + 10, fy, 10], [dx + 10, fy, 23], [dx + 2, fy, 23]])} fill="#f0c47c" opacity={lit * 0.8} />
      {/* awning: a slanted strip out over the sidewalk */}
      <polygon points={pts([[x + 4, fy, 36], [x + w - 4, fy, 36], [x + w - 4, fy + 10, 31], [x + 4, fy + 10, 31]])} fill={awning} />
      {Array.from({ length: Math.floor((w - 8) / 8) }, (_, i) => (
        <polygon key={i} points={pts([[x + 4 + i * 8, fy, 36], [x + 8 + i * 8, fy, 36], [x + 8 + i * 8, fy + 10, 31], [x + 4 + i * 8, fy + 10, 31]])} fill={shade(awning, 1.25)} opacity={i % 2 ? 0 : 0.6} />
      ))}
      <polygon points={pts([[x + w - 4, fy, 36], [x + w - 4, fy + 10, 31], [x + w - 4, fy + 10, 29], [x + w - 4, fy, 34]])} fill={shade(awning, 0.6)} />
      {/* the sign above the awning, painted on the wall */}
      <g transform={onLeft(x, fy, h - 4)} fontFamily="Bricolage Grotesque">
        <rect x={w * 0.12} y={0} width={w * 0.76} height={12} rx={1.5} fill="#1d2024" />
        <text x={w / 2} y={8.6} fontSize={Math.min(7, (w * 0.7) / (name.length * 0.62))} fontWeight={800} fill={L.lamp > 0.3 ? '#ffe2a8' : '#e9e3d6'} textAnchor="middle" letterSpacing={0.4}>{name}</text>
      </g>
      <Pool x={dx + 6} y={fy + 14} r={30} opacity={lit * L.lamp * 0.6} />
    </g>
  );
}

/**
 * A standing person (billboard). `walk` is a phase that swings the legs and bobs the body (0 when
 * standing); `facing` flips them left or right; `hand` raises a hand toward someone (a host's welcome).
 */
export function Person({ x, y, z = 0, s = 1.2, shirt = '#8f979f', pants = '#2f3a47', hair = '#2b2622', walk = 0, moving = false, facing = 1, hand = 0, opacity = 1 }: {
  x: number; y: number; z?: number; s?: number; shirt?: string; pants?: string; hair?: string; walk?: number; moving?: boolean; facing?: 1 | -1; hand?: number; opacity?: number;
}) {
  const [a, b] = P(x, y, z);
  const swing = moving ? Math.sin(walk) * 3.2 * s : 0;
  const bob = moving ? Math.abs(Math.sin(walk)) * 0.8 * s : 0;
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={facing < 0 ? `translate(${2 * a} 0) scale(-1 1)` : undefined}>
      <ellipse cx={a + 4 * s} cy={b} rx={8 * s} ry={2.6 * s} fill="#000" opacity={0.35} filter="url(#soft)" />
      <path d={`M ${a - 2.2 * s + swing} ${b} L ${a - 2 * s} ${b - 13 * s} M ${a + 2.2 * s - swing} ${b} L ${a + 2 * s} ${b - 13 * s}`} stroke={pants} strokeWidth={3.4 * s} strokeLinecap="round" />
      <g transform={`translate(0 ${-bob})`}>
        <Figure x={x} y={y} z={z + 7.5 * s} s={s * 0.92} c={shirt} hair={hair} />
        <path d={`M ${a - 6.4 * s} ${b - 30 * s} q ${-1 * s} ${8 * s} ${-0.5 * s - swing * 0.4} ${13 * s}`} stroke={shade(shirt, 0.78)} strokeWidth={2.5 * s} strokeLinecap="round" fill="none" />
        {hand > 0
          ? <path d={`M ${a + 6.4 * s} ${b - 30 * s} l ${7 * s * hand} ${3 * s * hand}`} stroke={shade(shirt, 0.78)} strokeWidth={2.5 * s} strokeLinecap="round" fill="none" />
          : <path d={`M ${a + 6.4 * s} ${b - 30 * s} q ${1 * s} ${8 * s} ${0.5 * s + swing * 0.4} ${13 * s}`} stroke={shade(shirt, 0.78)} strokeWidth={2.5 * s} strokeLinecap="round" fill="none" />}
        {hand > 0 && <circle cx={a + (6.4 + 7 * hand) * s} cy={b - (30 - 3 * hand) * s} r={1.4 * s} fill={SKIN} />}
      </g>
    </g>
  );
}

/** A pendant lamp hanging over a table: a cord, a dark shade and a warm underside at night. */
export function Pendant({ x, y, L, on = 1 }: { x: number; y: number; L: Look; on?: number }) {
  const [a, b] = P(x, y, 56), [, top] = P(x, y, 70);
  return (
    <g>
      <line x1={a} y1={top} x2={a} y2={b - 4} stroke="#16181b" strokeWidth={0.5} />
      <path d={`M ${a - 5.5} ${b} L ${a - 2.4} ${b - 4.5} L ${a + 2.4} ${b - 4.5} L ${a + 5.5} ${b} Z`} fill={shade(L.roof, 0.85)} />
      <ellipse cx={a} cy={b} rx={5.5} ry={1.5} fill={L.lamp > 0.3 ? '#ffe3ad' : shade(L.roof, 1.3)} opacity={0.5 + 0.5 * on} />
      <ellipse cx={a} cy={b + 10} rx={20} ry={13} fill="url(#glow)" opacity={L.lamp * 0.45 * on} style={{ mixBlendMode: 'screen' } as React.CSSProperties} />
    </g>
  );
}

/** A blade sign on a post at a shop's corner (billboard, faces the camera): the place's name, lit at night. */
export function BladeSign({ x, y, L, name }: { x: number; y: number; L: Look; name: string }) {
  const [a, b] = P(x, y, 0), [, top] = P(x, y, 58);
  const w = Math.max(34, name.length * 4.6);
  return (
    <g>
      <ellipse cx={a + 3} cy={b} rx={4} ry={1.4} fill="#000" opacity={0.4} />
      <rect x={a - 0.8} y={top} width={1.6} height={b - top} fill="#2b2e33" />
      <rect x={a - w / 2} y={top - 4} width={w} height={13} rx={2} fill="#1d2024" stroke={L.lamp > 0.3 ? '#ffd9a0' : '#5d6166'} strokeWidth={0.6} />
      <text x={a} y={top + 5.6} fontSize={7.2} fontWeight={800} fontFamily="Bricolage Grotesque" fill={L.lamp > 0.3 ? '#ffe2a8' : '#e9e3d6'} textAnchor="middle" letterSpacing={0.5}>{name}</text>
      <circle cx={a} cy={top + 2} r={w * 0.7} fill="url(#glow)" opacity={L.lamp * 0.25} style={{ mixBlendMode: 'screen' } as React.CSSProperties} />
    </g>
  );
}
