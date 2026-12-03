// Fixed artwork for the stage, all in the one projection (iso.ts) and lit the same way. Assets take
// a position, the current look (time of day) and plain options; none of them know about a story.
import type React from 'react';
import { P, hash, onLeft, onTop, pts, shade, type V3 } from './iso';
import type { Look } from './look';
import { Box, Flat, Pool, Roof, Shadow, WindowL, WindowR } from './parts';

// ------------------------------------------------------------------ ground and street

/** Ground plane with a faint survey grid, a road along x (y0..y1) with a dashed centre line, and sidewalks. */
export function Ground({ L, road = [200, 280] as [number, number], from = -1800, to = 2000 }: { L: Look; road?: [number, number]; from?: number; to?: number }) {
  const [y0, y1] = road;
  const grid: number[] = [];
  for (let v = -1400; v <= 1600; v += 40) grid.push(v);
  return (
    <g>
      <Flat x={from} y={-1400} w={to - from} d={3000} fill={L.ground} />
      {grid.map((v) => <polyline key={`gx${v}`} points={pts([[from, v, 0], [to, v, 0]])} stroke={L.groundLine} strokeWidth={0.5} />)}
      {Array.from({ length: Math.ceil((to - from) / 40) + 1 }, (_, i) => from + i * 40).map((u) => <polyline key={`gy${u}`} points={pts([[u, -1400, 0], [u, 1600, 0]])} stroke={L.groundLine} strokeWidth={0.5} />)}
      <Flat x={from} y={y0 - 16} w={to - from} d={16} fill={L.walk} />
      <Flat x={from} y={y1} w={to - from} d={16} fill={L.walk} />
      <Box x={from} y={y0 - 1} z={0} w={to - from} d={1} h={1.2} c={shade(L.walk, 1.15)} hide={['right']} />
      <Flat x={from} y={y0} w={to - from} d={y1 - y0} fill={L.road} />
      {Array.from({ length: Math.ceil((to - from) / 36) }, (_, i) => from + i * 36).map((u) => (
        <Flat key={`d${u}`} x={u} y={(y0 + y1) / 2 - 0.8} w={18} d={1.6} fill={L.roadLine} opacity={0.7} />
      ))}
    </g>
  );
}

/** A tree: short trunk and a rounded, two-tone canopy. */
export function Tree({ x, y, s = 1, L }: { x: number; y: number; s?: number; L: Look }) {
  const [a, b] = P(x, y, 0);
  return (
    <g>
      <ellipse cx={a + 9 * s} cy={b + 1} rx={14 * s} ry={6 * s} fill="#000" opacity={L.shadow * 0.8} filter="url(#soft)" />
      <rect x={a - 1.6 * s} y={b - 14 * s} width={3.2 * s} height={14 * s} fill={L.trunk} />
      <circle cx={a} cy={b - 22 * s} r={12 * s} fill={L.tree} />
      <circle cx={a + 4 * s} cy={b - 19 * s} r={9 * s} fill={shade(L.tree, 0.78)} />
      <circle cx={a - 4 * s} cy={b - 26 * s} r={6.5 * s} fill={shade(L.tree, 1.18)} />
    </g>
  );
}

/** A street light; at night it throws a warm pool on the ground. */
export function StreetLight({ x, y, L }: { x: number; y: number; L: Look }) {
  const [a, b] = P(x, y, 0), [, top] = P(x, y, 58);
  return (
    <g>
      <Pool x={x + 10} y={y + 14} r={46} opacity={L.lamp * 0.55} />
      <line x1={a} y1={b} x2={a} y2={top} stroke={shade(L.trim, 0.55)} strokeWidth={1.6} />
      <line x1={a} y1={top} x2={a + 9} y2={top + 5} stroke={shade(L.trim, 0.55)} strokeWidth={1.4} />
      <ellipse cx={a + 10} cy={top + 6} rx={3.4} ry={1.6} fill={L.lamp > 0.3 ? '#ffe2a8' : shade(L.trim, 0.8)} />
    </g>
  );
}

// ------------------------------------------------------------------ buildings

/** A closed house: shaded walls, windows (lit at night), a door and a gable roof. */
export function House({ x, y, w, d, h = 42, L, seed = 1, tint }: { x: number; y: number; w: number; d: number; h?: number; L: Look; seed?: number; tint?: string }) {
  const wall = tint || shade(L.wall, 0.9 + hash(seed) * 0.2);
  const lit = (k: number) => (hash(seed * 7 + k) > 0.35 ? L.windowLit : 0);
  const nL = Math.max(2, Math.floor(w / 34)), nR = Math.max(1, Math.floor(d / 40));
  return (
    <g>
      <Shadow x={x} y={y} w={w} d={d} k={16} opacity={L.shadow} soft="softer" />
      <Box x={x} y={y} w={w} d={d} h={h} c={wall} />
      {Array.from({ length: nL }, (_, i) => (
        <WindowL key={`l${i}`} x={x + 10 + i * ((w - 20) / nL) + 2} y={y + d} z={h * 0.42} w={12} h={h * 0.34} lit={lit(i)} frame={shade(L.trim, 0.9)} />
      ))}
      <polygon points={pts([[x + w * 0.5 - 5, y + d, 0], [x + w * 0.5 + 5, y + d, 0], [x + w * 0.5 + 5, y + d, h * 0.5], [x + w * 0.5 - 5, y + d, h * 0.5]])} fill={shade(L.roof, 0.7)} />
      {Array.from({ length: nR }, (_, i) => (
        <WindowR key={`r${i}`} x={x + w} y={y + d - 12 - i * ((d - 10) / nR)} z={h * 0.42} w={12} h={h * 0.34} lit={lit(9 + i)} frame={shade(L.trim, 0.75)} />
      ))}
      <Roof x={x} y={y} z={h} w={w} d={d} rise={d * 0.32} c={L.roof} />
    </g>
  );
}

/**
 * A house with its roof off and front walls cut away, like a dollhouse: a floor slab with visible
 * thickness, the two back walls (inside colour), a window in the back wall. Children are the room.
 */
export function Cutaway({ x, y, w, d, h = 66, L, children, windowAt = 0.5 }: { x: number; y: number; w: number; d: number; h?: number; L: Look; children?: React.ReactNode; windowAt?: number }) {
  const t = 4;
  return (
    <g>
      <Shadow x={x} y={y} w={w} d={d} k={18} opacity={L.shadow} soft="softer" />
      <Box x={x - t} y={y - t} z={-7} w={w + t} d={d + t} h={7} c={shade(L.wall, 0.95)} />
      <Flat x={x} y={y} w={w} d={d} fill={L.floor} />
      {Array.from({ length: Math.floor(w / 14) }, (_, i) => <polyline key={i} points={pts([[x + i * 14, y, 0.01], [x + i * 14, y + d, 0.01]])} stroke={shade(L.floor, 0.85)} strokeWidth={0.5} />)}
      {/* back-left wall (its inside faces lower right) */}
      <Box x={x - t} y={y - t} w={t} d={d + t} h={h} c={L.wallIn} right={shade(L.wallIn, 0.86)} left={shade(L.wall, 0.75)} top={shade(L.wall, 1.15)} />
      {/* back wall (its inside faces lower left) */}
      <Box x={x} y={y - t} w={w} d={t} h={h} c={L.wallIn} left={shade(L.wallIn, 0.97)} right={shade(L.wall, 0.6)} top={shade(L.wall, 1.15)} />
      <WindowL x={x + w * windowAt - 14} y={y} z={h * 0.4} w={28} h={h * 0.36} lit={0} frame={shade(L.trim, 1.1)} />
      {/* skirting */}
      <polyline points={pts([[x, y, 2], [x + w, y, 2]])} stroke={shade(L.wallIn, 0.7)} strokeWidth={0.8} />
      <polyline points={pts([[x, y, 2], [x, y + d, 2]])} stroke={shade(L.wallIn, 0.6)} strokeWidth={0.8} />
      {children}
    </g>
  );
}

// ------------------------------------------------------------------ people (faceless, set scale)

/**
 * A faceless figure (billboard) at a world point: head with hair, shoulders and torso shaded from
 * the left, arms forward when seated (resting on a table).
 */
export function Figure({ x, y, z = 0, s = 1, c = '#c9c4ba', hair = '#2b2622', seated = false }: { x: number; y: number; z?: number; s?: number; c?: string; hair?: string; seated?: boolean }) {
  const [a, b] = P(x, y, z);
  const id = `fg${Math.round(a * 10)}_${Math.round(b * 10)}`;
  const h = seated ? 15 : 24;
  const top = b - (h + 6) * s;
  return (
    <g>
      <defs><linearGradient id={id} x1="0" x2="1"><stop offset="0" stopColor={shade(c, 1.12)} /><stop offset="0.55" stopColor={c} /><stop offset="1" stopColor={shade(c, 0.62)} /></linearGradient></defs>
      {/* torso: rounded shoulders narrowing to the waist */}
      <path d={`M ${a - 7.5 * s} ${top + 4 * s} Q ${a - 7.5 * s} ${top} ${a - 3 * s} ${top} L ${a + 3 * s} ${top} Q ${a + 7.5 * s} ${top} ${a + 7.5 * s} ${top + 4 * s} L ${a + 6 * s} ${top + h * s} L ${a - 6 * s} ${top + h * s} Z`} fill={`url(#${id})`} />
      {seated && <path d={`M ${a - 7 * s} ${top + 5 * s} q -1.5 ${7 * s} ${3 * s} ${10 * s} M ${a + 7 * s} ${top + 5 * s} q 1.5 ${7 * s} ${-3 * s} ${10 * s}`} stroke={shade(c, 0.7)} strokeWidth={3.2 * s} strokeLinecap="round" fill="none" />}
      {/* neck and head */}
      <rect x={a - 1.6 * s} y={top - 2.6 * s} width={3.2 * s} height={3.4 * s} fill={shade('#c8a68a', 0.85)} />
      <ellipse cx={a} cy={top - 6.4 * s} rx={4.3 * s} ry={4.8 * s} fill="#c8a68a" />
      <ellipse cx={a + 1.6 * s} cy={top - 6 * s} rx={2.8 * s} ry={4.4 * s} fill={shade('#c8a68a', 0.8)} />
      <path d={`M ${a - 4.5 * s} ${top - 6 * s} Q ${a - 4.6 * s} ${top - 12.4 * s} ${a} ${top - 11.6 * s} Q ${a + 4.8 * s} ${top - 11.2 * s} ${a + 4.5 * s} ${top - 5.4 * s} Q ${a + 1 * s} ${top - 9 * s} ${a - 4.5 * s} ${top - 6 * s} Z`} fill={hair} />
    </g>
  );
}

/** A tradesperson kneeling with head and shoulders inside a cabinet (billboard), facing up-left. */
export function Kneeler({ x, y, z = 0, s = 1, shirt = '#4b5d72', pants = '#2f3a47' }: { x: number; y: number; z?: number; s?: number; shirt?: string; pants?: string }) {
  const [a, b] = P(x, y, z);
  return (
    <g transform={`translate(${2 * a} 0) scale(-1 1)`}>
      <ellipse cx={a + 6 * s} cy={b + 1} rx={13 * s} ry={4 * s} fill="#000" opacity={0.3} filter="url(#soft)" />
      {/* shin flat on the floor, thigh up to the hip */}
      <path d={`M ${a + 9 * s} ${b} L ${a - 2 * s} ${b - 1 * s}`} stroke={pants} strokeWidth={5 * s} strokeLinecap="round" />
      <path d={`M ${a + 9 * s} ${b - 1 * s} L ${a + 5 * s} ${b - 11 * s}`} stroke={shade(pants, 0.85)} strokeWidth={5.4 * s} strokeLinecap="round" />
      <rect x={a + 8 * s} y={b - 3.4 * s} width={5 * s} height={4 * s} rx={1.2 * s} fill="#2a2421" />
      {/* back leaning forward into the cabinet, arm reaching in */}
      <path d={`M ${a + 5 * s} ${b - 11 * s} Q ${a - 1 * s} ${b - 20 * s} ${a - 9 * s} ${b - 18 * s}`} stroke={shirt} strokeWidth={8 * s} strokeLinecap="round" fill="none" />
      <path d={`M ${a - 4 * s} ${b - 16 * s} L ${a - 10 * s} ${b - 10 * s}`} stroke={shade(shirt, 0.8)} strokeWidth={3 * s} strokeLinecap="round" />
      <circle cx={a - 11 * s} cy={b - 19 * s} r={3.6 * s} fill="#c8a68a" />
      <path d={`M ${a - 14.6 * s} ${b - 19.5 * s} a ${3.6 * s} ${3.6 * s} 0 0 1 ${7 * s} ${-1.8 * s}`} fill="#2f3640" stroke="#2f3640" strokeWidth={1 * s} />
    </g>
  );
}

// ------------------------------------------------------------------ vehicles

export interface VanProps {
  x: number; y: number; L: Look; body?: string; brand?: string; sub?: string;
  /** 0..1: the phone on the dashboard lights up. */
  phone?: number; headlights?: number; wheelTurn?: number;
}

/** A service van facing +x (toward the lower right): box body, sloped windshield, lettering on its side. */
export function Van({ x, y, L, body = '#e6e3dc', brand, sub, phone = 0, headlights = 0, wheelTurn = 0 }: VanProps) {
  const W = 30, B = 52, F = 72, H = 32, base = 4;
  const glass = '#1c232a';
  const wheel = (u: number) => (
    <g transform={onLeft(x, y + W, 14)}>
      <circle cx={u} cy={9} r={6.6} fill="#141517" />
      <circle cx={u} cy={9} r={3.1} fill="#7d8186" />
      <line x1={u + Math.cos(wheelTurn) * 3} y1={9 + Math.sin(wheelTurn) * 3} x2={u - Math.cos(wheelTurn) * 3} y2={9 - Math.sin(wheelTurn) * 3} stroke="#3b3e42" strokeWidth={0.9} />
    </g>
  );
  return (
    <g>
      <Shadow x={x} y={y} w={F} d={W} k={10} opacity={L.shadow + 0.1} />
      <Pool x={x + F + 26} y={y + W / 2} r={38} opacity={headlights * 0.7} />
      {/* body */}
      <Box x={x} y={y} z={base} w={B} d={W} h={H - base} c={body} edge={shade(body, 0.55)} />
      {/* cab below the windshield, and the nose */}
      <Box x={x + B} y={y} z={base} w={F - B} d={W} h={14} c={body} edge={shade(body, 0.55)} />
      {/* side panel of the cab above the bonnet line, with its window */}
      <polygon points={pts([[x + B, y + W, base + 14], [x + B + 14, y + W, base + 14], [x + B, y + W, H]])} fill={shade(body, 0.8)} stroke={shade(body, 0.55)} strokeWidth={0.35} />
      <polygon points={pts([[x + B + 2, y + W, base + 16], [x + B + 10.5, y + W, base + 16], [x + B + 2, y + W, H - 3]])} fill={glass} />
      {/* windshield (faces up and to the lower right) */}
      <polygon points={pts([[x + B, y + 1.5, H], [x + B, y + W - 1.5, H], [x + B + 14, y + W - 1.5, base + 14], [x + B + 14, y + 1.5, base + 14]])} fill={glass} />
      {/* the phone on the dashboard, seen through the glass */}
      <polygon points={pts([[x + B + 9, y + 6, base + 17.5], [x + B + 9, y + 12, base + 17.5], [x + B + 12, y + 12, base + 15.5], [x + B + 12, y + 6, base + 15.5]])} fill={phone > 0 ? '#bcd3ef' : '#2a3038'} opacity={0.4 + phone * 0.6} />
      <polygon points={pts([[x + B, y + 1.5, H], [x + B, y + W - 1.5, H], [x + B + 14, y + W - 1.5, base + 14], [x + B + 14, y + 1.5, base + 14]])} fill="url(#glass)" />
      {/* lights */}
      <polygon points={pts([[x + F, y + 3, base + 7], [x + F, y + 8, base + 7], [x + F, y + 8, base + 10], [x + F, y + 3, base + 10]])} fill={headlights > 0.1 ? '#fff1cc' : '#d8d6d0'} />
      <polygon points={pts([[x + F, y + W - 8, base + 7], [x + F, y + W - 3, base + 7], [x + F, y + W - 3, base + 10], [x + F, y + W - 8, base + 10]])} fill={headlights > 0.1 ? '#fff1cc' : '#d8d6d0'} />
      {/* roof rack */}
      <polyline points={pts([[x + 4, y + 5, H + 2.5], [x + B - 4, y + 5, H + 2.5]])} stroke={shade(body, 0.5)} strokeWidth={0.9} />
      <polyline points={pts([[x + 4, y + W - 5, H + 2.5], [x + B - 4, y + W - 5, H + 2.5]])} stroke={shade(body, 0.5)} strokeWidth={0.9} />
      {/* contact shadows under the near wheels, so the van sits on the road */}
      {[14, 60].map((u) => { const [ca, cb] = P(x + u, y + W, 0); return <ellipse key={u} cx={ca} cy={cb} rx={7} ry={2.2} fill="#000" opacity={0.35 + L.shadow * 0.4} />; })}
      {wheel(14)}
      {wheel(60)}
      {/* front bumper and a step under the side door */}
      <polygon points={pts([[x + F + 0.6, y + 1, base], [x + F + 0.6, y + W - 1, base], [x + F + 0.6, y + W - 1, base + 4], [x + F + 0.6, y + 1, base + 4]])} fill="#2b2e33" />
      <polygon points={pts([[x + 22, y + W + 0.4, base], [x + 40, y + W + 0.4, base], [x + 40, y + W + 0.4, base + 2]])} fill="#2b2e33" />
      {/* door handles: the cab door and the sliding side door */}
      <polyline points={pts([[x + B + 4, y + W + 0.3, base + 12], [x + B + 7, y + W + 0.3, base + 12]])} stroke={shade(body, 0.35)} strokeWidth={0.9} strokeLinecap="round" />
      <polyline points={pts([[x + 34, y + W + 0.3, base + 14], [x + 37, y + W + 0.3, base + 14]])} stroke={shade(body, 0.35)} strokeWidth={0.9} strokeLinecap="round" />
      <polyline points={pts([[x + 22, y + W + 0.2, base + 1], [x + 22, y + W + 0.2, H - 1]])} stroke={shade(body, 0.62)} strokeWidth={0.45} />
      {/* side mirror on its arm, by the windshield */}
      <polyline points={pts([[x + B + 1, y + W, H - 7], [x + B + 1, y + W + 3.2, H - 7]])} stroke="#2b2e33" strokeWidth={0.8} />
      <polygon points={pts([[x + B + 0.4, y + W + 2.6, H - 9.5], [x + B + 0.4, y + W + 4.6, H - 9.5], [x + B + 0.4, y + W + 4.6, H - 5], [x + B + 0.4, y + W + 2.6, H - 5]])} fill="#2b2e33" />
      {/* lettering on the side */}
      {brand && (
        <g transform={onLeft(x, y + W, H)} fontFamily="Bricolage Grotesque" fill={shade(body, 0.22)}>
          <text x={B / 2} y={11.5} fontSize={Math.min(6.2, 44 / (brand.length * 0.64))} fontWeight={800} textAnchor="middle" letterSpacing={0.2}>{brand}</text>
          {sub && <text x={B / 2} y={18} fontSize={Math.min(3.4, 44 / (sub.length * 0.62))} fontWeight={600} textAnchor="middle" fontFamily="DM Sans" letterSpacing={0.6}>{sub}</text>}
          <line x1={6} y1={21} x2={B - 6} y2={21} stroke={shade(body, 0.4)} strokeWidth={0.5} />
        </g>
      )}
    </g>
  );
}

// ------------------------------------------------------------------ rooms

/** A kitchen table with two chairs behind it, mugs and a pendant lamp; things on the top are children. */
export function KitchenTable({ x, y, w = 56, d = 36, L, children, people }: { x: number; y: number; w?: number; d?: number; L: Look; children?: React.ReactNode; people?: string[] }) {
  const z = 26, wood = shade(L.floor, 1.35);
  const leg = (u: number, v: number) => <Box key={`${u}${v}`} x={x + u} y={y + v} w={2.4} d={2.4} h={z - 2} c={shade(wood, 0.8)} />;
  const [lx, ly] = P(x + w / 2, y + d * 0.8, 74);
  return (
    <g>
      <Shadow x={x} y={y} w={w} d={d} k={8} opacity={L.shadow} />
      <Pool x={x + w / 2} y={y + d / 2} z={0} r={70} opacity={L.lamp * 0.42} />
      {/* chairs and the two of them, behind the table */}
      {(people || []).map((c, i) => (
        <g key={i}>
          <Box x={x + 10 + i * 24} y={y - 14} w={12} d={12} h={14} c={shade(wood, 0.7)} />
          <Box x={x + 10 + i * 24} y={y - 15} w={12} d={2} h={34} c={shade(wood, 0.7)} />
          <Figure x={x + 16 + i * 24} y={y - 6} z={14} c={c} seated s={1.25} />
        </g>
      ))}
      {leg(1, 1)}{leg(w - 3.4, 1)}{leg(1, d - 3.4)}{leg(w - 3.4, d - 3.4)}
      <Box x={x} y={y} z={z - 2.2} w={w} d={d} h={2.2} c={wood} edge={shade(wood, 0.7)} />
      {children}
      {/* pendant lamp */}
      <line x1={lx} y1={ly - 9} x2={lx} y2={ly} stroke="#111" strokeWidth={0.6} />
      <path d={`M ${lx - 9} ${ly + 9} L ${lx - 4} ${ly} L ${lx + 4} ${ly} L ${lx + 9} ${ly + 9} Z`} fill={shade(L.roof, 0.8)} />
      <ellipse cx={lx} cy={ly + 9} rx={9} ry={2.4} fill={L.lamp > 0.3 ? '#ffe3ad' : shade(L.roof, 1.2)} />
      <ellipse cx={lx} cy={ly + 22} rx={40} ry={26} fill="url(#glow)" opacity={L.lamp * 0.55} style={{ mixBlendMode: 'screen' }} />
    </g>
  );
}

/** A mug (billboard) on a surface at z. */
export const Mug = ({ x, y, z, c = '#d9d4ca' }: { x: number; y: number; z: number; c?: string }) => {
  const [a, b] = P(x, y, z);
  return (
    <g>
      <rect x={a - 2.6} y={b - 5.6} width={5.2} height={5.6} rx={0.8} fill={c} />
      <rect x={a + 0.4} y={b - 5.6} width={2.2} height={5.6} rx={0.6} fill={shade(c, 0.8)} />
      <ellipse cx={a} cy={b - 5.6} rx={2.6} ry={1} fill={shade(c, 0.6)} />
      <path d={`M ${a + 2.6} ${b - 4.4} q 2 0.6 0 2.6`} stroke={c} strokeWidth={0.8} fill="none" />
    </g>
  );
};

/** A phone lying face up on a surface; `lit` lights its screen. */
export function PhoneFlat({ x, y, z, lit = 0 }: { x: number; y: number; z: number; lit?: number }) {
  return (
    <g>
      <Flat x={x} y={y} z={z} w={6.5} d={12} fill="#0f1012" stroke="#2c2f33" sw={0.4} />
      <Flat x={x + 0.6} y={y + 0.7} z={z + 0.05} w={5.3} d={10.6} fill={lit > 0 ? '#9fc0ea' : '#1b1e22'} opacity={0.35 + lit * 0.65} />
    </g>
  );
}

/**
 * The quote sheet lying on a surface: business, job, two line items and the total, printed on the
 * paper (flat on the top face). `stamp` 0..1 lands an accent tick on it.
 */
export function QuoteSheet({ x, y, z, L, business, job, items, total, stamp = 0 }: { x: number; y: number; z: number; L: Look; business: string; job: string; items: [string, string][]; total: string; stamp?: number }) {
  const w = 22, d = 28;
  return (
    <g>
      <Flat x={x + 1.2} y={y - 0.6} z={z} w={w} d={d} fill="#000" opacity={0.35} />
      <Flat x={x} y={y} z={z + 0.05} w={w} d={d} fill={L.paper} />
      <g transform={onTop(x, y, z + 0.06)} fontFamily="DM Sans" fill={L.text}>
        {/* text runs along x; the sheet is read from its x edge, so rotate the page a quarter turn */}
        <g transform={`translate(0 ${d}) rotate(-90)`}>
          <text x={2} y={4.2} fontSize={2.7} fontWeight={800} fontFamily="Bricolage Grotesque">{business}</text>
          <text x={2} y={7.4} fontSize={1.6} fill="#55585e" letterSpacing={0.15}>{job.toUpperCase()}</text>
          <line x1={2} y1={9} x2={d - 2} y2={9} stroke="#c9c2b5" strokeWidth={0.25} />
          {items.map(([a, b], i) => (
            <g key={i}>
              <text x={2} y={12 + i * 2.8} fontSize={1.75}>{a}</text>
              <text x={d - 2} y={12 + i * 2.8} fontSize={1.75} textAnchor="end">{b}</text>
            </g>
          ))}
          <line x1={2} y1={17.2} x2={d - 2} y2={17.2} stroke="#16171a" strokeWidth={0.3} />
          <text x={2} y={19.8} fontSize={2} fontWeight={700}>Total</text>
          <text x={d - 2} y={19.8} fontSize={2.3} fontWeight={800} textAnchor="end">{total}</text>
          {stamp > 0 && (
            <g transform={`translate(${d - 6} 5) scale(${0.6 + stamp * 0.4}) rotate(-8)`} opacity={Math.min(1, stamp * 1.6)}>
              <circle r={3.4} fill="none" stroke="#ff5b1f" strokeWidth={0.55} />
              <path d="M -1.7 0.1 L -0.4 1.4 L 1.9 -1.3" stroke="#ff5b1f" strokeWidth={0.75} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
        </g>
      </g>
    </g>
  );
}

/** The corners of the quote sheet on screen (stage coords), for the fold into a paper plane. */
export const sheetCorners = (x: number, y: number, z: number): [number, number][] => ([[x, y, z], [x + 22, y, z], [x + 22, y + 28, z], [x, y + 28, z]] as V3[]).map(([a, b, c]) => P(a, b, c || 0));

/** A kitchen run along the back wall with the sink cabinet open and a plumber lying under it. */
export function SinkJob({ x, y, L, t, worker = true }: { x: number; y: number; L: Look; t: number; worker?: boolean }) {
  const cab = '#b9b2a6';
  const drip = (t % 24) / 24;
  return (
    <g>
      {/* counter run */}
      <Box x={x} y={y} w={110} d={20} h={24} c={cab} edge={shade(cab, 0.6)} />
      <Box x={x - 1} y={y - 1} z={24} w={112} d={22} h={2.2} c="#6d6a66" />
      {/* sink basin */}
      <Flat x={x + 44} y={y + 4} z={26.3} w={22} d={12} fill="#3b3f44" />
      <Box x={x + 53} y={y + 1} z={26.2} w={2} d={2} h={8} c="#a9adb1" />
      {/* open cabinet under the sink: dark void and the door swung out */}
      <polygon points={pts([[x + 44, y + 20, 2], [x + 66, y + 20, 2], [x + 66, y + 20, 22], [x + 44, y + 20, 22]])} fill="#141518" />
      <polygon points={pts([[x + 66, y + 20, 2], [x + 66, y + 40, 2], [x + 66, y + 40, 22], [x + 66, y + 20, 22]])} fill={shade(cab, 0.82)} stroke={shade(cab, 0.55)} strokeWidth={0.35} />
      {/* door lines on the other cabinets */}
      {[0, 22, 88].map((u) => <polyline key={u} points={pts([[x + u + 11, y + 20, 4], [x + u + 11, y + 20, 21]])} stroke={shade(cab, 0.6)} strokeWidth={0.4} />)}
      {/* the plumber, kneeling with his head in the cabinet */}
      {worker && <Kneeler x={x + 56} y={y + 34} s={1.15} />}
      {/* toolbox, a work light and a towel catching drips */}
      <Box x={x + 72} y={y + 32} w={16} d={9} h={8} c="#8c3b2e" edge="#4a1f18" />
      <Box x={x + 76} y={y + 34} w={8} d={2} h={11} c="#2d2f33" />
      <Flat x={x + 30} y={y + 24} z={0.05} w={12} d={10} fill="#9db0bf" opacity={0.8} />
      <circle cx={P(x + 36, y + 28, 0)[0]} cy={P(x + 36, y + 28, 0)[1] - 12 * (1 - drip)} r={0.9} fill="#a9cbe6" opacity={1 - drip * 0.6} />
      <WindowL x={x + 40} y={y} z={38} w={30} h={20} lit={0} frame={shade(L.trim, 1.1)} />
    </g>
  );
}

/** A plain run of kitchen units with a tall fridge, for a room's side wall (along y at x). */
export function KitchenRun({ x, y, d, L }: { x: number; y: number; d: number; L: Look }) {
  const cab = shade(L.wallIn, 0.92);
  return (
    <g>
      <Box x={x} y={y} w={16} d={18} h={56} c="#c9c6c0" edge="#7d7a75" />
      <Box x={x} y={y + 18} w={16} d={d - 18} h={24} c={cab} edge={shade(cab, 0.6)} />
      <Box x={x - 1} y={y + 17} z={24} w={18} d={d - 16} h={2} c="#5f5c58" />
      {[30, 52, 74].filter((v) => v < d - 6).map((v) => <polyline key={v} points={pts([[x + 16, y + v, 4], [x + 16, y + v, 21]])} stroke={shade(cab, 0.6)} strokeWidth={0.4} />)}
    </g>
  );
}


// ------------------------------------------------------------------ household problems

/** An upright water heater (a cylinder) standing on the floor; `leak` 0..1 runs a drip and a pool. */
export function WaterHeater({ x, y, r = 9, h = 46, L, leak = 0, t = 0 }: { x: number; y: number; r?: number; h?: number; L: Look; leak?: number; t?: number }) {
  const [a, b] = P(x, y, 0);
  const rx = r * 1.2247, ry = r * 0.7071;
  const tank = '#c8c4bb';
  const id = `wh${Math.round(a)}_${Math.round(b)}`;
  const drip = (t % 18) / 18;
  return (
    <g>
      <defs><linearGradient id={id} x1="0" x2="1"><stop offset="0" stopColor={shade(tank, 0.95)} /><stop offset="0.35" stopColor={shade(tank, 1.08)} /><stop offset="1" stopColor={shade(tank, 0.55)} /></linearGradient></defs>
      <ellipse cx={a + 6} cy={b - 2} rx={rx + 2} ry={ry + 1} fill="#000" opacity={L.shadow} filter="url(#soft)" />
      {leak > 0 && <Puddle x={x + r + 6} y={y + r + 10} r={4 + leak * 26} />}
      <path d={`M ${a - rx} ${b - h} L ${a - rx} ${b} A ${rx} ${ry} 0 0 0 ${a + rx} ${b} L ${a + rx} ${b - h} Z`} fill={`url(#${id})`} />
      <ellipse cx={a} cy={b - h} rx={rx} ry={ry} fill={shade(tank, 1.15)} />
      {/* pipes out of the top, a label plate and the valve */}
      <rect x={a - 4} y={b - h - 12} width={2} height={12} fill="#9a7a52" />
      <rect x={a + 3} y={b - h - 12} width={2} height={12} fill="#9aa0a6" />
      <rect x={a - 4} y={b - h * 0.55} width={7} height={5} rx={0.6} fill={shade(tank, 0.75)} />
      <circle cx={a + rx * 0.55} cy={b - 7} r={1.6} fill="#5d6166" />
      {/* the relief valve near the top and its discharge pipe down the side */}
      <rect x={a + rx - 1} y={b - h + 5} width={3.2} height={2.6} rx={0.5} fill="#a88a5a" />
      <rect x={a + rx + 1.2} y={b - h + 6} width={1.2} height={h - 9} fill="#9aa0a6" />
      {/* the gas control at the base and the ring the tank stands on */}
      <rect x={a - rx * 0.5} y={b - 12} width={6} height={4.5} rx={0.8} fill="#3e4247" />
      <circle cx={a - rx * 0.5 + 3} cy={b - 9.8} r={1.1} fill="#c9452a" />
      <path d={`M ${a - rx} ${b - 2} A ${rx} ${ry} 0 0 0 ${a + rx} ${b - 2} L ${a + rx} ${b} A ${rx} ${ry} 0 0 1 ${a - rx} ${b} Z`} fill={shade(tank, 0.5)} />
      {leak > 0 && <circle cx={a + rx * 0.55} cy={b - 5 + drip * 6} r={0.9} fill="#a9cbe6" opacity={leak * (1 - drip * 0.5)} />}
    </g>
  );
}

/** Water spreading on a floor (lies flat, catches a little light). */
export function Puddle({ x, y, z = 0.2, r }: { x: number; y: number; z?: number; r: number }) {
  const [a, b] = P(x, y, z);
  return (
    <g>
      <ellipse cx={a} cy={b} rx={r * 1.25} ry={r * 0.66} fill="#7fa6c4" opacity={0.42} />
      <ellipse cx={a - r * 0.3} cy={b - r * 0.12} rx={r * 0.5} ry={r * 0.18} fill="#dbe9f4" opacity={0.3} />
    </g>
  );
}

/** A standing figure looking down at a phone in hand (the business owner on their own). */
export function Owner({ x, y, z = 0, s = 1.25, shirt = '#4b5d72', phone = 0, alarm = 0 }: { x: number; y: number; z?: number; s?: number; shirt?: string; phone?: number; alarm?: number }) {
  const [a, b] = P(x, y, z);
  return (
    <g>
      <ellipse cx={a + 4 * s} cy={b} rx={8 * s} ry={2.6 * s} fill="#000" opacity={0.35} filter="url(#soft)" />
      <path d={`M ${a - 2.4 * s} ${b} L ${a - 2 * s} ${b - 13 * s} M ${a + 2.4 * s} ${b} L ${a + 2 * s} ${b - 13 * s}`} stroke="#2f3a47" strokeWidth={3.4 * s} strokeLinecap="round" />
      <Figure x={x} y={y} z={z + 7.5 * s} s={s * 0.92} c={shirt} />
      {/* forearms raised to a phone at chest height */}
      {alarm > 0
        // hands thrown up: alarm at what they've just seen
        ? <path d={`M ${a - 6 * s} ${b - 30 * s} l ${-4 * s} ${-9 * s * alarm} M ${a + 6 * s} ${b - 30 * s} l ${4 * s} ${-9 * s * alarm}`} stroke={shade(shirt, 0.75)} strokeWidth={2.6 * s} strokeLinecap="round" fill="none" />
        : <path d={`M ${a - 6 * s} ${b - 30 * s} q 0 ${7 * s} ${4.5 * s} ${9 * s} M ${a + 6 * s} ${b - 30 * s} q 0 ${7 * s} ${-4.5 * s} ${9 * s}`} stroke={shade(shirt, 0.75)} strokeWidth={2.6 * s} strokeLinecap="round" fill="none" />}
      {alarm <= 0 && <rect x={a - 2 * s} y={b - 23 * s} width={3.6 * s} height={5.4 * s} rx={0.6 * s} fill={phone > 0 ? '#bcd3ef' : '#16181b'} opacity={0.6 + phone * 0.4} />}
    </g>
  );
}
