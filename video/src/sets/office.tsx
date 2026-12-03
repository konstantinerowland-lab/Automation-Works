// Sets for the "office" group: offices and shops of any industry (see lib/marketing/story-sets.js).
// Drawn generic, with the business's name (kit.brand) on its sign and its vehicle (kit.vehicle) outside.
// Same look as the street: flat muted greys, faceless people, one orange accent on what needs attention.
import type React from 'react';
import { C } from '../theme';
import { Clock, Glow, Person, Vehicle, Win, hash, wrap, type Kit, type Pal, type Tod, type VKind } from '../World';
import type { SetDef, SetProps } from './types';
import { Alert, Clouds, DeskPhone, Room, Sky, Steam, StreetWindow, wood } from './parts';

// ------------------------------------------------------------------ small shared pieces

/** Font size that fits `text` into `w` px, at most `max`. */
export const fit = (text: string, w: number, max: number) => Math.min(max, w / Math.max(3, text.length * 0.68));
/** Paper, a little dimmer after dark. */
export const paperC = (tod: Tod) => (tod === 'day' ? '#e8e3d8' : tod === 'dusk' ? '#cdc8bd' : '#b9b4aa');
export const sticky = ['#e3cf78', '#a9c0cf', '#cfa9a3', '#b9cf9f'];
export const spines = ['#7d6a55', '#5b6c7a', '#8b7b5e', '#4f5f6c', '#9a8d74', '#6b5a48', '#6a7480'];
/** The business's own vehicle, as the kinds a window or kerb can show. */
export const vkind = (kit: Kit): VKind => (kit.vehicle === 'semi' ? 'van' : kit.vehicle);
export const wkind = (kit: Kit): 'van' | 'pickup' | 'car' => (kit.vehicle === 'semi' ? 'van' : kit.vehicle === 'delivery' ? 'car' : kit.vehicle);

/** Darkness over the whole set with a clear pool around one light (cx, cy). */
export function Dark({ id, cx, cy, r, o }: { id: string; cx: number; cy: number; r: number; o: number }) {
  if (o <= 0) return null;
  return (
    <g>
      <defs>
        <radialGradient id={id} gradientUnits="userSpaceOnUse" cx={cx} cy={cy} r={r}>
          <stop offset="0" stopColor="#05060a" stopOpacity={0} />
          <stop offset="0.28" stopColor="#05060a" stopOpacity={0} />
          <stop offset="1" stopColor="#05060a" stopOpacity={o} />
        </radialGradient>
      </defs>
      <rect x={-300} y={-400} width={1680} height={2720} fill={`url(#${id})`} />
    </g>
  );
}

export type ArmDef = { a1: number; a2: number; l1?: number; l2?: number; hold?: React.ReactNode };
/**
 * A person at set scale who can use their arms. Drawn in the street figure's own units, mirrored for
 * face -1, so "forward" is always +x: angles are 0 = hanging down, 90 = straight forward, 180 = straight up.
 */
export function Guy({ x, y, s, face = 1, pose = 'stand', phase = 0, tone = '#7a8089', hat, apron, phone, arms = [], chair, extra }: {
  x: number; y: number; s: number; face?: 1 | -1; pose?: 'stand' | 'walk' | 'sit'; phase?: number; tone?: string;
  hat?: boolean; apron?: boolean; phone?: boolean; arms?: ArmDef[]; chair?: boolean; extra?: React.ReactNode;
}) {
  const r = Math.PI / 180;
  return (
    <g transform={`translate(${x} ${y}) scale(${s * face} ${s})`}>
      {chair && (
        <g>
          <rect x={-19} y={-66} width={6} height={40} rx={3} fill="#2a2d32" />
          <rect x={-16} y={-30} width={30} height={6} rx={2} fill="#2a2d32" />
          <rect x={-2} y={-24} width={4} height={18} fill="#3a3f46" />
          <path d="M -14 -2 L 14 -2" stroke="#3a3f46" strokeWidth={4} strokeLinecap="round" />
        </g>
      )}
      <Person x={0} y={0} pose={pose} phase={phase} tone={tone} hat={hat} apron={apron} phone={phone} face={1} />
      {arms.map((a, k) => {
        const l1 = a.l1 ?? 15, l2 = a.l2 ?? 14;
        const ex = 3 + Math.sin(a.a1 * r) * l1, ey = -50 + Math.cos(a.a1 * r) * l1;
        const hx = ex + Math.sin(a.a2 * r) * l2, hy = ey + Math.cos(a.a2 * r) * l2;
        return (
          <g key={k}>
            <path d={`M 3 -50 L ${ex} ${ey} L ${hx} ${hy}`} stroke={tone} strokeWidth={5.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            {a.hold && <g transform={`translate(${hx} ${hy})`}>{a.hold}</g>}
            <circle cx={hx} cy={hy} r={3.1} fill="#c9ccd1" />
          </g>
        );
      })}
      {extra}
    </g>
  );
}

/** A sign board with the business's name. */
export function Sign({ x, y, w, h, text, fill, color, line = true }: { x: number; y: number; w: number; h: number; text: string; fill: string; color: string; line?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={6} fill={fill} />
      {line && <rect x={x} y={y + h - 6} width={w} height={6} fill={C.orange} opacity={0.85} />}
      <text x={x + w / 2} y={y + h / 2 + fit(text, w - 40, h * 0.5) * 0.36} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={fit(text, w - 40, h * 0.5)} letterSpacing={2} fill={color}>{text}</text>
    </g>
  );
}

/** A stack of paper sitting on y, sheets a little out of line. */
export function Stack({ x, y, w, n, seed, tod, lean = 0, th = 7 }: { x: number; y: number; w: number; n: number; seed: number; tod: Tod; lean?: number; th?: number }) {
  const paper = paperC(tod);
  return (
    <g>
      {Array.from({ length: n }, (_, k) => {
        const off = (hash(seed + k) - 0.5) * 12 + lean * k;
        const folder = hash(seed * 3 + k) < 0.12;
        return <rect key={k} x={x + off} y={y - (k + 1) * th} width={w} height={th - 1} fill={folder ? '#b9a27a' : k % 2 ? paper : '#d9d4c9'} stroke="#a9a397" strokeWidth={0.8} />;
      })}
    </g>
  );
}

/** A row of binders standing on a shelf at y. */
export function Binders({ x, y, n, h, seed = 0 }: { x: number; y: number; n: number; h: number; seed?: number }) {
  return (
    <g>
      {Array.from({ length: n }, (_, k) => {
        const hh = h - (hash(seed + k) * 0.25) * h;
        return (
          <g key={k}>
            <rect x={x + k * 34} y={y - hh} width={30} height={hh} fill={spines[(k + seed) % spines.length]} />
            <rect x={x + k * 34 + 7} y={y - hh + 16} width={16} height={22} fill="#e4dfd4" opacity={0.7} />
            <circle cx={x + k * 34 + 15} cy={y - 22} r={5} fill="#2a2d32" opacity={0.5} />
          </g>
        );
      })}
    </g>
  );
}

/** A desk phone sitting on a surface at (x, y = its foot), with orange rings when it rings. */
export function Landline({ x, y, frame, ring, s = 1, hold }: { x: number; y: number; frame: number; ring: boolean; s?: number; hold?: boolean }) {
  const p = (frame % 24) / 24;
  const jig = ring ? Math.sin(frame * 1.7) * 4 : 0;
  const blink = Math.floor(frame / 10) % 2 === 0;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {ring && [0, 1].map((k) => {
        const q = (p + k * 0.5) % 1;
        return <circle key={k} cx={75} cy={-50} r={50 + 110 * q} fill="none" stroke={C.orange} strokeWidth={5} opacity={(1 - q) * 0.85} />;
      })}
      <path d="M 0 0 L 14 -56 L 136 -56 L 150 0 Z" fill="#26292e" />
      <rect x={22} y={-46} width={44} height={18} rx={3} fill={ring ? C.orange : '#3a3f46'} />
      {Array.from({ length: 9 }, (_, k) => <rect key={k} x={80 + (k % 3) * 16} y={-46 + Math.floor(k / 3) * 13} width={11} height={8} rx={2} fill="#4a4f57" />)}
      {(ring || (hold && blink)) && <circle cx={132} cy={-12} r={6} fill={C.orange} />}
      {!hold && (
        <g transform={`rotate(${jig} 75 -62)`}>
          <path d="M -6 -58 Q -8 -82 14 -82 L 136 -82 Q 158 -82 156 -58 L 132 -58 Q 128 -66 116 -66 L 34 -66 Q 22 -66 18 -58 Z" fill="#1c1e22" />
        </g>
      )}
      <path d="M 0 -16 q -14 6 -6 14 q 8 8 -2 16 q -10 8 0 16" stroke="#1c1e22" strokeWidth={4} fill="none" />
    </g>
  );
}

/** The back wall of a shop, by industry: menu boards, salon mirrors, or plain shelves of goods. */
export function ShopBack({ kit, x, y, w, h, tod, frame }: { kit: Kit; x: number; y: number; w: number; h: number; tod: Tod; frame: number }) {
  const lit = tod !== 'day';
  if (kit.downstairs === 'kitchen') {
    const bw = (w - 40) / 3;
    return (
      <g>
        {[0, 1, 2].map((k) => (
          <g key={k}>
            <rect x={x + k * (bw + 20)} y={y} width={bw} height={h * 0.42} rx={6} fill="#26292e" />
            {Array.from({ length: 6 }, (_, j) => <rect key={j} x={x + k * (bw + 20) + 18} y={y + 22 + j * (h * 0.42 - 40) / 6} width={bw * (0.45 + hash(k * 7 + j) * 0.35)} height={7} rx={3} fill="#c9ccd1" opacity={0.55} />)}
          </g>
        ))}
        <rect x={x} y={y + h * 0.72} width={w} height={12} fill="#3b4047" />
        <g transform={`translate(${x + w * 0.62} ${y + h * 0.72})`}>
          <rect x={0} y={-110} width={120} height={110} rx={8} fill="#80868e" />
          <rect x={14} y={-96} width={92} height={30} rx={4} fill="#2a2d32" />
          <rect x={40} y={-40} width={40} height={40} fill="#d9d4ca" />
          <Steam x={52} y={-44} frame={frame} n={2} h={50} />
        </g>
        {[0, 1, 2, 3].map((k) => <rect key={k} x={x + 20 + k * 52} y={y + h * 0.72 - 54} width={40} height={54} rx={4} fill={['#b9a27a', '#8b9399', '#a3876a', '#9aa0a8'][k]} />)}
      </g>
    );
  }
  if (kit.downstairs === 'salon') {
    return (
      <g>
        {[0, 1].map((k) => (
          <g key={k}>
            <rect x={x + 30 + k * (w / 2)} y={y} width={w / 2 - 80} height={h * 0.55} rx={10} fill="#b9c4cc" opacity={0.75} />
            {Array.from({ length: 5 }, (_, j) => <circle key={j} cx={x + 30 + k * (w / 2) + 14 + j * ((w / 2 - 108) / 4)} cy={y - 10} r={8} fill={lit ? '#f2dfae' : '#e4e0d6'} />)}
          </g>
        ))}
        <rect x={x} y={y + h * 0.72} width={w} height={12} fill="#3b4047" />
        {Array.from({ length: 10 }, (_, k) => <rect key={k} x={x + 20 + k * (w - 40) / 10} y={y + h * 0.72 - 40 - (k % 3) * 12} width={22} height={40 + (k % 3) * 12} rx={5} fill={spines[k % spines.length]} />)}
      </g>
    );
  }
  const rows = 4;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="#000" opacity={0.12} />
      {Array.from({ length: rows }, (_, r) => {
        const sy = y + (r + 1) * (h / rows);
        return (
          <g key={r}>
            {Array.from({ length: Math.floor(w / 46) }, (_, k) => {
              const bh = h / rows - 22 - hash(r * 31 + k) * 30;
              return <rect key={k} x={x + 8 + k * 46} y={sy - bh - 10} width={38} height={bh} rx={3} fill={spines[(r * 3 + k) % spines.length]} opacity={0.9} />;
            })}
            <rect x={x - 6} y={sy - 10} width={w + 12} height={12} fill="#3b4047" />
          </g>
        );
      })}
    </g>
  );
}

/** A big monitor on a stand, standing on y (the desk). */
export function Screen({ x, y, w, h, tod, children }: { x: number; y: number; w: number; h: number; tod: Tod; children?: React.ReactNode }) {
  return (
    <g>
      <ellipse cx={x + w / 2} cy={y - h / 2 - 40} rx={w * 0.8} ry={h * 0.8} fill="url(#screenglow)" opacity={tod === 'day' ? 0.4 : 1} />
      <rect x={x + w / 2 - 12} y={y - 44} width={24} height={40} fill="#3a3f46" />
      <rect x={x + w / 2 - 50} y={y - 8} width={100} height={8} rx={3} fill="#3a3f46" />
      <rect x={x - 10} y={y - 44 - h - 10} width={w + 20} height={h + 20} rx={8} fill="#16171a" />
      <g transform={`translate(${x} ${y - 44 - h})`}>{children}</g>
    </g>
  );
}

/** Spreadsheet rows on a screen (w × h), one row picked out in orange. */
export function Sheet({ w, h, hot }: { w: number; h: number; hot: number }) {
  const rows = Math.floor(h / 22);
  return (
    <g>
      <rect x={0} y={0} width={w} height={h} fill="#e4e8eb" />
      <rect x={0} y={0} width={w} height={20} fill="#c9ced3" />
      {Array.from({ length: rows - 1 }, (_, k) => (
        <g key={k}>
          {k === hot && <rect x={0} y={22 + k * 22} width={w} height={20} fill={C.orange} opacity={0.35} />}
          <line x1={0} y1={42 + k * 22} x2={w} y2={42 + k * 22} stroke="#b9bfc5" strokeWidth={1.5} />
        </g>
      ))}
      {[0.3, 0.55, 0.78].map((f) => <line key={f} x1={w * f} y1={0} x2={w * f} y2={h} stroke="#b9bfc5" strokeWidth={1.5} />)}
      {Array.from({ length: rows - 1 }, (_, k) => <rect key={k} x={8} y={28 + k * 22} width={w * 0.18 * (0.6 + hash(k) * 0.4)} height={7} rx={2} fill="#5a6068" />)}
    </g>
  );
}

/** A plant in a pot standing on y. */
export function Plant({ x, y, s = 1, pal }: { x: number; y: number; s?: number; pal: Pal }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {[-40, -15, 10, 35].map((a, k) => <ellipse key={k} cx={Math.sin((a * Math.PI) / 180) * 50} cy={-90 - Math.cos((a * Math.PI) / 180) * 40} rx={22} ry={56} transform={`rotate(${a} ${Math.sin((a * Math.PI) / 180) * 50} ${-90 - Math.cos((a * Math.PI) / 180) * 40})`} fill={pal.tree[k % 3]} />)}
      <path d="M -40 -60 L 40 -60 L 30 0 L -30 0 Z" fill="#6b5a48" />
    </g>
  );
}

/** An envelope (w × h) turned by `rot`. */
export function Envelope({ x, y, w = 120, h = 70, rot = 0, tod, mark }: { x: number; y: number; w?: number; h?: number; rot?: number; tod: Tod; mark?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={tod === 'day' ? '#d9cfba' : '#a9a08e'} stroke="#a3987f" strokeWidth={1.5} />
      <path d={`M ${-w / 2} ${-h / 2} L 0 ${h * 0.12} L ${w / 2} ${-h / 2}`} stroke="#a3987f" strokeWidth={2} fill="none" />
      {mark && <rect x={-w / 2} y={h / 2 - 12} width={w} height={12} fill={C.orange} />}
      <rect x={w / 2 - 26} y={-h / 2 + 8} width={16} height={18} fill="#8b9399" />
    </g>
  );
}

// ------------------------------------------------------------------ the sets

/** The owner alone in the office after close: desk lamp on, stacks of paper, the street dark outside. */
function OfficeLate({ frame, pal, tod, kit, hour, fx }: SetProps) {
  const F = 1340, s = 4, top = F - 40 * s;
  const lit = tod !== 'day';
  const write = Math.sin(frame / 2.6) * 6;
  const scroll = (frame * 0.7) % 22;
  return (
    <g>
      <Room pal={pal} floor={F} floorFill={wood(tod)} />
      <rect x={-300} y={-400} width={1680} height={700} fill="#000" opacity={0.14} />
      <rect x={-300} y={292} width={1680} height={10} fill="#000" opacity={0.2} />
      <StreetWindow x={40} y={420} w={420} h={380} pal={pal} frame={frame} tod={tod} van={{ brand: kit.brand, kind: wkind(kit) }} />
      <Clock x={640} y={520} r={46} hour={hour ?? 21.7} frame={frame} />
      {/* Shelves of binders and a filing cabinet. */}
      {[740, 930].map((y, r) => (
        <g key={y}>
          <rect x={800} y={y} width={440} height={14} fill="#3b4047" />
          <Binders x={812} y={y} n={11} h={130} seed={r * 5} />
        </g>
      ))}
      <rect x={1030} y={1010} width={200} height={F - 1010} fill="#4d535b" />
      {[0, 1, 2].map((k) => <rect key={k} x={1050} y={1030 + k * 100} width={160} height={84} fill="#575d65" stroke="#3f444b" strokeWidth={3} />)}
      {/* A colleague's desk in the dark behind, with a coat on the chair. */}
      <rect x={-300} y={1150} width={300} height={14} fill="#454a52" />
      <rect x={-200} y={1000} width={130} height={90} rx={6} fill="#26292e" />
      <rect x={-148} y={1090} width={20} height={60} fill="#26292e" />
      <rect x={-40} y={1164} width={10} height={F - 1164} fill="#3a3f46" />
      {/* The desk. */}
      <rect x={380} y={top} width={560} height={18} fill="#5a6068" />
      <rect x={400} y={top + 18} width={12} height={F - top - 18} fill="#454a52" />
      <rect x={780} y={top + 18} width={150} height={F - top - 18} fill="#4d535b" />
      {[0, 1].map((k) => <rect key={k} x={796} y={top + 36 + k * 64} width={118} height={52} fill="none" stroke="#3a3f46" strokeWidth={3} />)}
      <Screen x={500} y={top} w={220} h={140} tod={tod}>
        <g>
          <rect x={0} y={0} width={220} height={140} fill="#cfd6dc" />
          {Array.from({ length: 8 }, (_, k) => <rect key={k} x={14} y={10 + k * 22 - scroll} width={90 + hash(k + Math.floor(frame / 15.4)) * 100} height={8} rx={3} fill="#7d8790" opacity={k * 22 - scroll < 0 ? 0 : 1} />)}
        </g>
      </Screen>
      <Stack x={520} y={top} w={90} n={5} seed={3} tod={tod} />
      <Stack x={740} y={top} w={88} n={22} seed={11} tod={tod} lean={0.6} />
      <Stack x={846} y={top} w={80} n={12} seed={17} tod={tod} lean={-0.4} />
      {[0, 1, 2].map((k) => <rect key={k} x={744 + k * 4} y={top - 160 - k * 9} width={60} height={9} fill="#b9a27a" />)}
      {/* Desk lamp throwing a warm pool on the papers. */}
      {lit && <Glow x={600} y={top - 20} rx={360} ry={180} o={1} />}
      <ellipse cx={920} cy={top - 4} rx={40} ry={8} fill="#26292e" />
      <path d={`M 920 ${top - 6} L 890 ${top - 190} L 760 ${top - 240}`} stroke="#26292e" strokeWidth={10} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M 700 ${top - 236} L 790 ${top - 270} L 800 ${top - 210} Z`} fill="#3a3f46" />
      <ellipse cx={752} cy={top - 222} rx={46} ry={8} transform={`rotate(-20 752 ${top - 222})`} fill={lit ? '#fff0c4' : '#8d9297'} />
      {lit && <path d={`M 712 ${top - 226} L 796 ${top - 212} L 760 ${top} L 520 ${top} Z`} fill="url(#cone)" />}
      {/* Coffee gone cold, a phone face down. */}
      <rect x={444} y={top - 50} width={36} height={50} rx={5} fill="#d9d4ca" />
      <Steam x={452} y={top - 56} frame={frame} n={1} h={40} />
      <DeskPhone x={630} y={top - 12} frame={frame} ring={fx === 'ring'} scale={0.5} angle={-90} />
      <rect x={400} y={top - 4} width={80} height={4} fill={paperC(tod)} />
      {/* The owner, still at it. */}
      <Guy x={300} y={F} s={s} pose="sit" chair tone="#6f757e" arms={[{ a1: 70, a2: 100 + write, hold: <rect x={-1} y={-1} width={10} height={2} fill="#2a2d32" /> }]} />
      {/* Floor: a bin of crumpled paper, boxes of files. */}
      <path d="M 120 1380 L 200 1380 L 192 1480 L 128 1480 Z" fill="#3a3f46" />
      {[0, 1, 2].map((k) => <circle key={k} cx={138 + k * 22} cy={1372 - (k % 2) * 10} r={14} fill={paperC(tod)} />)}
      {[0, 1].map((k) => <circle key={k} cx={240 + k * 40} cy={1470 - k * 6} r={13} fill={paperC(tod)} />)}
      {[0, 1, 2].map((k) => (
        <g key={k}>
          <rect x={880 + (k === 2 ? 50 : k * 120)} y={k === 2 ? 1380 : 1470} width={116} height={86} fill="#a3876a" stroke="#7a6550" strokeWidth={3} />
          <rect x={920 + (k === 2 ? 50 : k * 120)} y={(k === 2 ? 1380 : 1470) + 30} width={36} height={14} rx={4} fill="#7a6550" />
        </g>
      ))}
      <rect x={-300} y={1560} width={1680} height={120} fill="#000" opacity={0.12} />
      {/* Foreground: the edge of another desk, close to the camera. */}
      <rect x={-300} y={1760} width={1680} height={24} fill="#4a4f57" />
      <rect x={-300} y={1784} width={1680} height={600} fill="#33373d" />
      <Stack x={60} y={1760} w={200} n={6} seed={29} tod={tod} th={10} />
      <rect x={640} y={1720} width={300} height={40} rx={6} fill="#26292e" />
      <Dark id="of-late-dark" cx={640} cy={1100} r={980} o={tod === 'night' ? 0.62 : tod === 'dusk' ? 0.4 : 0} />
    </g>
  );
}

/** A desk buried in paper: overflowing trays, envelopes, sticky notes, a sheet sliding off the top. */
function PaperPile({ frame, pal, tod, kit, fx }: SetProps) {
  const D = 1260;
  const paper = paperC(tod);
  const p = (frame % 120) / 120;
  const fall = Math.min(1, p / 0.7);
  const sheetX = 450 + fall * 260 + Math.sin(fall * 9) * 40;
  const sheetY = 930 + fall * fall * 860;
  const flutter = (k: number) => Math.sin(frame / 4 + k) * 4;
  const scratch = Math.sin(frame / 5) * 12;
  return (
    <g>
      <Room pal={pal} floor={1720} floorFill={wood(tod)} />
      <rect x={-300} y={-400} width={1680} height={680} fill="#000" opacity={0.12} />
      <StreetWindow x={760} y={360} w={360} h={330} pal={pal} frame={frame} tod={tod} van={{ brand: kit.brand, kind: wkind(kit) }} />
      {/* Corkboard full of notes and a shelf of binders. */}
      <rect x={300} y={400} width={380} height={300} fill="#8b7b5e" stroke="#5b4e3e" strokeWidth={10} />
      {Array.from({ length: 14 }, (_, k) => <rect key={k} x={318 + (k % 5) * 70 + hash(k) * 10} y={418 + Math.floor(k / 5) * 92 + hash(k + 4) * 12} width={56} height={56} fill={k % 3 ? sticky[k % 4] : paper} transform={`rotate(${(hash(k + 9) - 0.5) * 16} ${346 + (k % 5) * 70} ${446 + Math.floor(k / 5) * 92})`} />)}
      <rect x={-300} y={780} width={560} height={14} fill="#3b4047" />
      <Binders x={-280} y={780} n={14} h={130} seed={2} />
      {/* The person half hidden behind the piles. */}
      <Guy x={600} y={D + 120} s={4.4} pose="sit" tone="#6f757e" arms={[{ a1: 150, a2: 200 + scratch }]} />
      {/* Monitor drowning in sticky notes. */}
      <Screen x={690} y={D} w={300} h={190} tod={tod}><Sheet w={300} h={190} hot={-1} /></Screen>
      {[[690, 1010, 8], [720, 1010, -6], [940, 1012, 5], [975, 1060, -8], [672, 1080, 4], [990, 1120, 9], [700, 1140, -4]].map(([x, y, r], k) => (
        <rect key={k} x={x - 26} y={y - 26} width={52} height={52} fill={sticky[k % 4]} transform={`rotate(${r + (k === 3 ? flutter(k) : 0)} ${x} ${y})`} />
      ))}
      {/* The desk, across the whole frame. */}
      <rect x={-300} y={D} width={1680} height={22} fill="#5a6068" />
      <rect x={-300} y={D + 22} width={1680} height={1720 - D - 22} fill="#4d535b" />
      {[0, 1].map((k) => (
        <g key={k}>
          <rect x={-200 + k * 900} y={D + 60} width={420} height={150} fill="none" stroke="#3a3f46" strokeWidth={4} />
          <rect x={-40 + k * 900} y={D + 128} width={100} height={12} rx={5} fill="#3a3f46" />
          <rect x={-200 + k * 900} y={D + 250} width={420} height={150} fill="none" stroke="#3a3f46" strokeWidth={4} />
          <rect x={-40 + k * 900} y={D + 318} width={100} height={12} rx={5} fill="#3a3f46" />
        </g>
      ))}
      {/* A drawer that will not shut for paper. */}
      <rect x={700} y={D + 50} width={440} height={36} fill="#575d65" />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={720 + k * 90} y={D + 34 - (k % 2) * 8} width={80} height={20} fill={paper} transform={`rotate(${(k - 1.5) * 6} ${760 + k * 90} ${D + 44})`} />)}
      {/* In-trays stacked three high, overflowing. */}
      {[0, 1, 2].map((k) => (
        <g key={k}>
          <Stack x={40} y={D - k * 80 - 8} w={230} n={8} seed={k * 13} tod={tod} th={6} />
          {[0, 1, 2].map((j) => <rect key={j} x={30 + j * 40} y={D - k * 80 - 74 - j * 6} width={170} height={8} fill={paper} stroke="#a9a397" transform={`rotate(${-12 + j * 9 + (k === 2 && j === 1 ? flutter(j) : 0)} ${110 + j * 40} ${D - k * 80 - 70})`} />)}
          <path d={`M 20 ${D - k * 80} L 280 ${D - k * 80} L 280 ${D - k * 80 - 56} L 268 ${D - k * 80 - 56} L 268 ${D - k * 80 - 12} L 32 ${D - k * 80 - 12} L 32 ${D - k * 80 - 56} L 20 ${D - k * 80 - 56} Z`} fill="#3a3f46" />
          {k < 2 && [40, 250].map((x) => <rect key={x} x={x} y={D - (k + 1) * 80} width={10} height={80} fill="#3a3f46" />)}
        </g>
      ))}
      {/* Tall leaning stacks either side of the person. */}
      <Stack x={330} y={D} w={130} n={44} seed={41} tod={tod} lean={0.35} />
      <Stack x={490} y={D} w={170} n={9} seed={57} tod={tod} />
      {[0, 1, 2].map((k) => <rect key={k} x={350 + k * 30} y={D - 140 - k * 80} width={30} height={30} fill={sticky[k]} transform={`rotate(${k * 7 - 6} ${365 + k * 30} ${D - 125 - k * 80})`} />)}
      {/* A heap of envelopes; the overdue one on top. */}
      {Array.from({ length: 11 }, (_, k) => <Envelope key={k} x={720 + (k % 4) * 70 + hash(k) * 20} y={D - 40 - Math.floor(k / 4) * 34 - hash(k + 3) * 10} rot={(hash(k + 21) - 0.5) * 30} tod={tod} />)}
      <Envelope x={800} y={D - 150} rot={-8} tod={tod} mark />
      {fx === 'mail' && <Alert x={800} y={D - 150} r={120} frame={frame} />}
      {/* Mug and a desk fan stirring the notes. */}
      <rect x={1010} y={D - 64} width={50} height={64} rx={6} fill="#d9d4ca" />
      <Steam x={1022} y={D - 70} frame={frame} n={2} h={50} />
      <g transform={`translate(1180 ${D})`}>
        <rect x={-8} y={-110} width={16} height={110} fill="#3a3f46" />
        <ellipse cx={0} cy={-4} rx={50} ry={8} fill="#3a3f46" />
        <circle cx={0} cy={-150} r={62} fill="none" stroke="#3a3f46" strokeWidth={5} />
        {[0, 1, 2].map((k) => <ellipse key={k} cx={0} cy={-150} rx={56 * Math.abs(Math.cos(frame / 1.3 + k * 2.1))} ry={14} transform={`rotate(${90 + k * 60} 0 -150)`} fill="#8a9097" opacity={0.6} />)}
        <circle cx={0} cy={-150} r={10} fill="#26292e" />
      </g>
      <DeskPhone x={560} y={D - 14} frame={frame} ring={fx === 'ring'} scale={0.6} angle={-90} />
      {/* The sheet sliding off the top of the pile. */}
      <rect x={sheetX - 60} y={sheetY - 6} width={120} height={10} fill={paper} stroke="#a9a397" transform={`rotate(${fall * 340} ${sheetX} ${sheetY})`} opacity={p < 0.92 ? 1 : 0} />
      {/* Floor: paper everywhere, a bin, a box of files. */}
      {Array.from({ length: 9 }, (_, k) => <rect key={k} x={-200 + k * 170 + hash(k) * 60} y={1800 + hash(k + 2) * 260} width={130} height={86} fill={paper} transform={`rotate(${(hash(k + 5) - 0.5) * 50} ${-140 + k * 170} ${1840 + hash(k + 2) * 260})`} />)}
      <path d="M 40 1790 L 200 1790 L 186 1990 L 54 1990 Z" fill="#3a3f46" />
      {[0, 1, 2].map((k) => <circle key={k} cx={70 + k * 50} cy={1780 - (k % 2) * 18} r={28} fill={paper} />)}
      <rect x={760} y={1830} width={300} height={200} fill="#a3876a" stroke="#7a6550" strokeWidth={4} />
      <Stack x={770} y={1834} w={270} n={6} seed={77} tod={tod} th={9} />
      {tod !== 'day' && <Glow x={540} y={1100} rx={600} ry={400} o={0.6} />}
    </g>
  );
}

/** An empty shop at night: the lights off, the phone on the counter ringing with nobody there. */
function PhoneEmptyShop({ frame, pal, tod, kit }: SetProps) {
  const F = 1360, top = 1180;
  const cone = tod !== 'day';
  return (
    <g>
      <Room pal={pal} floor={F} floorFill={tod === 'day' ? '#55595f' : '#26292d'} />
      {Array.from({ length: 22 }, (_, k) => <line key={k} x1={-300 + k * 80} y1={F} x2={-300 + k * 80 - 200} y2={2320} stroke="#000" strokeWidth={3} opacity={0.12} />)}
      {[1480, 1640, 1840, 2080].map((y) => <line key={y} x1={-300} y1={y} x2={1380} y2={y} stroke="#000" strokeWidth={3} opacity={0.12} />)}
      <rect x={-300} y={-400} width={1680} height={760} fill="#000" opacity={0.12} />
      {/* The glass door onto the street, CLOSED sign hanging. */}
      <StreetWindow x={-200} y={520} w={420} h={F - 540} pal={pal} frame={frame} tod={tod} van={{ kind: 'car', tint: '#6d7f8f' }} />
      <g transform={`rotate(${Math.sin(frame / 40) * 1.5} 10 760)`}>
        <path d="M -40 800 L 10 760 L 60 800" stroke="#2a2d32" strokeWidth={3} fill="none" />
        <rect x={-70} y={800} width={160} height={56} rx={6} fill="#d9d4ca" />
        <text x={10} y={838} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={28} letterSpacing={2} fill="#3a3f46">CLOSED</text>
      </g>
      {/* Street light falling across the floor. */}
      {cone && <path d={`M -200 ${F} L 220 ${F} L 520 2320 L -300 2320 Z`} fill="url(#cone)" />}
      {/* The back wall: the sign and the shelves. */}
      <Sign x={360} y={400} w={660} h={90} text={kit.brand} fill={pal.trim} color={pal.sign} />
      <ShopBack kit={kit} x={380} y={560} w={620} h={540} tod={tod} frame={frame} />
      <rect x={1060} y={760} width={200} height={F - 760} fill="#3a3f46" />
      <rect x={1076} y={780} width={168} height={F - 800} fill={tod === 'day' ? '#7d8d99' : '#2c3a44'} />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={1076} y={880 + k * 120} width={168} height={6} fill="#3a3f46" />)}
      {tod !== 'day' && <Glow x={1160} y={1000} rx={140} ry={260} o={0.25} />}
      {/* The counter. */}
      <rect x={140} y={top} width={940} height={22} fill="#5f656d" />
      <rect x={160} y={top + 22} width={900} height={1560 - top - 22} fill="#4d535b" />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={180 + k * 222} y={top + 50} width={200} height={300} fill="none" stroke="#3f444b" strokeWidth={4} />)}
      {/* On the counter: till, card reader, pens, the ringing phone. */}
      <rect x={780} y={top - 70} width={180} height={70} rx={6} fill="#2f3338" />
      <path d={`M 800 ${top - 70} L 820 ${top - 170} L 940 ${top - 170} L 930 ${top - 70} Z`} fill="#26292e" />
      <rect x={830} y={top - 160} width={96} height={70} fill="#1d2025" />
      <rect x={680} y={top - 60} width={50} height={60} rx={6} fill="#2a2d32" />
      <rect x={600} y={top - 50} width={40} height={50} rx={4} fill="#5a6068" />
      {[0, 1, 2].map((k) => <rect key={k} x={606 + k * 10} y={top - 80 + k * 6} width={5} height={36} fill={['#3a3f46', '#5b6c7a', '#7d6a55'][k]} />)}
      <Alert x={400} y={top - 60} r={260} frame={frame} />
      <Landline x={320} y={top} frame={frame} ring s={1.1} />
      {/* Foreground: a basket display and a doormat. */}
      <rect x={-260} y={1980} width={500} height={30} rx={8} fill="#3a3530" />
      <g transform="translate(760 1760)">
        <rect x={0} y={0} width={420} height={20} fill="#3b4047" />
        <rect x={20} y={20} width={14} height={600} fill="#3b4047" />
        <rect x={386} y={20} width={14} height={600} fill="#3b4047" />
        {Array.from({ length: 6 }, (_, k) => <rect key={k} x={20 + k * 66} y={-80 - (k % 2) * 20} width={56} height={80 + (k % 2) * 20} rx={4} fill={spines[k]} />)}
      </g>
      <Dark id="of-empty-dark" cx={400} cy={1120} r={1000} o={tod === 'night' ? 0.6 : tod === 'dusk' ? 0.4 : 0} />
    </g>
  );
}

/** A busy front counter: a line of customers, one staff member stuck on the phone. */
function ShopCounterQueue({ frame, t, pal, tod, kit, fx }: SetProps) {
  const F = 1500, s = 4.2;
  const top = F - 50 * s;
  const walkIn = Math.min(1, t / 110);
  const wx = -300 + walkIn * 360;
  const line = [
    { x: 540, tone: '#7a8089', bag: true },
    { x: 420, tone: '#8a9099', phone: true },
    { x: 300, tone: '#6f757e', watch: true },
    { x: 180, tone: '#8e949c' },
  ];
  return (
    <g>
      <Room pal={pal} floor={1360} floorFill={tod === 'day' ? '#5a5e63' : '#2c2f33'} />
      <rect x={-300} y={-400} width={1680} height={720} fill="#000" opacity={0.14} />
      {[200, 600, 1000].map((x, k) => (
        <g key={x} transform={`rotate(${Math.sin(frame / 50 + k) * 1.2} ${x} 320)`}>
          <rect x={x - 2} y={320} width={4} height={120} fill="#2a2d32" />
          <path d={`M ${x - 40} 470 L ${x - 20} 440 L ${x + 20} 440 L ${x + 40} 470 Z`} fill="#2a2d32" />
          <Glow x={x} y={500} rx={160} ry={90} o={tod === 'day' ? 0.4 : 0.9} />
        </g>
      ))}
      {/* Door onto the street at the back left. */}
      <StreetWindow x={-260} y={660} w={340} h={700} pal={pal} frame={frame} tod={tod} van={{ brand: kit.brand, kind: wkind(kit) }} />
      {/* Behind the counter: the sign and the shelves or menu. */}
      <Sign x={560} y={540} w={500} h={96} text={kit.brand} fill={pal.trim} color={pal.sign} />
      <ShopBack kit={kit} x={600} y={690} w={560} h={540} tod={tod} frame={frame} />
      {/* The staff member, phone at the ear, the other line blinking. */}
      <Guy x={900} y={F - 30} s={s} face={-1} tone="#6f757e" apron arms={[{ a1: 160, a2: 200, l2: 12, hold: <rect x={-3} y={-5} width={5} height={13} rx={2} fill="#1c1e22" /> }, { a1: 40 + Math.sin(frame / 12) * 18, a2: 90 + Math.sin(frame / 12) * 30 }]} />
      {/* The counter. */}
      <rect x={600} y={top} width={780} height={22} fill="#5f656d" />
      <rect x={620} y={top + 22} width={760} height={F + 30 - top - 22} fill="#4d535b" />
      {[0, 1, 2].map((k) => <rect key={k} x={640 + k * 240} y={top + 40} width={220} height={140} fill="none" stroke="#3f444b" strokeWidth={4} />)}
      <Landline x={680} y={top} frame={frame} ring={fx === 'ring'} hold s={0.9} />
      <rect x={1040} y={top - 60} width={140} height={60} rx={6} fill="#2f3338" />
      <path d={`M 1050 ${top - 60} L 1066 ${top - 140} L 1170 ${top - 140} L 1162 ${top - 60} Z`} fill="#26292e" />
      <rect x={1078} y={top - 132} width={80} height={58} fill={tod === 'day' ? '#7d8d99' : '#4c6a86'} />
      {/* The line. */}
      {line.map((c, k) => {
        const sway = Math.sin(frame / (26 + k * 5) + k) * 4;
        const look = Math.floor((frame + k * 37) / 90) % 3 === 2 ? -1 : 1;
        const watchArm: ArmDef[] = c.watch ? [{ a1: 50, a2: 140 + Math.sin(frame / 8) * 6 }] : [];
        const bagArm: ArmDef[] = c.bag ? [{ a1: 6, a2: 0, hold: <rect x={-8} y={0} width={16} height={18} rx={2} fill="#a3876a" /> }] : [];
        return <Guy key={k} x={c.x + sway} y={F} s={s * (0.96 + hash(k) * 0.08)} face={look as 1 | -1} tone={c.tone} phone={c.phone} arms={[...watchArm, ...bagArm]} />;
      })}
      <Guy x={wx} y={F} s={s} face={1} pose={walkIn < 1 ? 'walk' : 'stand'} phase={frame / 4} tone="#7d838c" />
      {/* Queue posts and belt in front of the line. */}
      {[40, 310, 580].map((x) => (
        <g key={x}>
          <rect x={x - 7} y={F - 40} width={14} height={170} fill="#3a3f46" />
          <ellipse cx={x} cy={F + 130} rx={34} ry={9} fill="#3a3f46" />
        </g>
      ))}
      <path d={`M 40 ${F - 30} Q 175 ${F + 4} 310 ${F - 30} Q 445 ${F + 4} 580 ${F - 30}`} stroke="#5b6c7a" strokeWidth={12} fill="none" />
      {/* Foreground: a display table edge and a basket. */}
      <rect x={-300} y={1800} width={1680} height={600} fill="#000" opacity={0.15} />
      <rect x={-300} y={1860} width={700} height={22} fill="#4a4f57" />
      <rect x={-300} y={1882} width={700} height={500} fill="#33373d" />
      {Array.from({ length: 5 }, (_, k) => <rect key={k} x={-260 + k * 120} y={1790 - (k % 2) * 16} width={96} height={70 + (k % 2) * 16} rx={4} fill={spines[k + 1]} />)}
      <path d="M 820 1900 L 1060 1900 L 1030 2080 L 850 2080 Z" fill="#5b4e3e" />
      {Array.from({ length: 4 }, (_, k) => <line key={k} x1={830 + k * 2} y1={1940 + k * 40} x2={1050 - k * 6} y2={1940 + k * 40} stroke="#3a3128" strokeWidth={4} />)}
    </g>
  );
}

/** The business's storefront from across the street: open by day with someone walking in, or closed at night. */
function Storefront({ frame, pal, tod, kit, open }: SetProps & { open: boolean }) {
  const G = 1380;
  const lit = tod !== 'day';
  const inside = open ? (lit ? '#6b6253' : '#6a6f75') : (lit ? '#16181b' : '#4a4f56');
  // Someone walks along the pavement and in through the door, on a loop.
  const p = frame % 210;
  const walkX = p < 130 ? 1200 - p * 3.2 : 784;
  const inP = Math.max(0, Math.min(1, (p - 130) / 30));
  const doorOpen = open && p > 118 && p < 178 ? Math.min(1, (p - 118) / 10, (178 - p) / 10) : 0;
  const passer = wrap(frame * 2.4, -400, 1500);
  const car = wrap(frame * 9 + 300, -900, 2400);
  const peer = Math.sin(frame / 28) * 8;
  const nameSize = fit(kit.brand, 860, 56);
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={700} />
      <Clouds pal={pal} frame={frame} y={60} />
      {/* Neighbours either side. */}
      <rect x={-300} y={200} width={360} height={G - 200} fill={pal.wall[0]} />
      {[0, 1, 2].map((r) => [0, 1].map((c) => <Win key={`${r}${c}`} x={-250 + c * 150} y={260 + r * 260} w={100} h={150} lit={hash(r * 3 + c) < pal.lit} pal={pal} />))}
      <rect x={-260} y={1060} width={240} height={G - 1060} fill={pal.glass} />
      <rect x={1040} y={340} width={340} height={G - 340} fill={pal.wall[3]} />
      {Array.from({ length: 26 }, (_, k) => <line key={k} x1={1040} y1={380 + k * 40} x2={1380} y2={380 + k * 40} stroke="#000" strokeWidth={2} opacity={0.08} />)}
      {[0, 1].map((r) => <Win key={r} x={1100} y={420 + r * 300} w={130} h={180} lit={hash(r + 41) < pal.lit} pal={pal} />)}
      <rect x={1090} y={1110} width={140} height={G - 1110} fill="#30343a" />
      {/* The building: upstairs windows, sign band, awning. */}
      <rect x={40} y={300} width={1000} height={G - 300} fill={pal.wall[1]} />
      <rect x={24} y={280} width={1032} height={30} fill={pal.roof} />
      {[0, 1, 2].map((k) => <Win key={k} x={110 + k * 320} y={380} w={220} h={230} lit={lit && hash(k + 7) < 0.6} pal={pal} />)}
      <rect x={60} y={680} width={960} height={110} rx={6} fill={pal.trim} />
      {lit && open && <Glow x={540} y={735} rx={520} ry={90} o={0.6} />}
      <text x={540} y={735 + nameSize * 0.36} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={nameSize} letterSpacing={3} fill={lit && open ? '#f2e3bf' : pal.sign}>{kit.brand}</text>
      <path d={`M 60 810 L 1020 810 L 1040 890 L 40 890 Z`} fill={tod === 'day' ? '#7d858d' : '#3a3f46'} />
      {Array.from({ length: 12 }, (_, k) => <path key={k} d={`M ${60 + k * 80} 810 L ${100 + k * 80} 810 L ${103 + k * 83.3} 890 L ${40 + k * 83.3 + 20} 890 Z`} fill="#000" opacity={k % 2 ? 0.12 : 0} />)}
      {Array.from({ length: 12 }, (_, k) => <path key={k} d={`M ${40 + k * 83.3} 890 q 41.6 34 83.3 0 z`} fill={tod === 'day' ? '#7d858d' : '#3a3f46'} />)}
      {/* The shop window, with the inside showing. */}
      <rect x={90} y={930} width={560} height={400} fill={inside} />
      <g opacity={open || !lit ? 1 : 0.35}>
        <ShopBack kit={kit} x={120} y={970} w={500} h={260} tod={tod} frame={frame} />
        <rect x={360} y={1220} width={290} height={110} fill="#4d535b" />
        {open && <Guy x={480} y={1300} s={2.2} tone="#6f757e" apron={kit.downstairs !== 'front_desk'} arms={[{ a1: 60 + Math.sin(frame / 14) * 10, a2: 90 }]} />}
        {open && <rect x={360} y={1214} width={290} height={10} fill="#5f656d" />}
      </g>
      {lit && open && <Glow x={370} y={1130} rx={340} ry={220} o={1} />}
      {lit && !open && <Glow x={300} y={1040} rx={70} ry={40} o={0.5} />}
      <path d="M 120 1330 L 300 930 L 360 930 L 180 1330 Z" fill="#fff" opacity={0.07} />
      <path d="M 420 1330 L 600 930 L 630 930 L 450 1330 Z" fill="#fff" opacity={0.05} />
      <rect x={80} y={920} width={580} height={420} fill="none" stroke="#2f3338" strokeWidth={20} />
      <rect x={70} y={1330} width={600} height={50} fill={pal.wall[2]} />
      {/* The door. */}
      <rect x={680} y={920} width={220} height={G - 920} fill="#2f3338" />
      <rect x={700} y={940} width={180} height={G - 950} fill={inside} />
      {open && lit && <Glow x={790} y={1150} rx={160} ry={220} o={0.8} />}
      <g transform={`translate(${700 + doorOpen * 150} 0) scale(${1 - doorOpen * 0.8} 1)`}>
        <rect x={0} y={940} width={180} height={G - 950} fill={pal.glass} opacity={0.55} />
        <path d="M 20 1360 L 120 950 L 150 950 L 50 1360 Z" fill="#fff" opacity={0.06} />
        <rect x={0} y={940} width={180} height={G - 950} fill="none" stroke="#2f3338" strokeWidth={14} />
        <rect x={150} y={1130} width={10} height={60} rx={4} fill="#9aa0a8" />
      </g>
      <rect x={720} y={896} width={140} height={20} fill="#2f3338" />
      <text x={790} y={912} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={17} fill="#c9ccd1">12</text>
      {/* OPEN / CLOSED sign in the door. */}
      <g opacity={doorOpen > 0.5 ? 0 : 1} transform={`rotate(${Math.sin(frame / 30) * 1.2} 790 980)`}>
        <path d="M 750 1010 L 790 980 L 830 1010" stroke="#2a2d32" strokeWidth={3} fill="none" />
        {open && lit && <Glow x={790} y={1040} rx={120} ry={60} o={1} />}
        <rect x={720} y={1010} width={140} height={60} rx={10} fill={open ? '#26292e' : '#dcd7cc'} stroke={C.orange} strokeWidth={5} />
        <text x={790} y={1051} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={open ? 32 : 27} letterSpacing={2} fill={C.orange}>{open ? 'OPEN' : 'CLOSED'}</text>
      </g>
      {/* Right of the door: a planter, and the A-frame board when open. */}
      <rect x={920} y={1290} width={100} height={90} fill="#5b4e3e" />
      {[0, 1, 2].map((k) => <circle key={k} cx={940 + k * 30} cy={1270 - (k % 2) * 20} r={34} fill={pal.tree[k]} />)}
      {/* Pavement, kerb, road, near pavement. */}
      <rect x={-300} y={G} width={1680} height={170} fill={pal.pave} />
      {Array.from({ length: 12 }, (_, k) => <line key={k} x1={-300 + k * 160} y1={G} x2={-330 + k * 160} y2={G + 170} stroke="#000" strokeWidth={3} opacity={0.12} />)}
      <rect x={-300} y={G + 170} width={1680} height={24} fill={pal.kerb} />
      <rect x={-300} y={G + 194} width={1680} height={300} fill={pal.road} />
      {Array.from({ length: 9 }, (_, k) => <rect key={k} x={-260 + k * 200} y={G + 360} width={110} height={10} fill={pal.dash} opacity={0.6} />)}
      {/* A street lamp at the corner. */}
      {lit && <path d={`M -10 ${G - 600} L -180 ${G + 170} L 260 ${G + 170} Z`} fill="url(#cone)" />}
      <rect x={-34} y={G - 640} width={12} height={640 + 170} fill="#24272c" />
      <rect x={-30} y={G - 640} width={60} height={8} fill="#24272c" />
      <rect x={14} y={G - 636} width={36} height={12} rx={4} fill={lit ? '#fff0c4' : '#8d9297'} />
      {/* The business's own vehicle at the kerb. */}
      <g transform={`translate(-330 ${G + 300}) scale(2.4)`}><Vehicle kind={vkind(kit)} x={0} y={0} dir={1} frame={0} tint="#d9dcdf" brand={kit.brand} lights={false} /></g>
      {/* People on the pavement. */}
      {open ? (
        <g opacity={1 - inP} transform={`translate(${walkX} ${G + 60 - inP * 40}) scale(${1 - inP * 0.25})`}>
          <Guy x={0} y={0} s={3.2} face={-1} pose={p < 130 ? 'walk' : 'stand'} phase={frame / 4} tone="#7a8089" arms={[{ a1: 8, a2: 0, hold: <rect x={-9} y={0} width={18} height={20} rx={3} fill="#a3876a" /> }]} />
        </g>
      ) : (
        <Guy x={360 + peer} y={G + 50} s={3.3} tone="#7a8089" arms={[{ a1: 150, a2: 190, l1: 13 }, { a1: -150, a2: -190, l1: 13 }]} />
      )}
      <Guy x={passer} y={G + 130} s={3.4} pose="walk" phase={frame / 4} tone={open ? '#8a9099' : '#5f656d'} phone={!open} />
      {/* Traffic on the near lane. */}
      <g transform={`translate(${car} ${G + 470}) scale(2.6)`}><Vehicle kind="car" x={0} y={0} dir={1} frame={frame} tint="#7a8796" lights={lit} /></g>
      {/* Near pavement: bike rack and a bin. */}
      <rect x={-300} y={G + 494} width={1680} height={600} fill={pal.pave} />
      <rect x={-300} y={G + 494} width={1680} height={20} fill={pal.kerb} />
      {[0, 1, 2].map((k) => <path key={k} d={`M ${560 + k * 90} ${G + 760} L ${560 + k * 90} ${G + 640} Q ${600 + k * 90} ${G + 590} ${640 + k * 90} ${G + 640} L ${640 + k * 90} ${G + 760}`} stroke="#3a3f46" strokeWidth={12} fill="none" />)}
      <rect x={120} y={G + 600} width={130} height={170} rx={10} fill="#3a3f46" />
      <rect x={110} y={G + 590} width={150} height={20} rx={6} fill="#2a2d32" />
    </g>
  );
}

/** A wall calendar crowded with scribbles and sticky notes, someone pinning one more up. */
function CalendarWall({ frame, t, pal, tod, kit, fx }: SetProps) {
  const F = 1470, s = 5.4;
  const paper = paperC(tod);
  const CX = 130, CY = 560, cw = 104, ch = 124;
  const cyc = Math.floor(t / 120), p = (t % 120) / 120;
  const angles = [150, 162, 140, 170];
  const reach = p < 0.3 ? p / 0.3 : p < 0.55 ? 1 : Math.max(0, 1 - (p - 0.55) / 0.3);
  const ang = 20 + reach * (angles[cyc % 4] - 20);
  const r = Math.PI / 180;
  const shoulder = { x: 940 - 3 * s, y: F - 50 * s };
  const at = (a: number) => ({ x: shoulder.x - Math.sin(a * r) * 33 * s, y: shoulder.y + Math.cos(a * r) * 33 * s });
  const pinned = Array.from({ length: Math.min(4, cyc + (p >= 0.3 ? 1 : 0)) }, (_, k) => ({ ...at(angles[k % 4]), k }));
  return (
    <g>
      <Room pal={pal} floor={F - 120} floorFill={wood(tod)} />
      <rect x={-300} y={-400} width={1680} height={760} fill="#000" opacity={0.12} />
      <StreetWindow x={-280} y={480} w={330} h={420} pal={pal} frame={frame} tod={tod} van={{ brand: kit.brand, kind: wkind(kit) }} />
      <Clock x={1000} y={480} r={50} frame={frame} />
      {/* The calendar. */}
      <rect x={CX - 20} y={CY - 110} width={cw * 7 + 40} height={ch * 5 + 130} fill={paper} />
      <rect x={CX - 20} y={CY - 110} width={cw * 7 + 40} height={80} fill="#5b6c7a" />
      {Array.from({ length: 8 }, (_, k) => <rect key={k} x={CX + 20 + k * 92} y={CY - 124} width={8} height={30} rx={4} fill="#2a2d32" />)}
      {Array.from({ length: 7 }, (_, c) => <rect key={c} x={CX + c * cw + 8} y={CY - 22} width={cw - 16} height={10} rx={3} fill="#8b9399" />)}
      {Array.from({ length: 35 }, (_, i) => {
        const c = i % 7, rr = Math.floor(i / 7);
        const x = CX + c * cw, y = CY + rr * ch;
        const h1 = hash(i * 3.1), h2 = hash(i * 7.7);
        return (
          <g key={i}>
            <rect x={x} y={y} width={cw} height={ch} fill="none" stroke="#a9a397" strokeWidth={2} />
            <rect x={x + 8} y={y + 8} width={18} height={10} rx={2} fill="#7d838a" />
            {Array.from({ length: 1 + Math.floor(h1 * 3) }, (_, k) => (
              <path key={k} d={`M ${x + 10} ${y + 40 + k * 24} q 8 -8 16 0 t 16 0 t 16 0 ${h2 > 0.4 ? 't 16 0 t 16 0' : ''}`} stroke={k % 2 ? '#7a4a4a' : '#3f5466'} strokeWidth={3} fill="none" opacity={0.75} />
            ))}
            {h2 > 0.78 && <path d={`M ${x + 20} ${y + 30} l ${cw - 40} ${ch - 50} m 0 ${-(ch - 50)} l ${-(cw - 40)} ${ch - 50}`} stroke="#7a4a4a" strokeWidth={3} opacity={0.6} />}
            {h1 > 0.55 && <rect x={x + 30 + h2 * 20} y={y + 50 + h1 * 20} width={52} height={50} fill={sticky[i % 4]} transform={`rotate(${(h2 - 0.5) * 20} ${x + 56} ${y + 75})`} />}
            {h1 < 0.12 && <ellipse cx={x + cw / 2} cy={y + ch / 2 + 6} rx={cw / 2 - 8} ry={ch / 2 - 14} stroke="#7a4a4a" strokeWidth={3} fill="none" opacity={0.7} />}
          </g>
        );
      })}
      <path d={`M ${CX + 1 * cw + 20} ${CY + 3 * ch + 70} L ${CX + 4 * cw} ${CY + 3 * ch + 70} l -14 -10 m 14 10 l -14 10`} stroke="#3f5466" strokeWidth={4} fill="none" />
      {/* Notes already pinned this scene; the newest one stays orange. */}
      {pinned.map((n) => (
        <g key={n.k}>
          <rect x={n.x - 34} y={n.y - 30} width={68} height={64} fill={n.k === pinned.length - 1 ? C.orange : sticky[n.k % 4]} transform={`rotate(${(n.k % 2 ? 6 : -5)} ${n.x} ${n.y})`} />
          <circle cx={n.x} cy={n.y - 20} r={6} fill="#2a2d32" />
        </g>
      ))}
      {/* A desk below with a phone and a mug. */}
      <rect x={-300} y={F - 240} width={420} height={18} fill="#5a6068" />
      <rect x={-280} y={F - 222} width={12} height={102} fill="#454a52" />
      <rect x={-20} y={F - 222} width={120} height={102} fill="#4d535b" />
      <rect x={20} y={F - 290} width={40} height={50} rx={5} fill="#d9d4ca" />
      <Steam x={30} y={F - 296} frame={frame} n={1} h={40} />
      <DeskPhone x={-200} y={F - 250} frame={frame} ring={fx === 'ring'} scale={0.6} angle={-90} />
      {/* The person pinning a note. */}
      <Guy x={940} y={F} s={s} face={-1} tone="#6f757e" arms={[{ a1: ang, a2: ang, l1: 17, l2: 16, hold: p < 0.3 ? <rect x={-6} y={-12} width={12} height={12} fill={C.orange} /> : undefined }]} />
      {/* Foreground: an office chair, a box, the edge of a table. */}
      <rect x={-300} y={1600} width={1680} height={800} fill="#000" opacity={0.1} />
      <g transform="translate(260 1740) scale(5.5)">
        <rect x={-19} y={-66} width={7} height={40} rx={3} fill="#26292e" />
        <rect x={-18} y={-30} width={34} height={7} rx={2} fill="#26292e" />
        <rect x={-2} y={-23} width={4} height={17} fill="#3a3f46" />
        <path d="M -16 -2 L 16 -2" stroke="#3a3f46" strokeWidth={4} strokeLinecap="round" />
      </g>
      <rect x={600} y={1660} width={220} height={150} fill="#a3876a" stroke="#7a6550" strokeWidth={4} />
      <rect x={-300} y={1900} width={1680} height={24} fill="#4a4f57" />
      <rect x={-300} y={1924} width={1680} height={500} fill="#33373d" />
      {[0, 1, 2].map((k) => <rect key={k} x={760 + k * 70} y={1852} width={60} height={48} fill={sticky[k]} transform={`rotate(${k * 8 - 8} ${790 + k * 70} 1876)`} />)}
    </g>
  );
}

/** A small meeting room: a few people around a table, a screen on the wall. */
function MeetingRoom({ frame, t, pal, tod, kit, fx }: SetProps) {
  const F = 1330, s = 3.6, top = F - 36 * s;
  const grow = Math.min(1, t / 50);
  const bars = [0.45, 0.62, 0.38, 0.8, 0.55];
  const point = Math.sin(frame / 18) * 12;
  return (
    <g>
      <Room pal={pal} floor={F - 40} floorFill={tod === 'day' ? '#4f545b' : '#25282c'} />
      <rect x={-300} y={-400} width={1680} height={780} fill="#000" opacity={0.12} />
      <StreetWindow x={-280} y={470} w={460} h={560} pal={pal} frame={frame} tod={tod} van={{ brand: kit.brand, kind: wkind(kit) }} />
      {/* The wall screen with a chart that builds. */}
      <rect x={270} y={500} width={500} height={310} rx={8} fill="#16171a" />
      <rect x={284} y={514} width={472} height={282} fill="#dfe3e6" />
      <rect x={300} y={530} width={180} height={14} rx={4} fill="#5a6068" />
      <line x1={320} y1={770} x2={730} y2={770} stroke="#8b9399" strokeWidth={3} />
      {bars.map((b, k) => <rect key={k} x={340 + k * 78} y={770 - b * 200 * grow} width={52} height={b * 200 * grow} fill={k === 3 ? C.orange : '#7d8d99'} />)}
      <rect x={510} y={810} width={20} height={30} fill="#2a2d32" />
      {/* Whiteboard. */}
      <rect x={830} y={520} width={460} height={320} fill="#e4e6e8" stroke="#8b9399" strokeWidth={8} />
      <rect x={870} y={570} width={120} height={70} fill="none" stroke="#3f5466" strokeWidth={4} />
      <rect x={1080} y={640} width={120} height={70} fill="none" stroke="#3f5466" strokeWidth={4} />
      <path d="M 990 605 L 1080 675" stroke="#3f5466" strokeWidth={4} />
      <path d="M 870 760 q 20 -14 40 0 t 40 0 t 40 0 t 40 0" stroke="#7a4a4a" strokeWidth={4} fill="none" />
      <rect x={860} y={840} width={400} height={12} fill="#8b9399" />
      {/* People seated behind the table. */}
      {[{ x: 330, tone: '#7a8089' }, { x: 520, tone: '#8e949c' }, { x: 720, tone: '#6f757e' }].map((m, k) => (
        <g key={k} transform={`translate(0 ${Math.sin(frame / 20 + k * 2) * (k === 1 ? 3 : 1)})`}>
          <rect x={m.x - 50} y={top - 230} width={100} height={190} rx={18} fill="#2f3338" />
          <Guy x={m.x} y={F} s={s} pose="sit" face={k === 2 ? -1 : 1} tone={m.tone} arms={k === 0 ? [{ a1: 40, a2: 70 + Math.sin(frame / 3) * 8 }] : []} />
        </g>
      ))}
      {/* At the end of the table, side on. */}
      <Guy x={90} y={F} s={s} pose="sit" chair tone="#8a9099" />
      {/* The presenter at the screen. */}
      <Guy x={960} y={F + 30} s={s * 1.05} face={-1} tone="#6f757e" arms={[{ a1: 130, a2: 125 + point }]} />
      {/* The table and what's on it. */}
      <rect x={160} y={top} width={760} height={20} fill="#6a5a48" />
      <rect x={180} y={top + 20} width={720} height={16} fill="#4a4037" />
      {[200, 860].map((x) => <rect key={x} x={x} y={top + 36} width={16} height={F + 60 - top - 36} fill="#3a3f46" />)}
      {[{ x: 300, lid: true }, { x: 700, lid: true }].map((l, k) => (
        <g key={k}>
          <rect x={l.x - 6} y={top - 64} width={92} height={62} rx={5} fill="#8b9399" />
          <circle cx={l.x + 40} cy={top - 34} r={6} fill="#c9ccd1" />
          <rect x={l.x - 16} y={top - 4} width={112} height={4} fill="#5a6068" />
        </g>
      ))}
      {[440, 610, 830].map((x, k) => (
        <g key={x}>
          <rect x={x} y={top - 44} width={32} height={44} rx={5} fill="#d9d4ca" />
          {k !== 1 && <Steam x={x + 8} y={top - 48} frame={frame + k * 20} n={1} h={40} />}
        </g>
      ))}
      <rect x={480} y={top - 6} width={90} height={6} fill={paperC(tod)} />
      {/* The conference phone in the middle. */}
      <g transform={`translate(540 ${top})`}>
        {fx === 'ring' && [0, 1].map((k) => {
          const q = ((frame % 24) / 24 + k * 0.5) % 1;
          return <circle key={k} cx={0} cy={-16} r={30 + 80 * q} fill="none" stroke={C.orange} strokeWidth={4} opacity={(1 - q) * 0.85} />;
        })}
        <path d="M -50 0 L -30 -24 L 30 -24 L 50 0 Z" fill="#26292e" />
        <circle cx={0} cy={-14} r={5} fill={fx === 'ring' ? C.orange : '#5a6068'} />
      </g>
      {/* Foreground: the empty chairs on our side. */}
      <rect x={-300} y={1560} width={1680} height={800} fill="#000" opacity={0.12} />
      {[60, 430, 800].map((x, k) => (
        <g key={x} transform={`translate(${x} 1880)`}>
          <rect x={-90} y={-330} width={180} height={300} rx={34} fill="#2a2d32" />
          <rect x={-10} y={-30} width={20} height={120} fill="#3a3f46" />
          <rect x={-100} y={90} width={200} height={14} rx={6} fill="#3a3f46" />
          {k === 1 && <rect x={-70} y={-310} width={140} height={20} rx={8} fill="#3a3f46" />}
        </g>
      ))}
      <Plant x={1180} y={1500} s={1.6} pal={pal} />
    </g>
  );
}

/** An accountant at a desk with an adding machine, receipts and two monitors. */
function AccountantDesk({ frame, t, pal, tod, kit, fx }: SetProps) {
  const F = 1340, s = 4, top = F - 40 * s;
  const tap = Math.sin(frame / 2.2) * 7;
  const tape = 60 + ((t * 1.6) % 360);
  const hot = Math.floor(frame / 20) % 6;
  return (
    <g>
      <Room pal={pal} floor={F} floorFill={wood(tod)} />
      <rect x={-300} y={-400} width={1680} height={720} fill="#000" opacity={0.12} />
      <StreetWindow x={-260} y={440} w={420} h={420} pal={pal} frame={frame} tod={tod} van={{ brand: kit.brand, kind: wkind(kit) }} />
      {/* Shelves of binders, a certificate frame, a filing cabinet. */}
      {[640, 830].map((y, r) => (
        <g key={y}>
          <rect x={560} y={y} width={560} height={14} fill="#3b4047" />
          <Binders x={570} y={y} n={15} h={140} seed={r * 7 + 1} />
        </g>
      ))}
      <rect x={290} y={480} width={180} height={140} fill="#d9d4ca" stroke="#6a5a48" strokeWidth={10} />
      <circle cx={380} cy={580} r={16} fill="#b9a27a" />
      <rect x={320} y={510} width={120} height={8} fill="#8b9399" />
      <rect x={1090} y={980} width={220} height={F - 980} fill="#4d535b" />
      {[0, 1, 2].map((k) => <rect key={k} x={1110} y={1000 + k * 110} width={180} height={94} fill="#575d65" stroke="#3f444b" strokeWidth={3} />)}
      <Stack x={1110} y={980} w={160} n={6} seed={88} tod={tod} />
      {/* The desk. */}
      <rect x={300} y={top} width={760} height={18} fill="#5a6068" />
      <rect x={320} y={top + 18} width={12} height={F - top - 18} fill="#454a52" />
      <rect x={900} y={top + 18} width={150} height={F - top - 18} fill="#4d535b" />
      {[0, 1].map((k) => <rect key={k} x={916} y={top + 36 + k * 64} width={118} height={52} fill="none" stroke="#3a3f46" strokeWidth={3} />)}
      {/* Two monitors of spreadsheets. */}
      <Screen x={530} y={top} w={230} h={150} tod={tod}><Sheet w={230} h={150} hot={hot} /></Screen>
      <Screen x={790} y={top} w={230} h={150} tod={tod}><Sheet w={230} h={150} hot={-1} /></Screen>
      {/* Receipts spread out and spiked. */}
      {Array.from({ length: 7 }, (_, k) => <rect key={k} x={560 + k * 62} y={top - 8 - (k % 3) * 3} width={56} height={8} fill={paperC(tod)} stroke="#a9a397" strokeWidth={1} transform={`rotate(${(hash(k + 3) - 0.5) * 10} ${588 + k * 62} ${top - 4})`} />)}
      <g transform={`translate(1000 ${top})`}>
        <ellipse cx={0} cy={-4} rx={24} ry={6} fill="#26292e" />
        <rect x={-2} y={-110} width={4} height={106} fill="#5a6068" />
        {Array.from({ length: 8 }, (_, k) => <rect key={k} x={-24 + (hash(k) - 0.5) * 8} y={-16 - k * 10} width={48} height={60} fill={paperC(tod)} stroke="#a9a397" strokeWidth={1} transform={`rotate(${(hash(k + 1) - 0.5) * 30} 0 ${-16 - k * 10})`} />)}
      </g>
      {/* The adding machine, tape spilling over the front of the desk. */}
      <g transform={`translate(400 ${top})`}>
        <path d={`M 108 -96 Q 140 -150 120 -60 L 120 ${-60 + Math.min(tape, 200)}`} stroke={paperC(tod)} strokeWidth={18} fill="none" />
        {tape > 200 && <path d={`M 120 140 q 0 ${Math.min(80, tape - 200)} ${-Math.min(60, (tape - 200) * 0.5)} ${Math.min(80, tape - 200)}`} stroke={paperC(tod)} strokeWidth={18} fill="none" />}
        <circle cx={108} cy={-96} r={20} fill={paperC(tod)} />
        <path d="M 0 0 L 6 -50 L 120 -70 L 130 0 Z" fill="#8b9399" />
        {Array.from({ length: 12 }, (_, k) => <rect key={k} x={20 + (k % 4) * 22} y={-44 + Math.floor(k / 4) * 14 - (k % 4) * 3} width={16} height={9} rx={2} fill={k === 11 ? C.orange : '#3a3f46'} />)}
      </g>
      <rect x={340} y={top - 40} width={34} height={40} rx={5} fill="#d9d4ca" />
      <Steam x={348} y={top - 44} frame={frame} n={1} h={36} />
      <DeskPhone x={860} y={top - 10} frame={frame} ring={fx === 'ring'} scale={0.45} angle={-90} />
      {/* The accountant. */}
      <Guy x={250} y={F} s={s} pose="sit" chair tone="#6f757e" arms={[{ a1: 62, a2: 92 + tap }]} />
      {/* Floor: a shoebox of receipts, a bin. */}
      <rect x={60} y={1400} width={200} height={90} fill="#a3876a" stroke="#7a6550" strokeWidth={3} />
      {Array.from({ length: 6 }, (_, k) => <rect key={k} x={74 + k * 28} y={1384 - (k % 2) * 8} width={24} height={30} fill={paperC(tod)} transform={`rotate(${(k - 2.5) * 8} ${86 + k * 28} 1400)`} />)}
      <path d="M 880 1390 L 980 1390 L 970 1500 L 890 1500 Z" fill="#3a3f46" />
      {/* Foreground: a side table with a printer, plant in the corner. */}
      <rect x={-300} y={1600} width={1680} height={800} fill="#000" opacity={0.12} />
      <rect x={480} y={1780} width={600} height={22} fill="#4a4f57" />
      <rect x={500} y={1802} width={560} height={600} fill="#33373d" />
      <rect x={560} y={1660} width={300} height={120} rx={10} fill="#5f656d" />
      <rect x={590} y={1640} width={240} height={24} fill={paperC(tod)} />
      <Plant x={60} y={1920} s={2} pal={pal} />
    </g>
  );
}

/** A customer in their parked car, phone to the ear, rain running down the glass; the business across the lot. */
function ParkingLotCall({ frame, pal, tod, kit }: SetProps) {
  const G = 1080;
  const lit = tod !== 'day';
  const wet = tod === 'day' ? '#3c4045' : pal.road;
  const carX = 90, carY = 1620;
  const p = (frame % 30) / 30;
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={G} />
      {/* The business across the lot. */}
      <rect x={-300} y={640} width={1680} height={G - 640} fill={pal.far} />
      <rect x={180} y={520} width={900} height={G - 520} fill={pal.wall[1]} />
      <rect x={168} y={506} width={924} height={20} fill={pal.roof} />
      <Sign x={260} y={560} w={740} h={96} text={kit.brand} fill={pal.trim} color={lit ? '#f2e3bf' : pal.sign} />
      {lit && <Glow x={630} y={610} rx={420} ry={80} o={0.6} />}
      {[0, 1, 2].map((k) => <Win key={k} x={230 + k * 270} y={720} w={200} h={220} lit={lit} pal={pal} />)}
      <rect x={1000} y={760} width={70} height={G - 760} fill="#30343a" />
      {/* The wet lot: reflections of the lit windows. */}
      <rect x={-300} y={G} width={1680} height={2320 - G} fill={wet} />
      {lit && [0, 1, 2].map((k) => <rect key={k} x={250 + k * 270} y={G + 10} width={160} height={260} fill="#e9cf94" opacity={0.1} />)}
      {Array.from({ length: 8 }, (_, k) => <rect key={k} x={-280 + k * 220} y={G + 60} width={10} height={90} fill="#c9ccd0" opacity={0.35} />)}
      {/* Cars parked along the far row. */}
      {[[-260, '#d9dcdf'], [480, '#8a9097'], [930, '#5c6b73']].map(([x, tint], k) => (
        <g key={k} transform={`translate(${x} ${G + 150}) scale(1.7)`}><Vehicle kind={k === 0 ? vkind(kit) : 'car'} x={0} y={0} dir={1} frame={0} tint={tint as string} brand={k === 0 ? kit.brand : undefined} lights={false} /></g>
      ))}
      {/* A lamp post in the lot. */}
      {lit && <path d={`M 1240 520 L 1040 1500 L 1400 1500 Z`} fill="url(#cone)" />}
      <rect x={1230} y={500} width={14} height={1000} fill="#24272c" />
      <rect x={1200} y={496} width={60} height={10} fill="#24272c" />
      <rect x={1196} y={500} width={30} height={12} rx={4} fill={lit ? '#fff0c4' : '#8d9297'} />
      {/* The car, side on, the customer inside. */}
      <g transform={`translate(${carX} ${carY})`}>
        <ellipse cx={450} cy={8} rx={500} ry={30} fill="#000" opacity={0.25} />
        <path d="M 150 -250 L 260 -420 Q 270 -432 290 -432 L 560 -432 Q 590 -432 610 -410 L 740 -250 Z" fill="#5c6b78" />
        <path d="M 200 -262 L 278 -400 L 440 -400 L 440 -262 Z" fill="#1c1f24" />
        <path d="M 466 -262 L 466 -400 L 586 -400 L 690 -262 Z" fill="#1c1f24" />
        <clipPath id="of-car-glass"><path d="M 200 -262 L 278 -400 L 440 -400 L 440 -262 Z M 466 -262 L 466 -400 L 586 -400 L 690 -262 Z" /></clipPath>
        <g clipPath="url(#of-car-glass)">
          <Guy x={520} y={-96} s={3.6} pose="sit" tone="#7a8089" arms={[{ a1: 160, a2: 205, l2: 12, hold: <g><rect x={-4} y={-9} width={8} height={16} rx={2} fill="#1c1e22" /><rect x={-3} y={-7} width={6} height={12} rx={1} fill={C.orange} opacity={0.8} /></g> }]} />
          <rect x={150} y={-440} width={600} height={200} fill={pal.glass} opacity={0.35} />
                    {Array.from({ length: 26 }, (_, k) => {
            const y = -410 + ((frame * (1.2 + hash(k) * 1.6) + hash(k + 3) * 200) % 180);
            return <path key={k} d={`M ${210 + hash(k + 9) * 470} ${y} l 0 ${8 + hash(k) * 10}`} stroke="#c9d4dc" strokeWidth={4} strokeLinecap="round" opacity={0.55} />;
          })}
          {Array.from({ length: 30 }, (_, k) => <circle key={k} cx={210 + hash(k + 50) * 470} cy={-400 + hash(k + 70) * 140} r={3} fill="#c9d4dc" opacity={0.4} />)}
          <path d="M 300 -262 L 380 -400 L 400 -400 L 320 -262 Z" fill="#fff" opacity={0.08} />
        </g>
        <rect x={440} y={-410} width={26} height={160} fill="#5c6b78" />
        {/* Calling: signal arcs from the phone. */}
        {[0, 1, 2].map((k) => {
          const q = (p + k / 3) % 1;
          return <path key={k} d={`M ${560 + 20 + q * 50} ${-410 - q * 30} a ${30 + q * 60} ${30 + q * 60} 0 0 1 ${20 + q * 30} ${50 + q * 50}`} stroke={C.orange} strokeWidth={5} fill="none" opacity={(1 - q) * 0.8} />;
        })}
        {/* Body. */}
        <path d="M 0 -60 L 0 -200 Q 0 -240 40 -248 L 150 -262 L 760 -262 L 860 -230 Q 900 -220 900 -180 L 900 -60 Q 900 -40 880 -40 L 0 -40 Z" fill="#6d7f8f" />
        <path d="M 0 -170 L 900 -170" stroke="#000" strokeWidth={3} opacity={0.15} />
        <path d="M 440 -250 L 440 -60 M 220 -250 L 220 -60" stroke="#000" strokeWidth={3} opacity={0.2} />
        {[300, 520].map((x) => <rect key={x} x={x} y={-200} width={50} height={10} rx={4} fill="#4a5866" />)}
        <rect x={880} y={-200} width={20} height={26} rx={4} fill={lit ? '#fff4cf' : '#c9ccd1'} />
        {lit && <path d="M 900 -190 L 1400 -260 L 1400 -60 L 900 -170 Z" fill="url(#beam)" />}
        <rect x={0} y={-200} width={14} height={34} fill="#e0473a" />
        {[190, 730].map((x) => (
          <g key={x}>
            <circle cx={x} cy={-40} r={86} fill="#1c1e22" />
            <circle cx={x} cy={-40} r={78} fill="#111214" />
            <circle cx={x} cy={-40} r={36} fill="#6c7178" />
          </g>
        ))}
      </g>
      {/* Puddles with rings and splashes. */}
      {[[-120, 1760, 220], [620, 1820, 280], [1160, 1700, 180], [200, 2050, 300], [900, 2180, 260]].map(([x, y, w], k) => (
        <g key={k}>
          <ellipse cx={x} cy={y} rx={w} ry={w * 0.12} fill={pal.sky[1]} opacity={0.5} />
          {[0, 1].map((j) => {
            const q = ((frame / 26) + j * 0.5 + hash(k) ) % 1;
            return <ellipse key={j} cx={x + (hash(k * 5 + j) - 0.5) * w} cy={y} rx={10 + q * 60} ry={2 + q * 8} fill="none" stroke="#c9d4dc" strokeWidth={2} opacity={(1 - q) * 0.5} />;
          })}
        </g>
      ))}
      <rect x={-300} y={2000} width={1680} height={12} fill="#c9ccd0" opacity={0.25} />
      {/* Rain over everything. */}
      {Array.from({ length: 110 }, (_, k) => {
        const x0 = -300 + hash(k) * 1700;
        const y = -400 + ((frame * 38 + hash(k + 11) * 2720) % 2720);
        return <line key={k} x1={x0 + y * 0.12} y1={y} x2={x0 + y * 0.12 + 7} y2={y + 56} stroke="#c9d4dc" strokeWidth={2.5} opacity={0.32} />;
      })}
    </g>
  );
}

export const OFFICE_SETS: SetDef[] = [
  { id: 'office_late', tod: 'night', shots: [{ x: 560, y: 1100, z: 1.05 }, { x: 440, y: 1130, z: 1.9, dx: 0.1, dz: 0.0008 }, { x: 520, y: 1120, z: 1.7, dx: 0, dz: 0.0008 }], Draw: OfficeLate },
  { id: 'paper_pile', tod: 'day', shots: [{ x: 540, y: 1120, z: 1.05 }, { x: 420, y: 1110, z: 1.8, dx: 0.2, dz: 0.0008 }, { x: 640, y: 1100, z: 1.8, dx: -0.2, dz: 0.0008 }], Draw: PaperPile },
  { id: 'phone_empty_shop', tod: 'night', shots: [{ x: 540, y: 1100, z: 1.05 }, { x: 420, y: 1140, z: 1.9, dx: 0.2, dz: 0.0008 }, { x: 430, y: 1140, z: 1.5, dx: 0, dz: 0.0008 }], Draw: PhoneEmptyShop },
  { id: 'shop_counter_queue', tod: 'day', shots: [{ x: 540, y: 1100, z: 1.05 }, { x: 860, y: 1160, z: 1.9, dx: -0.2, dz: 0.0008 }, { x: 300, y: 1200, z: 1.7, dx: 0.2, dz: 0.0008 }], Draw: ShopCounterQueue },
  { id: 'storefront_open', tod: 'day', shots: [{ x: 540, y: 1080, z: 1.05 }, { x: 800, y: 1280, z: 1.9, dx: -0.2, dz: 0.0008 }, { x: 540, y: 880, z: 1.5, dx: 0, dz: 0.0008 }], Draw: (p) => <Storefront {...p} open /> },
  { id: 'storefront_closed', tod: 'night', shots: [{ x: 540, y: 1080, z: 1.05 }, { x: 420, y: 1290, z: 1.8, dx: 0.1, dz: 0.0008 }, { x: 570, y: 1370, z: 1.45, dx: 0, dz: 0.0008 }], Draw: (p) => <Storefront {...p} open={false} /> },
  { id: 'calendar_wall', tod: 'day', shots: [{ x: 540, y: 1040, z: 1.05 }, { x: 870, y: 1000, z: 1.9, dx: 0, dz: 0.0008 }, { x: 800, y: 1000, z: 1.6, dx: -0.1, dz: 0.0008 }], Draw: CalendarWall },
  { id: 'meeting_room', tod: 'day', shots: [{ x: 540, y: 1060, z: 1.05 }, { x: 520, y: 1100, z: 1.7, dx: 0.2, dz: 0.0008 }, { x: 760, y: 980, z: 1.7, dx: 0, dz: 0.0008 }], Draw: MeetingRoom },
  { id: 'accountant_desk', tod: 'day', shots: [{ x: 560, y: 1080, z: 1.05 }, { x: 420, y: 1120, z: 1.9, dx: 0, dz: 0.0008 }, { x: 480, y: 1080, z: 1.6, dx: 0, dz: 0.0008 }], Draw: AccountantDesk },
  { id: 'parking_lot_call', tod: 'dusk', shots: [{ x: 540, y: 1180, z: 1.05 }, { x: 560, y: 1260, z: 1.9, dx: 0.2, dz: 0.0008 }, { x: 620, y: 1280, z: 1.8, dx: -0.2, dz: 0.0008 }], Draw: ParkingLotCall },
];
