// Sets for the "freight" group (see lib/marketing/story-sets.js for what each one shows): shipping and
// logistics, engineering, real estate. Drawn in the street's look: flat shapes, muted greys from the
// palette, faceless people, one orange accent on whatever needs attention.
import type React from 'react';
import { C } from '../theme';
import { Clock, Glow, Person, Vehicle, Win, hash, wrap, type Pal, type Tod } from '../World';
import type { SetDef, SetProps } from './types';
import { Alert, Clouds, DeskPhone, Room, Sky, Steam, StreetWindow, grass, wood } from './parts';

export const F = 'DM Sans';
/** A colour for each time of day. */
export const tc = (tod: Tod, d: string, k: string, n: string) => (tod === 'day' ? d : tod === 'dusk' ? k : n);
export const card = (tod: Tod) => tc(tod, '#a88a5c', '#6e5c42', '#56493a');
export const cardDark = (tod: Tod) => tc(tod, '#8c7149', '#584a35', '#463b2e');
export const paper = (tod: Tod) => tc(tod, '#e6e1d6', '#a29e95', '#86837c');
export const sm = (v: number) => { const c = Math.min(1, Math.max(0, v)); return c * c * (3 - 2 * c); };

type PersonArgs = Omit<Parameters<typeof Person>[0], 'x' | 'y'>;
/** A person at set scale with extra bits (arms, a vest, a headset) drawn in the person's own units. */
export function Rig({ x, y, s = 3, lean = 0, children, ...rest }: { x: number; y: number; s?: number; lean?: number; children?: React.ReactNode } & PersonArgs) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${lean})`}>
      <Person x={0} y={0} {...rest} />
      {children}
    </g>
  );
}
/** An arm from the shoulder to (hx, hy), in person units. */
export const Arm = ({ hx, hy, tone, sit = false, face = 1 }: { hx: number; hy: number; tone: string; sit?: boolean; face?: 1 | -1 }) => {
  const sy = sit ? -52 : -52;
  const ex = (6 * face + hx) / 2 + 3 * face, ey = (sy + hy) / 2 + 6;
  return <path d={`M ${6 * face} ${sy} Q ${ex} ${ey} ${hx} ${hy}`} stroke={tone} strokeWidth={5} fill="none" strokeLinecap="round" />;
};
/** A muted hi-vis vest over the torso. */
export const Vest = ({ sit = false }: { sit?: boolean }) => (
  <g>
    <rect x={-11} y={-58} width={22} height={sit ? 32 : 34} rx={8} fill="#a9a56f" />
    <rect x={-11} y={-44} width={22} height={2.5} fill="#e4e1d6" />
    <rect x={-11} y={-36} width={22} height={2.5} fill="#e4e1d6" />
  </g>
);
/** A white hard hat (the orange one is for safety accents only). */
export const HardHat = ({ col = '#d9d6cf' }: { col?: string }) => (
  <g>
    <path d="M -11 -71 a 11 10.5 0 0 1 22 0 z" fill={col} />
    <rect x={-13} y={-72} width={26} height={2.5} rx={1} fill={col} />
  </g>
);
/** A headset over the head with a boom mic toward the front. */
export const Headset = ({ face = 1 }: { face?: 1 | -1 }) => (
  <g>
    <path d="M -10.5 -70 A 10.5 11 0 0 1 10.5 -70" stroke="#2a2d32" strokeWidth={2.4} fill="none" />
    <rect x={-13} y={-74} width={5} height={9} rx={2} fill="#2a2d32" />
    <rect x={8} y={-74} width={5} height={9} rx={2} fill="#2a2d32" />
    <path d={`M ${10 * face} -66 q ${2 * face} 6 ${-4 * face} 9`} stroke="#2a2d32" strokeWidth={1.8} fill="none" />
    <circle cx={6 * face} cy={-57} r={1.8} fill="#2a2d32" />
  </g>
);

/** A pallet of boxes, (x, y) its bottom-left, in the units of whatever scale it is drawn at. */
export function Load({ x, y, tod, seed = 0, w = 44 }: { x: number; y: number; tod: Tod; seed?: number; w?: number }) {
  const h1 = 14 + hash(seed) * 3, h2 = 12 + hash(seed + 1) * 5;
  const b = y - 5;
  return (
    <g>
      <rect x={x} y={y - 5} width={w} height={5} fill={wood(tod)} />
      {[0.12, 0.45, 0.78].map((f) => <rect key={f} x={x + w * f} y={y - 3} width={w * 0.12} height={3} fill="#000" opacity={0.35} />)}
      <rect x={x + 1} y={b - h1} width={w / 2 - 1.5} height={h1} fill={card(tod)} />
      <rect x={x + w / 2 + 0.5} y={b - h1} width={w / 2 - 1.5} height={h1} fill={cardDark(tod)} />
      <rect x={x + 3} y={b - h1 - h2} width={w - 6} height={h2} fill={card(tod)} />
      <rect x={x + w / 2 - 1} y={b - h1 - h2} width={2} height={h2} fill="#d9d0bc" opacity={0.5} />
      <rect x={x + 6} y={b - h1 + 4} width={8} height={5} fill={paper(tod)} />
      <rect x={x} y={b - h1 - h2} width={w} height={h1 + h2} fill="#fff" opacity={0.07} />
    </g>
  );
}

/** A forklift facing right (flip with face), driver aboard; lift in its own units, 0 = forks on the floor. */
export function Forklift({ x, y, s = 2.6, lift = 0, load = false, face = 1, frame, tod, tint = C.orange, seed = 0 }: { x: number; y: number; s?: number; lift?: number; load?: boolean; face?: 1 | -1; frame: number; tod: Tod; tint?: string; seed?: number }) {
  const spin = (frame * 12) % 360;
  const ext = Math.max(0, lift - 60);
  return (
    <g transform={`translate(${x} ${y}) scale(${s * face} ${s})`}>
      <rect x={30} y={-112 - ext} width={4} height={108 + ext} fill="#3a3f46" />
      <rect x={34} y={-112} width={5} height={108} fill="#2a2d32" />
      <g transform={`translate(0 ${-lift})`}>
        <rect x={36} y={-40} width={5} height={36} fill="#2a2d32" />
        <rect x={36} y={-6} width={46} height={4} fill="#2a2d32" />
        {load && <Load x={38} y={-6} tod={tod} seed={seed} />}
      </g>
      <path d="M -22 -40 L -18 -104 M 22 -104 L 26 -40" stroke="#2a2d32" strokeWidth={3.5} />
      <rect x={-24} y={-108} width={50} height={5} fill="#2a2d32" />
      <rect x={-12} y={-50} width={6} height={12} fill="#2a2d32" />
      <Person x={-4} y={-14} pose="sit" tone="#6f757e" />
      <path d="M -44 -12 L -44 -46 Q -44 -52 -38 -52 L -24 -52 L -18 -38 L 30 -38 L 30 -12 Z" fill={tint} />
      <rect x={-46} y={-50} width={8} height={38} fill="#2a2d32" />
      <rect x={4} y={-38} width={26} height={3} fill="#000" opacity={0.25} />
      {[[-28, 10], [18, 12]].map(([wx, r]) => (
        <g key={wx} transform={`rotate(${spin} ${wx} ${-r})`}>
          <circle cx={wx} cy={-r} r={r} fill="#111214" />
          <circle cx={wx} cy={-r} r={r * 0.45} fill="#5a6068" />
          <rect x={wx - 1} y={-2 * r + 1} width={2} height={r * 0.5} fill="#5a6068" />
        </g>
      ))}
    </g>
  );
}

/** A window with a road outside and a truck going past now and then. */
export function RoadWindow({ x, y, w, h, pal, frame, tod, brand }: { x: number; y: number; w: number; h: number; pal: Pal; frame: number; tod: Tod; brand?: string }) {
  const id = `rw${x}${y}`;
  const s = Math.min(0.8, h / 380);
  const vx = wrap(frame * 2.4 + x, -340 * s - 40, w + 500);
  const cx = wrap(-frame * 3.4 + x * 2, -200, w + 300);
  return (
    <g>
      <clipPath id={id}><rect x={x} y={y} width={w} height={h} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x={x} y={y} width={w} height={h} fill="url(#sky)" />
        {Array.from({ length: Math.ceil(w / 90) + 1 }, (_, k) => <rect key={k} x={x + k * 90 - 20} y={y + h * 0.42 - (k % 3) * 26} width={72} height={h} fill={pal.far} />)}
        {Array.from({ length: Math.ceil(w / 90) + 1 }, (_, k) => <Win key={k} x={x + k * 90 - 4} y={y + h * 0.5 - (k % 3) * 26} w={20} h={24} lit={hash(k + x) < pal.lit} pal={pal} />)}
        <rect x={x} y={y + h * 0.84} width={w} height={h * 0.16} fill={pal.road} />
        <g transform={`translate(${x + cx} ${y + h * 0.9}) scale(${s * 0.9})`}><Vehicle kind="car" x={0} y={0} dir={-1} frame={frame} tint="#6d7680" lights={tod !== 'day'} /></g>
        <g transform={`translate(${x + vx - 330 * s} ${y + h * 0.97}) scale(${s})`}><Vehicle kind="semi" x={0} y={0} dir={1} frame={frame} tint="#d9dcdf" brand={brand} lights={tod !== 'day'} /></g>
      </g>
      <rect x={x - 10} y={y - 10} width={w + 20} height={h + 20} fill="none" stroke="#2f3338" strokeWidth={20} />
      <rect x={x + w / 2 - 4} y={y} width={8} height={h} fill="#2f3338" />
      <rect x={x - 20} y={y + h + 8} width={w + 40} height={14} fill="#2f3338" />
    </g>
  );
}

/** Rounded hedges and shrubs along the bottom of an outdoor set. */
export function Hedges({ pal, y = 1880, n = 9 }: { pal: Pal; y?: number; n?: number }) {
  return (
    <g>
      <rect x={-300} y={y - 40} width={1680} height={2320 - y + 40} fill={pal.trunk} opacity={0.55} />
      {Array.from({ length: n }, (_, k) => <circle key={k} cx={-260 + k * (1700 / (n - 1))} cy={y + 20 + (k % 2) * 30} r={90 + (k % 3) * 18} fill={pal.tree[k % 3]} />)}
    </g>
  );
}

/** A hanging real-estate sign on a post: board with an orange band and one or two short words. */
export function YardSign({ x, y, words, tod, frame, w = 250, h = 160, balloons = false }: { x: number; y: number; words: string[]; tod: Tod; frame: number; w?: number; h?: number; balloons?: boolean }) {
  const swing = Math.sin(frame / 26) * 2.2;
  const board = tc(tod, '#f2eee6', '#b7b3aa', '#9a978f');
  const size = Math.min(58, (w - 30) / (Math.max(...words.map((s) => s.length)) * 0.68));
  return (
    <g>
      {balloons && [0, 1, 2].map((k) => {
        const bx = x - 30 + k * 34 + Math.sin(frame / 20 + k * 2) * 8;
        const by = y - 300 - (k % 2) * 46 + Math.sin(frame / 16 + k) * 6;
        return (
          <g key={k}>
            <path d={`M ${x + 6} ${y - 150} Q ${(x + bx) / 2 + 10} ${(y - 150 + by) / 2} ${bx} ${by + 34}`} stroke="#d9d6cf" strokeWidth={2} fill="none" />
            <ellipse cx={bx} cy={by} rx={28} ry={34} fill={k === 1 ? '#e6e1d6' : C.orange} opacity={k === 1 ? 0.9 : 1} />
            <ellipse cx={bx - 9} cy={by - 12} rx={6} ry={9} fill="#fff" opacity={0.25} />
          </g>
        );
      })}
      <rect x={x} y={y - 160} width={12} height={h + 260} fill="#3a3f46" />
      <rect x={x} y={y - 160} width={w + 30} height={10} fill="#3a3f46" />
      <g transform={`rotate(${swing} ${x + 20 + w / 2} ${y - 150})`}>
        <line x1={x + 40} y1={y - 150} x2={x + 40} y2={y - 110} stroke="#3a3f46" strokeWidth={3} />
        <line x1={x + w} y1={y - 150} x2={x + w} y2={y - 110} stroke="#3a3f46" strokeWidth={3} />
        <rect x={x + 20} y={y - 110} width={w} height={h} rx={4} fill={board} />
        <rect x={x + 20} y={y - 110} width={w} height={22} rx={4} fill={C.orange} />
        {words.map((s, i) => (
          <text key={i} x={x + 20 + w / 2} y={y - 110 + 22 + (h - 22) / 2 + (i - (words.length - 1) / 2) * size * 1.02 + size * 0.36} textAnchor="middle" fontFamily={F} fontWeight={800} fontSize={size} letterSpacing={1.5} fill="#26292e">{s}</text>
        ))}
      </g>
    </g>
  );
}

// ------------------------------------------------------------------ shipping and logistics

/** A loading dock: a trailer backed in, a forklift bringing pallets out, a worker pulling them away on a jack. */
function LoadingDock({ frame, pal, tod, kit }: SetProps) {
  const DOCK = 1290, YARD = 1372;
  const night = tod !== 'day';
  const concrete = tc(tod, '#7b8086', '#3a3f46', '#2f3338');
  const trailerC = tc(tod, '#cdd0d4', '#6c727a', '#52575e');
  // The forklift (facing left) brings a pallet out of the trailer, sets it down on a waiting pallet jack,
  // then backs into the trailer again; the worker pulls the jack and pallet away to the left.
  const cyc = (frame % 240) / 240;
  const seg = (a: number, b: number) => sm((cyc - a) / (b - a));
  let fx = 800, lift = 0, loaded = false;
  if (cyc < 0.3) { fx = 800 - 470 * seg(0, 0.3); lift = 8; loaded = true; }
  else if (cyc < 0.42) { fx = 330; lift = 8 * (1 - seg(0.3, 0.42)); loaded = true; }
  else if (cyc < 0.7) { fx = 330 + 470 * seg(0.42, 0.7); }
  const jackIn = cyc < 0.38 ? -480 + 547 * seg(0, 0.38) : cyc < 0.46 ? 67 : 67 - 560 * seg(0.46, 0.98);
  const pulling = cyc >= 0.46;
  const hasPallet = cyc >= 0.42;
  const jx = jackIn;
  const brandSize = Math.min(54, 600 / Math.max(6, kit.brand.length * 0.64));
  const signSize = Math.min(40, 370 / Math.max(6, kit.brand.length * 0.66));
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={960} />
      <Clouds pal={pal} frame={frame} y={220} />
      {/* Across the yard: another building with trailers parked nose-out at its docks. */}
      <rect x={520} y={640} width={900} height={330} fill={pal.far} />
      <rect x={510} y={628} width={920} height={16} fill={pal.roof} />
      {[0, 1, 2, 3].map((i) => {
        const dx = 600 + i * 190;
        return (
          <g key={i}>
            <rect x={dx} y={800} width={130} height={150} fill="#1a1c20" />
            {i === 2 && <Glow x={dx + 65} y={880} rx={90} ry={60} o={night ? 0.9 : 0.4} />}
            {i !== 2 && <rect x={dx + 10} y={790} width={110} height={170} fill={tc(tod, '#b9bdc2', '#555b62', '#43484e')} />}
            {i !== 2 && <rect x={dx + 10} y={790} width={110} height={6} fill={C.orange} opacity={0.6} />}
            {i !== 2 && [24, 96].map((lx) => <rect key={lx} x={dx + lx} y={960} width={6} height={18} fill="#2a2d32" />)}
            {i !== 2 && night && [16, 108].map((lx) => <circle key={lx} cx={dx + lx} cy={798} r={3} fill="#e9cf94" />)}
          </g>
        );
      })}
      <rect x={-300} y={960} width={1680} height={1360} fill={pal.road} />
      {/* A yard truck shunting a trailer, far back. */}
      {(() => { const x = wrap(frame * 1.4, -400, 1700); return <g transform={`translate(${x} 1000) scale(0.75)`}><Vehicle kind="semi" x={0} y={0} dir={1} frame={frame} tint={tc(tod, '#9aa0a6', '#4a4f56', '#3c4046')} lights={night} /></g>; })()}

      {/* Our warehouse, cut away to show the inside: racks of pallets and the dock floor. */}
      <rect x={-300} y={560} width={860} height={730} fill={pal.wall[2]} />
      <rect x={-310} y={548} width={880} height={18} fill={pal.roof} />
      <rect x={-300} y={700} width={820} height={590} fill={pal.inside} />
      {[-180, 120, 400].map((lx) => <Glow key={lx} x={lx} y={760} rx={180} ry={110} o={night ? 0.9 : 0.5} />)}
      {[-160, 120, 400].map((lx) => <rect key={lx} x={lx - 30} y={712} width={60} height={8} fill={night ? '#f4e3b8' : '#c9ccd1'} />)}
      {[0, 1].map((r) => (
        <g key={r}>
          {[10, 170, 330].map((ux) => <rect key={ux} x={ux} y={780} width={8} height={510} fill="#3a4250" />)}
          <rect x={10} y={1010} width={330} height={7} fill="#4c5866" />
          <rect x={10} y={1150} width={330} height={7} fill="#4c5866" />
        </g>
      ))}
      {[20, 100, 180, 260].map((bx, k) => (
        <g key={bx}>
          <g transform={`translate(${bx} 1010) scale(1.7)`}><Load x={0} y={0} tod={tod} seed={k} /></g>
          <g transform={`translate(${bx} 1150) scale(1.7)`}><Load x={0} y={0} tod={tod} seed={k + 9} /></g>
          {k % 2 === 0 && <g transform={`translate(${bx} 870) scale(1.7)`}><Load x={0} y={0} tod={tod} seed={k + 20} /></g>}
        </g>
      ))}
      <rect x={-300} y={1286} width={820} height={6} fill="#000" opacity={0.2} />
      {/* Brand sign on the parapet. */}
      <rect x={150} y={584} width={400} height={84} rx={6} fill={pal.trim} />
      <rect x={150} y={662} width={400} height={5} fill={C.orange} opacity={0.8} />
      <text x={350} y={640} textAnchor="middle" fontFamily={F} fontWeight={800} fontSize={signSize} letterSpacing={2} fill={pal.sign}>{kit.brand}</text>

      {/* The pallet jack and the worker pulling it, then the forklift (it goes behind the trailer wall). */}
      <g>
        {hasPallet && <g transform={`translate(${jx + 50} ${DOCK - 12}) scale(2.6)`}><Load x={0} y={0} tod={tod} seed={7 + Math.floor(frame / 240)} /></g>}
        <rect x={jx + 46} y={DOCK - 12} width={124} height={8} fill="#2a2d32" />
        <circle cx={jx + 162} cy={DOCK - 5} r={5} fill="#111214" />
        <circle cx={jx + 54} cy={DOCK - 8} r={8} fill="#111214" />
        <path d={`M ${jx + 52} ${DOCK - 12} L ${jx + (pulling ? 26 : 34)} ${DOCK - 118}`} stroke="#2a2d32" strokeWidth={6} strokeLinecap="round" />
        <Rig x={jx} y={DOCK} s={2.9} pose="walk" phase={jackIn < -470 || (cyc > 0.38 && cyc < 0.46) ? 0 : frame / 4} tone="#6f757e" face={pulling ? -1 : 1}>
          <Vest />
          <HardHat />
          <Arm hx={pulling ? 9 : 11} hy={-40} tone="#6f757e" face={pulling ? -1 : 1} />
        </Rig>
      </g>
      <Forklift x={fx} y={DOCK} s={2.6} lift={lift} load={loaded} face={-1} frame={frame} tod={tod} seed={7 + Math.floor(frame / 240) + 1} />
      {/* The building's end wall around the dock door, and the dock below. */}
      <rect x={520} y={560} width={42} height={425} fill={pal.wall[2]} />
      <rect x={514} y={985} width={50} height={14} fill="#1a1c20" />
      <rect x={-300} y={700} width={820} height={590} fill="none" stroke="#6a7079" strokeWidth={6} />
      {night && <><Glow x={540} y={1000} rx={160} ry={120} /><rect x={500} y={940} width={40} height={10} rx={3} fill="#fff0c4" /></>}
      <rect x={-300} y={DOCK} width={862} height={YARD - DOCK} fill={concrete} />
      {[60, 300].map((bx) => <rect key={bx} x={bx} y={DOCK + 14} width={44} height={44} rx={4} fill="#1a1c20" />)}
      <rect x={540} y={DOCK + 6} width={24} height={50} rx={3} fill="#1a1c20" />
      <rect x={520} y={DOCK - 4} width={60} height={6} fill="#5a6068" />

      {/* The trailer backed in, with its tractor. */}
      <rect x={562} y={958} width={660} height={332} fill={trailerC} />
      {Array.from({ length: 11 }, (_, k) => <rect key={k} x={600 + k * 58} y={960} width={3} height={328} fill="#000" opacity={0.06} />)}
      <rect x={562} y={1238} width={660} height={10} fill={C.orange} />
      <text x={600} y={1150} fontFamily={F} fontWeight={800} fontSize={brandSize} letterSpacing={2} fill={tc(tod, '#5c6168', '#3a3f46', '#30343a')}>{kit.brand.slice(0, 22)}</text>
      <rect x={562} y={1290} width={660} height={16} fill="#2a2d32" />
      <rect x={600} y={1306} width={8} height={50} fill="#1a1c20" />
      {[680, 776].map((wx) => (
        <g key={wx}>
          <circle cx={wx} cy={1334} r={38} fill="#111214" />
          <circle cx={wx} cy={1334} r={16} fill="#6c7178" />
        </g>
      ))}
      <rect x={1080} y={1300} width={10} height={64} fill="#2a2d32" />
      <rect x={1070} y={1362} width={30} height={8} fill="#2a2d32" />
      {night && [570, 1214].map((lx) => <circle key={lx} cx={lx} cy={966} r={5} fill="#e9cf94" />)}
      <path d="M 1232 1340 L 1232 1010 Q 1232 1000 1242 1000 L 1330 1000 L 1362 1080 L 1420 1098 L 1420 1340 Z" fill={tc(tod, '#7d8a94', '#40474e', '#33383e')} />
      <path d="M 1316 1012 L 1332 1012 L 1356 1076 L 1316 1076 Z" fill={pal.glass} />
      <rect x={1240} y={880} width={10} height={124} fill="#9aa0a8" />
      <Steam x={1245} y={878} frame={frame} n={2} h={50} />
      <rect x={1218} y={1290} width={200} height={14} fill="#2a2d32" />
      {[1290, 1400].map((wx) => (
        <g key={wx}>
          <circle cx={wx} cy={1334} r={38} fill="#111214" />
          <circle cx={wx} cy={1334} r={16} fill="#6c7178" />
        </g>
      ))}

      {/* The yard in front: painted lines, bollards, empty pallets, a checker with a clipboard. */}
      <rect x={-300} y={YARD} width={1680} height={8} fill="#000" opacity={0.2} />
      {Array.from({ length: 7 }, (_, k) => <rect key={k} x={-260 + k * 260} y={1470} width={12} height={260} fill="#b8ac6a" opacity={0.35} />)}
      <rect x={-300} y={1730} width={1680} height={10} fill="#b8ac6a" opacity={0.3} />
      {[-60, 230, 470].map((bx) => (
        <g key={bx}>
          <rect x={bx} y={1300} width={26} height={120} rx={6} fill={tc(tod, '#b9a35a', '#5e5434', '#4a432b')} transform={`translate(0 ${1420 - 1300 - 120 + 40})`} />
        </g>
      ))}
      <Rig x={930} y={1430} s={3} tone="#7a8089" face={-1}>
        <Vest />
        <path d="M -11 -71 a 11 10.5 0 0 1 22 0 z" fill={C.orange} />
        <rect x={-18} y={-50} width={10} height={14} rx={1.5} fill={paper(tod)} />
        <Arm hx={-12} hy={-42} tone="#7a8089" face={-1} />
      </Rig>
      {[0, 1, 2, 3, 4].map((k) => <rect key={k} x={80} y={1560 - k * 16} width={240} height={12} fill={wood(tod)} stroke="#000" strokeOpacity={0.2} />)}
      {[0, 1, 2].map((k) => <g key={k} transform={`translate(${700 + k * 130} 1560) scale(2.4)`}><Load x={0} y={0} tod={tod} seed={k + 50} /></g>)}
      <rect x={1120} y={1520} width={60} height={30} rx={4} fill="#2a2d32" />
      <g transform="translate(380 1640)">
        <rect x={0} y={0} width={180} height={10} fill="#2a2d32" />
        <circle cx={8} cy={8} r={9} fill="#111214" />
        <path d="M 4 0 L -24 -120" stroke="#2a2d32" strokeWidth={7} strokeLinecap="round" />
      </g>
      <g transform={`translate(${wrap(-frame * 2.2 + 900, -800, 1900)} 1800) scale(1.8)`}><Vehicle kind="semi" x={0} y={0} dir={-1} frame={frame} tint={tc(tod, '#b0b5ba', '#5c6168', '#4a4f56')} lights={night} /></g>
      <rect x={-300} y={1830} width={1680} height={60} fill={concrete} />
      {Array.from({ length: 9 }, (_, k) => <rect key={k} x={-300 + k * 200} y={1830} width={4} height={60} fill="#000" opacity={0.25} />)}
      <rect x={-300} y={1890} width={1680} height={430} fill={grass(tod)} />
      <Hedges pal={pal} y={1990} />
    </g>
  );
}

/** A route map on the wall with trucks creeping along the routes. */
function MapBoard({ x, y, w, h, frame, tod }: { x: number; y: number; w: number; h: number; frame: number; tod: Tod }) {
  const routes = [
    [[0.08, 0.7], [0.3, 0.55], [0.52, 0.6], [0.75, 0.35], [0.92, 0.3]],
    [[0.12, 0.25], [0.35, 0.35], [0.5, 0.2], [0.85, 0.75]],
    [[0.2, 0.9], [0.42, 0.78], [0.6, 0.86], [0.9, 0.6]],
  ];
  const at = (pts: number[][], p: number) => {
    const n = pts.length - 1;
    const f = p * n, i = Math.min(n - 1, Math.floor(f)), q = f - i;
    return [x + w * (pts[i][0] + (pts[i + 1][0] - pts[i][0]) * q), y + h * (pts[i][1] + (pts[i + 1][1] - pts[i][1]) * q)];
  };
  return (
    <g>
      <rect x={x - 14} y={y - 14} width={w + 28} height={h + 28} rx={6} fill="#2a2d32" />
      <rect x={x} y={y} width={w} height={h} fill={tc(tod, '#5d6f7c', '#3a4650', '#2e383f')} />
      <path d={`M ${x} ${y + h * 0.1} Q ${x + w * 0.3} ${y} ${x + w * 0.45} ${y + h * 0.12} Q ${x + w * 0.7} ${y + h * 0.05} ${x + w} ${y + h * 0.15} L ${x + w} ${y + h} L ${x} ${y + h} Z`} fill={tc(tod, '#8b968a', '#4f5850', '#3f4741')} />
      <path d={`M ${x + w * 0.6} ${y + h} Q ${x + w * 0.7} ${y + h * 0.8} ${x + w} ${y + h * 0.85} L ${x + w} ${y + h} Z`} fill={tc(tod, '#5d6f7c', '#3a4650', '#2e383f')} />
      {routes.map((pts, r) => (
        <g key={r}>
          <polyline points={pts.map(([a, b]) => `${x + a * w},${y + b * h}`).join(' ')} fill="none" stroke="#e4e1d6" strokeWidth={4} strokeDasharray={r === 1 ? '12 8' : undefined} opacity={0.8} />
          {pts.map(([a, b], k) => <circle key={k} cx={x + a * w} cy={y + b * h} r={7} fill="#e4e1d6" />)}
          {(() => { const [tx, ty] = at(pts, (frame / (400 + r * 90) + r * 0.37) % 1); return <rect x={tx - 9} y={ty - 6} width={18} height={12} rx={2} fill="#26292e" stroke="#e4e1d6" strokeWidth={2} />; })()}
        </g>
      ))}
    </g>
  );
}

/** A dispatcher at a desk with three screens and a headset; the desk phone's lines keep lighting up. */
function DispatchDesk({ frame, pal, tod, kit, fx, hour }: SetProps) {
  const FLOOR = 1400, TOP = 1220;
  const ring = fx === 'ring';
  const dw = wood(tod);
  const lit = Math.floor(frame / 9) % 6;
  const walkP = Math.sin(frame / 70);
  const wx = 1010 + 250 * (0.5 - 0.5 * Math.cos(frame / 70));
  return (
    <g>
      <Room pal={pal} floor={FLOOR} floorFill={tc(tod, '#4d4842', '#302c28', '#272420')} />
      <rect x={-300} y={-400} width={1680} height={760} fill="#000" opacity={0.08} />
      {[-40, 560, 1160].map((lx) => <Glow key={lx} x={lx} y={420} rx={260} ry={140} o={tod === 'day' ? 0.35 : 0.8} />)}
      <RoadWindow x={-230} y={520} w={470} h={330} pal={pal} frame={frame} tod={tod} brand={kit.vehicle === 'semi' ? kit.brand : undefined} />
      <MapBoard x={360} y={470} w={640} h={390} frame={frame} tod={tod} />
      <Clock x={1170} y={560} r={50} hour={hour} frame={frame} />
      <rect x={1080} y={760} width={300} height={12} fill="#3b4047" />
      {[0, 1, 2, 3, 4, 5, 6].map((k) => <rect key={k} x={1090 + k * 38} y={680 - (k % 2) * 10} width={30} height={80 + (k % 2) * 10} fill={['#6b5a48', '#5b6c7a', '#8b7b5e', '#4f5f6c', '#7d6a55', '#5e6670', '#9a8d74'][k]} />)}
      <rect x={1080} y={960} width={300} height={12} fill="#3b4047" />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={1100 + k * 66} y={900} width={56} height={60} fill={card(tod)} stroke={cardDark(tod)} strokeWidth={3} />)}

      {/* Screens on the desk. */}
      {[0, 1, 2].map((i) => {
        const sx = 300 + i * 240;
        return (
          <g key={i}>
            <circle cx={sx + 110} cy={1080} r={170} fill="url(#screenglow)" />
            <rect x={sx + 100} y={1150} width={20} height={70} fill="#2a2d32" />
            <rect x={sx + 70} y={1210} width={80} height={10} rx={3} fill="#2a2d32" />
            <rect x={sx} y={990} width={220} height={160} rx={8} fill="#16171a" />
            {i === 1 ? (
              <g>
                <rect x={sx + 10} y={1000} width={200} height={140} fill="#e6e8eb" />
                {Array.from({ length: 6 }, (_, k) => (
                  <g key={k}>
                    <rect x={sx + 16} y={1008 + k * 22} width={188} height={18} rx={3} fill={k === lit ? 'rgba(255,91,31,0.25)' : '#fff'} />
                    <rect x={sx + 22} y={1014 + k * 22} width={40} height={6} rx={2} fill="#3a3f46" />
                    <rect x={sx + 70} y={1014 + k * 22} width={90 - (k % 3) * 20} height={6} rx={2} fill="#a3a8ae" />
                  </g>
                ))}
              </g>
            ) : (
              <g>
                <rect x={sx + 10} y={1000} width={200} height={140} fill="#1c2a38" />
                {Array.from({ length: 5 }, (_, k) => <line key={k} x1={sx + 10} y1={1020 + k * 26} x2={sx + 210} y2={1020 + k * 26} stroke="#2a3d50" strokeWidth={1.5} />)}
                <path d={i === 0 ? `M ${sx + 24} ${1120} L ${sx + 80} ${1060} L ${sx + 130} ${1090} L ${sx + 196} ${1020}` : `M ${sx + 24} ${1030} L ${sx + 90} ${1080} L ${sx + 150} ${1050} L ${sx + 196} ${1120}`} stroke="#9fc3e0" strokeWidth={3} fill="none" />
                {(() => { const p = ((frame / 120) + i * 0.4) % 1; const px = sx + 24 + p * 172; return <circle cx={px} cy={i === 0 ? 1120 - p * 100 : 1030 + p * 90} r={6} fill="#e4e1d6" />; })()}
              </g>
            )}
          </g>
        );
      })}

      {/* The desk. */}
      <rect x={120} y={TOP} width={1000} height={24} fill={dw} />
      <rect x={150} y={TOP + 24} width={940} height={FLOOR - TOP - 24} fill="#000" opacity={0.28} />
      <rect x={900} y={TOP + 24} width={200} height={FLOOR - TOP - 24} fill={dw} />
      {[0, 1, 2].map((k) => <rect key={k} x={910} y={TOP + 60 + k * 40} width={180} height={3} fill="#000" opacity={0.25} />)}
      {/* The multi-line desk phone, lines lighting up. */}
      <g transform={`translate(${ring ? Math.sin(frame * 2.2) * 2 : 0} 0)`}>
        {ring && [0, 1].map((k) => {
          const q = ((frame % 24) / 24 + k * 0.5) % 1;
          return <circle key={k} cx={265} cy={TOP - 30} r={50 + 90 * q} fill="none" stroke={C.orange} strokeWidth={5} opacity={(1 - q) * 0.8} />;
        })}
        <path d={`M 190 ${TOP} L 204 ${TOP - 52} L 330 ${TOP - 52} L 342 ${TOP} Z`} fill="#26292e" />
        <rect x={196} y={TOP - 72} width={70} height={24} rx={10} fill="#1a1c20" />
        <rect x={276} y={TOP - 46} width={46} height={14} rx={2} fill="#3a3f46" />
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <rect key={k} x={214 + (k % 3) * 18} y={TOP - 40 + Math.floor(k / 3) * 16} width={12} height={9} rx={2} fill={k === lit || (k + 3) % 6 === lit || ring ? C.orange : '#4a4f57'} />
        ))}
      </g>
      <rect x={600} y={TOP - 10} width={150} height={10} rx={3} fill="#2a2d32" />
      <DeskPhone x={1030} y={TOP - 80} frame={frame} ring={ring} scale={0.5} angle={-4} />
      <rect x={830} y={TOP - 60} width={44} height={60} rx={6} fill="#d9d4ca" />
      <Steam x={840} y={TOP - 66} frame={frame} n={2} h={50} />
      {[0, 1, 2].map((k) => <rect key={k} x={940 + k * 3} y={TOP - 10 - k * 9} width={70} height={8} fill={paper(tod)} />)}

      {/* The dispatcher: chair, headset, hand on the keyboard. */}
      <rect x={470} y={1140} width={34} height={170} rx={12} fill="#2f3237" />
      <rect x={480} y={1306} width={130} height={18} rx={6} fill="#2f3237" />
      <rect x={538} y={1324} width={12} height={50} fill="#2a2d32" />
      <rect x={480} y={1374} width={130} height={8} rx={3} fill="#2a2d32" />
      {[488, 602].map((cx) => <circle key={cx} cx={cx} cy={1390} r={9} fill="#1a1c20" />)}
      <Rig x={545} y={FLOOR} s={3.2} pose="sit" tone="#6f757e">
        <Headset />
        <Arm hx={24} hy={-44 + Math.sin(frame / 3) * 1.2} tone="#6f757e" sit />
      </Rig>

      {/* A colleague pacing with a clipboard. */}
      <Rig x={wx} y={FLOOR + 6} s={3.2} pose="walk" phase={frame / 4} tone="#8a9099" face={walkP > 0 ? 1 : -1}>
        <rect x={6} y={-48} width={10} height={14} rx={1.5} fill={paper(tod)} />
      </Rig>

      {/* Foreground: the next desk over, with binders and a plant. */}
      <rect x={-300} y={1760} width={1680} height={30} fill={dw} />
      <rect x={-300} y={1790} width={1680} height={530} fill="#000" opacity={0.35} />
      <rect x={-300} y={1790} width={1680} height={530} fill={dw} opacity={0.4} />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={-40 + k * 50} y={1600 - (k % 2) * 10} width={42} height={160 + (k % 2) * 10} rx={3} fill={['#4f5f6c', '#6b5a48', '#5e6670', '#7d6a55'][k]} />)}
      <rect x={420} y={1690} width={300} height={70} rx={8} fill="#2a2d32" />
      <rect x={430} y={1700} width={280} height={8} fill="#3a3f46" />
      <path d="M 1080 1760 L 1100 1680 L 1200 1680 L 1220 1760 Z" fill="#5a6068" />
      {[0, 1, 2, 3, 4].map((k) => <ellipse key={k} cx={1110 + k * 22} cy={1640 - (k % 2) * 30} rx={20} ry={50} fill={pal.tree[k % 3]} transform={`rotate(${-30 + k * 15} ${1110 + k * 22} 1680)`} />)}
    </g>
  );
}

/** A truck driver in a semi cab on the highway at night: dashboard glow, lamps and lane lines streaming past. */
function SemiCabNight({ frame, pal, tod, kit, fx }: SetProps) {
  const ROAD = 1480;
  const v = frame * 16;
  const bob = Math.sin(frame / 4.5) * 1.6;
  const ring = fx === 'ring';
  const body = tc(tod, '#7d8a94', '#3f464e', '#30353b');
  const bodyDark = tc(tod, '#66727b', '#2c3137', '#22262b');
  const trailer = tc(tod, '#c9ccd0', '#5c6168', '#464a50');
  const inside = tc(tod, '#3a3f46', '#1a1c21', '#131518');
  const spin = (frame * 22) % 360;
  const gauge = Math.sin(frame / 20) * 10;
  const gx = wrap(500 - frame * 13, -900, 3600);
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={1170} />
      <Clouds pal={pal} frame={frame} y={300} />
      <path d="M -300 1120 Q 0 1030 300 1090 Q 600 1150 900 1060 Q 1150 1000 1380 1080 L 1380 1180 L -300 1180 Z" fill={pal.far} />
      {Array.from({ length: 34 }, (_, k) => {
        const x = wrap(k * 56 - frame * 0.7, -300, 1604);
        return <rect key={k} x={x} y={1120 + hash(k) * 44} width={6} height={4} fill="#e9cf94" opacity={tod === 'day' ? 0 : 0.35 + 0.6 * hash(k + 3)} />;
      })}
      {/* The other carriageway with oncoming headlights. */}
      <rect x={-300} y={1170} width={1680} height={64} fill={pal.road} />
      {[0, 1, 2].map((k) => {
        const x = wrap(-frame * 26 + k * 820, -400, 2060);
        return (
          <g key={k}>
            <rect x={x} y={1186} width={130} height={30} rx={8} fill="#202327" />
            {tod !== 'day' && <path d={`M ${x} 1204 L ${x - 260} 1186 L ${x - 260} 1222 Z`} fill="url(#beam)" transform={`scale(1 1)`} />}
            <circle cx={x + 4} cy={1204} r={5} fill="#fff4cf" />
          </g>
        );
      })}
      {/* Median barrier. */}
      <rect x={-300} y={1230} width={1680} height={44} fill={tc(tod, '#8d9297', '#4a4f56', '#383c42')} />
      {Array.from({ length: 16 }, (_, k) => <rect key={k} x={wrap(k * 120 - v, -300, 1620)} y={1230} width={3} height={44} fill="#000" opacity={0.3} />)}
      {/* Tall lamps streaming past. */}
      {[0, 1].map((k) => {
        const x = wrap(k * 1000 - v * 0.9, -500, 1500);
        return (
          <g key={k}>
            {pal.lamps && <path d={`M ${x + 60} 640 L ${x - 120} 1274 L ${x + 260} 1274 Z`} fill="url(#cone)" />}
            <rect x={x} y={620} width={12} height={640} fill="#24272c" />
            <rect x={x} y={620} width={80} height={8} fill="#24272c" />
            <rect x={x + 50} y={626} width={34} height={10} rx={3} fill={pal.lamps ? '#fff0c4' : '#8d9297'} />
          </g>
        );
      })}
      {/* A sign gantry now and then. */}
      <g>
        <rect x={gx} y={760} width={14} height={510} fill="#2a2d32" />
        <rect x={gx + 400} y={760} width={14} height={510} fill="#2a2d32" />
        <rect x={gx} y={770} width={414} height={14} fill="#2a2d32" />
        <rect x={gx + 40} y={790} width={330} height={150} rx={8} fill={tc(tod, '#3f6b55', '#2a4438', '#22382f')} />
        <rect x={gx + 48} y={798} width={314} height={134} rx={6} fill="none" stroke="#d9dcdf" strokeWidth={3} opacity={0.7} />
        <path d={`M ${gx + 200} 900 L ${gx + 200} 840 L ${gx + 180} 840 L ${gx + 210} 806 L ${gx + 240} 840 L ${gx + 220} 840 L ${gx + 220} 900 Z`} fill="#d9dcdf" opacity={0.85} />
      </g>
      {/* Our carriageway. */}
      <rect x={-300} y={1274} width={1680} height={1046} fill={pal.road} />
      {Array.from({ length: 7 }, (_, k) => <rect key={k} x={wrap(k * 300 - v, -400, 1700)} y={1300} width={150} height={10} fill={pal.dash} opacity={0.5} />)}
      <ellipse cx={600} cy={ROAD + 6} rx={760} ry={26} fill="#000" opacity={0.35} />

      <g transform={`translate(0 ${bob})`}>
        {/* Trailer front and its wheels, running off the left edge. */}
        <rect x={-340} y={790} width={490} height={590} fill={trailer} />
        <rect x={-340} y={1326} width={490} height={12} fill={C.orange} />
        {[-230, -110].map((wx) => (
          <g key={wx} transform={`rotate(${spin} ${wx} ${ROAD - 62})`}>
            <circle cx={wx} cy={ROAD - 62} r={62} fill="#111214" />
            <circle cx={wx} cy={ROAD - 62} r={26} fill="#5a6068" />
            <rect x={wx - 3} y={ROAD - 124} width={6} height={30} fill="#5a6068" />
          </g>
        ))}
        <rect x={150} y={1380} width={1050} height={26} fill="#1a1c20" />
        {/* Sleeper with the company name. */}
        <path d="M 170 1380 L 170 760 Q 170 720 210 720 L 450 720 L 450 1380 Z" fill={body} />
        <rect x={200} y={820} width={70} height={50} rx={6} fill={pal.glass} />
        <rect x={180} y={1238} width={260} height={8} fill={C.orange} />
        <text x={190} y={1220} fontFamily={F} fontWeight={800} fontSize={Math.min(34, 240 / Math.max(5, Math.min(14, kit.brand.length) * 0.66))} letterSpacing={1.5} fill={tc(tod, '#d9dcdf', '#8d9297', '#6f747b')}>{kit.brand.split(' ')[0].slice(0, 14)}</text>
        <rect x={450} y={540} width={16} height={190} fill="#9aa0a8" />
        <Steam x={458} y={536} frame={frame} n={2} h={60} />
        {/* Cab shell. */}
        <path d="M 450 1380 L 450 712 Q 450 700 462 700 L 872 700 L 934 1000 L 1180 1030 Q 1250 1042 1250 1110 L 1250 1380 Z" fill={body} />
        <path d="M 934 1000 L 1180 1030 Q 1250 1042 1250 1110 L 1250 1140 L 934 1120 Z" fill={bodyDark} />
        {Array.from({ length: 6 }, (_, k) => <rect key={k} x={1232} y={1130 + k * 34} width={18} height={20} fill="#1a1c20" />)}
        <rect x={1180} y={1340} width={90} height={46} rx={6} fill="#9aa0a8" />
        <rect x={1226} y={1100} width={20} height={16} rx={4} fill="#fff4cf" />
        {tod !== 'day' && <path d="M 1246 1108 L 1640 1060 L 1640 1200 L 1246 1116 Z" fill="url(#beam)" />}
        <rect x={940} y={840} width={14} height={110} rx={4} fill="#2a2d32" />
        <path d="M 520 1330 L 760 1330 Q 790 1330 790 1360 L 790 1380 L 520 1380 Z" fill="#9aa0a8" />
        {/* Cutaway: the driver's compartment. */}
        <path d="M 472 726 L 864 726 L 912 960 L 912 1330 L 472 1330 Z" fill={inside} />
        <rect x={640} y={760} width={210} height={170} rx={10} fill="url(#sky)" opacity={0.9} />
        {Array.from({ length: 5 }, (_, k) => <circle key={k} cx={wrap(640 + k * 60 - frame * 6, 640, 850)} cy={900 + (k % 2) * 10} r={3} fill="#e9cf94" opacity={tod === 'day' ? 0 : 0.8} />)}
        <rect x={640} y={760} width={210} height={170} rx={10} fill="none" stroke="#2a2d32" strokeWidth={8} />
        <path d="M 868 740 L 912 958 L 912 990 L 880 990 L 840 740 Z" fill="url(#sky)" opacity={0.8} />
        <circle cx={790} cy={1060} r={210} fill="url(#screenglow)" />
        {/* Dashboard. */}
        <path d="M 912 990 L 800 1000 Q 770 1004 770 1030 L 770 1100 L 912 1100 Z" fill="#1d2025" />
        {[805, 850].map((cx, k) => (
          <g key={cx}>
            <circle cx={cx} cy={1036} r={17} fill={k ? '#e9cf94' : '#9fd0ff'} opacity={0.75} />
            <line x1={cx} y1={1036} x2={cx + Math.sin(((k ? -40 : 30) + gauge) * Math.PI / 180) * 13} y2={1036 - Math.cos(((k ? -40 : 30) + gauge) * Math.PI / 180) * 13} stroke="#1d2025" strokeWidth={3} />
          </g>
        ))}
        <rect x={874} y={1022} width={30} height={40} rx={4} fill="#9fd0ff" opacity={0.55 + 0.1 * Math.sin(frame / 8)} />
        <DeskPhone x={870} y={930} frame={frame} ring={ring} scale={0.34} angle={10} />
        {/* Seat, driver, wheel. */}
        <path d="M 540 1010 L 580 1000 L 600 1200 L 560 1206 Z" fill="#2f3237" />
        <rect x={556} y={1196} width={130} height={22} rx={8} fill="#2f3237" />
        <rect x={600} y={1218} width={30} height={72} fill="#24272c" />
        <rect x={472} y={1290} width={440} height={40} fill="#1a1c20" />
        <Rig x={612} y={1290} s={3.3} pose="sit" tone="#6f757e">
          <Arm hx={38} hy={-58} tone="#6f757e" sit />
        </Rig>
        <line x1={745} y1={1080} x2={800} y2={1120} stroke="#24272c" strokeWidth={12} />
        <ellipse cx={742} cy={1076} rx={12} ry={58} transform="rotate(-24 742 1076)" fill="none" stroke="#24272c" strokeWidth={10} />
        <path d="M 472 726 L 864 726 L 912 960 L 912 1330 L 472 1330 Z" fill="none" stroke="#6a7079" strokeWidth={5} opacity={0.7} />
        {/* Drive and steer wheels. */}
        {[250, 390, 1080].map((wx) => (
          <g key={wx} transform={`rotate(${spin} ${wx} ${ROAD - 62})`}>
            <circle cx={wx} cy={ROAD - 62} r={62} fill="#111214" />
            <circle cx={wx} cy={ROAD - 62} r={26} fill="#6c7178" />
            <rect x={wx - 3} y={ROAD - 124} width={6} height={30} fill="#6c7178" />
          </g>
        ))}
        <path d="M 990 1418 Q 990 1320 1080 1320 Q 1170 1320 1170 1418" fill="none" stroke={bodyDark} strokeWidth={16} />
      </g>

      {/* The near lane, the shoulder, reflector posts and the dark verge. */}
      {Array.from({ length: 7 }, (_, k) => <rect key={k} x={wrap(k * 300 - v * 1.1, -400, 1700)} y={1600} width={160} height={12} fill={pal.dash} opacity={0.6} />)}
      <rect x={-300} y={1760} width={1680} height={10} fill={pal.dash} opacity={0.6} />
      <rect x={-300} y={1770} width={1680} height={90} fill={tc(tod, '#4c5055', '#1c1e21', '#18191c')} />
      {Array.from({ length: 5 }, (_, k) => {
        const x = wrap(k * 380 - v * 1.25, -400, 1500);
        return (
          <g key={k}>
            <rect x={x} y={1700} width={12} height={150} fill="#d9dcdf" opacity={0.7} />
            <rect x={x} y={1712} width={12} height={18} fill="#e9cf94" />
          </g>
        );
      })}
      <rect x={-300} y={1860} width={1680} height={460} fill={grass(tod)} />
      {Array.from({ length: 22 }, (_, k) => <path key={k} d={`M ${wrap(k * 80 - v * 1.3, -300, 1460)} 1900 l 30 -40 m 10 40 l 26 -30`} stroke={pal.tree[k % 3]} strokeWidth={5} />)}
      <Hedges pal={pal} y={2060} />
    </g>
  );
}

/** A warehouse aisle: tall racks of boxes, a worker scanning a box on a cart, a forklift at work behind. */
function WarehouseAisle({ frame, pal, tod, t }: SetProps) {
  const FLOOR = 1440;
  const levels = [FLOOR, 1210, 980, 750, 520, 290];
  const upright = tc(tod, '#4b5866', '#353e48', '#2c333b');
  const beam = tc(tod, '#5d6c7b', '#404a55', '#343c45');
  const beamOn = (frame % 60) < 46;
  const sweep = Math.sin(frame / 7) * 10;
  // The forklift puts a pallet up on the third level and comes back down, over and over.
  const cyc = (frame % 260) / 260;
  const up = cyc < 0.15 ? 0 : cyc < 0.45 ? sm((cyc - 0.15) / 0.3) : cyc < 0.6 ? 1 : cyc < 0.9 ? 1 - sm((cyc - 0.6) / 0.3) : 0;
  const lift = up * 170;
  const carrying = cyc < 0.6;
  return (
    <g>
      <Room pal={pal} floor={FLOOR} wall={tc(tod, '#4f555c', '#2b2e33', '#222428')} floorFill={tc(tod, '#6a6d70', '#3a3c3f', '#2e3033')} />
      {/* High windows and roof trusses with hanging lights. */}
      <rect x={-300} y={-400} width={1680} height={560} fill="#000" opacity={0.18} />
      {Array.from({ length: 6 }, (_, k) => <rect key={k} x={-260 + k * 290} y={60} width={220} height={110} fill="url(#sky)" />)}
      {Array.from({ length: 6 }, (_, k) => <rect key={k} x={-150 + k * 290} y={60} width={6} height={110} fill="#2a2d32" />)}
      <rect x={-300} y={180} width={1680} height={10} fill="#2a2d32" />
      {Array.from({ length: 14 }, (_, k) => <path key={k} d={`M ${-300 + k * 120} 190 L ${-240 + k * 120} 250 L ${-180 + k * 120} 190`} stroke="#2a2d32" strokeWidth={5} fill="none" />)}
      <rect x={-300} y={250} width={1680} height={8} fill="#2a2d32" />
      {[-100, 300, 700, 1100].map((lx) => (
        <g key={lx}>
          <rect x={lx - 2} y={258} width={4} height={60} fill="#2a2d32" />
          <path d={`M ${lx - 40} 340 L ${lx - 20} 318 L ${lx + 20} 318 L ${lx + 40} 340 Z`} fill="#2a2d32" />
          <rect x={lx - 36} y={338} width={72} height={6} fill={tod === 'day' ? '#d9dcdf' : '#fff0c4'} />
          <path d={`M ${lx - 36} 344 L ${lx - 200} ${FLOOR} L ${lx + 200} ${FLOOR} L ${lx + 36} 344 Z`} fill="url(#cone)" opacity={tod === 'day' ? 0.6 : 1} />
        </g>
      ))}
      {/* The rack along the aisle, bay after bay of pallets. */}
      {Array.from({ length: 7 }, (_, b) => {
        const bx = -290 + b * 270;
        return (
          <g key={b}>
            {levels.slice(1).map((ly, l) => (
              <g key={l}>
                {[0, 1].map((p) => {
                  const seed = b * 11 + l * 3 + p;
                  if (hash(seed + 400) < 0.14) return null;
                  if (b === 2 && l === 1 && p === 1) return null;
                  return <g key={p} transform={`translate(${bx + 14 + p * 124} ${ly}) scale(2.6)`}><Load x={0} y={0} tod={tod} seed={seed} /></g>;
                })}
                <rect x={bx} y={ly} width={270} height={12} fill={beam} />
              </g>
            ))}
            {[0, 1].map((p) => hash(b * 7 + p) < 0.8 && <g key={p} transform={`translate(${bx + 14 + p * 124} ${FLOOR}) scale(2.6)`}><Load x={0} y={0} tod={tod} seed={b * 5 + p + 90} /></g>)}
            <rect x={bx - 8} y={250} width={14} height={FLOOR - 250} fill={upright} />
            {Array.from({ length: 12 }, (_, k) => <rect key={k} x={bx - 5} y={270 + k * 96} width={8} height={4} fill="#000" opacity={0.3} />)}
            <rect x={bx + 100} y={170 + 40} width={70} height={36} rx={4} fill="#e4e1d6" opacity={0.85} />
            <text x={bx + 135} y={238} textAnchor="middle" fontFamily={F} fontWeight={800} fontSize={24} fill="#26292e">{String(b + 10)}</text>
          </g>
        );
      })}
      {/* The forklift putting a pallet up into the empty slot. */}
      <Forklift x={300} y={FLOOR} s={2.6} lift={lift} load={carrying} face={-1} frame={0} tod={tod} tint={tc(tod, '#b9a35a', '#6e6440', '#5a5236')} seed={77} />
      {!carrying && <g transform={`translate(${300 - 82 * 2.6 + 2} ${1210}) scale(2.6)`}><Load x={0} y={0} tod={tod} seed={77} /></g>}

      {/* The worker and the cart, scanning the top box. */}
      <g transform="translate(680 0)">
        <rect x={0} y={1310} width={260} height={12} fill="#3a3f46" />
        <rect x={0} y={1400} width={260} height={10} fill="#3a3f46" />
        <rect x={250} y={1200} width={10} height={210} fill="#3a3f46" />
        {[20, 230].map((wx) => <circle key={wx} cx={wx} cy={1424} r={14} fill="#111214" />)}
        <rect x={20} y={1340} width={100} height={60} fill={cardDark(tod)} />
        <rect x={130} y={1350} width={110} height={50} fill={card(tod)} />
        <rect x={30} y={1240} width={120} height={70} fill={card(tod)} />
        <rect x={150} y={1260} width={90} height={50} fill={cardDark(tod)} />
        <rect x={60} y={1160} width={120} height={80} fill={card(tod)} />
        <rect x={60} y={1160} width={120} height={12} fill="#d9d0bc" opacity={0.4} />
        <rect x={130} y={1190} width={36} height={24} fill={paper(tod)} />
        {[0, 1, 2, 3, 4].map((k) => <rect key={k} x={134 + k * 6} y={1194} width={3} height={14} fill="#26292e" />)}
      </g>
      <Rig x={560} y={FLOOR} s={3.2} tone="#6f757e" face={1}>
        <Vest />
        <HardHat />
        <Arm hx={22} hy={-50} tone="#6f757e" />
        <rect x={20} y={-54} width={12} height={6} rx={2} fill="#26292e" />
        <rect x={22} y={-50} width={4} height={8} fill="#26292e" />
      </Rig>
      {beamOn && (
        <g>
          <path d={`M ${560 + 32 * 3.2} ${FLOOR - 51 * 3.2} L 818 ${1194 + sweep} L 818 ${1214 + sweep} Z`} fill={C.orange} opacity={0.28} />
          <line x1={812} y1={1190 + sweep} x2={812} y2={1218 + sweep} stroke={C.orange} strokeWidth={4} />
        </g>
      )}
      <Alert x={814} y={1200} r={60} frame={frame} />

      {/* Floor markings and foreground: a wrapped pallet, a nearer rack upright. */}
      <rect x={-300} y={1540} width={1680} height={14} fill="#b8ac6a" opacity={0.45} />
      <rect x={-300} y={1830} width={1680} height={14} fill="#b8ac6a" opacity={0.45} />
      <g transform="translate(80 1780) scale(4.4)"><Load x={0} y={0} tod={tod} seed={3 + Math.floor(t / 999)} /></g>
      <g transform="translate(860 1740)">
        <path d="M 0 0 L 40 -220 L 80 0" stroke="#5a6068" strokeWidth={10} fill="none" />
        {[0, 1, 2, 3].map((k) => <rect key={k} x={8 + k * 6} y={-50 - k * 50} width={64 - k * 12} height={8} fill="#5a6068" />)}
      </g>
      <rect x={1040} y={-400} width={60} height={2720} fill={upright} />
      <rect x={1040} y={-400} width={60} height={2720} fill="#000" opacity={0.3} />
      {[600, 1100, 1600].map((y) => <rect key={y} x={1040} y={y} width={340} height={20} fill={beam} />)}
      <rect x={-300} y={1960} width={1680} height={360} fill="#000" opacity={0.22} />
    </g>
  );
}

/** Trucks rolling along a highway past a big sign, fields and a farm. */
function HighwayTrucks({ frame, pal, tod, kit }: SetProps) {
  const night = tod !== 'day';
  const field = grass(tod);
  const field2 = tc(tod, '#6d7360', '#2e332c', '#202421');
  const near = [0, 1, 2].map((k) => wrap(frame * 3.6 + k * 920, -900, 1860));
  const far = [0, 1].map((k) => wrap(-frame * 2.6 + k * 1300 + 300, -700, 1900));
  const car = wrap(frame * 5.4 + 400, -500, 2100);
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={1000} />
      <Clouds pal={pal} frame={frame} y={240} />
      <path d="M -300 930 Q -50 840 250 900 Q 520 960 760 880 Q 1050 800 1380 900 L 1380 1010 L -300 1010 Z" fill={pal.far} />
      {/* A farm in the distance. */}
      <rect x={880} y={880} width={110} height={110} fill={tc(tod, '#7a5f52', '#3d3230', '#2d2624')} />
      <path d="M 870 880 L 935 830 L 1000 880 Z" fill={pal.roof} />
      <rect x={1010} y={820} width={44} height={170} rx={22} fill={tc(tod, '#9aa0a6', '#4a4f56', '#383c42')} />
      <Win x={910} y={920} w={30} h={34} lit={night} pal={pal} />
      {Array.from({ length: 8 }, (_, k) => <circle key={k} cx={-260 + k * 140} cy={980 - (k % 3) * 8} r={30 + (k % 2) * 10} fill={pal.tree[k % 3]} />)}
      <rect x={-300} y={990} width={1680} height={180} fill={field} />
      {Array.from({ length: 8 }, (_, k) => <rect key={k} x={-300} y={1000 + k * 22} width={1680} height={8} fill={field2} opacity={0.5} />)}
      {/* Power line along the fields. */}
      {[-200, 300, 800, 1300].map((px) => <g key={px}><rect x={px} y={840} width={8} height={300} fill={pal.trunk} /><rect x={px - 30} y={850} width={68} height={6} fill={pal.trunk} /></g>)}
      {[-200, 300, 800].map((px) => <path key={px} d={`M ${px + 4} 852 Q ${px + 254} 900 ${px + 504} 852`} stroke={pal.trunk} strokeWidth={2} fill="none" />)}
      {/* Big roadside sign. */}
      <g transform="translate(110 0)">
      <rect x={60} y={780} width={14} height={420} fill="#2a2d32" />
      <rect x={400} y={780} width={14} height={420} fill="#2a2d32" />
      <rect x={20} y={720} width={440} height={200} rx={10} fill={tc(tod, '#3f6b55', '#2a4438', '#22382f')} />
      <rect x={30} y={730} width={420} height={180} rx={8} fill="none" stroke="#d9dcdf" strokeWidth={4} opacity={0.75} />
      <path d="M 130 880 L 130 800 L 104 800 L 144 754 L 184 800 L 158 800 L 158 880 Z" fill="#d9dcdf" opacity={0.85} />
      {[0, 1, 2].map((k) => <rect key={k} x={210} y={772 + k * 40} width={200 - k * 40} height={20} rx={4} fill="#d9dcdf" opacity={0.75} />)}
      </g>

      {/* The far carriageway, trucks heading the other way. */}
      <rect x={-300} y={1170} width={1680} height={90} fill={pal.road} />
      {far.map((x, k) => <g key={k} transform={`translate(${x} 1250) scale(1.25)`}><Vehicle kind="semi" x={0} y={0} dir={-1} frame={frame} tint={tc(tod, ['#9aa0a6', '#b8bcc0'][k], '#4a4f56', '#3c4046')} lights={night} /></g>)}
      <rect x={-300} y={1260} width={1680} height={40} fill={tc(tod, '#5f6b60', '#2a312c', '#1c211e')} />
      {Array.from({ length: 18 }, (_, k) => <rect key={k} x={-300 + k * 100} y={1262} width={6} height={20} fill="#d9dcdf" opacity={0.5} />)}
      {/* Our carriageway: a car in the far lane, the trucks in the near lane. */}
      <rect x={-300} y={1300} width={1680} height={210} fill={pal.road} />
      <rect x={-300} y={1304} width={1680} height={5} fill={pal.dash} opacity={0.6} />
      {Array.from({ length: 9 }, (_, k) => <rect key={k} x={-300 + k * 200} y={1396} width={100} height={8} fill={pal.dash} opacity={0.7} />)}
      <rect x={-300} y={1500} width={1680} height={6} fill={pal.dash} opacity={0.6} />
      <g transform={`translate(${car} 1390) scale(1.7)`}><Vehicle kind="car" x={0} y={0} dir={1} frame={frame} tint="#5c636c" lights={night} /></g>
      {near.map((x, k) => (
        <g key={k} transform={`translate(${x} 1490) scale(2)`}>
          <Vehicle kind="semi" x={0} y={0} dir={1} frame={frame} tint={k === 0 ? '#d9dcdf' : tc(tod, ['', '#b0b5ba', '#c4c0b6'][k], '#5c6168', '#4a4f56')} brand={k === 0 ? kit.brand : undefined} lights={night} />
        </g>
      ))}
      {/* Shoulder, a mile post, the ditch, a fence and the field up close. */}
      <rect x={-300} y={1506} width={1680} height={60} fill={tc(tod, '#6a6f75', '#2c3036', '#24272b')} />
      {[-80, 520, 1120].map((px) => <g key={px}><rect x={px} y={1470} width={10} height={110} fill="#d9dcdf" opacity={0.8} /><rect x={px} y={1480} width={10} height={14} fill="#e9cf94" /></g>)}
      <rect x={-300} y={1566} width={1680} height={760} fill={field} />
      {Array.from({ length: 30 }, (_, k) => <path key={k} d={`M ${-280 + k * 56} 1650 q 6 -40 14 0 q 6 -30 12 0`} stroke={pal.tree[k % 3]} strokeWidth={5} fill="none" />)}
      {Array.from({ length: 9 }, (_, k) => <rect key={k} x={-280 + k * 200} y={1660} width={12} height={150} fill={pal.trunk} />)}
      {[1690, 1740, 1790].map((y) => <line key={y} x1={-300} y1={y} x2={1380} y2={y + 6} stroke={pal.trunk} strokeWidth={3} />)}
      {Array.from({ length: 10 }, (_, k) => <rect key={k} x={-300} y={1850 + k * 48} width={1680} height={20} fill={field2} opacity={0.55} />)}
      {Array.from({ length: 12 }, (_, k) => <circle key={k} cx={-240 + k * 140 + Math.sin(frame / 30 + k) * 3} cy={1630 + (k % 2) * 10} r={6} fill="#d9d4ca" opacity={0.7} />)}
    </g>
  );
}

// ------------------------------------------------------------------ engineering

/** Drawing lines for a plan or elevation inside a sheet (x, y, w, h). */
export function Drawing({ x, y, w, h, ink, n = 0 }: { x: number; y: number; w: number; h: number; ink: string; n?: number }) {
  return (
    <g stroke={ink} fill="none" strokeWidth={2}>
      <rect x={x + w * 0.08} y={y + h * 0.12} width={w * 0.6} height={h * 0.7} />
      <path d={`M ${x + w * 0.08} ${y + h * 0.45} L ${x + w * 0.68} ${y + h * 0.45} M ${x + w * 0.35} ${y + h * 0.12} L ${x + w * 0.35} ${y + h * 0.82}`} />
      {n % 2 === 0
        ? <path d={`M ${x + w * 0.12} ${y + h * 0.7} L ${x + w * 0.38} ${y + h * 0.5} L ${x + w * 0.64} ${y + h * 0.7}`} />
        : <circle cx={x + w * 0.5} cy={y + h * 0.65} r={Math.min(w, h) * 0.1} />}
      <rect x={x + w * 0.74} y={y + h * 0.62} width={w * 0.2} height={h * 0.26} />
      <path d={`M ${x + w * 0.74} ${y + h * 0.7} L ${x + w * 0.94} ${y + h * 0.7} M ${x + w * 0.74} ${y + h * 0.78} L ${x + w * 0.94} ${y + h * 0.78}`} strokeWidth={1.2} />
      <path d={`M ${x + w * 0.08} ${y + h * 0.9} L ${x + w * 0.68} ${y + h * 0.9}`} strokeDasharray="6 5" strokeWidth={1.2} />
    </g>
  );
}

/** An engineering office: one engineer at big CAD screens, one at a drafting board, drawings pinned up, a plotter printing. */
function DraftingOffice({ frame, pal, tod, kit, fx, t }: SetProps) {
  const FLOOR = 1420;
  const dw = wood(tod);
  const ring = fx === 'ring';
  const draw = (frame % 180) / 180;
  const pen = Math.sin(frame / 9) * 22;
  const feed = ((t * 0.9) % 260);
  return (
    <g>
      <Room pal={pal} floor={FLOOR} floorFill={tc(tod, '#56524c', '#34312d', '#2a2825')} />
      {[0, 400, 900].map((lx) => <Glow key={lx} x={lx} y={420} rx={260} ry={150} o={tod === 'day' ? 0.35 : 0.8} />)}
      <StreetWindow x={-230} y={470} w={420} h={330} pal={pal} frame={frame} tod={tod} van={{ kind: kit.vehicle === 'van' || kit.vehicle === 'car' ? kit.vehicle : 'pickup', brand: kit.brand, tint: '#d9dcdf' }} />
      {/* Drawings pinned to the wall; one has an orange markup that needs an answer. */}
      {[0, 1, 2].map((k) => {
        const sx = 290 + k * 330, sy = 450 + (k % 2) * 30;
        return (
          <g key={k}>
            <rect x={sx} y={sy} width={290} height={210} fill={paper(tod)} />
            <Drawing x={sx} y={sy} w={290} h={210} ink={tc(tod, '#5b7a96', '#4a5f72', '#3e4f5e')} n={k} />
            {[sx + 8, sx + 274].map((px) => <circle key={px} cx={px} cy={sy + 8} r={5} fill="#3a3f46" />)}
          </g>
        );
      })}
      <Alert x={760} y={600} r={70} frame={frame} />
      <ellipse cx={760} cy={600} rx={46} ry={32} fill="none" stroke={C.orange} strokeWidth={5} />
      <Clock x={1230} y={560} r={42} hour={undefined} frame={frame} />

      <g transform="translate(220 142) scale(0.9)">
      {/* Desk with two big CAD screens, the line being drawn as we watch. */}
      <rect x={-160} y={1220} width={600} height={22} fill={dw} />
      <rect x={-140} y={1242} width={12} height={178} fill="#3a3f46" />
      <rect x={410} y={1242} width={12} height={178} fill="#3a3f46" />
      {[0, 1].map((i) => {
        const sx = -60 + i * 250;
        return (
          <g key={i}>
            <circle cx={sx + 115} cy={1080} r={180} fill="url(#screenglow)" />
            <rect x={sx + 105} y={1150} width={20} height={70} fill="#2a2d32" />
            <rect x={sx} y={960} width={230} height={190} rx={8} fill="#16171a" />
            <rect x={sx + 10} y={970} width={210} height={170} fill="#1c2a38" />
            {Array.from({ length: 6 }, (_, k) => <line key={k} x1={sx + 10} y1={990 + k * 26} x2={sx + 220} y2={990 + k * 26} stroke="#2a3d50" strokeWidth={1} />)}
            {i === 0 ? (
              <g>
                <path d={`M ${sx + 30} 1120 L ${sx + 30} 1000 L ${sx + 130} 1000 L ${sx + 130} 1060 L ${sx + 200} 1060 L ${sx + 200} 1120 Z`} stroke="#9fc3e0" strokeWidth={2.5} fill="none" />
                <path d={`M ${sx + 30} 1090 L ${sx + 200} 1090`} stroke="#9fc3e0" strokeWidth={1.2} strokeDasharray="6 5" />
              </g>
            ) : (
              <g>
                <path d={`M ${sx + 24} 1120 L ${sx + 110} 1000 L ${sx + 196} 1120 M ${sx + 24} 1120 L ${sx + 196} 1120 M ${sx + 67} 1060 L ${sx + 110} 1120 L ${sx + 153} 1060`} stroke="#9fc3e0" strokeWidth={2.5} fill="none" />
                <line x1={sx + 24} y1={1010} x2={sx + 24 + 172 * draw} y2={1010} stroke="#e4e1d6" strokeWidth={2.5} />
                <circle cx={sx + 24 + 172 * draw} cy={1010} r={5} fill={C.orange} />
              </g>
            )}
          </g>
        );
      })}
      <rect x={60} y={1210} width={140} height={10} rx={3} fill="#2a2d32" />
      <DeskPhone x={432} y={1162} frame={frame} ring={ring} scale={0.38} angle={-6} />
      {[0, 1, 2].map((k) => <rect key={k} x={-150} y={1200 - k * 14} width={150} height={14} rx={7} fill={['#dfd8c6', '#cfd8e0', '#e6e0d2'][k]} />)}
      <rect x={-40} y={1140} width={34} height={8} fill="#d9d6cf" />
      <path d="M -60 1220 a 40 34 0 0 1 80 0 z" fill="#d9d6cf" />
      <rect x={-68} y={1214} width={96} height={6} rx={2} fill="#d9d6cf" />
      <rect x={-10} y={1290} width={34} height={130} rx={10} fill="#2f3237" transform="translate(0 -150)" />
      <Rig x={60} y={FLOOR} s={3.2} pose="sit" tone="#6f757e">
        <Arm hx={24} hy={-44 + Math.sin(frame / 4) * 1.2} tone="#6f757e" sit />
      </Rig>
      <rect x={10} y={1306} width={110} height={16} rx={6} fill="#2f3237" />
      </g>

      <g transform="translate(40 0)">
      {/* The drafting board, an engineer drawing on it. */}
      <path d="M 560 1180 L 860 1100 L 870 1124 L 570 1204 Z" fill={paper(tod)} />
      <g transform="rotate(-15 715 1150)"><Drawing x={600} y={1112} w={240} h={70} ink={tc(tod, '#5b7a96', '#4a5f72', '#3e4f5e')} n={1} /></g>
      <rect x={700} y={1170} width={14} height={250} fill="#3a3f46" />
      <rect x={620} y={1408} width={180} height={12} fill="#3a3f46" />
      <path d="M 840 1100 L 860 900 L 760 860" stroke="#2a2d32" strokeWidth={8} fill="none" strokeLinecap="round" />
      <path d="M 740 840 L 800 870 L 770 900 Z" fill="#2a2d32" />
      {tod !== 'day' && <Glow x={760} y={1100} rx={160} ry={90} />}
      <Rig x={930} y={FLOOR} s={3.2} tone="#7a8089" face={-1}>
        <Arm hx={-28 + pen / 6} hy={-62 + pen / 12} tone="#7a8089" face={-1} />
      </Rig>

      </g>
      {/* The plotter printing a big sheet, in front of the camera. */}
      <g transform="translate(-400 400)">
      <rect x={1040} y={1160} width={330} height={110} rx={10} fill="#3a3f46" />
      <rect x={1040} y={1150} width={330} height={20} rx={8} fill="#2a2d32" />
      <rect x={1070} y={1270} width={14} height={150} fill="#2a2d32" />
      <rect x={1320} y={1270} width={14} height={150} fill="#2a2d32" />
      <circle cx={1340} cy={1190} r={6} fill={'#9fd0ff'} opacity={0.6 + 0.4 * Math.sin(frame / 6)} />
      <rect x={1080} y={1250} width={240} height={Math.min(150, 20 + feed * 0.6)} fill={paper(tod)} />
      <g opacity={0.9}><Drawing x={1080} y={1250} w={240} h={Math.min(150, 20 + feed * 0.6)} ink={tc(tod, '#5b7a96', '#4a5f72', '#3e4f5e')} n={0} /></g>

      <path d="M 1100 1150 a 50 44 0 0 1 100 0 z" fill="#d9d6cf" />
      <rect x={1090} y={1144} width={120} height={8} rx={3} fill="#d9d6cf" />
      </g>
      {/* Foreground: a bin of rolled drawings, a mug on the side table. */}
      {[0, 1, 2, 3, 4].map((k) => <rect key={k} x={120 + k * 30} y={1520 - (k % 2) * 40} width={24} height={260} rx={12} fill={['#dfd8c6', '#cfd8e0', '#e6e0d2', '#cfc8b8', '#d8d1c0'][k]} transform={`rotate(${-8 + k * 4} ${130 + k * 30} 1780)`} />)}
      <rect x={90} y={1640} width={200} height={180} rx={10} fill="#3a3f46" />
      <rect x={-300} y={1880} width={1680} height={440} fill="#000" opacity={0.2} />
      <rect x={1000} y={1700} width={260} height={16} fill={dw} />
      <rect x={1010} y={1716} width={12} height={200} fill="#3a3f46" />
      <rect x={1050} y={1630} width={56} height={70} rx={8} fill="#d9d4ca" />
      <Steam x={1062} y={1622} frame={frame} n={2} h={60} />
    </g>
  );
}

/** A surveyor at a tripod instrument on an empty lot; stakes with orange flags; a helper holding the prism pole. */
function SiteSurvey({ frame, pal, tod, kit }: SetProps) {
  const night = tod !== 'day';
  const dirt = tc(tod, '#77705f', '#3e3a32', '#2e2b26');
  const dirtDark = tc(tod, '#615a4b', '#322e28', '#25221e');
  const lawn = grass(tod);
  const look = Math.sin(frame / 40) * 3;
  const pc = (frame % 360) / 360;
  const px = pc < 0.4 ? 790 + 190 * sm(pc / 0.4) : pc < 0.5 ? 980 : pc < 0.9 ? 980 - 190 * sm((pc - 0.5) / 0.4) : 790;
  const moving = (pc < 0.4) || (pc > 0.5 && pc < 0.9);
  const stakes = [[300, 1250], [740, 1300], [1010, 1290], [380, 1460], [960, 1480], [180, 1600]];
  const flag = (x: number, y: number, k: number) => <path d={`M ${x + 4} ${y - 70} q ${20 + Math.sin(frame / 6 + k) * 6} ${4 + Math.sin(frame / 5 + k) * 4} ${36} ${2 + Math.sin(frame / 7 + k) * 6} l -4 14 q -16 -2 -32 6 z`} fill={C.orange} />;
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={980} />
      <Clouds pal={pal} frame={frame} y={240} />
      {/* The street behind the lot: houses, traffic. */}
      {[0, 1, 2, 3, 4].map((k) => (
        <g key={k}>
          <rect x={-260 + k * 340} y={790 - (k % 2) * 40} width={250} height={200} fill={pal.far} />
          <path d={`M ${-280 + k * 340} ${790 - (k % 2) * 40} L ${-135 + k * 340} ${690 - (k % 2) * 40} L ${10 + k * 340} ${790 - (k % 2) * 40} Z`} fill={pal.far} />
          <Win x={-220 + k * 340} y={840 - (k % 2) * 40} w={50} h={56} lit={hash(k + 30) < pal.lit} pal={pal} />
          <Win x={-110 + k * 340} y={840 - (k % 2) * 40} w={50} h={56} lit={hash(k + 31) < pal.lit} pal={pal} />
        </g>
      ))}
      {[[-40, 60], [620, 70], [1260, 56]].map(([tx, r], i) => <g key={i}><rect x={tx - 6} y={900} width={12} height={100} fill={pal.trunk} /><circle cx={tx} cy={880} r={r} fill={pal.tree[i % 3]} /></g>)}
      <rect x={-300} y={990} width={1680} height={80} fill={pal.road} />
      {[0, 1].map((k) => <g key={k} transform={`translate(${wrap(frame * (k ? -3 : 2.6) + k * 800, -400, 1700)} 1058) scale(1.05)`}><Vehicle kind={k ? 'car' : 'van'} x={0} y={0} dir={k ? -1 : 1} frame={frame} tint={k ? '#5c636c' : '#9aa0a6'} lights={night} /></g>)}
      <rect x={-300} y={1066} width={1680} height={16} fill={pal.kerb} />
      {/* The lot. */}
      <rect x={-300} y={1082} width={1680} height={1240} fill={dirt} />
      {Array.from({ length: 9 }, (_, k) => <ellipse key={k} cx={-200 + hash(k + 3) * 1600} cy={1140 + hash(k + 8) * 700} rx={90 + hash(k) * 80} ry={24} fill={lawn} opacity={0.8} />)}
      <path d="M -300 1320 Q 200 1300 600 1340 T 1380 1330" stroke={dirtDark} strokeWidth={14} fill="none" opacity={0.6} />
      <path d="M -300 1372 Q 200 1352 600 1392 T 1380 1382" stroke={dirtDark} strokeWidth={14} fill="none" opacity={0.6} />
      {/* The company pickup parked on the lot. */}
      <g transform="translate(-60 1300) scale(2.1)"><Vehicle kind={kit.vehicle === 'semi' ? 'pickup' : kit.vehicle} x={0} y={0} dir={1} frame={0} tint="#d9dcdf" brand={kit.brand} lights={false} /></g>
      {/* Stakes and flags, a string line between two. */}
      <line x1={300} y1={1200} x2={1010} y2={1240} stroke="#d9d6cf" strokeWidth={2} opacity={0.8} />
      {stakes.map(([x, y], k) => (
        <g key={k}>
          <rect x={x - 5} y={y - 80} width={10} height={84} fill="#b8ac94" />
          {flag(x, y, k)}
        </g>
      ))}
      {/* The helper with the prism pole, walking between points. */}
      <Rig x={px} y={1270} s={2.8} pose={moving ? 'walk' : 'stand'} phase={frame / 4} tone="#7a8089" face={pc < 0.45 ? 1 : -1}>
        <Vest />
        <HardHat />
        <Arm hx={12} hy={-52} tone="#7a8089" face={1} />
      </Rig>
      <g>
        <rect x={px + 32} y={1270 - 300} width={6} height={300} fill="#d9d6cf" />
        <circle cx={px + 35} cy={1270 - 306} r={14} fill="#c9ccd0" stroke="#3a3f46" strokeWidth={4} />
      </g>
      {/* Line of sight from the instrument to the prism. */}
      <line x1={660} y1={1130} x2={px + 35} y2={1270 - 306} stroke="#e4e1d6" strokeWidth={2} strokeDasharray="10 10" strokeDashoffset={-frame * 2} opacity={0.5} />
      {/* Tripod and total station. */}
      <path d="M 610 1170 L 548 1394 M 610 1170 L 612 1404 M 610 1170 L 676 1394" stroke={tc(tod, '#c9b06a', '#6e6440', '#5a5236')} strokeWidth={9} strokeLinecap="round" />
      <rect x={580} y={1160} width={60} height={12} rx={3} fill="#2a2d32" />
      <g transform={`rotate(${look} 610 1120)`}>
        <rect x={584} y={1092} width={52} height={68} rx={6} fill={tc(tod, '#c9b458', '#6e6440', '#5a5236')} />
        <rect x={590} y={1104} width={22} height={18} rx={2} fill="#1d2025" />
        <rect x={622} y={1100} width={50} height={22} rx={6} fill="#2a2d32" />
        <circle cx={676} cy={1111} r={5} fill={C.orange} opacity={(frame % 30) < 15 ? 1 : 0.3} />
      </g>
      {/* The surveyor bent to the eyepiece. */}
      <Rig x={490} y={1400} s={3.1} lean={9} tone="#6f757e">
        <Vest />
        <HardHat />
        <Arm hx={20} hy={-62} tone="#6f757e" />
      </Rig>

      {/* Foreground: the instrument case, a bundle of stakes, a hammer, weeds. */}
      <rect x={180} y={1560} width={190} height={110} rx={12} fill="#2f3237" />
      <rect x={250} y={1546} width={50} height={18} rx={6} fill="#2a2d32" />
      {[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x={700 + k * 4} y={1640 - k * 8} width={220} height={9} fill="#b8ac94" transform={`rotate(-4 800 1640)`} />)}
      <rect x={720} y={1600} width={10} height={60} fill={C.orange} opacity={0.8} />
      <path d="M 980 1700 L 1100 1660" stroke={pal.trunk} strokeWidth={8} strokeLinecap="round" />
      <rect x={1090} y={1640} width={20} height={40} rx={3} fill="#5c6168" transform="rotate(-18 1100 1660)" />
      {Array.from({ length: 26 }, (_, k) => <path key={k} d={`M ${-280 + k * 64} ${1760 + (k % 3) * 20} q 6 -40 14 0 q 6 -30 12 0`} stroke={pal.tree[k % 3]} strokeWidth={5} fill="none" />)}
      <Hedges pal={pal} y={1990} />
    </g>
  );
}

/** A client and an engineer leaning over rolled-out blueprints on a table, a pendant lamp above. */
function PlansMeeting({ frame, pal, tod, kit, fx }: SetProps) {
  const FLOOR = 1440;
  const dw = wood(tod);
  const ring = fx === 'ring';
  const sway = Math.sin(frame / 50) * 1.5;
  const point = Math.sin(frame / 40) * 60;
  const nod = Math.sin(frame / 18) * 1.5;
  const blue = tc(tod, '#3f5f86', '#2c4361', '#243650');
  const line = tc(tod, '#dfe6ec', '#a9b4bf', '#8d98a3');
  return (
    <g>
      <Room pal={pal} floor={FLOOR} floorFill={tc(tod, '#56524c', '#34312d', '#2a2825')} />
      <StreetWindow x={-210} y={480} w={520} h={360} pal={pal} frame={frame} tod={tod} van={{ kind: kit.vehicle === 'van' || kit.vehicle === 'car' ? kit.vehicle : 'pickup', brand: kit.brand }} />
      {/* A framed bridge drawing on the wall, a shelf of binders. */}
      <rect x={720} y={500} width={420} height={280} fill="#2a2d32" />
      <rect x={736} y={516} width={388} height={248} fill={paper(tod)} />
      <path d="M 760 700 Q 930 580 1100 700 M 760 700 L 1100 700 M 800 700 L 800 672 M 850 700 L 850 640 M 900 700 L 900 620 M 960 700 L 960 620 M 1010 700 L 1010 640 M 1060 700 L 1060 672" stroke={tc(tod, '#5b7a96', '#4a5f72', '#3e4f5e')} strokeWidth={3} fill="none" />
      <rect x={1180} y={860} width={200} height={12} fill="#3b4047" />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={1190 + k * 40} y={784 - (k % 2) * 10} width={32} height={76 + (k % 2) * 10} fill={['#4f5f6c', '#7d6a55', '#5e6670', '#9a8d74'][k]} />)}
      {/* Pendant lamp. */}
      <g transform={`rotate(${sway} 560 -400)`}>
        <rect x={558} y={-400} width={4} height={1300} fill="#2a2d32" />
        <path d="M 500 960 L 530 900 L 590 900 L 620 960 Z" fill="#2a2d32" />
        <rect x={510} y={958} width={100} height={6} fill={tod === 'day' ? '#d9dcdf' : '#fff0c4'} />
        <path d="M 510 964 L 300 1160 L 820 1160 L 610 964 Z" fill="url(#cone)" />
      </g>
      <Glow x={560} y={1130} rx={340} ry={110} o={tod === 'day' ? 0.5 : 1} />
      <g transform="translate(84 216) scale(0.85)">
      {/* The table with the blueprints rolled out, curling at the ends, hanging over the front edge. */}
      <rect x={180} y={1196} width={760} height={30} fill={dw} />
      <rect x={210} y={1226} width={18} height={214} fill="#3a3f46" />
      <rect x={892} y={1226} width={18} height={214} fill="#3a3f46" />
      <path d={`M 250 1150 L 870 1150 L 870 1236 Q 560 1250 250 1236 Z`} fill={blue} />
      <g opacity={0.9}>
        <Drawing x={270} y={1150} w={300} h={86} ink={line} n={0} />
        <Drawing x={570} y={1150} w={290} h={86} ink={line} n={1} />
      </g>
      <circle cx={250} cy={1166} r={22} fill={blue} stroke={line} strokeWidth={2} />
      <circle cx={870} cy={1166} r={22} fill={blue} stroke={line} strokeWidth={2} />
      <Alert x={660 + point * 0.2} y={1190} r={70} frame={frame} />
      <ellipse cx={660 + point * 0.2} cy={1190} rx={38} ry={22} fill="none" stroke={C.orange} strokeWidth={4} />
      {/* Things on the table: a white hard hat, mugs, a scale ruler, a phone. */}
      <path d="M 820 1150 a 44 38 0 0 1 88 0 z" fill="#d9d6cf" />
      <rect x={810} y={1144} width={108} height={8} rx={3} fill="#d9d6cf" />
      <rect x={330} y={1108} width={38} height={44} rx={6} fill="#d9d4ca" />
      <Steam x={338} y={1100} frame={frame} n={2} h={46} />
      <path d="M 430 1148 L 560 1136 L 562 1146 L 432 1152 Z" fill="#b8ac94" />
      <DeskPhone x={720} y={1130} frame={frame} ring={ring} scale={0.3} angle={-80} />
      {/* The client and the engineer leaning in. */}
      <Rig x={290} y={FLOOR} s={3.3} lean={14 + nod} tone="#8a9099">
        <Arm hx={34} hy={-30} tone="#8a9099" />
      </Rig>
      <Rig x={840} y={FLOOR} s={3.3} lean={-15} tone="#6f757e" face={-1}>
        <Vest />
        <Arm hx={-34 - point / 30} hy={-28} tone="#6f757e" face={-1} />
      </Rig>
      </g>
      {/* Foreground: binders, a tube of drawings, a low cabinet. */}
      <rect x={-300} y={1780} width={1680} height={540} fill={dw} />
      <rect x={-300} y={1770} width={1680} height={20} fill={dw} />
      <rect x={-300} y={1790} width={1680} height={530} fill="#000" opacity={0.3} />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={-200 + k * 420} y={1840} width={360} height={4} fill="#000" opacity={0.35} />)}
      {[0, 1, 2, 3].map((k) => <rect key={k} x={300 + k * 120} y={1690 - (k % 2) * 12} width={100} height={80 + (k % 2) * 12} fill={['#4f5f6c', '#7d6a55', '#5e6670', '#9a8d74'][k]} />)}
      {[0, 1, 2].map((k) => <rect key={k} x={820 + k * 30} y={1560 - k * 14} width={24} height={210} rx={12} fill={['#dfd8c6', '#cfd8e0', '#e6e0d2'][k]} />)}
      <path d="M 940 1770 L 960 1690 L 1070 1690 L 1090 1770 Z" fill="#5a6068" />
      {[0, 1, 2, 3, 4].map((k) => <ellipse key={k} cx={970 + k * 24} cy={1650 - (k % 2) * 30} rx={20} ry={50} fill={pal.tree[k % 3]} transform={`rotate(${-30 + k * 15} ${970 + k * 24} 1690)`} />)}
    </g>
  );
}

// ------------------------------------------------------------------ real estate

/** A house with an OPEN HOUSE sign and balloons on the lawn, visitors walking in, the agent at the door. */
function OpenHouse({ frame, pal, tod }: SetProps) {
  const BASE = 1250, PATH = 1294;
  const night = tod === 'night';
  const lawn = grass(tod);
  const visitors = [0, 1, 2].map((k) => {
    const p = ((frame + k * 110) % 330) / 330;
    const x = -260 + p * 880;
    const op = x > 520 ? Math.max(0, 1 - (x - 520) / 60) : 1;
    return { x, op, k };
  });
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={1000} />
      <Clouds pal={pal} frame={frame} y={220} />
      {/* Neighbours either side. */}
      <rect x={-300} y={880} width={360} height={380} fill={pal.wall[0]} />
      <path d="M -320 880 L -120 740 L 80 880 Z" fill={pal.roof} />
      <Win x={-220} y={960} w={90} h={110} lit={hash(2) < pal.lit} pal={pal} />
      <rect x={1060} y={860} width={340} height={400} fill={pal.wall[2]} />
      <path d="M 1040 860 L 1230 720 L 1420 860 Z" fill={pal.roof} />
      <Win x={1120} y={940} w={90} h={110} lit={hash(4) < pal.lit} pal={pal} />
      {/* The house for sale. */}
      <rect x={110} y={640} width={900} height={BASE - 640} fill={pal.wall[3]} />
      {Array.from({ length: 20 }, (_, k) => <rect key={k} x={110} y={660 + k * 30} width={900} height={2} fill="#000" opacity={0.07} />)}
      <path d="M 80 650 L 560 400 L 1040 650 Z" fill={pal.roof} />
      <rect x={820} y={440} width={60} height={140} fill={pal.trim} />
      <rect x={110} y={900} width={900} height={14} fill={pal.trim} />
      {[170, 490, 810].map((wx) => <Win key={wx} x={wx} y={700} w={140} h={160} lit={tod !== 'day'} pal={pal} />)}
      {/* The big front window: people already inside, looking around. */}
      <rect x={160} y={960} width={260} height={200} fill={tod === 'day' ? pal.glass : '#e9cf94'} />
      {tod !== 'day' && <Glow x={290} y={1060} rx={260} ry={190} />}
      <g opacity={0.55}>
        <Rig x={230} y={1180} s={2.2} tone="#4a4f57" />
        <Rig x={340} y={1180} s={2.2} tone="#4a4f57" face={-1} />
      </g>
      <rect x={160} y={960} width={260} height={200} fill="none" stroke={pal.trim} strokeWidth={10} />
      <rect x={286} y={960} width={8} height={200} fill={pal.trim} />
      <Win x={780} y={980} w={160} h={150} lit={tod !== 'day'} pal={pal} />
      {/* Porch and the open front door. */}
      <rect x={470} y={960} width={240} height={18} fill={pal.roof} />
      {[480, 694].map((px) => <rect key={px} x={px} y={976} width={12} height={BASE - 976} fill={pal.trim} />)}
      <rect x={520} y={1010} width={110} height={BASE - 1010} fill="#e9cf94" opacity={tod === 'day' ? 0.55 : 0.95} />
      <Glow x={575} y={1130} rx={140} ry={120} o={tod === 'day' ? 0.4 : 1} />
      <path d={`M 520 1010 L 548 1020 L 548 ${BASE - 6} L 520 ${BASE}`} fill="#30343a" />
      {night && <circle cx={660} cy={1000} r={8} fill="#fff0c4" />}
      <rect x={470} y={BASE} width={240} height={14} fill={pal.kerb} />
      {/* The agent at the door. */}
      <Rig x={668} y={BASE} s={3} tone="#6f757e" face={-1}>
        <rect x={-20} y={-50} width={11} height={15} rx={1.5} fill={paper(tod)} />
        <Arm hx={-14 + Math.sin(frame / 12) * 2} hy={-44} tone="#6f757e" face={-1} />
      </Rig>
      {/* The front walk, the visitors coming in. */}
      <rect x={-300} y={BASE} width={1680} height={PATH - BASE + 16} fill={pal.pave} />
      {visitors.map(({ x, op, k }) => (
        <g key={k} opacity={op}>
          <Rig x={x} y={PATH} s={k === 2 ? 2.4 : 3} pose="walk" phase={frame / 4 + k} tone={['#7a8089', '#8a9099', '#6f757e'][k]} />
          {k === 0 && <Rig x={x - 70} y={PATH} s={3} pose="walk" phase={frame / 4 + 2} tone="#5f656d" />}
        </g>
      ))}
      {/* Lawn, the sign with balloons, shrubs along the house. */}
      <rect x={-300} y={PATH + 16} width={1680} height={1580 - PATH - 16} fill={lawn} />
      {Array.from({ length: 8 }, (_, k) => <circle key={k} cx={130 + k * 120} cy={BASE - 10} r={34 + (k % 2) * 10} fill={pal.tree[k % 3]} opacity={k === 3 || k === 4 ? 0 : 1} />)}
      <YardSign x={750} y={1360} words={['OPEN', 'HOUSE']} tod={tod} frame={frame} balloons />
      {Array.from({ length: 14 }, (_, k) => <path key={k} d={`M ${-200 + k * 110} 1500 q 6 -40 14 0 q 6 -30 12 0`} stroke={pal.tree[0]} strokeWidth={5} fill="none" />)}
      {/* Sidewalk, street with parked cars and one going by. */}
      <rect x={-300} y={1580} width={1680} height={60} fill={pal.pave} />
      <rect x={-300} y={1640} width={1680} height={14} fill={pal.kerb} />
      <rect x={-300} y={1654} width={1680} height={220} fill={pal.road} />
      <g transform="translate(-180 1790) scale(2.3)"><Vehicle kind="car" x={0} y={0} dir={1} frame={0} tint="#5c636c" lights={false} /></g>
      <g transform="translate(860 1790) scale(2.3)"><Vehicle kind="car" x={0} y={0} dir={-1} frame={0} tint="#8a9097" lights={false} /></g>
      <g transform={`translate(${wrap(frame * 4 + 200, -600, 1900)} 1868) scale(2.4)`}><Vehicle kind="van" x={0} y={0} dir={1} frame={frame} tint="#9aa0a6" lights={tod !== 'day'} /></g>
      <Hedges pal={pal} y={2010} />
    </g>
  );
}

/** A real estate agent in their car between showings, the phone buzzing in the cupholder. */
function AgentCar({ frame, pal, tod, fx }: SetProps) {
  const GROUND = 1450;
  const ring = fx === 'ring';
  const night = tod !== 'day';
  const paint = tc(tod, '#5c6b78', '#343c44', '#2a3037');
  const paintDark = tc(tod, '#4a5762', '#283037', '#20262b');
  const inside = tc(tod, '#33373d', '#1c1e22', '#16181b');
  const buzz = Math.sin(frame * 2.2) * 2.5;
  const rp = (frame % 24) / 24;
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={1000} />
      <Clouds pal={pal} frame={frame} y={220} />
      {/* The street behind: houses, one with a sign, traffic. */}
      {[0, 1, 2, 3].map((k) => (
        <g key={k}>
          <rect x={-280 + k * 420} y={820 - (k % 2) * 40} width={330} height={260 + (k % 2) * 40} fill={pal.wall[k % 4]} />
          <path d={`M ${-300 + k * 420} ${820 - (k % 2) * 40} L ${-115 + k * 420} ${700 - (k % 2) * 40} L ${70 + k * 420} ${820 - (k % 2) * 40} Z`} fill={pal.roof} />
          <Win x={-240 + k * 420} y={880 - (k % 2) * 40} w={70} h={80} lit={hash(k + 60) < pal.lit} pal={pal} />
          <Win x={-80 + k * 420} y={880 - (k % 2) * 40} w={70} h={80} lit={hash(k + 61) < pal.lit} pal={pal} />
        </g>
      ))}
      <rect x={-300} y={1080} width={1680} height={30} fill={pal.pave} />
      <g transform="translate(470 1080)">
        <rect x={0} y={-90} width={5} height={90} fill="#3a3f46" />
        <rect x={-36} y={-90} width={80} height={44} fill={tc(tod, '#f2eee6', '#b7b3aa', '#9a978f')} />
        <rect x={-36} y={-90} width={80} height={9} fill={C.orange} opacity={0.6} />
        <text x={4} y={-58} textAnchor="middle" fontFamily={F} fontWeight={800} fontSize={13} fill="#26292e">FOR SALE</text>
      </g>
      <rect x={-300} y={1110} width={1680} height={12} fill={pal.kerb} />
      <rect x={-300} y={1122} width={1680} height={400} fill={pal.road} />
      {[0, 1].map((k) => <g key={k} transform={`translate(${wrap(frame * (k ? 3.2 : -2.8) + k * 900, -500, 1800)} 1215) scale(1.6)`}><Vehicle kind={k ? 'van' : 'car'} x={0} y={0} dir={k ? 1 : -1} frame={frame} tint={k ? '#9aa0a6' : '#6d7680'} lights={night} /></g>)}
      {Array.from({ length: 9 }, (_, k) => <rect key={k} x={-300 + k * 200} y={1236} width={100} height={8} fill={pal.dash} opacity={0.6} />)}
      <ellipse cx={660} cy={GROUND} rx={560} ry={20} fill="#000" opacity={0.35} />

      <g transform="translate(66 145) scale(0.9)">
      {/* The car, its near side cut away. */}
      <path d="M 70 1400 L 70 1180 Q 70 1140 110 1130 L 200 1120 L 340 880 Q 352 860 380 860 L 860 860 Q 884 860 900 878 L 1040 1110 L 1220 1140 Q 1270 1150 1270 1200 L 1270 1400 Z" fill={paint} />
      <rect x={70} y={1330} width={1200} height={70} fill={paintDark} />
      <rect x={1240} y={1200} width={30} height={30} rx={6} fill="#fff4cf" />
      <rect x={70} y={1200} width={16} height={36} rx={4} fill="#e0473a" />
      {/* Through the windows: the street beyond. */}
      <path d="M 230 1120 L 356 900 L 860 900 L 990 1120 Z" fill="url(#sky)" opacity={0.25} />
      {/* Cutaway interior below the windows. */}
      <path d="M 210 1124 L 1000 1124 L 1030 1330 L 190 1330 Z" fill={inside} />
      <path d="M 210 1124 L 1000 1124 L 1030 1330 L 190 1330 Z" fill="none" stroke="#6a7079" strokeWidth={5} opacity={0.7} />
      {/* Back seat with yard signs and a folder. */}
      <path d="M 250 940 L 290 930 L 320 1210 L 270 1216 Z" fill="#2f3237" />
      <rect x={266} y={1200} width={170} height={30} rx={10} fill="#2f3237" />
      {[0, 1, 2].map((k) => <rect key={k} x={300 + k * 10} y={1110 - k * 8} width={110} height={70} fill={tc(tod, '#e6e1d6', '#8d8a83', '#6f6c66')} stroke="#5a6068" strokeWidth={2} transform={`rotate(${-6 + k * 4} 350 1180)`} />)}
      <path d="M 1000 1124 L 880 1130 Q 856 1134 856 1160 L 856 1220 L 1020 1220 Z" fill="#1d2025" />
      <rect x={900} y={1140} width={60} height={30} rx={4} fill="#9fd0ff" opacity={0.35} />
      {/* Console, cupholder and the buzzing phone. */}
      <rect x={800} y={1230} width={190} height={100} rx={10} fill="#24272c" />
      <rect x={830} y={1222} width={50} height={16} rx={6} fill="#1a1c20" />
      <rect x={910} y={1222} width={50} height={16} rx={6} fill="#1a1c20" />
      <rect x={918} y={1160} width={36} height={66} rx={6} fill="#d9d4ca" />
      <rect x={914} y={1152} width={44} height={12} rx={4} fill="#3a3f46" />
      <g transform={`translate(${855 + buzz} 1160) rotate(-8)`}>
        {[0, 1].map((k) => {
          const q = (rp + k * 0.5) % 1;
          return <circle key={k} cx={0} cy={20} r={30 + (ring ? 110 : 70) * q} fill="none" stroke={C.orange} strokeWidth={ring ? 5 : 4} opacity={(1 - q) * (ring ? 0.85 : 0.6)} />;
        })}
        <rect x={-15} y={-10} width={30} height={70} rx={6} fill="#0f1012" />
        <rect x={-12} y={-6} width={24} height={62} rx={4} fill="#1d2430" />
        <rect x={-9} y={30} width={18} height={9} rx={4} fill={C.orange} />
        <rect x={-6} y={4} width={12} height={4} rx={2} fill="#c9ccd1" />
      </g>
      {/* Driver's seat, the agent, the wheel and dash. */}
      <path d="M 520 940 L 566 930 L 590 1214 L 540 1220 Z" fill="#2f3237" />
      <rect x={540} y={1206} width={150} height={26} rx={10} fill="#2f3237" />
      <Rig x={600} y={1324} s={3.4} pose="sit" tone="#7a8089">
        <Arm hx={42} hy={-56} tone="#7a8089" sit />
      </Rig>
      <line x1={760} y1={1120} x2={860} y2={1160} stroke="#24272c" strokeWidth={12} />
      <ellipse cx={754} cy={1112} rx={12} ry={58} transform="rotate(-26 754 1112)" fill="none" stroke="#24272c" strokeWidth={10} />
      {/* Window frames and pillars over everything. */}
      <path d="M 230 1124 L 356 900 L 860 900 L 990 1124" fill="none" stroke={paint} strokeWidth={18} strokeLinejoin="round" />
      <rect x={612} y={900} width={20} height={224} fill={paint} />
      <rect x={1010} y={1000} width={50} height={36} rx={8} fill={paintDark} />
      {[280, 1060].map((wx) => (
        <g key={wx}>
          <circle cx={wx} cy={GROUND - 66} r={72} fill={paintDark} />
          <circle cx={wx} cy={GROUND - 60} r={60} fill="#111214" />
          <circle cx={wx} cy={GROUND - 60} r={26} fill="#8a9097" />
        </g>
      ))}
      </g>
      {/* The near kerb, sidewalk, a mailbox and hedges. */}
      <rect x={-300} y={GROUND + 10} width={1680} height={20} fill={pal.kerb} />
      <rect x={-300} y={GROUND + 30} width={1680} height={150} fill={pal.pave} />
      {Array.from({ length: 9 }, (_, k) => <rect key={k} x={-300 + k * 200} y={GROUND + 30} width={4} height={150} fill="#000" opacity={0.15} />)}
      <rect x={-300} y={GROUND + 180} width={1680} height={680} fill={grass(tod)} />
      <rect x={1100} y={1640} width={14} height={150} fill="#3a3f46" />
      <rect x={1070} y={1600} width={80} height={50} rx={20} fill="#3a3f46" />
      <Hedges pal={pal} y={1960} />
    </g>
  );
}

/** A photographer with a camera on a tripod in an empty, bright living room; the flash pops now and then. */
function ListingPhotos({ frame, pal, tod }: SetProps) {
  const FLOOR = 1380;
  const wall = tc(tod, '#b4b8bb', '#6b7076', '#4c5056');
  const floorC = tc(tod, '#8a7864', '#55493d', '#40372f');
  const pop = frame % 80;
  const flash = pop < 7 ? (1 - pop / 7) : 0;
  const fanA = frame / 3;
  return (
    <g>
      <Room pal={pal} wall={wall} floor={FLOOR} floorFill={floorC} />
      {Array.from({ length: 12 }, (_, k) => <rect key={k} x={-300 + k * 150} y={FLOOR} width={3} height={940} fill="#000" opacity={0.12} />)}
      {Array.from({ length: 8 }, (_, k) => <rect key={k} x={-300 + (k % 2) * 75} y={FLOOR + 60 + k * 120} width={1680} height={2} fill="#000" opacity={0.06} />)}
      <rect x={-300} y={420} width={1680} height={8} fill="#fff" opacity={0.15} />
      {/* Two tall windows with trees outside, sunlight falling on the floor. */}
      {[-150, 760].map((wx, i) => (
        <g key={wx}>
          <clipPath id={`lpw${i}`}><rect x={wx} y={520} width={320} height={640} /></clipPath>
          <g clipPath={`url(#lpw${i})`}>
            <rect x={wx} y={520} width={320} height={640} fill="url(#sky)" />
            {[0, 1, 2].map((k) => <circle key={k} cx={wx + 40 + k * 120 + Math.sin(frame / 40 + k) * 4} cy={1000 - (k % 2) * 60} r={90} fill={pal.tree[k]} />)}
            <rect x={wx} y={1080} width={320} height={80} fill={grass(tod)} />
          </g>
          <rect x={wx - 12} y={508} width={344} height={664} fill="none" stroke={tc(tod, '#e6e8ea', '#8d9297', '#6a6f75')} strokeWidth={24} />
          <rect x={wx + 154} y={520} width={12} height={640} fill={tc(tod, '#e6e8ea', '#8d9297', '#6a6f75')} />
          <rect x={wx} y={830} width={320} height={10} fill={tc(tod, '#e6e8ea', '#8d9297', '#6a6f75')} />
          <rect x={wx - 30} y={1172} width={380} height={18} fill={tc(tod, '#e6e8ea', '#8d9297', '#6a6f75')} />
          {tod === 'day' && <path d={`M ${wx} ${FLOOR} L ${wx + 320} ${FLOOR} L ${wx + 520} ${FLOOR + 300} L ${wx + 200} ${FLOOR + 300} Z`} fill="#fff" opacity={0.1 + 0.02 * Math.sin(frame / 30)} />}
        </g>
      ))}
      {/* The fireplace between the windows. */}
      <rect x={340} y={1060} width={300} height={FLOOR - 1060} fill={tc(tod, '#d9d6cf', '#8d8a83', '#6f6c66')} />
      <rect x={320} y={1044} width={340} height={22} fill={tc(tod, '#e6e8ea', '#9a9fa6', '#7a7f86')} />
      <path d={`M 410 ${FLOOR} L 410 1170 Q 490 1120 570 1170 L 570 ${FLOOR} Z`} fill="#2a2d32" />
      <rect x={470} y={960} width={46} height={84} rx={6} fill={pal.tree[1]} />
      <circle cx={493} cy={940} r={34} fill={pal.tree[0]} />
      {/* Ceiling fan turning. */}
      <rect x={488} y={-400} width={6} height={690} fill="#3a3f46" />
      <rect x={470} y={286} width={42} height={26} rx={8} fill="#3a3f46" />
      {[0, 1].map((k) => {
        const c = Math.cos(fanA + k * Math.PI / 2);
        return <ellipse key={k} cx={491 + c * 110} cy={304} rx={Math.abs(c) * 110 + 6} ry={7} fill="#4a4f57" />;
      })}
      {tod !== 'day' && <Glow x={491} y={360} rx={260} ry={160} />}
      {/* The umbrella flash and the photographer at the tripod. */}
      <g transform="translate(90 0)">
      <rect x={60} y={820} width={8} height={560} fill="#2a2d32" />
      <path d={`M 60 ${FLOOR} L 0 ${FLOOR} M 64 ${FLOOR - 70} L 10 ${FLOOR} M 64 ${FLOOR - 70} L 120 ${FLOOR}`} stroke="#2a2d32" strokeWidth={6} />
      <path d="M 64 820 L 200 690 A 190 190 0 0 1 200 950 Z" fill="#e6e8ea" opacity={0.85} />
      <path d="M 64 820 L 200 690 M 64 820 L 200 950 M 64 820 L 240 820" stroke="#9aa0a6" strokeWidth={2} />
      <rect x={64} y={806} width={30} height={28} rx={4} fill="#2a2d32" />
      {flash > 0 && <circle cx={140} cy={820} r={240} fill="#fffbe8" opacity={flash * 0.55} />}
      </g>
      <path d="M 430 1110 L 372 1386 M 430 1110 L 430 1396 M 430 1110 L 490 1386" stroke="#2a2d32" strokeWidth={7} strokeLinecap="round" />
      <rect x={410} y={1100} width={44} height={14} rx={3} fill="#2a2d32" />
      <rect x={398} y={1044} width={68} height={58} rx={8} fill="#1a1c20" />
      <rect x={466} y={1054} width={40} height={40} rx={6} fill="#26292e" />
      <rect x={410} y={1034} width={26} height={12} rx={3} fill="#1a1c20" />
      <circle cx={452} cy={1052} r={5} fill={C.orange} opacity={(frame % 40) < 28 ? 1 : 0.35} />
      <Rig x={300} y={FLOOR} s={3.3} lean={6} tone="#6f757e">
        <Arm hx={30} hy={-64} tone="#6f757e" />
      </Rig>
      {/* Foreground: camera bag, a spare lens, a folded reflector, a coiled cable. */}
      <rect x={-60} y={1560} width={240} height={140} rx={18} fill="#2f3237" />
      <path d="M -20 1560 Q 60 1480 140 1560" stroke="#2a2d32" strokeWidth={10} fill="none" />
      <rect x={220} y={1640} width={70} height={60} rx={10} fill="#1a1c20" />
      <ellipse cx={980} cy={1640} rx={130} ry={130} fill="#d9d6cf" opacity={0.8} transform="rotate(-20 980 1640)" />
      <circle cx={980} cy={1640} r={20} fill="#9aa0a6" opacity={0.8} />
      <path d="M 560 1700 q 60 -40 120 0 q 60 40 120 0" stroke="#1a1c20" strokeWidth={8} fill="none" />
      <rect x={-300} y={1800} width={1680} height={520} fill="url(#shade)" opacity={0.8} />
      {flash > 0 && <rect x={-300} y={-400} width={1680} height={2720} fill="#fffbe8" opacity={flash * 0.18} />}
    </g>
  );
}

/** A SOLD sign on the front lawn, a family carrying boxes from the moving truck up to the door. */
function SoldSign({ frame, pal, tod }: SetProps) {
  const BASE = 1240, PATH = 1286;
  const lawn = grass(tod);
  const people = [0, 1, 2].map((k) => {
    const p = ((frame + k * 80) % 240) / 240;
    const x = 860 - p * 470;
    const op = Math.min(1, (860 - x) / 40, Math.max(0, (x - 400) / 40));
    return { x, op, k };
  });
  const boxC = card(tod);
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={1000} />
      <Clouds pal={pal} frame={frame} y={240} />
      {[0, 1, 2].map((k) => <g key={k}><rect x={-260 + k * 600} y={980} width={12} height={140} fill={pal.trunk} /><circle cx={-254 + k * 600} cy={940} r={90} fill={pal.tree[k]} /></g>)}
      {/* The bungalow and its garage. */}
      <rect x={20} y={860} width={880} height={BASE - 860} fill={pal.wall[0]} />
      {Array.from({ length: 12 }, (_, k) => <rect key={k} x={20} y={880 + k * 30} width={880} height={2} fill="#000" opacity={0.07} />)}
      <path d="M -20 870 L 200 660 L 720 660 L 940 870 Z" fill={pal.roof} />
      <rect x={600} y={620} width={56} height={110} fill={pal.trim} />
      <Win x={80} y={940} w={200} h={160} lit={tod !== 'day'} pal={pal} />
      <Win x={560} y={940} w={160} h={160} lit={tod !== 'day'} pal={pal} />
      <rect x={360} y={960} width={110} height={BASE - 960} fill="#e9cf94" opacity={tod === 'day' ? 0.5 : 0.95} />
      <Glow x={415} y={1100} rx={130} ry={110} o={tod === 'day' ? 0.4 : 1} />
      <path d={`M 360 960 L 386 970 L 386 ${BASE - 6} L 360 ${BASE}`} fill="#30343a" />
      <rect x={340} y={944} width={150} height={16} fill={pal.trim} />
      <rect x={900} y={900} width={480} height={BASE - 900} fill={pal.wall[1]} />
      <path d="M 880 910 L 1140 790 L 1400 910 Z" fill={pal.roof} />
      <rect x={940} y={980} width={340} height={BASE - 980} fill="#26292e" />
      {[0, 1].map((k) => <g key={k} transform={`translate(${960 + k * 150} ${BASE - 10}) scale(3)`}><Load x={0} y={0} tod={tod} seed={k + 40} /></g>)}
      <rect x={940} y={980} width={340} height={70} fill="url(#slats)" />
      {Array.from({ length: 4 }, (_, k) => <rect key={k} x={940} y={986 + k * 16} width={340} height={3} fill="#878c93" />)}
      {/* The moving truck on the driveway, ramp down. */}
      <rect x={830} y={960} width={460} height={250} fill={tc(tod, '#d9dcdf', '#6c727a', '#52575e')} />
      <rect x={830} y={1172} width={460} height={8} fill="#5a6068" />
      <path d="M 1290 1210 L 1290 1040 L 1370 1040 L 1410 1110 L 1410 1210 Z" fill={tc(tod, '#9aa0a6', '#4a4f56', '#3c4046')} />
      <path d="M 1300 1052 L 1362 1052 L 1392 1106 L 1300 1106 Z" fill={pal.glass} />
      <rect x={830} y={1210} width={580} height={14} fill="#2a2d32" />
      {[930, 1030, 1340].map((wx) => <g key={wx}><circle cx={wx} cy={BASE} r={34} fill="#111214" /><circle cx={wx} cy={BASE} r={14} fill="#6c7178" /></g>)}
      <path d={`M 840 1210 L 760 ${PATH} L 776 ${PATH} L 852 1214 Z`} fill="#5a6068" />
      {/* Path to the door, lawn. */}
      <rect x={-300} y={BASE} width={1100} height={PATH - BASE + 16} fill={pal.pave} />
      <rect x={-300} y={PATH + 16} width={1680} height={1580 - PATH - 16} fill={lawn} />
      {[0, 1, 2].map((k) => <circle key={k} cx={60 + k * 110} cy={BASE - 14} r={34 + (k % 2) * 8} fill={pal.tree[k % 3]} />)}
      {/* The family with boxes, coming down the ramp and up the path. */}
      {people.map(({ x, op, k }) => (
        <g key={k} opacity={op}>
          <Rig x={x} y={PATH} s={k === 2 ? 2.2 : 3} pose="walk" phase={frame / 4 + k * 2} tone={['#7a8089', '#8a9099', '#6f757e'][k]} face={-1}>
            <rect x={-26} y={k === 1 ? -66 : -56} width={k === 1 ? 30 : 24} height={k === 1 ? 30 : 20} fill={boxC} />
            <rect x={-26} y={k === 1 ? -54 : -48} width={k === 1 ? 30 : 24} height={3} fill="#d9d0bc" opacity={0.5} />
          </Rig>
        </g>
      ))}
      {/* Boxes waiting on the lawn. */}
      {[[620, 1360, 90, 70], [700, 1360, 70, 56], [650, 1290, 70, 70]].map(([bx, by, bw, bh], i) => <g key={i}><rect x={bx} y={by - bh + 50} width={bw} height={bh} fill={i === 1 ? cardDark(tod) : boxC} /><rect x={bx} y={by - bh + 50 + bh / 2 - 2} width={bw} height={4} fill="#d9d0bc" opacity={0.5} /></g>)}
      <YardSign x={200} y={1420} words={['SOLD']} tod={tod} frame={frame} w={280} h={150} />
      {Array.from({ length: 14 }, (_, k) => <path key={k} d={`M ${-200 + k * 110} 1520 q 6 -40 14 0 q 6 -30 12 0`} stroke={pal.tree[0]} strokeWidth={5} fill="none" />)}
      {/* Sidewalk, street, a parked car. */}
      <rect x={-300} y={1580} width={1680} height={60} fill={pal.pave} />
      <rect x={-300} y={1640} width={1680} height={14} fill={pal.kerb} />
      <rect x={-300} y={1654} width={1680} height={220} fill={pal.road} />
      <g transform="translate(700 1790) scale(2.3)"><Vehicle kind="car" x={0} y={0} dir={-1} frame={0} tint="#6d7680" lights={false} /></g>
      <g transform={`translate(${wrap(-frame * 3.6 + 600, -600, 1900)} 1868) scale(2.4)`}><Vehicle kind="car" x={0} y={0} dir={-1} frame={frame} tint="#4a525b" lights={tod !== 'day'} /></g>
      <Hedges pal={pal} y={2010} />
    </g>
  );
}

export const FREIGHT_SETS: SetDef[] = [
  { id: 'loading_dock', tod: 'day', shots: [{ x: 560, y: 1150, z: 1.06, dx: 0.1, dz: 0.0005 }, { x: 260, y: 1150, z: 1.7, dx: 0.1, dz: 0.0004 }, { x: 820, y: 1250, z: 1.7, dx: -0.1, dz: 0.0004 }], Draw: LoadingDock },
  { id: 'dispatch_desk', tod: 'day', shots: [{ x: 560, y: 1150, z: 1.06, dx: 0.1, dz: 0.0005 }, { x: 500, y: 1150, z: 1.7, dx: 0.1, dz: 0.0004 }, { x: 420, y: 1160, z: 1.8, dx: 0.1, dz: 0.0004 }], Draw: DispatchDesk },
  { id: 'semi_cab_night', tod: 'night', shots: [{ x: 600, y: 1100, z: 1.06, dx: 0.1, dz: 0.0005 }, { x: 680, y: 1080, z: 1.8, dx: 0.1, dz: 0.0004 }, { x: 740, y: 1080, z: 1.9, dx: -0.1, dz: 0.0004 }], Draw: SemiCabNight },
  { id: 'warehouse_aisle', tod: 'day', shots: [{ x: 560, y: 1100, z: 1.06, dx: 0.1, dz: 0.0005 }, { x: 750, y: 1250, z: 1.8, dx: -0.1, dz: 0.0004 }, { x: 200, y: 1150, z: 1.7, dx: 0, dz: 0.0004 }], Draw: WarehouseAisle },
  { id: 'highway_trucks', tod: 'day', shots: [{ x: 560, y: 1150, z: 1.06, dx: 0.1, dz: 0.0005 }, { x: 500, y: 1360, z: 1.6, dx: 0.6, dz: 0.0004 }, { x: 350, y: 1000, z: 1.6, dx: 0.1, dz: 0.0004 }], Draw: HighwayTrucks },
  { id: 'drafting_office', tod: 'day', shots: [{ x: 560, y: 1120, z: 1.06, dx: 0.1, dz: 0.0005 }, { x: 410, y: 1150, z: 1.8, dx: 0.05, dz: 0.0004 }, { x: 800, y: 1000, z: 1.6, dx: -0.1, dz: 0.0004 }], Draw: DraftingOffice },
  { id: 'site_survey', tod: 'day', shots: [{ x: 560, y: 1200, z: 1.06, dx: 0.1, dz: 0.0005 }, { x: 560, y: 1250, z: 1.8, dx: 0.1, dz: 0.0004 }, { x: 900, y: 1150, z: 1.6, dx: -0.1, dz: 0.0004 }], Draw: SiteSurvey },
  { id: 'plans_meeting', tod: 'day', shots: [{ x: 560, y: 1150, z: 1.06, dx: 0.1, dz: 0.0005 }, { x: 560, y: 1250, z: 1.5, dx: 0.05, dz: 0.0004 }, { x: 585, y: 1220, z: 1.7, dx: 0, dz: 0.0004 }], Draw: PlansMeeting },
  { id: 'open_house', tod: 'day', shots: [{ x: 560, y: 1150, z: 1.06, dx: 0.1, dz: 0.0005 }, { x: 470, y: 1150, z: 1.7, dx: 0.05, dz: 0.0004 }, { x: 890, y: 1250, z: 1.8, dx: 0, dz: 0.0004 }], Draw: OpenHouse },
  { id: 'agent_car', tod: 'day', shots: [{ x: 640, y: 1150, z: 1.06, dx: 0.1, dz: 0.0005 }, { x: 720, y: 1180, z: 1.7, dx: 0.1, dz: 0.0004 }, { x: 760, y: 1180, z: 1.9, dx: -0.05, dz: 0.0004 }], Draw: AgentCar },
  { id: 'listing_photos', tod: 'day', shots: [{ x: 560, y: 1120, z: 1.06, dx: 0.1, dz: 0.0005 }, { x: 350, y: 1100, z: 1.7, dx: 0.1, dz: 0.0004 }, { x: 560, y: 1150, z: 1.5, dx: -0.1, dz: 0.0004 }], Draw: ListingPhotos },
  { id: 'sold_sign', tod: 'day', shots: [{ x: 560, y: 1180, z: 1.06, dx: 0.1, dz: 0.0005 }, { x: 360, y: 1330, z: 1.8, dx: 0.05, dz: 0.0004 }, { x: 560, y: 1250, z: 1.5, dx: 0, dz: 0.0004 }], Draw: SoldSign },
];
