// Sets for the "food" group (see lib/marketing/story-sets.js for what each one shows): restaurants,
// takeout, salons, gyms and auto detailing. Same flat, muted look as the street in World.tsx:
// faceless people, cutaway rooms, one orange accent on whatever needs attention.
import type React from 'react';
import { C } from '../theme';
import { Clock, Glow, Person, Smoke, Vehicle, Wheel, Win, ease, hash, wrap, type Tod } from '../World';
import type { SetDef, SetProps } from './types';
import { Alert, Clouds, DeskPhone, Room, Sky, Steam, StreetWindow, grass, wood } from './parts';

const S = (tod: Tod, day: string, dusk: string, night: string) => (tod === 'day' ? day : tod === 'dusk' ? dusk : night);
const SKIN = '#c9ccd1';
const PAPER = '#ece8df';
const KRAFT = '#a88a5c';
const metal = (tod: Tod) => S(tod, '#9ba1a7', '#737980', '#646970');
const metalDk = (tod: Tod) => S(tod, '#73797f', '#50555c', '#464a51');
/** Ping-pong walk along x between a and b over `period` frames: position and facing. */
const pace = (frame: number, a: number, b: number, period: number): [number, 1 | -1] => {
  const c = (frame % period) / period;
  return c < 0.5 ? [a + (b - a) * c * 2, 1] : [b - (b - a) * (c - 0.5) * 2, -1];
};

type PersonProps = Parameters<typeof Person>[0];

/** A person at set scale with optional headwear; children are drawn in the person's own units (head at 0,-70). */
function Fig({ x, y, s = 3, toque, cap, helmet, children, ...rest }: { x: number; y: number; s?: number; toque?: boolean; cap?: string; helmet?: boolean; children?: React.ReactNode } & Omit<PersonProps, 'x' | 'y'>) {
  const f = rest.face ?? 1;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <Person x={0} y={0} {...rest} />
      {toque && (
        <g>
          <rect x={-8.5} y={-87} width={17} height={9} fill="#e6e3dc" />
          <ellipse cx={0} cy={-90} rx={11.5} ry={7.5} fill="#e6e3dc" />
        </g>
      )}
      {cap && (
        <g>
          <path d="M -10 -72 a 10 9.5 0 0 1 20 0 z" fill={cap} />
          <rect x={f > 0 ? 6 : -16} y={-73.5} width={10} height={2.5} rx={1} fill={cap} />
        </g>
      )}
      {helmet && (
        <g>
          <path d="M -12 -67 a 12 13 0 0 1 24 0 l 0 3 l -24 0 z" fill="#2f3338" />
          <rect x={f > 0 ? 3 : -13} y={-71} width={10} height={5} rx={2} fill="#5a6a78" />
        </g>
      )}
      {children}
    </g>
  );
}

/** An arm in a Fig's units, from the shoulder to the hand. */
function Arm({ to, tone = '#6f757e', from = [0, -53], bend = 4, w = 5 }: { to: [number, number]; tone?: string; from?: [number, number]; bend?: number; w?: number }) {
  const [x0, y0] = from;
  const [x1, y1] = to;
  return (
    <g>
      <path d={`M ${x0} ${y0} Q ${(x0 + x1) / 2} ${(y0 + y1) / 2 + bend} ${x1} ${y1}`} stroke={tone} strokeWidth={w} fill="none" strokeLinecap="round" />
      <circle cx={x1} cy={y1} r={3} fill={SKIN} />
    </g>
  );
}

/** A sign board with the business name. */
function Sign({ x, y, w, h, text, bg, fg }: { x: number; y: number; w: number; h: number; text: string; bg: string; fg: string }) {
  const fs = Math.min(h * 0.55, (w * 0.86) / Math.max(4, text.length * 0.78));
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={6} fill={bg} />
      <text x={x + w / 2} y={y + h / 2 + fs * 0.36} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={fs} letterSpacing={fs * 0.12} fill={fg}>{text}</text>
    </g>
  );
}

/** A hanging lamp with its pool of warm light. */
function Pendant({ x, y, top = -400, o = 0.8 }: { x: number; y: number; top?: number; o?: number }) {
  return (
    <g>
      <line x1={x} y1={top} x2={x} y2={y} stroke="#2a2d32" strokeWidth={3} />
      <path d={`M ${x - 36} ${y + 32} L ${x - 14} ${y} L ${x + 14} ${y} L ${x + 36} ${y + 32} Z`} fill="#3a3f46" />
      <ellipse cx={x} cy={y + 32} rx={24} ry={5} fill="#f3e3b8" />
      <Glow x={x} y={y + 100} rx={180} ry={140} o={o} />
    </g>
  );
}

/** Ceiling strip lights. */
function Strips({ xs, y, tod }: { xs: number[]; y: number; tod: Tod }) {
  return (
    <g>
      {xs.map((x) => (
        <g key={x}>
          <rect x={x - 150} y={y} width={300} height={16} fill={metalDk(tod)} />
          <rect x={x - 140} y={y + 16} width={280} height={7} fill="#f1ead6" />
          <Glow x={x} y={y + 150} rx={260} ry={190} o={0.65} />
        </g>
      ))}
    </g>
  );
}

/** Floor lines (planks or tiles) from y0 down to the bottom of the drawing. */
function FloorLines({ y0, step = 60, seam = 220, o = 0.16 }: { y0: number; step?: number; seam?: number; o?: number }) {
  let d = '';
  for (let r = 0; y0 + r * step < 2320; r++) {
    const y = y0 + r * step;
    d += `M -300 ${y} H 1380 `;
    for (let x = -300 + ((r * 97) % seam); x < 1380; x += seam) d += `M ${x} ${y} V ${y + step} `;
  }
  return <path d={d} stroke="#000" strokeOpacity={o} strokeWidth={3} fill="none" />;
}

/** Flame tongues under a pan. */
function Flame({ x, y, h, frame, k }: { x: number; y: number; h: number; frame: number; k: number }) {
  return (
    <g>
      {[-2, -1, 0, 1, 2].map((i) => {
        const f = h * (1 - Math.abs(i) * 0.22) * (0.8 + 0.25 * Math.sin(frame / 2.1 + k * 1.7 + i * 2.3));
        return (
          <g key={i}>
            <path d={`M ${x + i * 10 - 6} ${y} Q ${x + i * 10} ${y - f * 1.5} ${x + i * 10 + 6} ${y} Z`} fill="#e0a052" opacity={0.9} />
            <path d={`M ${x + i * 10 - 3} ${y} Q ${x + i * 10} ${y - f * 0.8} ${x + i * 10 + 3} ${y} Z`} fill="#f4d58e" />
          </g>
        );
      })}
    </g>
  );
}

/** A big side-on car (the street's car scaled up); children are clipped to its body, in car units (0..142, -62..0). */
const CAR_BODY = 'M 0 -16 L 0 -32 Q 0 -38 6 -40 L 24 -44 L 44 -62 L 96 -62 L 116 -44 L 134 -40 Q 142 -38 142 -30 L 142 -16 Z';
function BigCar({ id, x, y, s, tint, children, top }: { id: string; x: number; y: number; s: number; tint: string; children?: React.ReactNode; top?: React.ReactNode }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <clipPath id={id}><path d={CAR_BODY} /></clipPath>
      <ellipse cx={71} cy={0} rx={76} ry={3.5} fill="#000" opacity={0.28} />
      <path d={CAR_BODY} fill={tint} />
      <path d="M 50 -58 L 92 -58 L 106 -44 L 38 -44 Z" fill="#41474f" />
      <rect x={70} y={-58} width={3} height={14} fill={tint} />
      <path d="M 44 -44 L 44 -18 M 72 -44 L 72 -18 M 100 -44 L 100 -18" stroke="#000" strokeOpacity={0.2} strokeWidth={0.6} />
      <rect x={56} y={-38} width={7} height={1.6} rx={0.8} fill="#000" opacity={0.3} />
      <rect x={84} y={-38} width={7} height={1.6} rx={0.8} fill="#000" opacity={0.3} />
      <rect x={136} y={-36} width={6} height={4} rx={1} fill="#e8e2c8" />
      <rect x={0} y={-36} width={3} height={5} fill="#a8453a" />
      <rect x={0} y={-20} width={142} height={4} fill="#000" opacity={0.15} />
      <circle cx={30} cy={-12} r={14} fill="#1c1e21" />
      <circle cx={112} cy={-12} r={14} fill="#1c1e21" />
      <g clipPath={`url(#${id})`}>{children}</g>
      <Wheel x={30} y={-12} r={11} spin={0} />
      <Wheel x={112} y={-12} r={11} spin={40} />
      {top}
    </g>
  );
}

// ------------------------------------------------------------------ restaurants

/** A busy restaurant kitchen: the range with pans and flames, cooks on the line, a rail of order tickets over the pass. */
function RestaurantKitchen({ frame, t, pal, tod, hour }: SetProps) {
  const F = 1480;
  const steel = metal(tod);
  const steelDk = metalDk(tod);
  const tile = S(tod, '#8b9298', '#50565d', '#44494f');
  const toss = Math.abs(Math.sin(frame / 7));
  const lift = toss * 18;
  const flare = Math.pow(Math.max(0, Math.sin(frame / 16)), 3);
  const n = 6 + Math.min(3, Math.floor(t / 40));
  const printed = (t % 40) / 40;
  const [bx, bf] = pace(frame, 150, 900, 320);
  const chop = Math.abs(Math.sin(frame / 3.5)) * 16;
  let grid = '';
  for (let r = 0; r <= 15; r++) grid += `M -300 ${880 + r * 40} H 1380 `;
  for (let r = 0; r < 15; r++) for (let c = 0; c < 22; c++) { const x = -300 + c * 80 + (r % 2) * 40; grid += `M ${x} ${880 + r * 40} V ${920 + r * 40} `; }
  return (
    <g>
      <Room pal={pal} floor={F} floorFill={S(tod, '#4d5053', '#2e3033', '#25272a')} />
      <rect x={-300} y={-400} width={1680} height={720} fill="#000" opacity={0.12} />
      <rect x={-300} y={316} width={1680} height={8} fill={steelDk} />
      <rect x={-300} y={880} width={1680} height={F - 880} fill={tile} />
      <path d={grid} stroke="#000" strokeOpacity={0.12} strokeWidth={2} />
      <Strips xs={[160, 760, 1260]} y={324} tod={tod} />
      <StreetWindow x={20} y={560} w={170} h={200} pal={pal} frame={frame} tod={tod} />
      <Clock x={470} y={640} r={40} hour={hour} frame={frame} />
      {/* Shelf with tubs and the ticket printer pushing out a new order. */}
      <rect x={370} y={830} width={290} height={12} fill={steelDk} />
      {[0, 1, 2].map((k) => <rect key={k} x={382 + k * 52} y={782} width={42} height={48} rx={4} fill={['#d8d1c0', '#b7c4cf', '#cfc8b8'][k]} />)}
      <rect x={560} y={784} width={90} height={46} rx={6} fill="#2f3338" />
      <rect x={574} y={796} width={20} height={5} fill="#7fd08a" opacity={0.5 + 0.5 * Math.sin(frame / 3)} />
      <rect x={590} y={842} width={44} height={8 + printed * 70} fill={PAPER} />
      {/* The pass: a glimpse of the dining room, the ticket rail, heat lamps and plates going out. */}
      <rect x={640} y={600} width={420} height={400} fill={S(tod, '#676b70', '#36393e', '#2b2d31')} />
      {[740, 960].map((x) => <Glow key={x} x={x} y={760} rx={170} ry={140} o={0.9} />)}
      <rect x={790} y={930} width={140} height={10} fill={wood(tod)} />
      <Fig x={760} y={1000} s={1.9} pose="sit" face={1} tone="#7a8089" />
      <Fig x={960} y={1000} s={1.9} pose="sit" face={-1} tone="#8a9099" />
      <rect x={632} y={592} width={436} height={416} fill="none" stroke={steel} strokeWidth={16} />
      <rect x={648} y={624} width={404} height={10} rx={3} fill={steel} />
      {Array.from({ length: n }, (_, i) => {
        const ap = i < 6 ? -100 : (i - 5) * 40;
        const e = ease(t, ap, ap + 10);
        const h = 80 + hash(i + 3) * 26;
        const x = 656 + i * 44;
        const urgent = i === 0;
        return (
          <g key={i} opacity={e} transform={`translate(0 ${-30 * (1 - e)}) rotate(${Math.sin(frame / 18 + i) * 2.5} ${x + 19} 630)`}>
            {urgent && <Alert x={x + 19} y={680} r={80} frame={frame} />}
            <rect x={x} y={632} width={38} height={h} fill={PAPER} />
            {urgent && <rect x={x} y={632} width={38} height={18} fill={C.orange} />}
            {[0, 1, 2, 3].map((l) => <rect key={l} x={x + 6} y={658 + l * 12} width={l % 2 ? 18 : 26} height={3} fill="#8f8a80" />)}
            <rect x={x + 13} y={626} width={12} height={12} fill={steelDk} />
          </g>
        );
      })}
      {[750, 950].map((x) => (
        <g key={x}>
          <rect x={x - 2} y={634} width={4} height={160} fill={steelDk} />
          <rect x={x - 90} y={790} width={180} height={18} rx={4} fill="#2f3338" />
          <rect x={x - 82} y={808} width={164} height={4} fill="#f2c66d" />
          <Glow x={x} y={900} rx={130} ry={100} o={0.9} />
        </g>
      ))}
      <rect x={640} y={1000} width={420} height={22} fill={steel} />
      {[700, 800, 910, 1005].map((x, k) => (
        <g key={x}>
          <ellipse cx={x} cy={996} rx={42} ry={7} fill="#e6e3dc" />
          <path d={`M ${x - 24} 996 Q ${x} 960 ${x + 24} 996 Z`} fill={['#8a6a4a', '#6f8a64', '#a5805a', '#7d6a52'][k]} />
          {k % 2 === 0 && <Steam x={x - 8} y={960} frame={frame + k * 9} n={2} h={50} />}
        </g>
      ))}
      {/* The hood and the range. */}
      <rect x={220} y={316} width={120} height={700} fill={steelDk} />
      <path d="M 20 1010 L 520 1010 L 570 1110 L -30 1110 Z" fill={steel} />
      <rect x={-30} y={1110} width={600} height={14} fill={steelDk} />
      {[90, 270, 450].map((x) => (
        <g key={x}>
          <rect x={x - 16} y={1124} width={32} height={6} fill="#f1ead6" />
          <Glow x={x} y={1210} rx={110} ry={80} o={0.6} />
        </g>
      ))}
      <rect x={10} y={1360} width={540} height={F - 1360} fill={steelDk} />
      <rect x={0} y={1350} width={560} height={14} fill={steel} />
      {[26, 290].map((x) => <rect key={x} x={x} y={1398} width={240} height={68} rx={4} fill="#2a2d32" />)}
      {[26, 290].map((x) => <rect key={x} x={x + 30} y={1386} width={180} height={6} rx={3} fill={steel} />)}
      {Array.from({ length: 8 }, (_, k) => <circle key={k} cx={46 + k * 66} cy={1374} r={6} fill="#2a2d32" />)}
      {[90, 210, 330, 450].map((x) => <rect key={x} x={x - 40} y={1342} width={80} height={8} fill="#26292e" />)}
      <Flame x={90} y={1344} h={14} frame={frame} k={0} />
      <Flame x={210} y={1344} h={12} frame={frame} k={1} />
      <Flame x={330} y={1344} h={14 + flare * 70} frame={frame} k={2} />
      <Flame x={450} y={1344} h={16} frame={frame} k={3} />
      <rect x={40} y={1324} width={100} height={16} rx={4} fill="#2a2d32" />
      <rect x={-20} y={1328} width={62} height={7} rx={3} fill="#2a2d32" />
      <rect x={160} y={1250} width={100} height={92} rx={4} fill={steel} />
      <rect x={154} y={1244} width={112} height={10} rx={4} fill={steelDk} />
      <Steam x={190} y={1238} frame={frame} n={3} h={90} />
      <rect x={285} y={1326} width={90} height={16} rx={4} fill="#2a2d32" />
      {[0, 1, 2].map((k) => <circle key={k} cx={310 + k * 20} cy={1320 - flare * (20 + k * 10)} r={6} fill={['#8a6a4a', '#6f8a64', '#a5805a'][k]} />)}
      <g transform={`translate(0 ${-lift}) rotate(${-toss * 10} 500 1334)`}>
        <rect x={400} y={1326} width={100} height={16} rx={4} fill="#2a2d32" />
        <rect x={500} y={1330} width={50} height={7} rx={3} fill="#2a2d32" />
      </g>
      {[0, 1, 2].map((k) => <circle key={k} cx={428 + k * 22} cy={1318 - lift * (1.6 + k * 0.4)} r={6} fill={['#a5805a', '#6f8a64', '#c9b46a'][k]} />)}
      {/* The cook behind the counter chopping, then the counter. */}
      <Fig x={990} y={F} s={3.2} face={-1} apron toque tone="#7a8089">
        <Arm to={[-21.9, -46.9 - chop / 3.2]} tone="#7a8089" />
      </Fig>
      <rect x={640} y={1356} width={740} height={16} fill={steel} />
      <rect x={640} y={1372} width={740} height={F - 1372} fill={steelDk} />
      {[820, 1000, 1180].map((x) => <g key={x}><rect x={x} y={1372} width={3} height={F - 1372} fill="#000" opacity={0.2} /><rect x={x - 40} y={1400} width={26} height={6} rx={3} fill={steel} /></g>)}
      <rect x={770} y={1344} width={160} height={12} rx={2} fill={S(tod, '#b8a588', '#7a6c58', '#635848')} />
      {[0, 1, 2, 3].map((k) => <circle key={k} cx={790 + k * 14} cy={1340} r={6} fill="#6f8a64" />)}
      <rect x={850} y={1334} width={14} height={10} rx={4} fill="#b07a4a" />
      <path d={`M 920 ${1326 - chop} L 870 ${1338 - chop} L 870 ${1346 - chop} L 920 ${1338 - chop} Z`} fill="#d5d8dc" />
      {/* The cook at the range tossing a pan. */}
      <Fig x={600} y={F + 10} s={3.2} face={-1} apron toque tone="#6f757e">
        <Arm to={[-15.6, -48.75 - lift / 3.2]} tone="#6f757e" />
      </Fig>
      {/* A cook running plates along the line. */}
      <Fig x={bx} y={1590} s={3.2} pose="walk" phase={frame / 4} face={bf} apron toque tone="#8a9099">
        <Arm to={[16 * bf, -50]} tone="#8a9099" />
        <ellipse cx={20 * bf} cy={-52} rx={13} ry={2.5} fill="#e6e3dc" />
        <path d={`M ${20 * bf - 7} -52 Q ${20 * bf} -60 ${20 * bf + 7} -52 Z`} fill="#8a6a4a" />
      </Fig>
      {/* Foreground: the prep table with hotel pans, plates, bottles and a stock pot. */}
      <rect x={-300} y={1790} width={1680} height={22} fill={steel} />
      <rect x={-300} y={1812} width={1680} height={10} fill="#000" opacity={0.25} />
      {[-200, 300, 800, 1300].map((x) => <rect key={x} x={x} y={1822} width={16} height={500} fill={steelDk} />)}
      <rect x={-300} y={2080} width={1680} height={14} fill={steelDk} />
      {Array.from({ length: 8 }, (_, k) => <rect key={k} x={-260 + k * 210} y={1990 + (k % 2) * 20} width={150} height={90 - (k % 2) * 20} rx={4} fill={k % 3 ? KRAFT : '#cfc8b8'} opacity={0.85} />)}
      {[-230, -50, 130].map((x, k) => (
        <g key={x}>
          <rect x={x} y={1756} width={160} height={34} rx={3} fill={steelDk} />
          <path d={`M ${x + 10} 1760 Q ${x + 80} 1720 ${x + 150} 1760 Z`} fill={['#6f8a64', '#9a5a4e', '#c9b46a'][k]} />
        </g>
      ))}
      {[0, 1, 2, 3, 4].map((k) => <ellipse key={k} cx={380} cy={1784 - k * 10} rx={60} ry={8} fill="#e6e3dc" stroke="#b9b3a8" strokeWidth={2} />)}
      {[480, 516].map((x, k) => <g key={x}><rect x={x} y={1712} width={24} height={78} rx={6} fill={['#c9b46a', '#9a4a3e'][k]} /><path d={`M ${x + 8} 1712 l 4 -20 l 4 20 z`} fill="#e6e3dc" /></g>)}
      <rect x={620} y={1680} width={150} height={110} rx={6} fill={steel} />
      <rect x={612} y={1672} width={166} height={12} rx={4} fill={steelDk} />
      <Steam x={660} y={1668} frame={frame + 20} n={3} h={80} />
      <rect x={840} y={1770} width={260} height={20} fill={steelDk} />
      {Array.from({ length: 6 }, (_, k) => <ellipse key={k} cx={866 + k * 42} cy={1762} rx={18} ry={12} fill="#b48d5e" />)}
      <path d="M 1160 1790 L 1160 1880 Q 1190 1900 1220 1880 L 1220 1790 Z" fill="#cfd4d8" opacity={0.8} />
    </g>
  );
}

/** A takeout counter: paper bags lined up waiting, a packer, a customer, and a phone ringing on the wall. */
function TakeoutCounter({ frame, t, pal, tod, kit, fx }: SetProps) {
  const F = 1460;
  const ring = true;
  const loud = fx === 'ring';
  const n = 5 + Math.min(4, Math.floor(t / 45));
  const wx = 830 + Math.sin(frame / 40) * 36;
  const wf: 1 | -1 = Math.cos(frame / 40) > 0 ? 1 : -1;
  const buzz = ring ? Math.sin(frame * 2.2) * 2.5 : 0;
  const rp = (frame % 24) / 24;
  const kitchenId = 'food-takeout-pass';
  const counterFill = wood(tod);
  return (
    <g>
      <Room pal={pal} floor={F} floorFill={S(tod, '#55585b', '#2f3134', '#26282b')} />
      <rect x={-300} y={-400} width={1680} height={760} fill="#000" opacity={0.1} />
      {[480, 760, 1040].map((x) => <Pendant key={x} x={x} y={330} />)}
      <Sign x={380} y={420} w={660} h={84} text={kit.brand.slice(0, 22)} bg={pal.trim} fg={pal.sign} />
      {/* Menu boards: pictures and lines, no words. */}
      {[380, 610, 840].map((x, b) => (
        <g key={x}>
          <rect x={x} y={540} width={200} height={250} rx={6} fill="#2a2d30" />
          {Array.from({ length: 6 }, (_, r) => (
            <g key={r}>
              <circle cx={x + 30} cy={574 + r * 36} r={11} fill={['#b48d5e', '#8a9a7a', '#c9b46a'][(r + b) % 3]} opacity={0.8} />
              <rect x={x + 52} y={570 + r * 36} width={80 + hash(r + b * 7) * 50} height={7} rx={3} fill="#b9b3a8" opacity={0.7} />
            </g>
          ))}
        </g>
      ))}
      {/* The door with the street outside and an OPEN sign. */}
      <StreetWindow x={-280} y={820} w={260} h={460} pal={pal} frame={frame} tod={tod} van={{ tint: '#d9dcdf', kind: 'car' }} />
      <rect x={60} y={980} width={240} height={F - 980} fill={pal.trim} />
      <StreetWindow x={84} y={1004} w={192} h={420} pal={pal} frame={frame + 60} tod={tod} />
      <rect x={120} y={1060} width={120} height={44} rx={5} fill="#e9e4d6" />
      <text x={180} y={1092} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={28} letterSpacing={3} fill="#2a2d32">OPEN</text>
      <line x1={140} y1={1060} x2={180} y2={1030} stroke="#2a2d32" strokeWidth={2} />
      <line x1={220} y1={1060} x2={180} y2={1030} stroke="#2a2d32" strokeWidth={2} />
      {/* Pass-through to the kitchen: a cook, steam, a bag waiting on the shelf. */}
      <clipPath id={kitchenId}><rect x={700} y={880} width={340} height={230} /></clipPath>
      <g clipPath={`url(#${kitchenId})`}>
        <rect x={700} y={880} width={340} height={230} fill={S(tod, '#7d838a', '#474c53', '#3c4046')} />
        <Glow x={870} y={960} rx={200} ry={120} o={0.9} />
        <Fig x={830 + Math.sin(frame / 25) * 90} y={1250} s={3} toque apron tone="#6f757e" face={Math.cos(frame / 25) > 0 ? 1 : -1} />
        <Steam x={960} y={1080} frame={frame} n={3} h={110} />
      </g>
      <rect x={692} y={872} width={356} height={246} fill="none" stroke={metal(tod)} strokeWidth={14} />
      <rect x={690} y={1110} width={360} height={18} fill={metal(tod)} />
      <rect x={930} y={1030} width={60} height={80} fill={KRAFT} />
      <rect x={930} y={1030} width={60} height={12} fill="#c4a678" />
      {/* The wall phone, ringing. */}
      <g transform={`translate(${buzz} 0)`}>
        {loud && <Alert x={570} y={1040} r={130} frame={frame} />}
        {ring && [0, 1].map((k) => {
          const q = (rp + k * 0.5) % 1;
          return <circle key={k} cx={572} cy={1040} r={50 + (loud ? 110 : 70) * q} fill="none" stroke={C.orange} strokeWidth={5} opacity={(1 - q) * 0.85} />;
        })}
        <rect x={540} y={980} width={66} height={124} rx={8} fill="#2f3338" />
        <rect x={522} y={988} width={22} height={108} rx={9} fill="#26292e" />
        {Array.from({ length: 9 }, (_, k) => <rect key={k} x={556 + (k % 3) * 14} y={1034 + Math.floor(k / 3) * 14} width={9} height={8} rx={2} fill="#5a6068" />)}
        <rect x={554} y={994} width={40} height={24} rx={3} fill={ring ? '#c9ccd1' : '#3a3f46'} />
        <circle cx={596} cy={1092} r={5} fill={ring ? C.orange : '#3a3f46'} />
      </g>
      <path d={`M 533 1096 ${Array.from({ length: 8 }, (_, k) => `q ${k % 2 ? 10 : -10} 6 ${2} 12`).join(' ')}`} stroke="#26292e" strokeWidth={4} fill="none" />
      {/* The packer behind the counter. */}
      <Fig x={wx} y={F} s={3.2} apron cap="#4a4f57" tone="#6f757e" face={wf}>
        <Arm to={[14 * wf, -42 + Math.sin(frame / 6) * 4]} tone="#6f757e" />
      </Fig>
      {/* The counter and the bags waiting on it. */}
      <rect x={360} y={1360} width={1020} height={16} fill={S(tod, '#b8a588', '#6f6250', '#584e40')} />
      <rect x={360} y={1376} width={1020} height={F - 1376} fill={counterFill} />
      {Array.from({ length: 16 }, (_, k) => <rect key={k} x={380 + k * 64} y={1376} width={3} height={F - 1392} fill="#000" opacity={0.15} />)}
      <rect x={360} y={F - 16} width={1020} height={16} fill="#000" opacity={0.25} />
      {Array.from({ length: n }, (_, i) => {
        const ap = i < 5 ? -100 : (i - 4) * 45;
        const e = ease(t, ap, ap + 12);
        const x = [410, 490, 570, 650, 950, 1030, 1110, 1190, 1270][i];
        const h = 82 + hash(i + 11) * 22;
        return (
          <g key={i} opacity={e} transform={`translate(0 ${-24 * (1 - e)})`}>
            <rect x={x} y={1360 - h} width={66} height={h} fill={KRAFT} />
            <rect x={x} y={1360 - h} width={66} height={14} fill="#c4a678" />
            <rect x={x} y={1360 - h + 14} width={66} height={3} fill="#000" opacity={0.15} />
            <rect x={x + 18} y={1360 - h + 22} width={30} height={36} fill={PAPER} />
            {[0, 1, 2].map((l) => <rect key={l} x={x + 22} y={1360 - h + 30 + l * 8} width={l === 1 ? 16 : 22} height={3} fill="#8f8a80" />)}
          </g>
        );
      })}
      <g>
        <rect x={1270} y={1300} width={100} height={60} rx={6} fill="#3a3f46" />
        <path d="M 1280 1300 L 1290 1250 L 1360 1250 L 1360 1300 Z" fill="#2a2d32" />
        <rect x={1296} y={1258} width={56} height={34} fill={S(tod, '#9fb6cc', '#7e95ab', '#7e95ab')} opacity={0.8} />
      </g>
      {/* The customer waiting with their phone. */}
      <Fig x={330 + Math.sin(frame / 30) * 3} y={1550} s={3.2} phone face={1} tone="#8a9099" />
      {/* A courier walking in for a pickup, insulated bag over the shoulder. */}
      {(() => {
        const [cx, cf] = pace(frame + 80, 420, 980, 520);
        return (
          <Fig x={cx} y={1640} s={3.2} pose="walk" phase={frame / 4} face={cf} helmet tone="#5a6068">
            <rect x={-cf * 4 - 12} y={-60} width={24} height={28} rx={3} fill="#4a5860" />
          </Fig>
        );
      })()}
      {/* Foreground: a ledge with napkins and straws, stools in front. */}
      <rect x={-300} y={1740} width={1680} height={22} fill={S(tod, '#8a7a66', '#54493d', '#43392f')} />
      <rect x={-300} y={1762} width={1680} height={560} fill={S(tod, '#5a5048', '#352f2a', '#2a2622')} />
      {Array.from({ length: 22 }, (_, k) => <rect key={k} x={-290 + k * 80} y={1762} width={3} height={560} fill="#000" opacity={0.15} />)}
      <rect x={80} y={1676} width={70} height={64} rx={6} fill="#4a4f57" />
      <rect x={92} y={1664} width={46} height={14} fill={PAPER} />
      <rect x={190} y={1680} width={40} height={60} rx={4} fill="#7d838a" />
      {[0, 1, 2, 3].map((k) => <line key={k} x1={198 + k * 8} y1={1680} x2={194 + k * 10} y2={1632} stroke="#d9d4ca" strokeWidth={3} />)}
      <rect x={300} y={1716} width={20} height={24} rx={4} fill="#d9d4ca" />
      <rect x={330} y={1716} width={20} height={24} rx={4} fill="#3a3f46" />
      {[0, 1, 2].map((k) => <rect key={k} x={760} y={1726 - k * 10} width={150} height={10} fill={['#d8d1c0', '#cfc8b8', PAPER][k]} />)}
      {[560, 1000].map((x) => <g key={x}><rect x={x - 70} y={1880} width={140} height={22} rx={10} fill="#3a3f46" /><rect x={x - 6} y={1902} width={12} height={420} fill="#2a2d32" /></g>)}
    </g>
  );
}

/** A delivery rider on a scooter pulling up outside the restaurant at night, insulated box on the back. */
function DeliveryRider({ frame, t, pal, tod, kit }: SetProps) {
  const lit = tod !== 'day';
  const inside = lit ? '#cdb47e' : pal.inside;
  const dinerTone = lit ? '#6d6150' : '#7a8089';
  const sx = 520 - 900 * (1 - ease(t, 0, 50));
  const moving = t < 50;
  const spin = Math.min(t, 50) * 14;
  const rock = moving ? 0 : Math.sin(frame / 9) * 0.4;
  const staffX = 770 - 70 * ease(t, 55, 95);
  const staffWalk = t > 55 && t < 95;
  const carX = wrap(frame * 7 - 400, -1400, 2600);
  const winId = 'food-delivery-window';
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={760} />
      <Clouds pal={pal} frame={frame} y={60} />
      {/* Upper floor of the block. */}
      <rect x={-300} y={290} width={1680} height={500} fill={pal.wall[1]} />
      <rect x={-300} y={270} width={1680} height={30} fill={pal.roof} />
      {[-200, 40, 280, 520, 760, 1000, 1240].map((x, k) => <Win key={x} x={x} y={380} w={110} h={150} lit={hash(k + 21) < pal.lit} pal={pal} />)}
      <rect x={-300} y={590} width={1680} height={14} fill={pal.trim} />
      {/* The restaurant front. */}
      <rect x={-300} y={780} width={1220} height={570} fill={pal.wall[2]} />
      <Sign x={60} y={796} w={840} h={84} text={kit.brand.slice(0, 22)} bg={pal.roof} fg={lit ? '#f0dca8' : pal.sign} />
      {lit && <Glow x={480} y={840} rx={460} ry={90} o={0.5} />}
      <clipPath id={winId}><rect x={80} y={970} width={540} height={340} /></clipPath>
      <g clipPath={`url(#${winId})`}>
        <rect x={80} y={970} width={540} height={340} fill={inside} />
        {lit && [200, 480].map((x) => <Glow key={x} x={x} y={1060} rx={200} ry={140} o={0.9} />)}
        {[200, 480].map((x) => <g key={x}><line x1={x} y1={970} x2={x} y2={1010} stroke="#3a3f46" strokeWidth={3} /><path d={`M ${x - 24} 1030 L ${x - 10} 1010 L ${x + 10} 1010 L ${x + 24} 1030 Z`} fill="#3a3f46" /></g>)}
        {[[150, 1], [260, -1], [420, 1], [540, -1]].map(([x, f]) => <Fig key={x} x={x} y={1330} s={2.6} pose="sit" face={f as 1 | -1} tone={dinerTone} />)}
        {[205, 480].map((x) => <rect key={x} x={x - 60} y={1230} width={120} height={10} fill={lit ? '#8a7656' : pal.trunk} />)}
        {!lit && <path d="M 120 1310 L 260 970 L 330 970 L 190 1310 Z" fill="#fff" opacity={0.08} />}
      </g>
      <rect x={70} y={960} width={560} height={360} fill="none" stroke={pal.trim} strokeWidth={20} />
      <rect x={346} y={970} width={8} height={340} fill={pal.trim} />
      {/* Striped awning. */}
      {Array.from({ length: 12 }, (_, k) => <rect key={k} x={50 + k * 50} y={896} width={50} height={56} fill={k % 2 ? pal.wall[0] : pal.wall[3]} />)}
      {Array.from({ length: 12 }, (_, k) => <circle key={k} cx={75 + k * 50} cy={952} r={25} fill={k % 2 ? pal.wall[0] : pal.wall[3]} />)}
      {/* Door with OPEN sign, wall lamps. */}
      <rect x={670} y={970} width={160} height={380} fill={pal.trim} />
      <rect x={686} y={986} width={128} height={364} fill={inside} />
      {lit && <Glow x={750} y={1150} rx={160} ry={220} o={0.8} />}
      <rect x={700} y={1030} width={100} height={38} rx={5} fill="#2a2d32" />
      <text x={750} y={1058} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={24} letterSpacing={2} fill={lit ? '#f0dca8' : '#c9ccd1'}>OPEN</text>
      <rect x={796} y={1170} width={6} height={40} rx={3} fill="#c9ccd1" />
      {[650, 850].map((x) => <g key={x}><rect x={x - 10} y={980} width={20} height={34} rx={4} fill="#2a2d32" /><circle cx={x} cy={1014} r={8} fill={lit ? '#fff0c4' : '#8d9297'} />{lit && <Glow x={x} y={1040} rx={90} ry={90} o={0.8} />}</g>)}
      {/* The staff member bringing out the order. */}
      {t > 50 && (
        <Fig x={staffX} y={1352} s={3} pose={staffWalk ? 'walk' : 'stand'} phase={frame / 4} face={-1} apron tone="#6f757e">
          <rect x={-22} y={-52} width={14} height={18} fill={KRAFT} />
        </Fig>
      )}
      {/* The neighbour, shuttered for the night. */}
      <rect x={920} y={780} width={460} height={570} fill={pal.wall[0]} />
      <rect x={970} y={880} width={360} height={470} fill={pal.trim} />
      {Array.from({ length: 15 }, (_, k) => <rect key={k} x={970} y={890 + k * 31} width={360} height={3} fill="#000" opacity={0.25} />)}
      {/* Pavement, kerb, the road. */}
      <rect x={-300} y={1350} width={1680} height={100} fill={pal.pave} />
      <rect x={-300} y={1450} width={1680} height={20} fill={pal.kerb} />
      <rect x={-300} y={1470} width={1680} height={520} fill={pal.road} />
      {lit && <rect x={80} y={1480} width={560} height={260} fill="#e9cf94" opacity={0.05} />}
      {Array.from({ length: 12 }, (_, k) => <rect key={k} x={-300 + k * 160} y={1726} width={80} height={8} fill={pal.dash} opacity={0.6} />)}
      {/* The scooter and rider. */}
      <g transform={`translate(${sx} 1580) rotate(${rock} 150 0)`}>
        {!moving && <Smoke x={-14} y={-80} frame={frame} i={2} />}
        {lit && <path d="M 280 -202 L 520 -250 L 520 -150 Z" fill="url(#beam)" />}
        <path d="M 0 -60 Q 0 -130 70 -136 L 150 -136 Q 162 -110 152 -84 L 152 -60 Z" fill="#5c6b73" />
        <rect x={140} y={-82} width={92} height={22} fill="#4a5860" />
        <path d="M 222 -60 L 238 -60 L 266 -214 L 248 -218 Z" fill="#5c6b73" />
        <path d="M 220 -58 Q 260 -100 300 -58 L 290 -58 Q 260 -86 230 -58 Z" fill="#5c6b73" />
        <rect x={238} y={-226} width={54} height={10} rx={4} fill="#2a2d32" />
        <circle cx={278} cy={-204} r={10} fill={lit ? '#fff4cf' : '#c9ccd1'} />
        <rect x={40} y={-150} width={112} height={16} rx={7} fill="#26292e" />
        <rect x={-14} y={-158} width={126} height={8} fill="#2a2d32" />
        <rect x={-2} y={-110} width={6} height={14} fill="#e0473a" />
        <rect x={-22} y={-282} width={134} height={124} rx={8} fill={C.orange} />
        <rect x={-22} y={-262} width={134} height={4} fill="#b53a0b" />
        <rect x={-22} y={-214} width={134} height={10} fill="#f4efe6" opacity={0.55} />
        <Fig x={140} y={-66} s={3} pose="sit" face={1} helmet phone={t > 70} tone="#5a6068">
          {t <= 70 && <Arm to={[33, -50]} tone="#5a6068" />}
        </Fig>
        <Wheel x={40} y={-34} r={34} spin={spin} />
        <Wheel x={260} y={-34} r={34} spin={spin} />
      </g>
      {/* A car passing in the near lane. */}
      <g transform={`translate(${carX} 1950) scale(2.6)`}>
        <Vehicle kind="car" x={0} y={0} dir={1} frame={frame} tint="#8a9097" lights={lit} />
      </g>
      {/* Near pavement: a street lamp, bollards, a planter, a bike rack. */}
      <rect x={-300} y={1990} width={1680} height={20} fill={pal.kerb} />
      <rect x={-300} y={2010} width={1680} height={320} fill={pal.pave} />
      {lit && <path d="M 930 1112 L 700 2010 L 1160 2010 Z" fill="url(#cone)" />}
      <rect x={1032} y={1100} width={16} height={960} fill="#24272c" />
      <rect x={920} y={1092} width={128} height={10} fill="#24272c" />
      <rect x={900} y={1100} width={62} height={12} rx={3} fill={lit ? '#fff0c4' : '#8d9297'} />
      {[80, 300].map((x) => <rect key={x} x={x - 14} y={2010} width={28} height={110} rx={10} fill="#2a2d32" />)}
      <rect x={520} y={2050} width={300} height={90} fill={pal.trim} />
      {[560, 640, 720, 790].map((x, k) => <circle key={x} cx={x} cy={2040} r={44 + (k % 2) * 10} fill={pal.tree[k % 3]} />)}
      <path d="M -200 2130 L -200 2040 Q -160 2000 -120 2040 L -120 2130 M -100 2130 L -100 2040 Q -60 2000 -20 2040 L -20 2130" stroke="#3a3f46" strokeWidth={8} fill="none" />
    </g>
  );
}

/** A table, its cloth and what's on it; (cx, floor) is its centre on the floor. */
function DiningTable({ cx, floor, w, frame, tod, card, k }: { cx: number; floor: number; w: number; frame: number; tod: Tod; card?: boolean; k: number }) {
  const top = floor - 118;
  const cloth = S(tod, '#d9d4ca', '#a8a297', '#8f8a80');
  const fl = 1 + 0.15 * Math.sin(frame / 3 + k);
  return (
    <g>
      <rect x={cx - 8} y={top} width={16} height={118} fill="#2a2d32" />
      <rect x={cx - 50} y={floor - 6} width={100} height={6} fill="#2a2d32" />
      <rect x={cx - w / 2} y={top} width={w} height={64} rx={4} fill={cloth} />
      <rect x={cx - w / 2} y={top + 60} width={w} height={4} fill="#000" opacity={0.15} />
      {!card && [-1, 1].map((sd) => (
        <g key={sd}>
          <ellipse cx={cx + sd * w * 0.28} cy={top - 2} rx={28} ry={5} fill="#f0ece4" />
          <path d={`M ${cx + sd * w * 0.28 - 14} ${top - 3} Q ${cx + sd * w * 0.28} ${top - 22} ${cx + sd * w * 0.28 + 14} ${top - 3} Z`} fill={['#8a6a4a', '#6f8a64'][(k + (sd > 0 ? 1 : 0)) % 2]} />
          <path d={`M ${cx + sd * w * 0.42 - 7} ${top - 40} L ${cx + sd * w * 0.42 + 7} ${top - 40} L ${cx + sd * w * 0.42 + 4} ${top} L ${cx + sd * w * 0.42 - 4} ${top} Z`} fill="#cfd8de" opacity={0.7} />
        </g>
      ))}
      <rect x={cx - 5} y={top - 26} width={10} height={26} fill="#e6e3dc" />
      <path d={`M ${cx - 5} ${top - 26} Q ${cx} ${top - 26 - 18 * fl} ${cx + 5} ${top - 26} Z`} fill="#f2c66d" />
      {tod !== 'day' && <Glow x={cx} y={top - 30} rx={70} ry={50} o={0.8} />}
      {card && <path d={`M ${cx + 30} ${top} L ${cx + 50} ${top - 34} L ${cx + 70} ${top} Z`} fill={C.orange} />}
      {card && <Alert x={cx + 50} y={top - 16} r={60} frame={frame} />}
    </g>
  );
}

/** A side-on dining chair; the back is on the side away from `face`. */
function DiningChair({ x, floor, face, tone }: { x: number; floor: number; face: 1 | -1; tone: string }) {
  const seat = floor - 84;
  const bx = x - face * 36;
  return (
    <g>
      <rect x={bx - 5} y={seat - 120} width={10} height={204} fill={tone} />
      <rect x={Math.min(bx, x + face * 30) - 2} y={seat} width={Math.abs(x + face * 30 - bx) + 4} height={10} fill={tone} />
      <rect x={x + face * 26 - 4} y={seat} width={8} height={84} fill={tone} />
    </g>
  );
}

/** A restaurant dining room: tables, diners eating, a server carrying plates, one reserved table still empty. */
function DiningRoom({ frame, pal, tod }: SetProps) {
  const F = 1440;
  const F2 = 1740;
  const chair = S(tod, '#5a4c40', '#3a3129', '#2e2722');
  const [sx, sf] = pace(frame, 40, 1040, 420);
  const diner = (x: number, floor: number, face: 1 | -1, tone: string, k: number) => (
    <g key={`${x}-${floor}`}>
      <DiningChair x={x} floor={floor} face={face} tone={chair} />
      <Fig x={x} y={floor} s={3} pose="sit" face={face} tone={tone}>
        <Arm to={[17 * face, -44 + Math.sin(frame / 11 + k * 2) * 5]} tone={tone} />
      </Fig>
    </g>
  );
  return (
    <g>
      <Room pal={pal} floor={F} floorFill={wood(tod)} />
      <FloorLines y0={F} step={70} seam={260} o={0.14} />
      <rect x={-300} y={1110} width={1680} height={F - 1110} fill={wood(tod)} opacity={0.9} />
      {Array.from({ length: 14 }, (_, k) => <rect key={k} x={-280 + k * 124} y={1140} width={100} height={F - 1170} rx={4} fill="none" stroke="#000" strokeOpacity={0.15} strokeWidth={4} />)}
      <rect x={-300} y={1100} width={1680} height={12} fill={pal.trim} />
      <StreetWindow x={60} y={560} w={380} h={420} pal={pal} frame={frame} tod={tod} van={{ kind: 'car', tint: '#c9ccd1' }} />
      <StreetWindow x={640} y={560} w={380} h={420} pal={pal} frame={frame + 140} tod={tod} />
      {[250, 830].map((x) => <Pendant key={x} x={x} y={1000} o={0.9} />)}
      {[540, 1220].map((x) => <g key={x}><rect x={x - 12} y={700} width={24} height={40} rx={6} fill="#3a3f46" /><Glow x={x} y={720} rx={90} ry={110} o={0.7} /></g>)}
      {/* Back row. */}
      {diner(140, F, 1, '#7a8089', 0)}
      {diner(360, F, -1, '#8a9099', 1)}
      {diner(700, F, 1, '#6f757e', 2)}
      {diner(960, F, -1, '#8e949c', 3)}
      <DiningTable cx={250} floor={F} w={200} frame={frame} tod={tod} k={0} />
      <DiningTable cx={830} floor={F} w={240} frame={frame} tod={tod} k={1} />
      {/* The server between the rows. */}
      <Fig x={sx} y={1590} s={3.2} pose="walk" phase={frame / 4} face={sf} apron tone="#4f555d">
        <Arm to={[18 * sf, -64]} tone="#4f555d" />
        <ellipse cx={22 * sf} cy={-66} rx={15} ry={3} fill="#f0ece4" />
        <path d={`M ${22 * sf - 8} -66 Q ${22 * sf} -76 ${22 * sf + 8} -66 Z`} fill="#8a6a4a" />
        <ellipse cx={13 * sf} cy={-44} rx={14} ry={3} fill="#f0ece4" />
        <path d={`M ${13 * sf - 7} -44 Q ${13 * sf} -53 ${13 * sf + 7} -44 Z`} fill="#6f8a64" />
      </Fig>
      {/* Front row: the reserved table still empty, and one more table. */}
      <DiningChair x={340} floor={F2} face={1} tone={chair} />
      <DiningChair x={600} floor={F2} face={-1} tone={chair} />
      <DiningTable cx={470} floor={F2} w={240} frame={frame} tod={tod} card k={2} />
      {diner(950, F2, 1, '#7d838c', 4)}
      <DiningChair x={1210} floor={F2} face={-1} tone={chair} />
      <DiningTable cx={1080} floor={F2} w={220} frame={frame} tod={tod} k={3} />
      {/* Foreground: the edge of a near table, a glass, a bread basket; a plant on the left. */}
      <rect x={-300} y={1970} width={1680} height={260} fill={S(tod, '#bdb7ac', '#7f7a71', '#6a665f')} />
      <rect x={-300} y={1970} width={1680} height={8} fill="#000" opacity={0.12} />
      <path d="M 180 1970 L 186 1910 L 214 1910 L 220 1970 Z" fill="#cfd8de" opacity={0.6} />
      <path d="M 460 1970 Q 470 1920 520 1916 Q 570 1920 580 1970 Z" fill="#a88a5c" />
      {[0, 1, 2].map((k) => <ellipse key={k} cx={490 + k * 22} cy={1920} rx={14} ry={9} fill="#c9a66e" />)}
      <rect x={-120} y={1880} width={110} height={190} fill={pal.trim} />
      {[0, 1, 2, 3, 4].map((k) => <ellipse key={k} cx={-64 + Math.cos(k * 1.3) * 60} cy={1840 - k * 40} rx={30} ry={70} fill={pal.tree[k % 3]} transform={`rotate(${-40 + k * 20 + Math.sin(frame / 40 + k) * 2} ${-64} 1880)`} />)}
    </g>
  );
}

/** A wobbly line of chalk handwriting from x0 to x0 + (x1 - x0) * upto; returns the path and where the chalk is. */
function scribble(x0: number, x1: number, y: number, seed: number, upto = 1): { d: string; tip: [number, number] } {
  const end = x0 + (x1 - x0) * Math.max(0, Math.min(1, upto));
  let d = '';
  let pen = false;
  let tip: [number, number] = [x0, y];
  for (let x = x0; x <= end; x += 4) {
    const word = Math.floor((x - x0) / 52);
    if ((x - x0) % 52 > 42) { pen = false; continue; }
    const tall = hash(word * 3 + seed) < 0.35 && (x - x0) % 52 < 8 ? -10 : 0;
    const yy = y + Math.sin(x * 0.55 + seed) * 6 + Math.sin(x * 0.12 + seed * 2) * 3 + tall;
    d += `${pen ? 'L' : 'M'} ${x.toFixed(1)} ${yy.toFixed(1)} `;
    pen = true;
    tip = [x, yy];
  }
  return { d, tip };
}

/** The owner writing this week's special on the chalkboard by the counter. */
function MenuBoard({ frame, t, pal, tod, kit }: SetProps) {
  const F = 1500;
  const B = { x: 140, y: 620, w: 560, h: 700 };
  const written = [
    { x0: 220, x1: 620, y: 760, seed: 1, w: 8 },
    { x0: 200, x1: 560, y: 860, seed: 2, w: 5 },
    { x0: 200, x1: 600, y: 930, seed: 3, w: 5 },
    { x0: 200, x1: 520, y: 1000, seed: 4, w: 5 },
  ];
  const fresh = [
    { x0: 220, x1: 610, y: 1110, seed: 5 },
    { x0: 220, x1: 560, y: 1175, seed: 6 },
    { x0: 220, x1: 500, y: 1240, seed: 7 },
  ];
  const lines = fresh.map((l, k) => scribble(l.x0, l.x1, l.y, l.seed, (t - k * 60) / 55));
  const active = Math.min(2, Math.max(0, Math.floor(t / 60)));
  const done = t >= 175;
  const star = ease(t, 175, 205);
  const tip: [number, number] = done ? [200 - 10 * star, 1110 + 60 * star] : lines[active].tip;
  const ox = Math.max(300, tip[0] + 70);
  const s = 4.2;
  const hand: [number, number] = [(tip[0] - ox) / s, (tip[1] - (F + 20)) / s];
  const chalk = S(tod, '#e9e6de', '#d9d6ce', '#cfccc4');
  const machine = metal(tod);
  return (
    <g>
      <Room pal={pal} floor={F} floorFill={wood(tod)} />
      <FloorLines y0={F} step={64} seam={240} o={0.14} />
      <rect x={-300} y={-400} width={1680} height={760} fill="#000" opacity={0.1} />
      <StreetWindow x={-260} y={640} w={340} h={460} pal={pal} frame={frame} tod={tod} van={{ kind: 'car', tint: '#c9ccd1' }} />
      {[960, 1230].map((x) => <Pendant key={x} x={x} y={720} />)}
      <Sign x={820} y={540} w={520} h={84} text={kit.brand.slice(0, 20)} bg={pal.trim} fg={pal.sign} />
      {/* Shelf of cups behind the counter. */}
      <rect x={820} y={1040} width={540} height={12} fill={wood(tod)} />
      {Array.from({ length: 9 }, (_, k) => <rect key={k} x={840 + k * 56} y={1000} width={36} height={40} rx={6} fill={['#e6e3dc', '#b7c4cf', '#d8d1c0'][k % 3]} />)}
      {/* The chalkboard. */}
      <rect x={B.x - 20} y={B.y - 20} width={B.w + 40} height={B.h + 40} rx={6} fill={wood(tod)} />
      <rect x={B.x} y={B.y} width={B.w} height={B.h} fill="#2b302d" />
      <rect x={B.x - 20} y={B.y + B.h + 6} width={B.w + 40} height={14} fill={wood(tod)} />
      {[0, 1].map((k) => <rect key={k} x={B.x + 40 + k * 30} y={B.y + B.h - 4} width={20} height={8} rx={3} fill={chalk} />)}
      <path d={`M ${B.x + 20} ${B.y + 20} L ${B.x + 200} ${B.y + 300}`} stroke="#fff" strokeOpacity={0.04} strokeWidth={80} />
      {written.map((l, k) => <path key={k} d={scribble(l.x0, l.x1, l.y, l.seed).d} stroke={chalk} strokeWidth={l.w} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.85} />)}
      <path d="M 210 800 H 630" stroke={chalk} strokeWidth={3} opacity={0.6} />
      <path d="M 610 900 q 20 -30 40 0 q -20 30 -40 0 z" stroke={chalk} strokeWidth={4} fill="none" opacity={0.7} />
      <path d="M 590 980 q 30 -40 60 0 z M 600 980 h 40" stroke={chalk} strokeWidth={4} fill="none" opacity={0.7} />
      {lines.map((l, k) => <path key={k} d={l.d} stroke={chalk} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
      {star > 0 && (
        <g opacity={star}>
          <path d="M 192 1110 l 8 18 l 20 2 l -15 13 l 5 20 l -18 -11 l -18 11 l 5 -20 l -15 -13 l 20 -2 z" fill="none" stroke={C.orange} strokeWidth={5} strokeLinejoin="round" transform="translate(-18 -26) scale(0.9)" />
          <path d={`M 200 1272 H ${200 + 420 * star}`} stroke={C.orange} strokeWidth={5} strokeLinecap="round" />
        </g>
      )}
      {/* The counter: pastry case, register, coffee machine, the barista behind. */}
      <Fig x={1150 + Math.sin(frame / 35) * 30} y={F} s={3.4} apron cap="#4a4f57" tone="#7a8089" face={1} />
      <rect x={1220} y={1210} width={150} height={150} rx={8} fill={machine} />
      <rect x={1236} y={1236} width={118} height={40} rx={4} fill="#2f3338" />
      <rect x={1270} y={1276} width={12} height={34} fill="#2f3338" />
      <rect x={1262} y={1330} width={28} height={30} rx={3} fill="#e6e3dc" />
      <Steam x={1300} y={1206} frame={frame} n={3} h={90} />
      <rect x={800} y={1360} width={580} height={18} fill={S(tod, '#b8a588', '#6f6250', '#584e40')} />
      <rect x={800} y={1378} width={580} height={F - 1378} fill={wood(tod)} />
      {Array.from({ length: 9 }, (_, k) => <rect key={k} x={820 + k * 64} y={1378} width={3} height={F - 1394} fill="#000" opacity={0.15} />)}
      <rect x={830} y={1196} width={250} height={164} rx={6} fill={S(tod, '#b9c4cc', '#5d6670', '#4d555e')} opacity={0.55} />
      <rect x={830} y={1196} width={250} height={164} rx={6} fill="none" stroke={pal.trim} strokeWidth={6} />
      <rect x={836} y={1276} width={238} height={5} fill={pal.trim} />
      {Array.from({ length: 8 }, (_, k) => <ellipse key={k} cx={866 + (k % 4) * 58} cy={k < 4 ? 1264 : 1344} rx={22} ry={12} fill={['#b48d5e', '#c9a66e', '#a5805a'][k % 3]} />)}
      <rect x={1100} y={1300} width={100} height={60} rx={6} fill="#3a3f46" />
      <path d="M 1108 1300 L 1118 1258 L 1190 1258 L 1190 1300 Z" fill="#2a2d32" />
      {/* The owner at the board, chalk in hand. */}
      <Fig x={ox} y={F + 20} s={s} apron face={-1} tone="#6f757e">
        <Arm to={hand} tone="#6f757e" />
        <rect x={hand[0] - 1.5} y={hand[1] - 4} width={3} height={6} fill={done ? C.orange : chalk} />
      </Fig>
      {/* Foreground: a café table with a coffee, two chairs, a plant. */}
      <rect x={200} y={1820} width={260} height={14} rx={6} fill={wood(tod)} />
      <rect x={322} y={1834} width={16} height={180} fill="#2a2d32" />
      <rect x={270} y={2006} width={120} height={10} fill="#2a2d32" />
      <rect x={300} y={1784} width={36} height={36} rx={4} fill="#e6e3dc" />
      <Steam x={310} y={1776} frame={frame + 30} n={2} h={60} />
      {[120, 540].map((x, k) => <g key={x}><rect x={x - 40} y={1880} width={80} height={10} fill="#3a3f46" /><rect x={x + (k ? 32 : -40)} y={1760} width={8} height={260} fill="#3a3f46" /><rect x={x - 36} y={1890} width={6} height={130} fill="#3a3f46" /><rect x={x + 30} y={1890} width={6} height={130} fill="#3a3f46" /></g>)}
      <rect x={880} y={1900} width={140} height={140} fill={pal.trim} />
      {[0, 1, 2, 3, 4].map((k) => <ellipse key={k} cx={950 + Math.cos(k * 1.4) * 50} cy={1860 - k * 34} rx={28} ry={64} fill={pal.tree[k % 3]} transform={`rotate(${-40 + k * 20 + Math.sin(frame / 40 + k) * 2} 950 1900)`} />)}
    </g>
  );
}

// ------------------------------------------------------------------ salons

/** A mirror ringed with bulbs. */
function BulbMirror({ x, y, w, h, tod }: { x: number; y: number; w: number; h: number; tod: Tod }) {
  const bulbs: [number, number][] = [];
  for (let bx = x + 20; bx <= x + w - 20; bx += 56) bulbs.push([bx, y - 14]);
  for (let by = y + 40; by <= y + h - 20; by += 64) { bulbs.push([x - 14, by]); bulbs.push([x + w + 14, by]); }
  return (
    <g>
      <rect x={x - 30} y={y - 30} width={w + 60} height={h + 50} rx={10} fill="#3a3f46" />
      <rect x={x} y={y} width={w} height={h} fill={S(tod, '#b7c0c6', '#6e7780', '#5f6870')} />
      <path d={`M ${x + w * 0.1} ${y + h} L ${x + w * 0.45} ${y} L ${x + w * 0.6} ${y} L ${x + w * 0.25} ${y + h} Z`} fill="#fff" opacity={0.12} />
      <path d={`M ${x + w * 0.62} ${y + h} L ${x + w * 0.9} ${y} L ${x + w * 0.95} ${y} L ${x + w * 0.67} ${y + h} Z`} fill="#fff" opacity={0.08} />
      {bulbs.map(([bx, by], k) => <g key={k}><Glow x={bx} y={by} rx={40} ry={40} o={0.8} /><circle cx={bx} cy={by} r={12} fill="#f3e6c4" /></g>)}
    </g>
  );
}

/** Checker floor tiles. */
function Checker({ y0, a, b, size = 120 }: { y0: number; a: string; b: string; size?: number }) {
  const cells: React.ReactElement[] = [];
  for (let r = 0; y0 + r * size < 2320; r++) for (let c = 0; c < Math.ceil(1680 / size); c++) if ((r + c) % 2) cells.push(<rect key={`${r}-${c}`} x={-300 + c * size} y={y0 + r * size} width={size} height={size} fill={b} />);
  return <g><rect x={-300} y={y0} width={1680} height={2320 - y0} fill={a} />{cells}</g>;
}

/** A stylist cutting a client's hair in front of a big mirror with bulbs. */
function SalonChair({ frame, pal, tod, kit }: SetProps) {
  const F = 1460;
  const wall = S(tod, '#8d9196', '#4c5056', '#3e4247');
  const hair = '#4a3f38';
  const open = Math.abs(Math.sin(frame / 3)) * 22;
  const sway = Math.sin(frame / 30) * 6;
  const sciss: [number, number] = [592, 1206 + Math.sin(frame / 14) * 6];
  const hand: [number, number] = [(sciss[0] - (680 + sway)) / 3.4, (sciss[1] - (F + 10)) / 3.4];
  return (
    <g>
      <Room pal={pal} wall={wall} floor={F} />
      <Checker y0={F} a={S(tod, '#8e8f8d', '#4c4d4f', '#3d3f42')} b={S(tod, '#5e5f60', '#333436', '#2a2c2e')} />
      <rect x={-300} y={F} width={1680} height={140} fill="url(#shade)" opacity={0.5} />
      <rect x={-300} y={-400} width={1680} height={740} fill="#000" opacity={0.08} />
      <Sign x={300} y={410} w={480} h={76} text={kit.brand.slice(0, 20)} bg={pal.trim} fg={pal.sign} />
      <StreetWindow x={20} y={600} w={200} h={300} pal={pal} frame={frame} tod={tod} />
      {/* Hood dryer with a client under it. */}
      <rect x={60} y={1290} width={120} height={20} rx={6} fill="#3a3f46" />
      <rect x={160} y={1060} width={12} height={F - 1060} fill="#3a3f46" />
      <Fig x={100} y={F} s={3.2} pose="sit" face={1} tone="#8a9099" />
      <path d="M 50 1210 Q 50 1110 120 1110 Q 190 1110 190 1210 Z" fill={S(tod, '#c9ccd1', '#7d838a', '#6a7077')} />
      <rect x={110} y={1060} width={66} height={14} rx={6} fill="#3a3f46" />
      {/* The station: mirror with bulbs, shelf of products, the chair. */}
      <BulbMirror x={300} y={600} w={480} h={550} tod={tod} />
      <rect x={270} y={1150} width={540} height={18} fill={wood(tod)} />
      <rect x={290} y={1168} width={500} height={F - 1168} fill={S(tod, '#6a6e73', '#3a3d42', '#2f3236')} />
      {[310, 350, 390, 700, 740].map((x, k) => <rect key={x} x={x} y={1150 - 40 - (k % 2) * 16} width={26} height={40 + (k % 2) * 16} rx={6} fill={['#d8d1c0', '#b7c4cf', '#cfc8b8', '#9aa6b0', '#e6e3dc'][k]} />)}
      <path d="M 620 1150 l 0 -30 l 40 0 l 10 -14 l 40 0 l 0 28 l -40 0 l 0 16 z" fill="#2f3338" />
      <rect x={470} y={1300} width={22} height={90} rx={4} fill="#2a2d32" />
      <rect x={588} y={1300} width={22} height={90} rx={4} fill="#2a2d32" />
      <rect x={520} y={1400} width={40} height={50} fill="#5a6068" />
      <ellipse cx={540} cy={F - 4} rx={80} ry={12} fill="#2a2d32" />
      <rect x={490} y={1430} width={100} height={8} rx={4} fill="#5a6068" />
      {/* The client in the chair: back of the head, the cape. */}
      <rect x={530} y={1246} width={20} height={20} fill={SKIN} />
      <path d="M 506 1262 L 574 1262 L 620 1420 L 460 1420 Z" fill={S(tod, '#4f5d6a', '#36404a', '#2e363f')} />
      <circle cx={540} cy={1220} r={33} fill={SKIN} />
      <path d="M 507 1226 A 33 33 0 1 1 573 1226 Q 540 1244 507 1226 Z" fill={hair} />
      {/* Clippings falling. */}
      {[0, 1, 2, 3, 4, 5].map((k) => {
        const p = (frame / 34 + k / 6) % 1;
        return <rect key={k} x={562 + k * 6 + Math.sin(p * 8 + k) * 8} y={1220 + p * 230} width={2.5} height={10} fill={hair} transform={`rotate(${p * 200 + k * 40} ${563 + k * 6} ${1225 + p * 230})`} opacity={1 - p * 0.4} />;
      })}
      {Array.from({ length: 14 }, (_, k) => <rect key={k} x={470 + hash(k) * 160} y={F - 2 + hash(k + 3) * 18} width={10} height={2.5} fill={hair} transform={`rotate(${hash(k + 9) * 180} ${475 + hash(k) * 160} ${F + hash(k + 3) * 18})`} />)}
      {/* The stylist with scissors. */}
      <Fig x={680 + sway} y={F + 10} s={3.4} face={-1} tone="#6f757e">
        <Arm to={hand} tone="#6f757e" />
      </Fig>
      <g transform={`translate(${sciss[0]} ${sciss[1]})`}>
        <path d={`M 0 0 L -30 ${-4}`} stroke="#d5d8dc" strokeWidth={4} strokeLinecap="round" transform={`rotate(${-open / 2})`} />
        <path d={`M 0 0 L -30 ${4}`} stroke="#d5d8dc" strokeWidth={4} strokeLinecap="round" transform={`rotate(${open / 2})`} />
        <circle cx={8} cy={-6} r={7} fill="none" stroke={C.orange} strokeWidth={4} />
        <circle cx={8} cy={8} r={7} fill="none" stroke={C.orange} strokeWidth={4} />
      </g>
      {/* The next station, empty. */}
      <BulbMirror x={990} y={620} w={420} h={530} tod={tod} />
      <rect x={960} y={1150} width={480} height={18} fill={wood(tod)} />
      <rect x={1150} y={1300} width={22} height={90} rx={4} fill="#2a2d32" />
      <rect x={1268} y={1300} width={22} height={90} rx={4} fill="#2a2d32" />
      <rect x={1160} y={1180} width={120} height={150} rx={14} fill="#2f3338" />
      <rect x={1160} y={1330} width={120} height={50} rx={8} fill="#3a3f46" />
      <rect x={1200} y={1380} width={40} height={70} fill="#5a6068" />
      <ellipse cx={1220} cy={F - 4} rx={80} ry={12} fill="#2a2d32" />
      {/* Foreground: a styling cart, a broom with a little pile of hair, a plant. */}
      <g transform="translate(820 1760)">
        {[0, 1, 2].map((k) => <rect key={k} x={0} y={-180 + k * 70} width={130} height={10} rx={4} fill="#3a3f46" />)}
        <rect x={0} y={-180} width={8} height={200} fill="#3a3f46" />
        <rect x={122} y={-180} width={8} height={200} fill="#3a3f46" />
        {[0, 1, 2, 3].map((k) => <rect key={k} x={10 + k * 28} y={-212} width={20} height={32} rx={5} fill={['#d8d1c0', '#b7c4cf', '#cfc8b8', '#9aa6b0'][k]} />)}
        {[0, 1, 2].map((k) => <rect key={k} x={14 + k * 36} y={-130} width={30} height={6} rx={2} fill="#2a2d32" />)}
        <circle cx={14} cy={28} r={10} fill="#2a2d32" /><circle cx={116} cy={28} r={10} fill="#2a2d32" />
      </g>
      <line x1={320} y1={1600} x2={420} y2={1900} stroke={wood(tod)} strokeWidth={10} />
      <path d="M 390 1890 L 450 1880 L 470 1930 L 400 1940 Z" fill="#5a6068" />
      <path d="M 470 1940 Q 520 1910 580 1940 Z" fill={hair} />
      <rect x={-200} y={1980} width={150} height={150} fill={pal.trim} />
      {[0, 1, 2, 3, 4].map((k) => <ellipse key={k} cx={-125 + Math.cos(k * 1.4) * 50} cy={1940 - k * 34} rx={28} ry={70} fill={pal.tree[k % 3]} transform={`rotate(${-40 + k * 20 + Math.sin(frame / 40 + k) * 2} -125 1980)`} />)}
    </g>
  );
}

/** A salon front desk: the appointment book open, nobody at the desk, empty waiting chairs, the phone lighting up. */
function SalonDesk({ frame, pal, tod, kit, fx, hour }: SetProps) {
  const F = 1460;
  const ring = fx === 'ring';
  const wall = S(tod, '#8d9196', '#4c5056', '#3e4247');
  const pulse = 0.5 + 0.5 * Math.sin(frame / 5);
  const desk = S(tod, '#b9b2a6', '#6a655e', '#575249');
  const cushion = S(tod, '#a39a8c', '#736b60', '#655e55');
  return (
    <g>
      <Room pal={pal} wall={wall} floor={F} floorFill={wood(tod)} />
      <FloorLines y0={F} step={64} seam={240} o={0.14} />
      <rect x={-300} y={-400} width={1680} height={740} fill="#000" opacity={0.08} />
      {[430, 980].map((x) => <Pendant key={x} x={x} y={360} o={0.7} />)}
      <StreetWindow x={-260} y={640} w={310} h={480} pal={pal} frame={frame} tod={tod} van={{ kind: 'car', tint: '#c9ccd1' }} />
      <Sign x={150} y={560} w={560} h={90} text={kit.brand.slice(0, 20)} bg={pal.trim} fg={pal.sign} />
      {/* Art and a shelf of products behind the desk. */}
      {[190, 490].map((x, k) => <g key={x}><rect x={x} y={720} width={200} height={260} fill="#3a3f46" /><rect x={x + 14} y={734} width={172} height={232} fill={S(tod, '#a7aeb3', '#5c636a', '#4c5359')} /><circle cx={x + 100} cy={850} r={50 + k * 10} fill={pal.tree[k]} opacity={0.8} /></g>)}
      <g transform="translate(-130 0)">
      {[0, 1, 2].map((r) => (
        <g key={r}>
          <rect x={950} y={780 + r * 130} width={400} height={12} fill={wood(tod)} />
          {Array.from({ length: 7 }, (_, k) => <rect key={k} x={966 + k * 54} y={780 + r * 130 - 50 - (k % 2) * 14} width={32} height={50 + (k % 2) * 14} rx={7} fill={['#d8d1c0', '#b7c4cf', '#cfc8b8', '#9aa6b0', '#e6e3dc'][(k + r) % 5]} />)}
        </g>
      ))}
      </g>
      <Clock x={1000} y={560} r={40} hour={hour} frame={frame} />
      {/* The desk: monitor, appointment book, phone. */}
      <g transform="translate(-150 0)">
      <rect x={300} y={1100} width={80} height={110} rx={6} fill="#2a2d32" />
      <rect x={330} y={1210} width={20} height={14} fill="#2a2d32" />
      <rect x={270} y={1224} width={620} height={22} rx={4} fill={S(tod, '#d9d4ca', '#8f8a80', '#77736b')} />
      <rect x={290} y={1246} width={580} height={F - 1246} fill={desk} />
      <rect x={290} y={1246} width={580} height={10} fill="#000" opacity={0.15} />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={330 + k * 140} y={1280} width={100} height={F - 1320} rx={6} fill="none" stroke="#000" strokeOpacity={0.12} strokeWidth={4} />)}
      <path d="M 410 1224 L 530 1224 L 528 1188 L 422 1180 Z" fill={PAPER} />
      <path d="M 530 1224 L 650 1224 L 638 1180 L 532 1188 Z" fill={PAPER} />
      <rect x={528} y={1186} width={4} height={38} fill="#000" opacity={0.2} />
      {Array.from({ length: 5 }, (_, k) => <g key={k}><line x1={430 + k * 1.5} y1={1192 + k * 6} x2={522} y2={1194 + k * 6} stroke="#8f8a80" strokeWidth={2} /><line x1={538} y1={1194 + k * 6} x2={630 - k * 1.5} y2={1192 + k * 6} stroke="#8f8a80" strokeWidth={2} /></g>)}
      {[0, 2, 3].map((k) => <rect key={k} x={440 + (k % 2) * 110} y={1191 + k * 6} width={40} height={5} fill={['#b7c4cf', '#d8c9a8', '#c4b6c9', '#b7c4cf'][k]} />)}
      <line x1={660} y1={1220} x2={720} y2={1206} stroke="#2a2d32" strokeWidth={5} strokeLinecap="round" />
      {!ring && <circle cx={760} cy={1160} r={70 + 20 * pulse} fill="url(#screenglow)" />}
      <rect x={742} y={1206} width={50} height={18} rx={4} fill="#3a3f46" />
      <DeskPhone x={730} y={1108} frame={frame} ring={ring} scale={0.7} angle={-10} />
      {!ring && <rect x={741} y={1116} width={47} height={93} rx={6} fill="#9fd0ff" opacity={0.25 + 0.35 * pulse} transform="rotate(-10 730 1108)" />}
      <rect x={820} y={1180} width={40} height={44} rx={4} fill={pal.trim} />
      {[0, 1, 2].map((k) => <ellipse key={k} cx={830 + k * 12} cy={1150 - k * 16} rx={10} ry={6} fill="#e6dce6" />)}
      <line x1={840} y1={1180} x2={846} y2={1120} stroke={pal.tree[0]} strokeWidth={3} />
      </g>
      {/* Empty waiting chairs. */}
      {[830, 970, 1110].map((x) => (
        <g key={x}>
          <rect x={x - 56} y={1190} width={112} height={140} rx={12} fill={cushion} />
          <rect x={x - 62} y={1320} width={124} height={40} rx={10} fill={cushion} />
          <rect x={x - 62} y={1320} width={124} height={8} fill="#000" opacity={0.12} />
          <rect x={x - 54} y={1360} width={8} height={100} fill="#2a2d32" />
          <rect x={x + 46} y={1360} width={8} height={100} fill="#2a2d32" />
        </g>
      ))}
      {/* Foreground: a coffee table with magazines, a plant, a coat stand. */}
      <rect x={760} y={1800} width={380} height={18} rx={4} fill={wood(tod)} />
      {[780, 1110].map((x) => <rect key={x} x={x} y={1818} width={12} height={140} fill="#2a2d32" />)}
      {[0, 1, 2].map((k) => <rect key={k} x={820 + k * 20} y={1790 - k * 8} width={120} height={8} fill={['#b7c4cf', '#d8c9a8', '#cfc8b8'][k]} />)}
      <rect x={1020} y={1760} width={40} height={40} rx={4} fill="#e6e3dc" />
      <rect x={-140} y={1900} width={150} height={150} fill={pal.trim} />
      {[0, 1, 2, 3, 4].map((k) => <ellipse key={k} cx={-65 + Math.cos(k * 1.4) * 50} cy={1860 - k * 34} rx={28} ry={70} fill={pal.tree[k % 3]} transform={`rotate(${-40 + k * 20 + Math.sin(frame / 40 + k) * 2} -65 1900)`} />)}
      <rect x={196} y={1500} width={10} height={480} fill="#2a2d32" />
      <rect x={150} y={1974} width={100} height={10} rx={4} fill="#2a2d32" />
      <path d="M 170 1520 L 232 1520 L 250 1680 L 152 1680 Z" fill={S(tod, '#7a6a58', '#4a4037', '#3a322b')} />
    </g>
  );
}

// ------------------------------------------------------------------ gyms

/** A treadmill (side-on, facing right) with someone running on it. */
function Treadmill({ x, floor, frame, k, tone, tod }: { x: number; floor: number; frame: number; k: number; tone: string; tod: Tod }) {
  const ph = frame / 2.1 + k * 1.3;
  const bob = Math.abs(Math.sin(ph)) * 6;
  const belt = (frame * 6) % 40;
  return (
    <g>
      <rect x={x} y={floor - 34} width={240} height={24} rx={6} fill="#2a2d32" />
      <rect x={x + 200} y={floor - 52} width={56} height={42} rx={8} fill="#3a3f46" />
      {Array.from({ length: 7 }, (_, i) => <rect key={i} x={x + 10 + ((i * 40 - belt + 400) % 200)} y={floor - 34} width={14} height={3} fill="#5a6068" />)}
      <rect x={x + 6} y={floor - 10} width={16} height={10} fill="#2a2d32" />
      <path d={`M ${x + 240} ${floor - 40} L ${x + 258} ${floor - 236}`} stroke={metal(tod)} strokeWidth={12} strokeLinecap="round" />
      <path d={`M ${x + 150} ${floor - 150} L ${x + 250} ${floor - 158}`} stroke={metal(tod)} strokeWidth={8} strokeLinecap="round" />
      <rect x={x + 220} y={floor - 262} width={66} height={36} rx={6} fill="#2f3338" />
      <rect x={x + 228} y={floor - 256} width={40} height={20} rx={3} fill="#9fb6cc" opacity={0.6 + 0.3 * Math.sin(frame / 8 + k)} />
      <Fig x={x + 110} y={floor - 34 - bob} s={3} pose="walk" phase={ph} face={1} tone={tone}>
        <Arm to={[10 + Math.sin(ph) * 8, -40]} tone={tone} />
      </Fig>
    </g>
  );
}

/** A gym floor: treadmills with runners, a lifter pressing in the rack, a wall of dumbbells, someone curling. */
function GymFloor({ frame, pal, tod, kit }: SetProps) {
  const F = 1440;
  const press = (1 - Math.cos(frame / 16)) / 2;
  const barY = F - 54 * 3.3 + 8 - press * 100;
  const curl = (1 - Math.cos(frame / 12)) / 2;
  const sip = Math.max(0, Math.sin(frame / 40));
  const plate = '#2a2d32';
  return (
    <g>
      <Room pal={pal} floor={F} floorFill={S(tod, '#3c3f42', '#25272a', '#1d1f21')} />
      <FloorLines y0={F} step={110} seam={110} o={0.2} />
      <rect x={-300} y={-400} width={1680} height={720} fill="#000" opacity={0.12} />
      <Strips xs={[160, 760, 1260]} y={310} tod={tod} />
      <StreetWindow x={20} y={400} w={480} h={240} pal={pal} frame={frame} tod={tod} van={{ kind: 'car', tint: '#c9ccd1' }} />
      <StreetWindow x={580} y={400} w={480} h={240} pal={pal} frame={frame + 90} tod={tod} />
      <rect x={-300} y={690} width={1680} height={90} fill={pal.trim} />
      <text x={540} y={752} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={Math.min(52, 900 / Math.max(6, kit.brand.length * 0.8))} letterSpacing={8} fill={pal.sign}>{kit.brand.slice(0, 22)}</text>
      {/* The mirror wall. */}
      <rect x={-300} y={820} width={1680} height={F - 830} fill={S(tod, '#8d969d', '#4a5259', '#3d444b')} />
      {Array.from({ length: 8 }, (_, k) => <rect key={k} x={-300 + k * 240} y={820} width={4} height={F - 830} fill="#000" opacity={0.2} />)}
      {[0, 1, 2].map((k) => <path key={k} d={`M ${-100 + k * 560} ${F - 10} L ${100 + k * 560} 820 L ${180 + k * 560} 820 L ${-20 + k * 560} ${F - 10} Z`} fill="#fff" opacity={0.06} />)}
      {/* Treadmills. */}
      <Treadmill x={10} floor={F} frame={frame} k={0} tone="#7a8089" tod={tod} />
      <Treadmill x={300} floor={F} frame={frame} k={1} tone="#6f757e" tod={tod} />
      {/* The rack and the lifter pressing. */}
      <rect x={642} y={F - 420} width={16} height={420} fill="#3a3f46" />
      <rect x={890} y={F - 420} width={16} height={420} fill="#3a3f46" />
      <rect x={636} y={F - 430} width={276} height={16} fill="#3a3f46" />
      <rect x={620} y={F - 12} width={310} height={12} fill="#3a3f46" />
      {[658, 870].map((x) => <rect key={x} x={x} y={F - 200} width={20} height={8} fill="#5a6068" />)}
      <Fig x={774} y={F} s={3.3} face={1} tone="#6f757e">
        <Arm to={[-12, (barY - F) / 3.3]} from={[-6, -53]} tone="#6f757e" bend={-2} />
        <Arm to={[12, (barY - F) / 3.3]} from={[6, -53]} tone="#6f757e" bend={-2} />
      </Fig>
      <rect x={650} y={barY - 4} width={248} height={8} rx={3} fill="#8f949b" />
      {[672, 852].map((x) => <rect key={x} x={x} y={barY - 46} width={24} height={92} rx={6} fill={plate} />)}
      {[698, 844].map((x) => <rect key={x} x={x} y={barY - 10} width={6} height={20} fill={C.orange} />)}
      {/* Dumbbell rack. */}
      {[F - 130, F - 66].map((y) => <rect key={y} x={940} y={y} width={440} height={12} fill="#3a3f46" />)}
      <rect x={950} y={F - 130} width={12} height={130} fill="#3a3f46" />
      <rect x={1360} y={F - 130} width={12} height={130} fill="#3a3f46" />
      {[F - 130, F - 66].map((y, r) => Array.from({ length: 6 }, (_, k) => (
        <g key={`${r}-${k}`}>
          <rect x={968 + k * 66} y={y - 28 + r * 4} width={16} height={28 - r * 4} rx={3} fill={plate} />
          <rect x={984 + k * 66} y={y - 16} width={20} height={5} fill="#8f949b" />
          <rect x={1004 + k * 66} y={y - 28 + r * 4} width={16} height={28 - r * 4} rx={3} fill={plate} />
        </g>
      )))}
      {/* Someone curling in front of the rack. */}
      <Fig x={1060} y={F + 70} s={3.2} face={-1} tone="#8a9099">
        <Arm to={[-6, -30 - curl * 26]} tone="#8a9099" bend={6} />
        <rect x={-14} y={-34 - curl * 26} width={16} height={6} rx={2} fill={plate} />
      </Fig>
      {/* Foreground: a bench with someone taking a break, a plate tree, kettlebells, a medicine ball. */}
      <rect x={230} y={1730} width={340} height={26} rx={10} fill="#2f3338" />
      {[260, 520].map((x) => <rect key={x} x={x} y={1756} width={20} height={70} fill="#3a3f46" />)}
      <Fig x={380} y={1826} s={3.2} pose="sit" face={1} tone="#7d838c">
        <Arm to={[10, -60 - sip * 10]} tone="#7d838c" bend={8} />
        <rect x={7} y={-78 - sip * 10} width={7} height={18} rx={2} fill="#9fb6cc" transform={`rotate(${-sip * 40} 10 ${-62 - sip * 10})`} />
      </Fig>
      <rect x={846} y={1640} width={12} height={220} fill="#3a3f46" />
      <rect x={790} y={1852} width={124} height={12} fill="#3a3f46" />
      {[0, 1, 2].map((k) => <circle key={k} cx={852} cy={1700 + k * 56} r={50 - k * 6} fill={plate} stroke="#3a3f46" strokeWidth={3} />)}
      {[-200, -70, 60].map((x, k) => (
        <g key={x}>
          <circle cx={x} cy={1990} r={44 - k * 4} fill={plate} />
          <path d={`M ${x - 24} ${1960 + k * 3} Q ${x} ${1920 + k * 4} ${x + 24} ${1960 + k * 3}`} stroke={plate} strokeWidth={10} fill="none" />
        </g>
      ))}
      <circle cx={1100} cy={1960} r={60} fill="#4a4f57" />
      <path d="M 1046 1940 Q 1100 1960 1154 1940" stroke="#2a2d32" strokeWidth={4} fill="none" />
      <rect x={560} y={2040} width={420} height={24} rx={10} fill={S(tod, '#4f5d6a', '#36404a', '#2e363f')} />
    </g>
  );
}

/** A spin bike and its rider, drawn in a Fig's units (rider faces +x before `face` flips it). */
function SpinBike({ x, y, s = 3, face = 1, frame, ph = 0, tone = '#7a8089', lead = false }: { x: number; y: number; s?: number; face?: 1 | -1; frame: number; ph?: number; tone?: string; lead?: boolean }) {
  const a = frame * 0.32 + ph;
  const hip: [number, number] = [-12, -43];
  const leg = (ang: number, col: string) => {
    const px = 7 * Math.cos(ang);
    const py = -18 + 7 * Math.sin(ang);
    const dx = px - hip[0];
    const dy = py - hip[1];
    const len = Math.hypot(dx, dy);
    const d = Math.min(33.5, len);
    const h = Math.sqrt(Math.max(0, 17.5 * 17.5 - (d / 2) * (d / 2)));
    let nx = -dy / len;
    let ny = dx / len;
    if (nx < 0) { nx = -nx; ny = -ny; }
    const kx = hip[0] + dx / 2 + nx * h;
    const ky = hip[1] + dy / 2 + ny * h;
    return <path d={`M ${hip[0]} ${hip[1]} L ${kx} ${ky} L ${px} ${py}`} stroke={col} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
  };
  const bob = Math.sin(a * 2) * 0.6;
  const wave = Math.sin(frame / 8);
  return (
    <g transform={`translate(${x} ${y}) scale(${s * face} ${s})`}>
      <g opacity={0.8}>{leg(a + Math.PI, '#4a4f57')}</g>
      <path d="M -30 -1 L 32 -1" stroke="#2a2d32" strokeWidth={4} strokeLinecap="round" />
      <path d="M -24 -1 L -12 -40 M -12 -30 L 22 -16 M 22 -18 L 26 -50" stroke="#3a3f46" strokeWidth={4} strokeLinecap="round" fill="none" />
      <circle cx={22} cy={-18} r={12} fill="#2a2d32" />
      <circle cx={22} cy={-18} r={12} fill="none" stroke="#5a6068" strokeWidth={1.5} />
      <line x1={22} y1={-18} x2={22 + 10 * Math.cos(a * 3)} y2={-18 + 10 * Math.sin(a * 3)} stroke="#5a6068" strokeWidth={1.5} />
      <ellipse cx={-12} cy={-42} rx={8} ry={2.5} fill="#26292e" />
      <path d="M 22 -52 L 34 -50" stroke="#3a3f46" strokeWidth={3.5} strokeLinecap="round" />
      <g transform={`translate(0 ${bob})`}>
        <path d={`M -12 -46 L 4 -66`} stroke={tone} strokeWidth={20} strokeLinecap="round" />
        <circle cx={10} cy={-78} r={9.5} fill={SKIN} />
        {lead && <path d="M 17 -82 Q 21 -76 17 -71" stroke={C.orange} strokeWidth={1.8} fill="none" strokeLinecap="round" />}
        {lead ? (
          <>
            <path d={`M 4 -64 L ${8 + wave * 4} -86 L ${10 + wave * 6} -100`} stroke={tone} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={10 + wave * 6} cy={-100} r={3} fill={SKIN} />
          </>
        ) : null}
        <path d="M 4 -64 L 30 -51" stroke={tone} strokeWidth={5} strokeLinecap="round" />
        <circle cx={30} cy={-51} r={3} fill={SKIN} />
      </g>
      {leg(a, tone)}
    </g>
  );
}

/** A fitness class: the instructor on a platform at the front, two rows of riders on spin bikes. */
function FitnessClass({ frame, pal, tod, kit }: SetProps) {
  const F = 1420;
  const F2 = 1690;
  const beat = 0.55 + 0.2 * Math.sin(frame / 7);
  const wall = S(tod, '#596068', '#2e3238', '#25292e');
  const tones = ['#7a8089', '#6f757e', '#8a9099', '#7d838c'];
  return (
    <g>
      <Room pal={pal} wall={wall} floor={F} floorFill={wood(tod)} />
      <FloorLines y0={F} step={70} seam={260} o={0.16} />
      <rect x={-300} y={-400} width={1680} height={740} fill="#000" opacity={0.15} />
      <StreetWindow x={560} y={420} w={720} h={240} pal={pal} frame={frame} tod={tod} van={{ kind: 'car', tint: '#c9ccd1' }} />
      <text x={330} y={560} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={Math.min(56, 560 / Math.max(6, kit.brand.length * 0.8))} letterSpacing={6} fill={pal.sign} opacity={0.8}>{kit.brand.slice(0, 18)}</text>
      <rect x={-300} y={780} width={1680} height={10} fill="#e9cf94" opacity={0.8} />
      <Glow x={540} y={790} rx={900} ry={120} o={beat} />
      {[100, 540, 980].map((x, k) => <g key={x}><rect x={x - 30} y={330} width={60} height={30} rx={6} fill="#2a2d32" /><Glow x={x} y={500} rx={200} ry={220} o={0.4 + 0.25 * Math.sin(frame / 9 + k * 2)} /></g>)}
      <rect x={-300} y={820} width={1680} height={F - 830} fill={S(tod, '#7d868d', '#3e464d', '#343a40')} opacity={0.6} />
      {/* The instructor on the platform. */}
      <rect x={-140} y={1300} width={540} height={F - 1300} fill={S(tod, '#4a4f56', '#2c2f34', '#25282c')} />
      <rect x={-140} y={1300} width={540} height={8} fill={S(tod, '#6a7077', '#3e434a', '#353a40')} />
      <rect x={20} y={1150} width={90} height={150} rx={8} fill="#2a2d32" />
      <circle cx={65} cy={1200} r={26} fill="#3a3f46" stroke="#1d1f22" strokeWidth={4} />
      <circle cx={65} cy={1262} r={16} fill="#3a3f46" />
      <SpinBike x={250} y={1300} s={3.1} face={1} frame={frame} tone="#4f555d" lead />
      {/* Back row, facing the instructor. */}
      {[520, 730, 940, 1150].map((x, k) => <SpinBike key={x} x={x} y={F} s={3} face={-1} frame={frame} ph={hash(k + 4) * 6} tone={tones[k]} />)}
      {[520, 730, 940, 1150].map((x) => <rect key={x} x={x - 120} y={F - 22} width={14} height={22} rx={3} fill="#9fb6cc" opacity={0.8} />)}
      {/* Front row. */}
      {[440, 650, 860, 1070, 1280].map((x, k) => <SpinBike key={x} x={x} y={F2} s={3} face={-1} frame={frame} ph={hash(k + 12) * 6} tone={tones[(k + 2) % 4]} />)}
      {[440, 650, 860, 1070].map((x, k) => <path key={x} d={`M ${x + 80} ${F2} q 20 -30 50 -6 q 10 6 0 6 z`} fill={['#d9d4ca', '#b7c4cf'][k % 2]} />)}
      {/* Foreground: a rack of rolled mats, a speaker, water bottles. */}
      <rect x={-300} y={1880} width={1680} height={14} fill="#2a2d32" />
      <rect x={-300} y={1894} width={1680} height={430} fill="#000" opacity={0.25} />
      {Array.from({ length: 9 }, (_, k) => <circle key={k} cx={-200 + k * 74} cy={1840} r={36} fill={[S(tod, '#5c6b73', '#3a454c', '#2f383e'), S(tod, '#6a7077', '#40454c', '#353a40')][k % 2]} stroke="#2a2d32" strokeWidth={4} />)}
      {Array.from({ length: 9 }, (_, k) => <circle key={k} cx={-200 + k * 74} cy={1840} r={10} fill="#2a2d32" />)}
      {[600, 640, 680].map((x) => <g key={x}><rect x={x} y={1810} width={26} height={70} rx={8} fill="#9fb6cc" opacity={0.8} /><rect x={x + 6} y={1800} width={14} height={12} fill="#3a3f46" /></g>)}
      <rect x={860} y={1700} width={200} height={180} rx={10} fill="#2a2d32" />
      <circle cx={960} cy={1770} r={52} fill="#3a3f46" stroke="#1d1f22" strokeWidth={6} />
      <circle cx={960} cy={1770} r={22 + 3 * Math.sin(frame / 3)} fill="#2a2d32" />
      <circle cx={960} cy={1850} r={16} fill="#3a3f46" />
    </g>
  );
}

// ------------------------------------------------------------------ auto detailing

/** A car in a detailing bay half covered in foam; one worker rinses, the other polishes the front fender. */
function DetailBay({ frame, pal, tod, kit }: SetProps) {
  const F = 1460;
  const tint = S(tod, '#3e5f7d', '#2b4157', '#24384a');
  const cx = 250;
  const cs = 4.6;
  const ph: [number, number] = [cx + 122 * cs + 14 * Math.cos(frame / 4), F + 20 - 34 * cs + 10 * Math.sin(frame / 4)];
  const ox = 935;
  const hand: [number, number] = [(ph[0] + 50 - ox) / 3.3, (ph[1] - (F + 30)) / 3.3];
  const wand: [number, number] = [cx + 10, 1330];
  const wx = 165;
  const wh: [number, number] = [wand[0] - 60, wand[1] + 18];
  return (
    <g>
      <Room pal={pal} floor={F} floorFill={S(tod, '#6a6e72', '#36393d', '#2b2e31')} />
      <rect x={-300} y={-400} width={1680} height={740} fill="#000" opacity={0.1} />
      <Strips xs={[160, 760, 1260]} y={320} tod={tod} />
      <Sign x={200} y={430} w={680} h={84} text={kit.brand.slice(0, 22)} bg={pal.trim} fg={pal.sign} />
      {/* The open roll-up door behind the car, the street outside. */}
      <StreetWindow x={180} y={620} w={660} h={F - 640} pal={pal} frame={frame} tod={tod} van={{ kind: 'car', tint: '#c9ccd1' }} />
      <rect x={160} y={600} width={700} height={90} fill={pal.trim} />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={160} y={612 + k * 20} width={700} height={3} fill="#000" opacity={0.25} />)}
      <rect x={150} y={600} width={20} height={F - 600} fill={pal.trim} />
      <rect x={850} y={600} width={20} height={F - 600} fill={pal.trim} />
      {/* Wall shelf of products, a hose reel. */}
      {[0, 1, 2].map((r) => (
        <g key={r}>
          <rect x={950} y={800 + r * 140} width={420} height={12} fill={metalDk(tod)} />
          {Array.from({ length: 7 }, (_, k) => (
            <g key={k}>
              <rect x={966 + k * 56} y={800 + r * 140 - 64} width={34} height={64} rx={6} fill={['#9aa6b0', '#cfc8b8', '#7d8a94', '#b7c4cf'][(k + r) % 4]} />
              {(k + r) % 3 === 0 && <path d={`M ${970 + k * 56} ${736 + r * 140} l 0 -16 l 22 0 l 8 8`} stroke="#2a2d32" strokeWidth={6} fill="none" />}
            </g>
          ))}
        </g>
      ))}
      <circle cx={0} cy={900} r={70} fill="#3a3f46" />
      <circle cx={0} cy={900} r={52} fill="none" stroke="#2a2d32" strokeWidth={14} />
      {/* Floor: wet sheen, the drain. */}
      <rect x={-300} y={F} width={1680} height={8} fill="#fff" opacity={0.06} />
      <ellipse cx={520} cy={F + 60} rx={460} ry={30} fill="#9fb6cc" opacity={0.12} />
      <rect x={440} y={F + 80} width={180} height={20} fill="#2a2d32" />
      {Array.from({ length: 8 }, (_, k) => <rect key={k} x={448 + k * 21} y={F + 84} width={10} height={12} fill="#4a4f57" />)}
      {/* The car, foamed at the back, polished at the front. */}
      <BigCar
        id="food-detail-car"
        x={cx}
        y={F + 20}
        s={cs}
        tint={tint}
        top={<g>{Array.from({ length: 9 }, (_, k) => <ellipse key={k} cx={46 + k * 6} cy={-62 + Math.sin(frame / 20 + k) * 0.3} rx={4 + hash(k) * 3} ry={2.5 + hash(k + 1) * 2} fill="#e8ebed" />)}</g>}
      >
        {Array.from({ length: 46 }, (_, k) => (
          <circle key={k} cx={2 + hash(k) * 92} cy={-62 + hash(k + 50) * 48} r={4 + hash(k + 9) * 5 + Math.sin(frame / 15 + k) * 0.4} fill="#e8ebed" opacity={0.95} />
        ))}
        {Array.from({ length: 6 }, (_, k) => {
          const p = (frame / 50 + k / 6) % 1;
          return <circle key={k} cx={10 + k * 15} cy={-40 + p * 24} r={1.8} fill="#e8ebed" opacity={1 - p} />;
        })}
        <path d={`M ${108 + Math.sin(frame / 30) * 2} -44 L 114 -44 L 104 -16 L 98 -16 Z`} fill="#fff" opacity={0.28} />
        <path d="M 124 -40 L 128 -40 L 120 -16 L 116 -16 Z" fill="#fff" opacity={0.2} />
      </BigCar>
      {/* The worker rinsing with the pressure wand. */}
      <path d={`M ${wh[0] - 16} ${wh[1] + 10} Q 60 1500 -100 1520 Q -250 1530 -300 1580`} stroke="#2a2d32" strokeWidth={6} fill="none" />
      <Fig x={wx} y={F + 30} s={3.2} face={1} cap="#4a4f57" tone="#7a8089">
        <Arm to={[(wh[0] - wx) / 3.2, (wh[1] - (F + 30)) / 3.2]} tone="#7a8089" />
      </Fig>
      <path d={`M ${wh[0] - 20} ${wh[1] + 4} L ${wand[0]} ${wand[1]}`} stroke="#2a2d32" strokeWidth={6} strokeLinecap="round" />
      {Array.from({ length: 12 }, (_, k) => {
        const p = (frame / 10 + k / 12) % 1;
        return <circle key={k} cx={wand[0] + p * 80} cy={wand[1] + (hash(k) - 0.5) * p * 90} r={3 + p * 3} fill="#bcd6e8" opacity={(1 - p) * 0.9} />;
      })}
      <ellipse cx={wand[0] + 60} cy={wand[1]} rx={50} ry={28} fill="#bcd6e8" opacity={0.15} />
      {/* The worker polishing the front fender. */}
      <Fig x={ox} y={F + 30} s={3.3} face={-1} cap="#4a4f57" tone="#6f757e">
        <Arm to={hand} tone="#6f757e" />
      </Fig>
      <g>
        <rect x={ph[0] + 6} y={ph[1] - 14} width={52} height={28} rx={8} fill="#2f3338" />
        <rect x={ph[0] + 40} y={ph[1] - 26} width={12} height={16} rx={3} fill="#2f3338" />
        <ellipse cx={ph[0] + 3} cy={ph[1]} rx={7} ry={26} fill={C.orange} />
        <path d={`M ${ph[0] + 58} ${ph[1]} Q ${ph[0] + 120} ${ph[1] + 80} ${ph[0] + 60} ${F + 40}`} stroke="#2a2d32" strokeWidth={4} fill="none" />
      </g>
      {/* Foreground: a bucket of suds, a cart of bottles, towels, coiled hose. */}
      <path d="M 200 1720 L 320 1720 L 306 1860 L 214 1860 Z" fill="#5c6b73" />
      {[0, 1, 2, 3].map((k) => <circle key={k} cx={222 + k * 26} cy={1716 - (k % 2) * 8} r={18} fill="#e8ebed" />)}
      <rect x={300} y={1700} width={40} height={24} rx={8} fill="#c9b46a" />
      <g transform="translate(560 1900)">
        {[0, 1].map((k) => <rect key={k} x={0} y={-200 + k * 110} width={260} height={12} rx={4} fill="#3a3f46" />)}
        <rect x={0} y={-200} width={10} height={210} fill="#3a3f46" />
        <rect x={250} y={-200} width={10} height={210} fill="#3a3f46" />
        {Array.from({ length: 5 }, (_, k) => <g key={k}><rect x={16 + k * 48} y={-260} width={30} height={60} rx={6} fill={['#9aa6b0', '#cfc8b8', '#7d8a94', '#b7c4cf', '#d8d1c0'][k]} /><path d={`M ${20 + k * 48} -260 l 0 -14 l 20 0 l 6 6`} stroke="#2a2d32" strokeWidth={5} fill="none" /></g>)}
        {[0, 1, 2].map((k) => <rect key={k} x={20 + k * 76} y={-128} width={64} height={38} rx={4} fill={S(tod, '#6f8fa6', '#4a6070', '#3e505d')} />)}
        <circle cx={20} cy={22} r={12} fill="#2a2d32" /><circle cx={240} cy={22} r={12} fill="#2a2d32" />
      </g>
      {[0, 1, 2].map((k) => <ellipse key={k} cx={1080} cy={1940} rx={150 - k * 30} ry={44 - k * 8} fill="none" stroke="#2a2d32" strokeWidth={10} />)}
      <rect x={-300} y={2100} width={1680} height={8} fill="#c9b46a" opacity={0.35} />
    </g>
  );
}

/** A muddy car in the driveway, its owner standing beside it with a phone. */
function DirtyCar({ frame, pal, tod, fx }: SetProps) {
  const ring = fx === 'ring';
  const mud = '#5d4b3b';
  const conc = S(tod, '#8a8c8b', '#4a4c4c', '#3a3c3c');
  const slush = S(tod, '#c9c6bf', '#77756f', '#5e5c58');
  const carX = wrap(frame * 4, -900, 500);
  const ox = 960 + Math.sin(frame / 40) * 3;
  const rp = (frame % 24) / 24;
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={1100} />
      <Clouds pal={pal} frame={frame} y={240} />
      {[0, 1, 2, 3, 4].map((k) => (
        <g key={k}>
          <rect x={-300 + k * 360} y={860 - (k % 2) * 40} width={280} height={260} fill={pal.far} />
          <path d={`M ${-320 + k * 360} ${860 - (k % 2) * 40} L ${-160 + k * 360} ${760 - (k % 2) * 40} L ${0 + k * 360} ${860 - (k % 2) * 40} Z`} fill={pal.far} />
        </g>
      ))}
      {[-200, 80].map((x, k) => (
        <g key={x} transform={`rotate(${Math.sin(frame / 40 + k) * 1.2} ${x} 1180)`}>
          <rect x={x - 8} y={1000} width={16} height={180} fill={pal.trunk} />
          <circle cx={x} cy={960} r={110} fill={pal.tree[k]} />
          <circle cx={x - 60} cy={1010} r={70} fill={pal.tree[(k + 1) % 3]} />
        </g>
      ))}
      {/* The street beyond the lawn, a car going by. */}
      <rect x={-300} y={1130} width={1680} height={80} fill={pal.road} />
      <g transform={`translate(${carX} 1206) scale(1.6)`}><Vehicle kind="pickup" x={0} y={0} dir={1} frame={frame} tint="#8a9097" lights={tod !== 'day'} /></g>
      <rect x={-300} y={1210} width={1680} height={24} fill={pal.pave} />
      <rect x={-300} y={1234} width={1680} height={1100} fill={grass(tod)} />
      {/* The house and its garage. */}
      <rect x={300} y={860} width={560} height={440} fill={pal.wall[1]} />
      <path d="M 280 860 L 580 700 L 880 860 Z" fill={pal.roof} />
      <rect x={360} y={960} width={440} height={340} fill={S(tod, '#a4a9ae', '#5d6269', '#4d5258')} />
      {Array.from({ length: 5 }, (_, k) => <rect key={k} x={360} y={960 + k * 68} width={440} height={4} fill="#000" opacity={0.15} />)}
      {Array.from({ length: 4 }, (_, k) => <rect key={k} x={384 + k * 106} y={980} width={80} height={36} fill={pal.glass} />)}
      <rect x={860} y={640} width={560} height={660} fill={pal.wall[2]} />
      <path d="M 840 640 L 1110 470 L 1420 640 Z" fill={pal.roof} />
      <Win x={930} y={740} w={150} h={170} lit={pal.lamps} pal={pal} />
      <Win x={1160} y={740} w={150} h={170} lit={false} pal={pal} />
      <rect x={1180} y={1040} width={110} height={260} fill={pal.trim} />
      {pal.lamps && <Glow x={1150} y={1060} rx={90} ry={90} o={0.8} />}
      <rect x={1144} y={1046} width={14} height={22} rx={4} fill={pal.lamps ? '#fff0c4' : '#8d9297'} />
      <rect x={1180} y={1300} width={130} height={20} fill={pal.trim} />
      <rect x={300} y={1300} width={1120} height={14} fill="#000" opacity={0.2} />
      {/* The driveway and slush along it. */}
      <rect x={110} y={1300} width={800} height={1100} fill={conc} />
      {[1560, 1900, 2240].map((y) => <rect key={y} x={110} y={y} width={800} height={4} fill="#000" opacity={0.15} />)}
      <path d="M 120 1330 Q 160 1280 230 1320 Q 260 1290 300 1330 L 300 1360 L 120 1360 Z" fill={slush} />
      <path d="M 900 1760 Q 940 1710 1000 1750 Q 1040 1720 1080 1765 L 1080 1790 L 900 1790 Z" fill={slush} />
      {Array.from({ length: 10 }, (_, k) => <circle key={k} cx={140 + hash(k) * 150} cy={1330 + hash(k + 4) * 24} r={3} fill={mud} />)}
      {/* The muddy car. */}
      <ellipse cx={510} cy={1650} rx={340} ry={14} fill={mud} opacity={0.35} />
      <BigCar id="food-dirty-car" x={150} y={1660} s={5} tint={S(tod, '#8696a4', '#4f5a64', '#414a53')}>
        <path d={`M 0 0 L 0 ${-20 - hash(60) * 8} ${Array.from({ length: 12 }, (_, k) => `Q ${k * 12 + 6} ${-30 - hash(k + 70) * 6} ${k * 12 + 12} ${-20 - hash(k + 61) * 8}`).join(' ')} L 144 0 Z`} fill={mud} opacity={0.8} />
        <path d={`M 0 0 L 0 -14 ${Array.from({ length: 12 }, (_, k) => `Q ${k * 12 + 6} ${-18 - hash(k + 90) * 4} ${k * 12 + 12} ${-12 - hash(k + 80) * 5}`).join(' ')} L 144 0 Z`} fill="#4a3c2f" opacity={0.85} />
        {[30, 112].map((wx) => Array.from({ length: 14 }, (_, k) => {
          const a = Math.PI * (1.05 + k * 0.065);
          const r = 17 + hash(k + wx) * 6;
          return <circle key={`${wx}-${k}`} cx={wx + Math.cos(a) * r} cy={-12 + Math.sin(a) * r} r={0.7 + hash(k + 5) * 1.3} fill={mud} />;
        }))}
        {Array.from({ length: 40 }, (_, k) => <circle key={k} cx={hash(k + 40) * 142} cy={-28 - hash(k + 44) * 20} r={0.4 + hash(k + 48) * 0.9} fill={mud} opacity={0.8} />)}
        {Array.from({ length: 10 }, (_, k) => <path key={k} d={`M ${5 + k * 14} -9 q 4 -2 9 -1`} stroke="#d6d1c6" strokeWidth={0.8} fill="none" opacity={0.45} />)}
        <path d="M 50 -58 L 92 -58 L 106 -44 L 38 -44 Z" fill="#6a5a48" opacity={0.45} />
        <path d="M 104 -45 L 90 -45 A 14 14 0 0 1 97 -57 Z" fill="#41474f" opacity={0.8} />
      </BigCar>
      {Array.from({ length: 6 }, (_, k) => {
        const p = (frame / 26 + k / 6) % 1;
        return <ellipse key={k} cx={190 + k * 120 + hash(k) * 40} cy={1580 + p * 76} rx={3.5} ry={5} fill={mud} opacity={1 - p * 0.6} />;
      })}
      {/* The owner, phone in hand. */}
      <Fig x={ox} y={1720} s={3.4} face={-1} phone tone="#7a8089" />
      {ring && [0, 1].map((k) => {
        const q = (rp + k * 0.5) % 1;
        return <circle key={k} cx={ox - 20} cy={1720 - 50 * 3.4} r={30 + 70 * q} fill="none" stroke={C.orange} strokeWidth={5} opacity={(1 - q) * 0.85} />;
      })}
      <rect x={1150} y={1220} width={70} height={100} rx={6} fill={S(tod, '#4f5d6a', '#36404a', '#2e363f')} />
      <rect x={1144} y={1212} width={82} height={12} rx={4} fill="#2a2d32" />
      {/* Foreground hedges and a shovel stuck in the slush. */}
      <line x1={80} y1={1700} x2={120} y2={1940} stroke={pal.trunk} strokeWidth={8} />
      <path d="M 50 1680 L 110 1680 L 104 1720 L 58 1720 Z" fill="#5c6168" />
      <rect x={-300} y={2000} width={1680} height={400} fill={pal.trunk} opacity={0.5} />
      {Array.from({ length: 9 }, (_, k) => <circle key={k} cx={-260 + k * 190} cy={2120 + (k % 2) * 30} r={90 + (k % 3) * 18} fill={pal.tree[k % 3]} />)}
    </g>
  );
}

export const FOOD_SETS: SetDef[] = [
  { id: 'restaurant_kitchen', tod: 'dusk', shots: [{ x: 540, y: 1150, z: 1.06, dx: 0.25 }, { x: 850, y: 860, z: 2.0, dx: -0.4 }, { x: 380, y: 1330, z: 1.9, dx: 0.6 }], Draw: RestaurantKitchen },
  { id: 'takeout_counter', tod: 'day', shots: [{ x: 560, y: 1160, z: 1.06, dx: 0.25 }, { x: 600, y: 1150, z: 1.9, dx: -0.5 }, { x: 600, y: 1300, z: 2.0, dx: 0.5 }], Draw: TakeoutCounter },
  { id: 'delivery_rider', tod: 'night', shots: [{ x: 540, y: 1250, z: 1.05, dx: 0.25 }, { x: 640, y: 1430, z: 1.8, dx: 0.5 }, { x: 640, y: 1400, z: 2.0, dx: -0.4 }], Draw: DeliveryRider },
  { id: 'dining_room', tod: 'dusk', shots: [{ x: 540, y: 1200, z: 1.05, dx: 0.25 }, { x: 560, y: 1440, z: 1.85, dx: 0.9 }, { x: 830, y: 1300, z: 2.1, dx: -0.5 }], Draw: DiningRoom },
  { id: 'menu_board', tod: 'day', shots: [{ x: 560, y: 1150, z: 1.06, dx: 0.25 }, { x: 420, y: 1060, z: 1.8, dx: 0.4 }, { x: 330, y: 1150, z: 2.3, dx: 0.5 }], Draw: MenuBoard },
  { id: 'salon_chair', tod: 'day', shots: [{ x: 540, y: 1150, z: 1.06, dx: 0.25 }, { x: 580, y: 1230, z: 2.0, dx: 0.4 }, { x: 560, y: 1180, z: 2.4, dx: -0.3 }], Draw: SalonChair },
  { id: 'salon_desk', tod: 'day', shots: [{ x: 560, y: 1150, z: 1.06, dx: 0.25 }, { x: 480, y: 1170, z: 2.2, dx: 0.4 }, { x: 900, y: 1220, z: 1.7, dx: -0.5 }], Draw: SalonDesk },
  { id: 'gym_floor', tod: 'day', shots: [{ x: 540, y: 1150, z: 1.06, dx: 0.25 }, { x: 780, y: 1280, z: 1.9, dx: 0.5 }, { x: 300, y: 1260, z: 1.8, dx: 0.6 }], Draw: GymFloor },
  { id: 'fitness_class', tod: 'day', shots: [{ x: 540, y: 1200, z: 1.06, dx: 0.25 }, { x: 340, y: 1200, z: 1.9, dx: 0.5 }, { x: 760, y: 1400, z: 1.7, dx: -0.6 }], Draw: FitnessClass },
  { id: 'detail_bay', tod: 'day', shots: [{ x: 540, y: 1180, z: 1.06, dx: 0.25 }, { x: 780, y: 1300, z: 2.0, dx: 0.4 }, { x: 330, y: 1300, z: 1.8, dx: -0.4 }], Draw: DetailBay },
  { id: 'dirty_car', tod: 'day', shots: [{ x: 560, y: 1250, z: 1.06, dx: 0.25 }, { x: 760, y: 1540, z: 1.8, dx: -0.5 }, { x: 560, y: 1500, z: 1.9, dx: 0.4 }], Draw: DirtyCar },
];

