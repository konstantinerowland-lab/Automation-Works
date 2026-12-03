// Second batch of sets for the "food" group (see lib/marketing/story-sets.js for what each one shows):
// pizza, coffee, bakery, food truck, bar, nails, barber, spa, personal training, a mechanic's lift.
// Same flat, muted look as the street in World.tsx: faceless people, one orange accent per set.
import type React from 'react';
import { C } from '../theme';
import { Clock, Glow, Person, Smoke, Wheel, Win, hash, type Pal, type Tod } from '../World';
import type { SetDef, SetProps } from './types';
import { Alert, Room, Sky, Steam, StreetWindow, wood } from './parts';

const S = (tod: Tod, day: string, dusk: string, night: string) => (tod === 'day' ? day : tod === 'dusk' ? dusk : night);
const SKIN = '#c9ccd1';
const PAPER = '#ece8df';
const KRAFT = '#a88a5c';
const CRUST = ['#b48d5e', '#a5805a', '#c9a66e', '#9a744c'];
const metal = (tod: Tod) => S(tod, '#9ba1a7', '#737980', '#646970');
const metalDk = (tod: Tod) => S(tod, '#73797f', '#50555c', '#464a51');
const smooth = (u: number) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); };

type PersonProps = Parameters<typeof Person>[0];

/** A person at set scale with optional headwear; children are drawn in the person's own units (head at 0,-70). */
function Fig({ x, y, s = 3, toque, cap, children, ...rest }: { x: number; y: number; s?: number; toque?: boolean; cap?: string; children?: React.ReactNode } & Omit<PersonProps, 'x' | 'y'>) {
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

/** Checker floor tiles. */
function Checker({ y0, a, b, size = 120 }: { y0: number; a: string; b: string; size?: number }) {
  const cells: React.ReactElement[] = [];
  for (let r = 0; y0 + r * size < 2320; r++) for (let c = 0; c < Math.ceil(1680 / size); c++) if ((r + c) % 2) cells.push(<rect key={`${r}-${c}`} x={-300 + c * size} y={y0 + r * size} width={size} height={size} fill={b} />);
  return <g><rect x={-300} y={y0} width={1680} height={2320 - y0} fill={a} />{cells}</g>;
}

/** A window onto the street that stays alive after dark: lit windows in the far buildings, a street lamp. */
function LitWindow({ x, y, w, h, pal, frame, tod, van }: { x: number; y: number; w: number; h: number; pal: Pal; frame: number; tod: Tod; van?: { tint?: string; kind?: 'van' | 'pickup' | 'car' } }) {
  const id = `food2-lw-${x}-${y}`;
  const night = tod !== 'day';
  const lit: React.ReactElement[] = [];
  if (night) {
    for (let k = 0; k < Math.ceil(w / 80); k++) {
      const top = y + h * 0.45 - (k % 3) * 24;
      for (let r = 0; top + 16 + r * 34 + 18 < y + h * 0.84; r++) {
        for (let c = 0; c < 2; c++) {
          if (hash(k * 31 + r * 7 + c * 3 + x * 0.1) < 0.55) lit.push(<rect key={`${k}-${r}-${c}`} x={x + k * 80 + 12 + c * 24} y={top + 16 + r * 34} width={14} height={18} fill="#e9cf94" opacity={0.85} />);
        }
      }
    }
  }
  return (
    <g>
      <StreetWindow x={x} y={y} w={w} h={h} pal={pal} frame={frame} tod={tod} van={van} />
      {night && (
        <g>
          <clipPath id={id}><rect x={x} y={y} width={w} height={h} /></clipPath>
          <g clipPath={`url(#${id})`}>
            {lit}
            <rect x={x + w * 0.28} y={y + h * 0.4} width={4} height={h * 0.5} fill="#24272c" />
            <rect x={x + w * 0.28 - 12} y={y + h * 0.4} width={28} height={6} rx={2} fill="#fff0c4" />
            <path d={`M ${x + w * 0.28 + 2} ${y + h * 0.41} L ${x + w * 0.28 - 70} ${y + h} L ${x + w * 0.28 + 74} ${y + h} Z`} fill="url(#cone)" />
            <Glow x={x + w * 0.28} y={y + h * 0.42} rx={60} ry={50} o={0.9} />
          </g>
          <rect x={x + w / 2 - 4} y={y} width={8} height={h} fill="#2f3338" />
        </g>
      )}
    </g>
  );
}

/** A potted plant with long leaves. */
function Plant({ x, y, pal, frame, s = 1 }: { x: number; y: number; pal: Pal; frame: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {[0, 1, 2, 3, 4].map((k) => <ellipse key={k} cx={Math.cos(k * 1.4) * 50} cy={-40 - k * 34} rx={28} ry={70} fill={pal.tree[k % 3]} transform={`rotate(${-40 + k * 20 + Math.sin(frame / 40 + k) * 2} 0 0)`} />)}
      <rect x={-70} y={0} width={140} height={140} fill={pal.trim} />
    </g>
  );
}

/** A bottle standing on a shelf; (x, y) is the middle of its base. */
function Bottle({ x, y, h, w, col, glow = 0 }: { x: number; y: number; h: number; w: number; col: string; glow?: number }) {
  return (
    <g>
      {glow > 0 && <Glow x={x} y={y - h * 0.4} rx={w * 1.4} ry={h * 0.6} o={glow} />}
      <rect x={x - w / 2} y={y - h * 0.62} width={w} height={h * 0.62} rx={w * 0.2} fill={col} />
      <path d={`M ${x - w / 2} ${y - h * 0.6} Q ${x - w / 2} ${y - h * 0.74} ${x - w * 0.16} ${y - h * 0.76} L ${x + w * 0.16} ${y - h * 0.76} Q ${x + w / 2} ${y - h * 0.74} ${x + w / 2} ${y - h * 0.6} Z`} fill={col} />
      <rect x={x - w * 0.15} y={y - h} width={w * 0.3} height={h * 0.26} fill={col} />
      <rect x={x - w * 0.36} y={y - h * 0.44} width={w * 0.72} height={h * 0.2} fill={PAPER} opacity={0.55} />
      <rect x={x - w / 2 + 2} y={y - h * 0.6} width={3} height={h * 0.5} fill="#fff" opacity={0.25} />
    </g>
  );
}

/** A side-on car (the street's car scaled up). */
const CAR_BODY = 'M 0 -16 L 0 -32 Q 0 -38 6 -40 L 24 -44 L 44 -62 L 96 -62 L 116 -44 L 134 -40 Q 142 -38 142 -30 L 142 -16 Z';
function BigCar({ x, y, s, tint }: { x: number; y: number; s: number; tint: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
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
      <Wheel x={30} y={-12} r={11} spin={0} />
      <Wheel x={112} y={-12} r={11} spin={40} />
    </g>
  );
}

// ------------------------------------------------------------------ food

/** A pizza shop: the cook slides a pizza into the glowing wood oven on a long peel; boxes stacked to the ceiling. */
function PizzaOven({ frame, pal, tod, kit }: SetProps) {
  const F = 1460;
  const brick = S(tod, '#8a6a58', '#55433a', '#45372f');
  const brickDk = S(tod, '#6e5446', '#43352e', '#372c26');
  const c = (frame % 170) / 170;
  const bx = c < 0.35 ? 700 - 120 * smooth(c / 0.35) : c < 0.5 ? 580 : c < 0.8 ? 580 + 120 * smooth((c - 0.5) / 0.3) : 700;
  const onPeel = c < 0.35 || c >= 0.82;
  const moving = (c < 0.35) || (c > 0.5 && c < 0.8);
  const cx = bx + 180;
  const flick = (k: number) => 0.8 + 0.25 * Math.sin(frame / 2.3 + k * 1.9);
  const pizza = (x: number, y: number, k: number) => (
    <g key={`p${k}`}>
      <ellipse cx={x} cy={y} rx={42} ry={9} fill="#d9b67c" />
      <ellipse cx={x} cy={y - 2} rx={34} ry={6} fill="#a8563f" />
      {[0, 1, 2, 3].map((i) => <circle key={i} cx={x - 22 + i * 15} cy={y - 3 + (i % 2) * 2} r={4} fill={i % 2 ? '#e6dcc2' : '#6f8a64'} />)}
    </g>
  );
  const sweep = frame / 9;
  return (
    <g>
      <Room pal={pal} floor={F} floorFill={S(tod, '#5a514a', '#332e2a', '#292522')} />
      <Checker y0={F} a={S(tod, '#5a514a', '#332e2a', '#292522')} b={S(tod, '#4c4540', '#2b2724', '#221f1c')} size={90} />
      <rect x={-300} y={-400} width={1680} height={760} fill="#000" opacity={0.12} />
      <Strips xs={[260, 1000]} y={330} tod={tod} />
      <LitWindow x={920} y={640} w={380} h={460} pal={pal} frame={frame} tod={tod} van={{ kind: 'car', tint: '#c9ccd1' }} />
      {/* The flue, the sign, the oven dome. */}
      <rect x={545} y={340} width={80} height={600} fill={metalDk(tod)} />
      <Sign x={380} y={470} w={400} h={80} text={kit.brand.slice(0, 18)} bg={pal.trim} fg={pal.sign} />
      <clipPath id="food2-dome"><path d="M 360 1320 L 360 1180 Q 360 920 585 920 Q 810 920 810 1180 L 810 1320 Z" /></clipPath>
      <path d="M 360 1320 L 360 1180 Q 360 920 585 920 Q 810 920 810 1180 L 810 1320 Z" fill={brick} />
      <g clipPath="url(#food2-dome)">
        {Array.from({ length: 12 }, (_, r) => (
          <g key={r}>
            <rect x={340} y={930 + r * 34} width={490} height={3} fill="#000" opacity={0.18} />
            {Array.from({ length: 9 }, (_, k) => <rect key={k} x={350 + k * 60 + (r % 2) * 30} y={933 + r * 34} width={3} height={31} fill="#000" opacity={0.14} />)}
          </g>
        ))}
      </g>
      <Alert x={585} y={1270} r={230} frame={frame} />
      <path d="M 494 1320 L 494 1240 Q 494 1168 585 1168 Q 676 1168 676 1240 L 676 1320 Z" fill={brickDk} />
      <clipPath id="food2-mouth"><path d="M 508 1320 L 508 1240 Q 508 1182 585 1182 Q 662 1182 662 1240 L 662 1320 Z" /></clipPath>
      <g clipPath="url(#food2-mouth)">
        <rect x={500} y={1170} width={180} height={160} fill="#24170f" />
        <Glow x={560} y={1290} rx={120} ry={80} o={1} />
        {[-2, -1, 0, 1, 2].map((i) => {
          const f = 60 * (1 - Math.abs(i) * 0.18) * flick(i);
          return (
            <g key={i}>
              <path d={`M ${530 + i * 12 - 8} 1320 Q ${530 + i * 12} ${1320 - f * 1.5} ${530 + i * 12 + 8} 1320 Z`} fill={C.orange} opacity={0.9} />
              <path d={`M ${530 + i * 12 - 4} 1320 Q ${530 + i * 12} ${1320 - f * 0.8} ${530 + i * 12 + 4} 1320 Z`} fill="#f4d58e" />
            </g>
          );
        })}
        {c >= 0.35 && c < 0.98 && pizza(610, 1314, 9)}
      </g>
      <rect x={340} y={1320} width={490} height={F - 1320} fill={brickDk} />
      <rect x={400} y={1350} width={370} height={96} fill="#1f1a16" />
      {Array.from({ length: 10 }, (_, k) => <circle key={k} cx={424 + (k % 5) * 70} cy={1424 - Math.floor(k / 5) * 40} r={20} fill={S(tod, '#8a6a4a', '#5a4632', '#4a3a2a')} stroke="#3a2c20" strokeWidth={4} />)}
      <rect x={330} y={1310} width={510} height={14} fill={S(tod, '#9a958c', '#5d5a55', '#4c4a46')} />
      {/* Boxes stacked to the ceiling. */}
      {Array.from({ length: 44 }, (_, k) => (
        <g key={k} transform={`translate(${(hash(k) - 0.5) * 10} 0)`}>
          <rect x={170} y={F - 25 - k * 25} width={170} height={25} fill={k % 2 ? KRAFT : '#b8996a'} />
          <rect x={170} y={F - 25 - k * 25} width={170} height={3} fill="#000" opacity={0.15} />
        </g>
      ))}
      {Array.from({ length: 30 }, (_, k) => <rect key={k} x={860 + (hash(k + 50) - 0.5) * 10} y={F - 25 - k * 25} width={150} height={25} fill={k % 2 ? '#b8996a' : KRAFT} stroke="#000" strokeOpacity={0.12} strokeWidth={2} />)}
      {/* The peel and the cook. */}
      <Fig x={cx} y={F + 10} s={3.3} pose={moving ? 'walk' : 'stand'} phase={frame / 5} face={-1} apron cap="#4a4f57" tone="#6f757e">
        <Arm to={[-18, -48.5]} tone="#6f757e" />
        <Arm to={[-27, -48]} tone="#6f757e" from={[-4, -52]} />
      </Fig>
      <rect x={bx + 30} y={1306} width={150} height={8} rx={4} fill={S(tod, '#8a7256', '#5a4a38', '#4a3d2f')} />
      <path d={`M ${bx - 50} 1314 L ${bx + 34} 1314 L ${bx + 34} 1306 L ${bx - 44} 1308 Z`} fill={S(tod, '#c4ab84', '#8a7858', '#74654a')} />
      {onPeel && pizza(bx - 6, 1302, 1)}
      {/* Foreground: the make line with a pizza being sauced, dough balls, toppings. */}
      <rect x={-300} y={1720} width={1680} height={24} fill={metal(tod)} />
      <rect x={-300} y={1744} width={1680} height={600} fill={metalDk(tod)} />
      {[-200, 300, 800, 1300].map((x) => <rect key={x} x={x} y={1744} width={4} height={600} fill="#000" opacity={0.2} />)}
      <ellipse cx={420} cy={1712} rx={130} ry={14} fill="#d9b67c" />
      <ellipse cx={420} cy={1709} rx={112} ry={10} fill="#a8563f" />
      <g transform={`translate(${420 + Math.cos(sweep) * 60} ${1704 + Math.sin(sweep) * 4})`}>
        <ellipse cx={0} cy={0} rx={22} ry={6} fill="#8f949b" />
        <path d="M 18 -2 L 70 -70" stroke="#8f949b" strokeWidth={6} strokeLinecap="round" />
      </g>
      {[0, 1, 2, 3, 4].map((k) => <ellipse key={k} cx={620 + k * 52} cy={1702} rx={22} ry={18} fill="#e6dcc2" />)}
      {[0, 1, 2].map((k) => <g key={k}><rect x={-120 + k * 120} y={1680} width={100} height={40} rx={4} fill={metalDk(tod)} /><path d={`M ${-112 + k * 120} 1684 Q ${-70 + k * 120} 1660 ${-28 + k * 120} 1684 Z`} fill={['#6f8a64', '#e6dcc2', '#9a5a4e'][k]} /></g>)}
      <circle cx={940} cy={1700} r={22} fill="#3a3f46" /><rect x={958} y={1696} width={60} height={8} rx={4} fill="#2a2d32" />
    </g>
  );
}

/** A coffee shop counter: barista at the espresso machine, cups lined up, a line of customers. */
function CoffeeCounter({ frame, pal, tod, kit }: SetProps) {
  const F = 1440;
  const tones = ['#7a8089', '#8a9099', '#6f757e', '#7d838c'];
  const leave = 520 - ((frame * 2.2) % 900);
  const shot = (frame % 90) / 90;
  return (
    <g>
      <Room pal={pal} floor={F} floorFill={wood(tod)} />
      <FloorLines y0={F} step={64} seam={240} o={0.14} />
      <rect x={-300} y={-400} width={1680} height={760} fill="#000" opacity={0.1} />
      <LitWindow x={-260} y={620} w={380} h={560} pal={pal} frame={frame} tod={tod} van={{ kind: 'car', tint: '#c9ccd1' }} />
      <Sign x={240} y={430} w={600} h={76} text={kit.brand.slice(0, 20)} bg={pal.trim} fg={pal.sign} />
      {[240, 450, 660].map((x, b) => (
        <g key={x}>
          <rect x={x} y={540} width={190} height={210} rx={6} fill="#2a2d30" />
          {Array.from({ length: 5 }, (_, r) => <rect key={r} x={x + 20} y={568 + r * 36} width={90 + hash(r + b * 5) * 60} height={7} rx={3} fill="#b9b3a8" opacity={0.7} />)}
        </g>
      ))}
      {/* Back shelf: bags of beans and mugs. */}
      <rect x={200} y={1040} width={700} height={12} fill={wood(tod)} />
      {Array.from({ length: 8 }, (_, k) => <path key={k} d={`M ${220 + k * 84} 1040 L ${224 + k * 84} 980 L ${276 + k * 84} 980 L ${280 + k * 84} 1040 Z`} fill={k % 3 === 1 ? '#5a4a3a' : KRAFT} />)}
      {[300, 560, 820].map((x) => <Pendant key={x} x={x} y={860} o={0.7} />)}
      {/* The barista. */}
      <Fig x={540} y={F} s={3.2} face={-1} apron cap="#4a4f57" tone="#6f757e">
        <Arm to={[-24 + Math.sin(frame / 4) * 2, -50]} tone="#6f757e" />
      </Fig>
      {/* The counter and the espresso machine. */}
      <rect x={160} y={1330} width={1220} height={16} fill={S(tod, '#b8a588', '#6f6250', '#584e40')} />
      <rect x={160} y={1346} width={1220} height={F - 1346} fill={S(tod, '#5c6b73', '#3a454c', '#2f383e')} />
      {Array.from({ length: 20 }, (_, k) => <rect key={k} x={170 + k * 62} y={1346} width={3} height={F - 1346} fill="#000" opacity={0.15} />)}
      <rect x={210} y={1150} width={260} height={180} rx={10} fill={metal(tod)} />
      <rect x={210} y={1150} width={260} height={20} rx={6} fill={metalDk(tod)} />
      {[0, 1, 2, 3, 4].map((k) => <rect key={k} x={226 + k * 46} y={1124} width={32} height={26} rx={4} fill="#e6e3dc" />)}
      <rect x={226} y={1190} width={228} height={26} rx={4} fill="#2f3338" />
      <circle cx={340} cy={1203} r={8} fill={S(tod, '#9fb6cc', '#9fb6cc', '#9fb6cc')} opacity={0.6 + 0.4 * Math.sin(frame / 6)} />
      {[280, 400].map((x) => (
        <g key={x}>
          <rect x={x - 22} y={1236} width={44} height={20} rx={4} fill="#2a2d32" />
          <rect x={x + 18} y={1240} width={40} height={10} rx={5} fill="#2a2d32" />
          <rect x={x - 16} y={1296} width={32} height={34} rx={4} fill="#e6e3dc" />
          <line x1={x - 4} y1={1256} x2={x - 4} y2={1298} stroke="#5a3e2b" strokeWidth={4} strokeDasharray="8 6" strokeDashoffset={-frame * 2} opacity={shot < 0.7 ? 1 : 0} />
          <line x1={x + 4} y1={1256} x2={x + 4} y2={1298} stroke="#5a3e2b" strokeWidth={4} strokeDasharray="8 6" strokeDashoffset={-frame * 2 - 5} opacity={shot < 0.7 ? 1 : 0} />
        </g>
      ))}
      <path d="M 470 1200 L 486 1200 L 486 1280" stroke="#8f949b" strokeWidth={6} fill="none" />
      <path d="M 466 1280 L 506 1280 L 500 1330 L 472 1330 Z" fill="#c9ccd1" />
      <Steam x={478} y={1270} frame={frame} n={3} h={90} />
      {/* Cups lined up, the finished one with an orange sleeve. */}
      {Array.from({ length: 6 }, (_, k) => {
        const x = 560 + k * 44;
        const ready = k === 5;
        return (
          <g key={k}>
            {ready && <Alert x={x + 17} y={1300} r={60} frame={frame} />}
            <path d={`M ${x} 1282 L ${x + 34} 1282 L ${x + 30} 1330 L ${x + 4} 1330 Z`} fill="#e6e3dc" />
            <rect x={x - 2} y={1276} width={38} height={8} rx={3} fill={k % 2 ? '#3a3f46' : '#e6e3dc'} stroke="#b9b3a8" strokeWidth={1} />
            <rect x={x + 2} y={1298} width={30} height={14} fill={ready ? C.orange : KRAFT} />
          </g>
        );
      })}
      {[0, 1, 2, 3, 4].map((k) => <rect key={k} x={840} y={1318 - k * 10} width={34} height={10} fill="#e6e3dc" stroke="#b9b3a8" strokeWidth={1} />)}
      {/* The line of customers. */}
      {[640, 780, 920, 1060].map((x, k) => (
        <Fig key={x} x={x + Math.sin(frame / 30 + k) * 4} y={1640} s={3.1} face={-1} phone={k === 2} tone={tones[k]} />
      ))}
      <Fig x={leave} y={1720} s={3.1} pose="walk" phase={frame / 4} face={-1} tone="#8e949c">
        <Arm to={[-12, -44]} tone="#8e949c" />
        <path d="M -17 -52 L -7 -52 L -8 -38 L -16 -38 Z" fill="#e6e3dc" />
        <rect x={-17} y={-48} width={10} height={4} fill={KRAFT} />
      </Fig>
      {/* Foreground: a table and chairs, a plant. */}
      <rect x={-300} y={2000} width={1680} height={320} fill="#000" opacity={0.15} />
      <rect x={200} y={1930} width={240} height={14} rx={6} fill={wood(tod)} />
      <rect x={312} y={1944} width={16} height={200} fill="#2a2d32" />
      <rect x={290} y={1896} width={30} height={34} rx={4} fill="#e6e3dc" />
      <Steam x={298} y={1890} frame={frame + 40} n={2} h={60} />
      <Plant x={960} y={1960} pal={pal} frame={frame} />
    </g>
  );
}

/** A bakery display case full of bread and pastries, the baker behind it with a fresh tray. */
function BakeryDisplay({ frame, pal, tod, kit }: SetProps) {
  const F = 1400;
  const bx = 540 + Math.sin(frame / 40) * 24;
  const croissant = (x: number, y: number, k: number) => <path key={`c${k}`} d={`M ${x - 26} ${y} Q ${x} ${y - 36} ${x + 26} ${y} Q ${x} ${y - 14} ${x - 26} ${y} Z`} fill={CRUST[k % 4]} />;
  const loaf = (x: number, y: number, k: number, w = 70) => (
    <g key={`l${k}`}>
      <path d={`M ${x - w / 2} ${y} Q ${x - w / 2} ${y - 40} ${x} ${y - 42} Q ${x + w / 2} ${y - 40} ${x + w / 2} ${y} Z`} fill={CRUST[k % 4]} />
      {[0, 1, 2].map((i) => <path key={i} d={`M ${x - 18 + i * 14} ${y - 34} l 10 -6`} stroke="#000" strokeOpacity={0.25} strokeWidth={3} />)}
    </g>
  );
  return (
    <g>
      <Room pal={pal} floor={F} floorFill={S(tod, '#8e8f8d', '#4c4d4f', '#3d3f42')} />
      <FloorLines y0={F} step={90} seam={90} o={0.12} />
      <rect x={-300} y={-400} width={1680} height={760} fill="#000" opacity={0.1} />
      <LitWindow x={-260} y={640} w={380} h={520} pal={pal} frame={frame} tod={tod} van={{ kind: 'car', tint: '#c9ccd1' }} />
      <Sign x={260} y={500} w={560} h={80} text={kit.brand.slice(0, 20)} bg={pal.trim} fg={pal.sign} />
      {/* Bread shelves on the back wall. */}
      {[0, 1, 2].map((r) => (
        <g key={r}>
          <rect x={200} y={800 + r * 110} width={680} height={12} fill={wood(tod)} />
          {Array.from({ length: 7 }, (_, k) => loaf(250 + k * 96, 800 + r * 110, k + r * 3, 74))}
        </g>
      ))}
      {/* Deck oven glowing on the right. */}
      <rect x={920} y={780} width={360} height={F - 780} fill={metalDk(tod)} />
      {[0, 1, 2].map((k) => <g key={k}><rect x={950} y={820 + k * 170} width={300} height={110} rx={6} fill="#2a2d32" /><rect x={970} y={840 + k * 170} width={260} height={70} fill="#e0a052" opacity={0.55 + 0.1 * Math.sin(frame / 10 + k)} /><Glow x={1100} y={875 + k * 170} rx={180} ry={70} o={0.7} /></g>)}
      {[320, 760].map((x) => <Pendant key={x} x={x} y={640} o={0.7} />)}
      {/* The baker with a fresh tray. */}
      <Fig x={bx} y={F} s={3.4} face={1} apron toque tone="#7a8089">
        <Arm to={[-16, -52]} from={[-6, -53]} tone="#7a8089" />
        <Arm to={[16, -52]} from={[6, -53]} tone="#7a8089" />
      </Fig>
      <rect x={bx - 90} y={1222} width={180} height={8} rx={2} fill={metal(tod)} />
      {[0, 1, 2].map((k) => loaf(bx - 56 + k * 56, 1222, k + 1, 50))}
      <Steam x={bx - 30} y={1190} frame={frame} n={3} h={70} />
      {/* The case: glass front, three shelves of bread and pastries. */}
      <rect x={200} y={1300} width={680} height={16} fill={S(tod, '#d9d4ca', '#8f8a80', '#77736b')} />
      <rect x={200} y={1316} width={680} height={224} fill={S(tod, '#6a6e72', '#3a3d41', '#2f3235')} />
      <Glow x={540} y={1340} rx={360} ry={90} o={0.8} />
      {[1390, 1468, 1540].map((y) => <rect key={y} x={210} y={y} width={660} height={6} fill={metal(tod)} />)}
      {Array.from({ length: 10 }, (_, k) => croissant(240 + k * 64, 1388, k))}
      {Array.from({ length: 5 }, (_, k) => (
        <g key={k}>
          {k % 2 ? loaf(250 + k * 130, 1466, k, 90) : <rect x={210 + k * 130} y={1448} width={110} height={18} rx={9} fill={CRUST[(k + 2) % 4]} />}
          <circle cx={310 + k * 130} cy={1452} r={13} fill={CRUST[(k + 1) % 4]} />
          <circle cx={310 + k * 130} cy={1452} r={4} fill="#3a3530" />
        </g>
      ))}
      {Array.from({ length: 6 }, (_, k) => (
        <g key={k}>
          <rect x={224 + k * 108} y={1500} width={84} height={40} rx={3} fill={['#e6dcc2', '#c9a66e', '#d8c9c0'][k % 3]} />
          <rect x={224 + k * 108} y={1516} width={84} height={6} fill={['#a8563f', '#7a5a40', '#9a744c'][k % 3]} />
        </g>
      ))}
      <rect x={200} y={1316} width={680} height={224} fill="#cfe0ea" opacity={0.1} />
      <path d="M 260 1540 L 360 1316 L 410 1316 L 310 1540 Z" fill="#fff" opacity={0.09} />
      <rect x={200} y={1316} width={680} height={224} fill="none" stroke={metal(tod)} strokeWidth={6} />
      <rect x={196} y={1540} width={688} height={44} fill={wood(tod)} />
      {/* On top of the case: a cake stand, a basket of rolls, the order bell. */}
      <path d="M 700 1300 L 720 1280 L 780 1280 L 800 1300 Z" fill={metal(tod)} />
      <rect x={714} y={1220} width={72} height={60} rx={6} fill="#e6dcc2" />
      <rect x={714} y={1244} width={72} height={8} fill="#a8563f" />
      <path d="M 240 1300 L 250 1262 L 340 1262 L 350 1300 Z" fill={KRAFT} />
      {[0, 1, 2].map((k) => <ellipse key={k} cx={268 + k * 28} cy={1258} rx={16} ry={11} fill={CRUST[k]} />)}
      <path d="M 830 1300 Q 830 1276 848 1276 Q 866 1276 866 1300 Z" fill={C.orange} />
      <rect x={846} y={1268} width={4} height={8} fill={C.orange} />
      {/* A customer pointing at the case. */}
      <Fig x={980} y={1680} s={3.1} face={-1} tone="#8a9099">
        <Arm to={[-26, -58 + Math.sin(frame / 20) * 3]} tone="#8a9099" />
      </Fig>
      {/* Foreground: bag stack, a little table. */}
      <rect x={-300} y={1900} width={1680} height={420} fill="#000" opacity={0.12} />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={200 + k * 6} y={1860 - k * 14} width={120} height={14} fill={KRAFT} stroke="#000" strokeOpacity={0.15} strokeWidth={2} />)}
      <rect x={560} y={1880} width={240} height={14} rx={6} fill={wood(tod)} />
      <rect x={672} y={1894} width={16} height={200} fill="#2a2d32" />
      <rect x={620} y={1846} width={30} height={34} rx={4} fill="#e6e3dc" />
      {croissant(720, 1880, 2)}
    </g>
  );
}

/** A string of warm bulbs sagging between two points. */
function StringLights({ x1, y1, x2, y2, sag, frame, n, k0 = 0 }: { x1: number; y1: number; x2: number; y2: number; sag: number; frame: number; n: number; k0?: number }) {
  return (
    <g>
      <path d={`M ${x1} ${y1} Q ${(x1 + x2) / 2} ${(y1 + y2) / 2 + 2 * sag} ${x2} ${y2}`} stroke="#2a2d32" strokeWidth={3} fill="none" />
      {Array.from({ length: n - 1 }, (_, i) => {
        const u = (i + 1) / n;
        const x = x1 + (x2 - x1) * u;
        const y = y1 + (y2 - y1) * u + sag * 4 * u * (1 - u);
        const o = 0.65 + 0.35 * Math.sin(frame / 7 + (i + k0) * 1.7);
        return (
          <g key={i}>
            <Glow x={x} y={y + 8} rx={38} ry={38} o={o * 0.9} />
            <circle cx={x} cy={y + 9} r={7} fill="#f6dca0" opacity={o} />
          </g>
        );
      })}
    </g>
  );
}

/** A food truck at night: a short line at the serving window, string lights overhead. */
function FoodTruck({ frame, pal, tod, kit }: SetProps) {
  const lit = tod !== 'day';
  const body = S(tod, '#c9ccd1', '#7d838a', '#6a7077');
  const inside = lit ? '#d9bf86' : S(tod, '#8a8f95', '#8a8f95', '#8a8f95');
  const hand = (frame % 140) / 140;
  const boxX = hand < 0.5 ? 600 - 90 * smooth(hand / 0.5) : 510;
  const showBox = hand < 0.85;
  const wx = 600 + Math.sin(frame / 28) * 90;
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={1160} />
      {/* The street behind: buildings with lit windows, trees. */}
      {Array.from({ length: 6 }, (_, k) => (
        <g key={k}>
          <rect x={-300 + k * 300} y={700 + (k % 2) * 60} width={260} height={480} fill={pal.far} />
          {Array.from({ length: 4 }, (_, r) => [0, 1, 2].map((c) => <Win key={`${r}-${c}`} x={-280 + k * 300 + c * 80} y={740 + (k % 2) * 60 + r * 100} w={50} h={60} lit={hash(k * 13 + r * 5 + c) < pal.lit + 0.1} pal={pal} />))}
        </g>
      ))}
      <rect x={-300} y={1160} width={1680} height={380} fill={pal.road} />
      <rect x={-300} y={1520} width={1680} height={22} fill={pal.kerb} />
      <rect x={-300} y={1542} width={1680} height={800} fill={pal.pave} />
      {lit && <rect x={360} y={1420} width={480} height={300} fill="#e9cf94" opacity={0.06} />}
      {/* The truck. */}
      <path d="M 100 1440 L 100 1150 Q 100 1070 160 1062 L 270 1062 L 270 1440 Z" fill={body} />
      <path d="M 120 1160 Q 124 1098 168 1090 L 250 1090 L 250 1180 L 120 1180 Z" fill="#41474f" />
      {lit && <path d="M 100 1360 L -140 1320 L -140 1420 L 100 1400 Z" fill="url(#beam)" />}
      <rect x={96} y={1366} width={14} height={20} rx={4} fill={lit ? '#fff4cf' : '#e8e2c8'} />
      <rect x={260} y={860} width={640} height={580} rx={14} fill={body} />
      <rect x={260} y={860} width={640} height={22} rx={10} fill="#000" opacity={0.12} />
      <rect x={700} y={830} width={90} height={32} rx={6} fill={metalDk(tod)} />
      <Smoke x={740} y={830} frame={frame} i={1} />
      <Smoke x={760} y={830} frame={frame + 30} i={3} />
      <text x={580} y={972} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={Math.min(56, 560 / Math.max(6, kit.brand.length * 0.8))} letterSpacing={4} fill={S(tod, '#5c6168', '#3a3f46', '#30343a')}>{kit.brand.slice(0, 20)}</text>
      <rect x={300} y={1330} width={560} height={10} fill="#000" opacity={0.15} />
      <rect x={300} y={1360} width={560} height={6} fill="#000" opacity={0.15} />
      {/* The serving window: lit inside, the cook, the counter ledge, the awning. */}
      <clipPath id="food2-truckwin"><rect x={400} y={1060} width={400} height={210} /></clipPath>
      <g clipPath="url(#food2-truckwin)">
        <rect x={400} y={1060} width={400} height={210} fill={inside} />
        {lit && <Glow x={600} y={1150} rx={260} ry={140} o={1} />}
        <rect x={420} y={1100} width={360} height={8} fill={metalDk(tod)} />
        {Array.from({ length: 6 }, (_, k) => <rect key={k} x={436 + k * 58} y={1076} width={20} height={24} rx={3} fill={['#cfc8b8', '#9a5a4e', '#c9b46a'][k % 3]} />)}
        <Fig x={wx} y={1380} s={3} face={wx > 600 ? -1 : 1} apron cap="#4a4f57" tone="#6f757e">
          <Arm to={[-16, -46]} tone="#6f757e" />
        </Fig>
        <Steam x={740} y={1250} frame={frame} n={3} h={120} />
      </g>
      <rect x={392} y={1052} width={416} height={226} fill="none" stroke={metalDk(tod)} strokeWidth={10} />
      <path d="M 380 1052 L 820 1052 L 850 990 L 350 990 Z" fill={S(tod, '#8a9097', '#4f555c', '#43484e')} />
      <line x1={380} y1={1052} x2={350} y2={1110} stroke="#2a2d32" strokeWidth={4} />
      <line x1={820} y1={1052} x2={850} y2={1110} stroke="#2a2d32" strokeWidth={4} />
      <rect x={390} y={1266} width={420} height={16} fill={metal(tod)} />
      <rect x={420} y={1238} width={30} height={28} rx={4} fill="#4a4f57" />
      {[740, 766].map((x, k) => <rect key={x} x={x} y={1226} width={18} height={40} rx={5} fill={['#9a4a3e', '#c9b46a'][k]} />)}
      {/* The order going out (the one orange thing) and the line. */}
      {showBox && <rect x={boxX - 24} y={1236} width={48} height={30} rx={3} fill={C.orange} />}
      <Fig x={520} y={1570} s={3.4} face={1} tone="#7a8089">
        {hand >= 0.5 && hand < 0.85 ? <Arm to={[-3, -98]} tone="#7a8089" /> : <Arm to={[4, -86 + Math.sin(frame / 10) * 2]} tone="#7a8089" />}
      </Fig>
      {hand >= 0.85 && <rect x={496} y={1400} width={48} height={30} rx={3} fill={C.orange} />}
      <Fig x={680} y={1600} s={3.4} face={-1} phone tone="#8a9099" />
      <Fig x={820 + Math.sin(frame / 30) * 3} y={1630} s={3.4} face={-1} tone="#6f757e" />
      <Fig x={960} y={1650} s={3.4} face={-1} tone="#7d838c" />
      <Wheel x={360} y={1470} r={52} spin={0} />
      <Wheel x={790} y={1470} r={52} spin={20} />
      <Wheel x={170} y={1470} r={52} spin={50} />
      {/* String lights from the truck to the pole and off to the trees. */}
      <rect x={1130} y={780} width={14} height={1300} fill="#24272c" />
      <StringLights x1={-300} y1={760} x2={262} y2={870} sag={60} frame={frame} n={12} />
      <StringLights x1={898} y1={870} x2={1137} y2={790} sag={50} frame={frame} n={6} k0={4} />
      <StringLights x1={262} y1={870} x2={1137} y2={790} sag={170} frame={frame} n={16} k0={9} />
      {/* Foreground: a picnic table with two people eating, a bin. */}
      <rect x={60} y={1960} width={460} height={18} fill={wood(tod)} />
      <rect x={100} y={2040} width={380} height={14} fill={wood(tod)} />
      <path d="M 120 1978 L 90 2120 M 460 1978 L 490 2120" stroke={wood(tod)} strokeWidth={12} />
      <Fig x={180} y={2130} s={3} pose="sit" face={1} tone="#8a9099">
        <Arm to={[16, -50 + Math.sin(frame / 12) * 5]} tone="#8a9099" />
      </Fig>
      <Fig x={400} y={2130} s={3} pose="sit" face={-1} tone="#6f757e" />
      <rect x={260} y={1944} width={60} height={16} rx={3} fill={KRAFT} />
      <rect x={760} y={1880} width={100} height={150} rx={8} fill={S(tod, '#4f5d6a', '#36404a', '#2e363f')} />
      <rect x={750} y={1870} width={120} height={14} rx={4} fill="#2a2d32" />
    </g>
  );
}

/** A bar: the bartender pouring, stools, bottles glowing on the back shelves. */
function BarCounter({ frame, pal, tod, kit }: SetProps) {
  const F = 1420;
  const fill = (frame % 120) / 120;
  const cols = ['#b48d5e', '#6f8a64', '#cfd8de', '#7a5a40', '#a5805a', '#8a9a7a', '#c9b46a'];
  const sip = Math.max(0, Math.sin(frame / 36));
  return (
    <g>
      <Room pal={pal} wall={S(tod, '#5c5550', '#2e2a28', '#262321')} floor={F} floorFill={wood(tod)} />
      <rect x={-300} y={-400} width={1680} height={760} fill="#000" opacity={0.15} />
      <Sign x={260} y={470} w={560} h={76} text={kit.brand.slice(0, 20)} bg={pal.trim} fg={pal.sign} />
      {[300, 540, 780].map((x) => <g key={x}><line x1={x} y1={-400} x2={x} y2={600} stroke="#2a2d32" strokeWidth={3} /><circle cx={x} cy={612} r={14} fill="#f3e3b8" /><Glow x={x} y={640} rx={120} ry={90} o={0.9} /></g>)}
      {/* The back bar: a mirror and three backlit shelves of bottles. */}
      <rect x={150} y={660} width={780} height={560} fill={S(tod, '#5d666e', '#3a4148', '#30363c')} />
      <path d="M 220 1220 L 420 660 L 470 660 L 270 1220 Z" fill="#fff" opacity={0.05} />
      {[820, 980, 1140].map((y, r) => (
        <g key={y}>
          <Glow x={540} y={y - 60} rx={440} ry={80} o={0.7} />
          {Array.from({ length: 13 }, (_, k) => <Bottle key={k} x={186 + k * 58} y={y} h={92 + hash(k + r * 13) * 40} w={26 + hash(k + r * 7) * 10} col={cols[(k + r * 3) % cols.length]} glow={0} />)}
          <rect x={160} y={y} width={760} height={10} fill={wood(tod)} />
          <rect x={160} y={y + 10} width={760} height={4} fill="#e9cf94" opacity={0.8} />
          {Array.from({ length: 13 }, (_, k) => <rect key={k} x={176 + k * 58} y={y - 60} width={20} height={56} fill="#e9cf94" opacity={0.12 + 0.08 * Math.sin(frame / 20 + k + r)} />)}
        </g>
      ))}
      <rect x={150} y={1220} width={780} height={F - 1220} fill={S(tod, '#3e3833', '#26221f', '#1f1c1a')} />
      {[0, 1, 2].map((k) => <rect key={k} x={180 + k * 250} y={1240} width={220} height={160} rx={4} fill="#1d2023" stroke="#2f3338" strokeWidth={6} />)}
      {[0, 1, 2].map((k) => <rect key={k} x={190 + k * 250} y={1250} width={200} height={140} fill="#9fb6cc" opacity={0.12} />)}
      {/* The bartender, pouring. */}
      <Fig x={520} y={F} s={3.3} face={1} tone="#3e434a">
        <rect x={-8} y={-56} width={16} height={22} rx={3} fill="#d9d4ca" opacity={0.9} />
        <Arm to={[20, -60]} tone="#3e434a" />
        <Arm to={[22, -44]} tone="#3e434a" from={[4, -50]} />
      </Fig>
      <g transform="translate(588 1222) rotate(115)">
        <Bottle x={0} y={34} h={80} w={24} col="#b48d5e" />
      </g>
      <path d={`M 618 1246 Q 622 1280 624 ${1338 - fill * 10}`} stroke={C.orange} strokeWidth={4} fill="none" opacity={0.9} />
      <rect x={606} y={1312} width={36} height={48} rx={4} fill="#cfd8de" opacity={0.45} />
      <rect x={608} y={1358 - 40 * fill} width={32} height={40 * fill} fill={C.orange} opacity={0.85} />
      {/* The bar: polished top, brass rail, beer taps. */}
      <rect x={-300} y={1360} width={1680} height={18} fill={S(tod, '#6a4e38', '#3e2e22', '#33261c')} />
      <rect x={-300} y={1378} width={1680} height={90} fill={S(tod, '#4a3a2c', '#2c231b', '#241d17')} />
      {Array.from({ length: 21 }, (_, k) => <rect key={k} x={-290 + k * 80} y={1378} width={3} height={90} fill="#000" opacity={0.2} />)}
      <rect x={-300} y={1446} width={1680} height={8} rx={4} fill="#b89e66" />
      <rect x={760} y={1270} width={110} height={18} rx={6} fill={metal(tod)} />
      {[0, 1, 2].map((k) => <g key={k}><rect x={772 + k * 34} y={1288} width={8} height={30} fill={metal(tod)} /><rect x={770 + k * 34} y={1222} width={12} height={48} rx={4} fill={['#2a2d32', '#7a5a40', '#2a2d32'][k]} /></g>)}
      <rect x={760} y={1318} width={110} height={42} fill={metalDk(tod)} />
      {[300, 420].map((x) => <rect key={x} x={x} y={1318} width={28} height={42} rx={4} fill="#cfd8de" opacity={0.5} />)}
      {/* Stools: two taken, two empty. */}
      {[240, 420, 680, 860].map((x, k) => (
        <g key={x}>
          <rect x={x - 6} y={1452} width={12} height={160} fill="#2a2d32" />
          <ellipse cx={x} cy={1612} rx={46} ry={8} fill="#2a2d32" />
          <ellipse cx={x} cy={1540} rx={34} ry={5} fill="none" stroke="#2a2d32" strokeWidth={5} />
          {(k === 1 || k === 3) && <rect x={x - 42} y={1440} width={84} height={16} rx={8} fill={S(tod, '#6a4e38', '#3e2e22', '#33261c')} />}
        </g>
      ))}
      <Fig x={240} y={1530} s={3.2} pose="sit" face={1} tone="#7a8089">
        <Arm to={[14, -56 - sip * 14]} tone="#7a8089" bend={8} />
        <rect x={10} y={-76 - sip * 14} width={9} height={14} rx={2} fill="#c9a66e" opacity={0.85} />
      </Fig>
      <Fig x={680} y={1530} s={3.2} pose="sit" face={-1} tone="#8a9099">
        <Arm to={[-16, -46]} tone="#8a9099" />
      </Fig>
      <rect x={240 - 40} y={1440} width={84} height={16} rx={8} fill={S(tod, '#6a4e38', '#3e2e22', '#33261c')} />
      <rect x={640} y={1440} width={84} height={16} rx={8} fill={S(tod, '#6a4e38', '#3e2e22', '#33261c')} />
      <rect x={330} y={1326} width={26} height={34} rx={4} fill="#c9a66e" opacity={0.85} />
      {/* Foreground: a high table with glasses. */}
      <rect x={-300} y={1640} width={1680} height={700} fill="#000" opacity={0.1} />
      <ellipse cx={1000} cy={1860} rx={130} ry={14} fill={S(tod, '#6a4e38', '#3e2e22', '#33261c')} />
      <rect x={992} y={1870} width={16} height={300} fill="#2a2d32" />
      {[960, 1030].map((x) => <path key={x} d={`M ${x - 14} 1800 L ${x + 14} 1800 L ${x + 10} 1856 L ${x - 10} 1856 Z`} fill="#cfd8de" opacity={0.5} />)}
      <rect x={-200} y={1880} width={300} height={20} rx={8} fill={S(tod, '#6a4e38', '#3e2e22', '#33261c')} />
      <rect x={-60} y={1900} width={14} height={300} fill="#2a2d32" />
    </g>
  );
}

// ------------------------------------------------------------------ beauty

/** A nail salon: the technician painting a client's nails at a lit station. */
function NailStation({ frame, pal, tod, kit }: SetProps) {
  const F = 1460;
  const polish = ['#a8737a', '#8a5a62', '#c4a0a6', '#7d8aa6', '#9aa6b0', '#b39a7a', '#6f8a7a', '#d8c9c0', '#5a4a5a'];
  const brush: [number, number] = [548 + Math.sin(frame / 5) * 6, 1316];
  const fan = frame * 24;
  return (
    <g>
      <Room pal={pal} wall={S(tod, '#9a9590', '#55524e', '#45423f')} floor={F} />
      <Checker y0={F} a={S(tod, '#a9a6a0', '#5c5a56', '#4a4845')} b={S(tod, '#93908a', '#4e4c49', '#3f3d3b')} size={100} />
      <rect x={-300} y={-400} width={1680} height={760} fill="#000" opacity={0.08} />
      <Sign x={300} y={480} w={480} h={74} text={kit.brand.slice(0, 20)} bg={pal.trim} fg={pal.sign} />
      <LitWindow x={920} y={640} w={380} h={480} pal={pal} frame={frame} tod={tod} van={{ kind: 'car', tint: '#c9ccd1' }} />
      {/* The wall of polish. */}
      {Array.from({ length: 5 }, (_, r) => (
        <g key={r}>
          <rect x={210} y={690 + r * 70} width={660} height={8} fill={wood(tod)} />
          {Array.from({ length: 15 }, (_, k) => (
            <g key={k}>
              <rect x={226 + k * 43} y={656 + r * 70} width={24} height={34} rx={6} fill={polish[(k * 3 + r * 5) % polish.length]} />
              <rect x={232 + k * 43} y={642 + r * 70} width={12} height={14} fill="#2a2d32" />
            </g>
          ))}
        </g>
      ))}
      {/* Chairs and the two people. */}
      <rect x={350} y={1150} width={14} height={240} rx={6} fill="#3a3f46" />
      <rect x={350} y={1370} width={100} height={14} rx={6} fill="#3a3f46" />
      <rect x={394} y={1384} width={10} height={76} fill="#2a2d32" />
      <Fig x={430} y={F} s={3.2} pose="sit" face={1} tone="#8a9099">
        <Arm to={[26.6, -43]} tone="#8a9099" />
      </Fig>
      <rect x={600} y={1370} width={90} height={14} rx={6} fill="#3a3f46" />
      <rect x={640} y={1384} width={10} height={76} fill="#2a2d32" />
      <Fig x={640} y={F} s={3.2} pose="sit" face={-1} tone="#6f757e">
        <Arm to={[(brush[0] + 8 - 640) / 3.2, (brush[1] - 8 - F) / 3.2]} tone="#6f757e" />
      </Fig>
      {/* The station: table, cushion, the lamp, polish, a little dryer fan. */}
      <rect x={330} y={1330} width={420} height={16} rx={4} fill={S(tod, '#d9d4ca', '#8f8a80', '#77736b')} />
      <rect x={350} y={1346} width={380} height={F - 1346} fill={S(tod, '#b9b2a6', '#6a655e', '#575249')} />
      {[0, 1].map((k) => <rect key={k} x={380 + k * 180} y={1370} width={140} height={60} rx={4} fill="none" stroke="#000" strokeOpacity={0.12} strokeWidth={4} />)}
      <rect x={478} y={1316} width={70} height={14} rx={7} fill="#e6e3dc" />
      <path d="M 370 1330 L 380 1310 L 400 1310 L 410 1330 Z" fill="#2f3338" />
      <path d="M 390 1312 L 430 1170 L 500 1190" stroke="#2f3338" strokeWidth={8} fill="none" strokeLinejoin="round" />
      <path d="M 470 1178 L 530 1178 L 540 1210 L 460 1210 Z" fill="#2f3338" />
      <path d="M 466 1210 L 534 1210 L 600 1330 L 420 1330 Z" fill="#f3e3b8" opacity={0.16} />
      <Glow x={510} y={1300} rx={130} ry={70} o={1} />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={516 + k * 6} y={1316} width={4} height={5} rx={2} fill={k === 3 && Math.sin(frame / 5) > 0 ? '#e6dcc2' : C.orange} />)}
      <line x1={brush[0]} y1={brush[1] - 2} x2={brush[0] + 10} y2={brush[1] - 24} stroke="#2a2d32" strokeWidth={4} strokeLinecap="round" />
      <rect x={584} y={1302} width={22} height={28} rx={5} fill={C.orange} />
      <rect x={589} y={1288} width={12} height={14} fill="#2a2d32" />
      {[620, 646].map((x, k) => <rect key={x} x={x} y={1306} width={18} height={24} rx={5} fill={polish[k + 2]} />)}
      <circle cx={710} cy={1300} r={24} fill="#3a3f46" />
      {[0, 1, 2].map((k) => <ellipse key={k} cx={710} cy={1288} rx={5} ry={12} fill="#9aa6b0" transform={`rotate(${fan + k * 120} 710 1300)`} />)}
      <rect x={700} y={1322} width={20} height={8} fill="#3a3f46" />
      {/* A pedicure chair on the right. */}
      <rect x={940} y={1340} width={300} height={F - 1340} fill={S(tod, '#6a6e72', '#3a3d41', '#2f3235')} />
      <rect x={980} y={1150} width={220} height={190} rx={30} fill={S(tod, '#7d838a', '#4a4f56', '#3d4248')} />
      <ellipse cx={1090} cy={1440} rx={100} ry={16} fill="#cfd8de" opacity={0.5} />
      {/* Foreground: towels on a cart, a plant. */}
      <g transform="translate(140 1820)">
        {[0, 1].map((k) => <rect key={k} x={0} y={-160 + k * 90} width={170} height={10} rx={4} fill="#3a3f46" />)}
        <rect x={0} y={-160} width={8} height={180} fill="#3a3f46" /><rect x={162} y={-160} width={8} height={180} fill="#3a3f46" />
        {[0, 1, 2].map((k) => <rect key={k} x={14 + k * 50} y={-190} width={44} height={30} rx={6} fill={['#e6e3dc', '#d8d1c0', '#cfd8de'][k]} />)}
        {[0, 1, 2].map((k) => <rect key={k} x={14 + k * 50} y={-100} width={44} height={30} rx={6} fill={['#d8d1c0', '#e6e3dc', '#d8d1c0'][k]} />)}
        <circle cx={14} cy={30} r={10} fill="#2a2d32" /><circle cx={156} cy={30} r={10} fill="#2a2d32" />
      </g>
      <Plant x={900} y={1930} pal={pal} frame={frame} />
    </g>
  );
}

/** A barber shop: the barber with clippers, a client in the chair under a cape, someone waiting on the bench. */
function BarberShop({ frame, pal, tod, kit }: SetProps) {
  const F = 1460;
  const clip: [number, number] = [516 + Math.sin(frame / 6) * 4, 1212 + Math.cos(frame / 6) * 8];
  const bx = 600 + Math.sin(frame / 40) * 6;
  const stripe = (frame * 1.5) % 60;
  return (
    <g>
      <Room pal={pal} floor={F} />
      <Checker y0={F} a={S(tod, '#8e8f8d', '#4c4d4f', '#3d3f42')} b={S(tod, '#3e4044', '#242629', '#1d1f21')} size={90} />
      <rect x={-300} y={1100} width={1680} height={F - 1100} fill={S(tod, '#b8bcbf', '#64686c', '#53575b')} />
      {Array.from({ length: 9 }, (_, r) => <rect key={r} x={-300} y={1100 + r * 40} width={1680} height={2} fill="#000" opacity={0.1} />)}
      <rect x={-300} y={1094} width={1680} height={10} fill={pal.trim} />
      <rect x={-300} y={-400} width={1680} height={760} fill="#000" opacity={0.1} />
      <Strips xs={[300, 900]} y={330} tod={tod} />
      <Sign x={260} y={520} w={460} h={74} text={kit.brand.slice(0, 20)} bg={pal.trim} fg={pal.sign} />
      <LitWindow x={920} y={640} w={380} h={440} pal={pal} frame={frame} tod={tod} van={{ kind: 'car', tint: '#c9ccd1' }} />
      {/* The barber pole. */}
      <clipPath id="food2-pole"><rect x={190} y={720} width={40} height={260} rx={18} /></clipPath>
      <rect x={190} y={720} width={40} height={260} rx={18} fill="#e6e3dc" />
      <g clipPath="url(#food2-pole)">
        {Array.from({ length: 8 }, (_, k) => <path key={k} d={`M 180 ${680 + k * 60 + stripe} l 60 -40 l 0 18 l -60 40 z`} fill={k % 2 ? C.orange : '#5a6a78'} />)}
      </g>
      <rect x={184} y={704} width={52} height={20} rx={8} fill={metal(tod)} />
      <rect x={184} y={976} width={52} height={20} rx={8} fill={metal(tod)} />
      {/* Mirror and shelf. */}
      <rect x={270} y={640} width={460} height={440} rx={8} fill={wood(tod)} />
      <rect x={290} y={660} width={420} height={400} fill={S(tod, '#b7c0c6', '#6e7780', '#5f6870')} />
      <path d="M 320 1060 L 460 660 L 520 660 L 380 1060 Z" fill="#fff" opacity={0.1} />
      <rect x={270} y={1080} width={460} height={14} fill={wood(tod)} />
      {[300, 336, 372, 640, 676].map((x, k) => <rect key={x} x={x} y={1040 - (k % 2) * 12} width={24} height={40 + (k % 2) * 12} rx={5} fill={['#7d8a94', '#b48d5e', '#cfc8b8', '#9aa6b0', '#6f8a7a'][k]} />)}
      <rect x={560} y={1030} width={40} height={50} rx={6} fill="#7fa6b8" opacity={0.7} />
      {[0, 1, 2].map((k) => <rect key={k} x={568 + k * 9} y={1010} width={4} height={40} fill="#2a2d32" />)}
      {/* The barber (behind), the chair and the client. */}
      <rect x={430} y={1250} width={30} height={120} rx={8} fill={S(tod, '#5a4a40', '#3a3029', '#2f2722')} />
      <rect x={440} y={1206} width={24} height={40} rx={8} fill={S(tod, '#5a4a40', '#3a3029', '#2f2722')} />
      <rect x={446} y={1244} width={8} height={10} fill={metal(tod)} />
      <rect x={440} y={1370} width={130} height={22} rx={6} fill="#2a2d32" />
      <rect x={490} y={1392} width={30} height={50} fill={metal(tod)} />
      <ellipse cx={505} cy={F - 6} rx={70} ry={10} fill={metal(tod)} />
      <path d="M 560 1400 L 610 1440 L 600 1450 L 550 1412 Z" fill={metal(tod)} />
      <Fig x={490} y={F} s={3.2} pose="sit" face={1} tone="#8a9099" />
      <path d="M 478 1252 L 502 1252 L 600 1420 L 440 1420 Z" fill={S(tod, '#3e4a56', '#2c353e', '#252d35')} />
      <path d="M 460 1214 a 30 30 0 0 1 60 0 z" fill="#4a3f38" />
      {/* Clippers, hair falling. */}
      <Fig x={bx} y={F + 10} s={3.3} face={-1} tone="#4f555d">
        <rect x={-8} y={-56} width={16} height={26} rx={3} fill="#d9d4ca" opacity={0.85} />
        <Arm to={[(clip[0] + 14 - bx) / 3.3, (clip[1] + 6 - F - 10) / 3.3]} tone="#4f555d" />
      </Fig>
      <g transform={`translate(${clip[0]} ${clip[1]}) rotate(-110)`}>
        <rect x={-10} y={-8} width={44} height={16} rx={6} fill="#2a2d32" />
        <rect x={-14} y={-8} width={6} height={16} fill="#c9ccd1" />
      </g>
      {[0, 1, 2, 3, 4].map((k) => {
        const p = (frame / 30 + k / 5) % 1;
        return <rect key={k} x={512 + k * 6 + Math.sin(p * 9 + k) * 6} y={1220 + p * 230} width={2.5} height={9} fill="#4a3f38" transform={`rotate(${p * 220 + k * 50} ${513 + k * 6} ${1224 + p * 230})`} />;
      })}
      {Array.from({ length: 12 }, (_, k) => <rect key={k} x={440 + hash(k) * 150} y={F + hash(k + 3) * 14} width={9} height={2.5} fill="#4a3f38" transform={`rotate(${hash(k + 9) * 180} ${444 + hash(k) * 150} ${F + hash(k + 3) * 14})`} />)}
      {/* The waiting bench, one person on it. */}
      <rect x={780} y={1180} width={8} height={30} fill="#2a2d32" />
      <path d="M 784 1206 q -20 30 -10 80 l 30 0 q 6 -50 -20 -80 z" fill={S(tod, '#7a6a58', '#4a4037', '#3a322b')} />
      <rect x={700} y={1366} width={250} height={18} rx={4} fill={wood(tod)} />
      <rect x={700} y={1300} width={250} height={14} rx={4} fill={wood(tod)} />
      {[712, 932].map((x) => <rect key={x} x={x} y={1384} width={10} height={76} fill="#2a2d32" />)}
      <Fig x={870} y={1460} s={3} pose="sit" face={-1} phone tone="#7d838c" />
      {/* Foreground: a tool tray with spare clippers and a spray bottle, a broom. */}
      <g transform="translate(160 1800)">
        <rect x={0} y={-40} width={180} height={12} rx={4} fill="#3a3f46" />
        <rect x={84} y={-28} width={12} height={180} fill="#3a3f46" />
        <rect x={20} y={-62} width={50} height={22} rx={6} fill="#2a2d32" />
        <rect x={100} y={-90} width={26} height={50} rx={6} fill="#9aa6b0" /><path d="M 104 -90 l 0 -14 l 20 0 l 6 6" stroke="#2a2d32" strokeWidth={5} fill="none" />
        <rect x={140} y={-56} width={30} height={16} rx={3} fill="#e6e3dc" />
      </g>
      <line x1={700} y1={1640} x2={790} y2={1960} stroke={wood(tod)} strokeWidth={10} />
      <path d="M 760 1950 L 830 1940 L 850 1990 L 770 2000 Z" fill="#5a6068" />
    </g>
  );
}

/** A calm spa room: a massage table, candles, folded towels, soft light. */
function SpaRoom({ frame, pal, tod }: SetProps) {
  const F = 1440;
  const towel = S(tod, '#e6e3dc', '#a8a59f', '#8f8c87');
  const flick = (k: number) => 1 + 0.18 * Math.sin(frame / 3 + k * 2.1);
  const rub = Math.sin(frame / 22);
  const candle = (x: number, y: number, h: number, k: number) => (
    <g key={`c${k}`}>
      <Glow x={x} y={y - h - 10} rx={70} ry={60} o={0.9} />
      <rect x={x - 14} y={y - h} width={28} height={h} rx={4} fill="#e6dcc2" />
      <path d={`M ${x - 5} ${y - h} Q ${x} ${y - h - 22 * flick(k)} ${x + 5} ${y - h} Z`} fill="#f2c66d" />
    </g>
  );
  return (
    <g>
      <Room pal={pal} wall={S(tod, '#8e8780', '#4f4a45', '#403c38')} floor={F} floorFill={wood(tod)} />
      <FloorLines y0={F} step={70} seam={300} o={0.12} />
      <rect x={-300} y={-400} width={1680} height={760} fill="#000" opacity={0.12} />
      {/* Window with the blinds nearly closed, soft light through them. */}
      <LitWindow x={680} y={620} w={300} h={420} pal={pal} frame={frame} tod={tod} />
      {Array.from({ length: 16 }, (_, k) => <rect key={k} x={676} y={620 + k * 26} width={308} height={18} fill={S(tod, '#d9d4ca', '#7a756e', '#5f5b55')} />)}
      <path d={`M 690 1040 L 500 1440 L ${640 + Math.sin(frame / 50) * 10} 1440 L 900 1040 Z`} fill="#f3e3b8" opacity={tod === 'day' ? 0.08 : 0.04} />
      <line x1={420} y1={-400} x2={420} y2={380} stroke="#2a2d32" strokeWidth={3} />
      <ellipse cx={420} cy={430} rx={46} ry={54} fill="#f3e3b8" opacity={0.9} />
      {[-1, 0, 1].map((k) => <ellipse key={k} cx={420} cy={430} rx={46 * Math.abs(k * 0.6 + (k === 0 ? 0.01 : 0))} ry={54} fill="none" stroke="#d9c79c" strokeWidth={2} />)}
      <rect x={404} y={372} width={32} height={8} rx={3} fill="#2a2d32" />
      <Glow x={420} y={460} rx={360} ry={260} o={0.8} />
      <Glow x={540} y={1250} rx={520} ry={260} o={0.5} />
      {/* Shelf with folded towels, candles, a stone. */}
      <rect x={200} y={880} width={420} height={12} fill={wood(tod)} />
      {[0, 1].map((s) => [0, 1, 2, 3].map((k) => <rect key={`${s}-${k}`} x={220 + s * 110} y={854 - k * 26} width={96} height={24} rx={8} fill={k % 2 ? towel : S(tod, '#d8d1c0', '#9c968a', '#85807a')} />))}
      {candle(470, 880, 40, 0)}
      {candle(510, 880, 26, 1)}
      <ellipse cx={570} cy={872} rx={30} ry={10} fill="#5a6068" />
      <ellipse cx={570} cy={858} rx={20} ry={8} fill="#6f757e" />
      {/* Bamboo in a tall vase. */}
      <rect x={120} y={1260} width={70} height={180} rx={10} fill={pal.trim} />
      {[0, 1, 2].map((k) => <line key={k} x1={140 + k * 14} y1={1260} x2={120 + k * 30 + Math.sin(frame / 50 + k) * 4} y2={880 - k * 40} stroke={pal.tree[k]} strokeWidth={8} />)}
      {/* The diffuser on its side table: the one orange glow, mist rising. */}
      <rect x={210} y={1290} width={110} height={12} rx={4} fill={wood(tod)} />
      <rect x={224} y={1302} width={10} height={138} fill={wood(tod)} />
      <rect x={296} y={1302} width={10} height={138} fill={wood(tod)} />
      <Alert x={265} y={1262} r={70} frame={frame} />
      <path d="M 240 1290 Q 238 1240 265 1236 Q 292 1240 290 1290 Z" fill="#d9d4ca" />
      <ellipse cx={265} cy={1282} rx={22} ry={6} fill={C.orange} opacity={0.6 + 0.3 * Math.sin(frame / 10)} />
      {[0, 1, 2].map((k) => {
        const p = (frame / 60 + k / 3) % 1;
        return <circle key={k} cx={265 + Math.sin(p * 6 + k) * 10} cy={1232 - p * 160} r={8 + p * 22} fill="#e6e3dc" opacity={(1 - p) * 0.25} />;
      })}
      {/* The massage table, the client under a towel, the therapist at the head end. */}
      <rect x={350} y={1316} width={12} height={124} fill={wood(tod)} />
      <rect x={700} y={1316} width={12} height={124} fill={wood(tod)} />
      <rect x={340} y={1296} width={390} height={22} rx={8} fill={S(tod, '#8a7e72', '#54493f', '#453c34')} />
      <rect x={730} y={1300} width={56} height={14} rx={6} fill={S(tod, '#8a7e72', '#54493f', '#453c34')} />
      <rect x={350} y={1258} width={380} height={40} rx={20} fill={SKIN} />
      <circle cx={756} cy={1276} r={26} fill={SKIN} />
      <path d="M 744 1252 a 22 22 0 0 1 36 6 l -6 8 z" fill="#4a3f38" />
      <path d="M 340 1250 Q 470 1236 610 1252 L 624 1300 L 336 1300 Z" fill={towel} />
      <rect x={340} y={1288} width={284} height={8} fill="#000" opacity={0.08} />
      <Fig x={830} y={F + 10} s={3.3} face={-1} tone="#6f757e">
        <Arm to={[-28 + rub * 3, -55 + Math.cos(frame / 22) * 2]} tone="#6f757e" />
        <Arm to={[-24 + rub * 2, -52]} from={[-4, -51]} tone="#6f757e" />
      </Fig>
      {/* Candles on the floor, a basket of rolled towels, stones. */}
      {candle(400, 1560, 60, 2)}
      {candle(450, 1560, 40, 3)}
      {candle(490, 1560, 28, 4)}
      <path d="M 720 1640 L 740 1560 L 900 1560 L 920 1640 Z" fill={KRAFT} />
      {[0, 1, 2, 3].map((k) => <circle key={k} cx={760 + k * 38} cy={1552} r={22} fill={towel} stroke={S(tod, '#cfc8b8', '#8a857c', '#76726b')} strokeWidth={3} />)}
      {[0, 1, 2].map((k) => <ellipse key={k} cx={560 + k * 34} cy={1624 - k * 14} rx={36 - k * 8} ry={12 - k * 2} fill={['#5a6068', '#6f757e', '#7d838a'][k]} />)}
      <Plant x={60} y={1960} pal={pal} frame={frame} s={1.2} />
      <rect x={-300} y={2080} width={1680} height={260} fill="#000" opacity={0.12} />
    </g>
  );
}

// ------------------------------------------------------------------ fitness and auto

/** A goblet squat, side-on, facing +x, in a Fig's units (feet at 0,0); d = 0 standing, 1 at the bottom. */
function Squatter({ x, y, s, d, tone }: { x: number; y: number; s: number; d: number; tone: string }) {
  const hip: [number, number] = [-11 * d, -27 + 13 * d];
  const leg = (ax: number, col: string) => {
    const dx = ax - hip[0];
    const dy = 0 - hip[1];
    const len = Math.hypot(dx, dy);
    const dd = Math.min(27.8, len);
    const h = Math.sqrt(Math.max(0, 14 * 14 - (dd / 2) * (dd / 2)));
    let nx = -dy / len;
    let ny = dx / len;
    if (nx < 0) { nx = -nx; ny = -ny; }
    const kx = hip[0] + dx / 2 + nx * h;
    const ky = hip[1] + dy / 2 + ny * h;
    return <path d={`M ${hip[0]} ${hip[1]} L ${kx} ${ky} L ${ax} 0`} stroke={col} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
  };
  const th = ((8 + 34 * d) * Math.PI) / 180;
  const sh: [number, number] = [hip[0] + Math.sin(th) * 30, hip[1] - Math.cos(th) * 30];
  const head: [number, number] = [hip[0] + Math.sin(th) * 41, hip[1] - Math.cos(th) * 41];
  const hand: [number, number] = [sh[0] + 9, sh[1] + 9];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {leg(-3, '#4a4f57')}
      <path d={`M ${hip[0]} ${hip[1] + 2} L ${sh[0]} ${sh[1]}`} stroke={tone} strokeWidth={21} strokeLinecap="round" />
      {leg(2, tone)}
      <circle cx={head[0]} cy={head[1]} r={9.5} fill={SKIN} />
      <path d={`M ${sh[0]} ${sh[1]} L ${hand[0]} ${hand[1]}`} stroke={tone} strokeWidth={5} strokeLinecap="round" />
      <path d={`M ${hand[0] - 5} ${hand[1] + 2} Q ${hand[0]} ${hand[1] - 6} ${hand[0] + 5} ${hand[1] + 2}`} stroke="#2a2d32" strokeWidth={2.4} fill="none" />
      <circle cx={hand[0]} cy={hand[1] + 9} r={7.5} fill={C.orange} />
      <circle cx={hand[0]} cy={hand[1]} r={3} fill={SKIN} />
    </g>
  );
}

/** A personal trainer coaching one client through a squat, clipboard in hand. */
function PersonalTrainer({ frame, pal, tod, kit, hour }: SetProps) {
  const F = 1460;
  const d = (1 - Math.cos(frame / 24)) / 2;
  const cue = Math.sin(frame / 24);
  const plate = '#2a2d32';
  return (
    <g>
      <Room pal={pal} floor={F} floorFill={S(tod, '#3c3f42', '#25272a', '#1d1f21')} />
      <FloorLines y0={F} step={110} seam={110} o={0.2} />
      <rect x={-300} y={-400} width={1680} height={720} fill="#000" opacity={0.12} />
      <Strips xs={[260, 900]} y={310} tod={tod} />
      <LitWindow x={200} y={400} w={680} h={220} pal={pal} frame={frame} tod={tod} van={{ kind: 'car', tint: '#c9ccd1' }} />
      <rect x={-300} y={660} width={1680} height={80} fill={pal.trim} />
      <text x={540} y={717} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={Math.min(48, 640 / Math.max(6, kit.brand.length * 0.8))} letterSpacing={8} fill={pal.sign}>{kit.brand.slice(0, 22)}</text>
      <rect x={-300} y={780} width={1680} height={F - 790} fill={S(tod, '#8d969d', '#4a5259', '#3d444b')} />
      {Array.from({ length: 8 }, (_, k) => <rect key={k} x={-300 + k * 240} y={780} width={4} height={F - 790} fill="#000" opacity={0.2} />)}
      {[0, 1].map((k) => <path key={k} d={`M ${-60 + k * 620} ${F - 10} L ${140 + k * 620} 780 L ${220 + k * 620} 780 L ${20 + k * 620} ${F - 10} Z`} fill="#fff" opacity={0.06} />)}
      <Clock x={980} y={880} r={40} hour={hour} frame={frame} />
      {/* Along the wall: plyo boxes, kettlebells, a plate rack. */}
      {[0, 1].map((k) => <rect key={k} x={140} y={F - 120 - k * 110} width={150 - k * 30} height={110} rx={6} fill={S(tod, '#6a5a4a', '#40362d', '#352d26')} stroke="#000" strokeOpacity={0.2} strokeWidth={3} />)}
      {[0, 1, 2, 3, 4].map((k) => <g key={k}><circle cx={330 + k * 56} cy={F - 22} r={20 - k} fill={plate} /><path d={`M ${318 + k * 56} ${F - 38} Q ${330 + k * 56} ${F - 58} ${342 + k * 56} ${F - 38}`} stroke={plate} strokeWidth={6} fill="none" /></g>)}
      <rect x={930} y={F - 300} width={14} height={300} fill="#3a3f46" />
      <rect x={880} y={F - 12} width={140} height={12} fill="#3a3f46" />
      {[0, 1, 2].map((k) => <circle key={k} cx={937} cy={F - 250 + k * 80} r={56 - k * 8} fill={plate} stroke="#3a3f46" strokeWidth={3} />)}
      {/* The mat, the client squatting with an orange kettlebell. */}
      <rect x={300} y={F - 6} width={300} height={12} rx={4} fill={S(tod, '#4f5d6a', '#36404a', '#2e363f')} />
      <Squatter x={460} y={F} s={3.3} d={d} tone="#7a8089" />
      {/* The trainer with a clipboard, cueing the depth. */}
      <Fig x={700} y={F + 6} s={3.3} face={-1} tone="#4f555d">
        <Arm to={[-12, -44]} tone="#4f555d" />
        <rect x={-26} y={-60} width={16} height={22} rx={1.5} fill="#5a4a3a" transform="rotate(-10 -18 -49)" />
        <rect x={-24.5} y={-57} width={13} height={17} fill={PAPER} transform="rotate(-10 -18 -49)" />
        {[0, 1, 2, 3].map((k) => <rect key={k} x={-23} y={-53 + k * 3.5} width={k % 2 ? 7 : 10} height={1} fill="#8f8a80" transform="rotate(-10 -18 -49)" />)}
        <rect x={-21} y={-61.5} width={6} height={3} rx={1} fill="#8f949b" transform="rotate(-10 -18 -49)" />
        <Arm to={[-24, -66 + cue * 10]} from={[-3, -52]} tone="#4f555d" bend={-2} />
      </Fig>
      {/* Foreground: a bench, dumbbells, a water bottle and towel. */}
      <rect x={180} y={1760} width={380} height={26} rx={10} fill="#2f3338" />
      {[210, 520].map((x) => <rect key={x} x={x} y={1786} width={20} height={80} fill="#3a3f46" />)}
      <rect x={260} y={1730} width={70} height={30} rx={8} fill={S(tod, '#9aa6b0', '#5c656d', '#4d555c')} />
      <rect x={400} y={1700} width={26} height={60} rx={8} fill="#9fb6cc" opacity={0.8} />
      {[0, 1].map((k) => <g key={k}><rect x={680 + k * 120} y={1840} width={20} height={34} rx={4} fill={plate} /><rect x={700 + k * 120} y={1852} width={44} height={10} fill="#8f949b" /><rect x={744 + k * 120} y={1840} width={20} height={34} rx={4} fill={plate} /></g>)}
      <rect x={-300} y={1960} width={1680} height={400} fill="#000" opacity={0.15} />
    </g>
  );
}

/** A car raised on a two-post lift, the mechanic underneath with a work light, oil dripping into the drain pan. */
function MechanicLift({ frame, pal, tod, kit }: SetProps) {
  const F = 1460;
  const cy = 1290;
  const cs = 4.5;
  const cx = 220;
  const under = cy - 16 * cs;
  const mx = 590;
  const sway = Math.sin(frame / 30) * 6;
  const light: [number, number] = [mx + 40 + sway, under + 22];
  const wrench: [number, number] = [mx - 30, under + 14 + Math.sin(frame / 5) * 4];
  return (
    <g>
      <Room pal={pal} wall={S(tod, '#7d838a', '#41464d', '#363a40')} floor={F} floorFill={S(tod, '#6a6e72', '#36393d', '#2b2e31')} />
      <rect x={-300} y={-400} width={1680} height={740} fill="#000" opacity={0.12} />
      <Strips xs={[240, 840]} y={320} tod={tod} />
      <Sign x={260} y={440} w={560} h={76} text={kit.brand.slice(0, 22)} bg={pal.trim} fg={pal.sign} />
      {/* Pegboard of tools. */}
      <rect x={250} y={560} width={580} height={200} fill={S(tod, '#a89a86', '#5e564b', '#4d463e')} />
      {Array.from({ length: 70 }, (_, k) => <circle key={k} cx={262 + (k % 14) * 41} cy={572 + Math.floor(k / 14) * 40} r={2.5} fill="#000" opacity={0.25} />)}
      {Array.from({ length: 9 }, (_, k) => <rect key={k} x={280 + k * 60} y={590} width={12} height={60 + (k % 3) * 30} rx={5} fill="#3a3f46" />)}
      <circle cx={760} cy={650} r={34} fill="none" stroke="#2a2d32" strokeWidth={10} />
      {/* The roll-up door with lit windows. */}
      <rect x={930} y={560} width={420} height={F - 560} fill={S(tod, '#9aa0a6', '#555b62', '#464b51')} />
      {Array.from({ length: 13 }, (_, k) => <rect key={k} x={930} y={600 + k * 68} width={420} height={4} fill="#000" opacity={0.15} />)}
      <LitWindow x={950} y={680} w={380} h={120} pal={pal} frame={frame} tod={tod} />
      {/* Lift posts and arms. */}
      {[180, 880].map((x) => (
        <g key={x}>
          <rect x={x - 16} y={560} width={32} height={F - 560} fill={S(tod, '#5c6b73', '#3a454c', '#2f383e')} />
          <rect x={x - 26} y={F - 14} width={52} height={14} fill="#2a2d32" />
          <rect x={x - 22} y={under - 30} width={44} height={60} rx={4} fill="#3a3f46" />
        </g>
      ))}
      <rect x={180} y={556} width={700} height={14} fill={S(tod, '#5c6b73', '#3a454c', '#2f383e')} />
      <path d={`M 196 ${under + 6} L 330 ${under + 2} M 864 ${under + 6} L 740 ${under + 2}`} stroke="#2a2d32" strokeWidth={14} strokeLinecap="round" />
      {[330, 740].map((x) => <rect key={x} x={x - 20} y={under - 6} width={40} height={10} rx={3} fill="#3a3f46" />)}
      {/* The car up on the lift, its underside. */}
      <BigCar x={cx} y={cy} s={cs} tint={S(tod, '#6a7a88', '#45505a', '#3a434c')} />
      <rect x={cx + 6} y={under} width={142 * cs - 12} height={14} fill="#26292e" />
      <path d={`M ${cx + 40} ${under + 22} L ${cx + 500} ${under + 22}`} stroke="#3a3f46" strokeWidth={8} strokeLinecap="round" />
      <ellipse cx={cx + 120} cy={under + 24} rx={50} ry={14} fill="#3a3f46" />
      <rect x={cx + 520} y={under + 10} width={70} height={24} rx={4} fill="#2f3338" />
      {/* Oil dripping into the drain pan. */}
      {[0, 1, 2].map((k) => {
        const p = (frame / 22 + k / 3) % 1;
        return <ellipse key={k} cx={cx + 556} cy={under + 36 + p * (1330 - under - 36)} rx={3.5} ry={6} fill="#2a2620" opacity={0.9} />;
      })}
      <path d={`M ${cx + 500} 1330 L ${cx + 610} 1330 L ${cx + 580} 1370 L ${cx + 530} 1370 Z`} fill="#3a3f46" />
      <rect x={cx + 550} y={1370} width={10} height={70} fill="#3a3f46" />
      <rect x={cx + 510} y={1440} width={90} height={10} rx={4} fill="#2a2d32" />
      {/* The mechanic underneath with the work light (orange handle). */}
      <Fig x={mx} y={F} s={2.9} face={1} cap="#3a3f46" tone="#5c6b73">
        <Arm to={[(light[0] - 30 - mx) / 2.9, (light[1] + 10 - F) / 2.9]} tone="#5c6b73" bend={-2} />
        <Arm to={[(wrench[0] - mx) / 2.9, (wrench[1] - F) / 2.9]} from={[-4, -52]} tone="#5c6b73" bend={-2} />
      </Fig>
      <path d={`M ${wrench[0]} ${wrench[1]} l 4 -26`} stroke="#8f949b" strokeWidth={6} strokeLinecap="round" />
      <Glow x={light[0]} y={under + 10} rx={220} ry={80} o={1} />
      <path d={`M ${light[0] - 10} ${light[1]} L ${light[0] - 140} ${under + 2} L ${light[0] + 140} ${under + 2} Z`} fill="#fff4cf" opacity={0.14} />
      <g transform={`rotate(-12 ${light[0]} ${light[1]})`}>
        <rect x={light[0] - 36} y={light[1] - 2} width={30} height={12} rx={5} fill={C.orange} />
        <rect x={light[0] - 8} y={light[1] - 6} width={40} height={20} rx={6} fill="#fff4cf" />
        {[0, 1, 2].map((k) => <rect key={k} x={light[0] - 2 + k * 12} y={light[1] - 7} width={3} height={22} fill="#3a3f46" />)}
      </g>
      <path d={`M ${light[0] - 36} ${light[1] + 6} Q ${light[0] - 80} ${light[1] + 120} ${light[0] - 160} ${F}`} stroke="#2a2d32" strokeWidth={4} fill="none" />
      {/* Tyres stacked on the left, floor stains. */}
      {[0, 1, 2].map((k) => <g key={k}><rect x={226} y={F - 54 - k * 54} width={130} height={52} rx={18} fill="#1d1f22" /><rect x={252} y={F - 40 - k * 54} width={78} height={24} rx={6} fill="#33363b" /></g>)}
      <ellipse cx={780} cy={F + 30} rx={90} ry={12} fill="#000" opacity={0.2} />
      {/* Foreground: a creeper, an open toolbox, oil cans. */}
      <rect x={-300} y={F} width={1680} height={8} fill="#fff" opacity={0.05} />
      <rect x={140} y={1700} width={300} height={22} rx={10} fill={S(tod, '#5c6b73', '#3a454c', '#2f383e')} />
      {[170, 400].map((x) => <circle key={x} cx={x} cy={1734} r={12} fill="#2a2d32" />)}
      <rect x={600} y={1760} width={280} height={140} rx={8} fill={S(tod, '#5c6b73', '#3a454c', '#2f383e')} />
      <rect x={600} y={1730} width={280} height={34} rx={6} fill={S(tod, '#4a5860', '#2f383e', '#263035')} />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={620 + k * 64} y={1700 - (k % 2) * 16} width={10} height={40} rx={4} fill="#8f949b" />)}
      {[0, 1].map((k) => <rect key={k} x={640} y={1790 + k * 50} width={200} height={6} rx={3} fill="#000" opacity={0.25} />)}
      {[960, 1010].map((x, k) => <g key={x}><rect x={x} y={1780} width={40} height={70} rx={4} fill={['#7d8a94', '#c9b46a'][k]} /><rect x={x + 14} y={1768} width={12} height={12} fill="#2a2d32" /></g>)}
      <rect x={-300} y={2000} width={1680} height={340} fill="#000" opacity={0.15} />
    </g>
  );
}

export const FOOD2_SETS: SetDef[] = [
  { id: 'pizza_oven', tod: 'dusk', shots: [{ x: 540, y: 1150, z: 1.1, dx: 0.25 }, { x: 640, y: 1230, z: 1.7, dx: -0.3 }, { x: 760, y: 1250, z: 1.5, dx: -0.3 }], Draw: PizzaOven },
  { id: 'coffee_counter', tod: 'day', shots: [{ x: 540, y: 1180, z: 1.1, dx: 0.25 }, { x: 430, y: 1250, z: 1.8, dx: 0.3 }, { x: 760, y: 1420, z: 1.55, dx: 0.4 }], Draw: CoffeeCounter },
  { id: 'bakery_display', tod: 'day', shots: [{ x: 540, y: 1150, z: 1.1, dx: 0.25 }, { x: 540, y: 1290, z: 1.75, dx: 0.3 }, { x: 720, y: 1360, z: 1.55, dx: -0.2 }], Draw: BakeryDisplay },
  { id: 'food_truck', tod: 'night', shots: [{ x: 560, y: 1250, z: 1.1, dx: 0.25 }, { x: 560, y: 1290, z: 1.7, dx: 0.3 }, { x: 700, y: 1380, z: 1.5, dx: -0.3 }], Draw: FoodTruck },
  { id: 'bar_counter', tod: 'dusk', shots: [{ x: 540, y: 1180, z: 1.1, dx: 0.25 }, { x: 560, y: 1230, z: 1.8, dx: 0.3 }, { x: 460, y: 1400, z: 1.6, dx: 0.3 }], Draw: BarCounter },
  { id: 'nail_station', tod: 'day', shots: [{ x: 540, y: 1180, z: 1.1, dx: 0.25 }, { x: 530, y: 1300, z: 1.9, dx: 0.2 }, { x: 560, y: 1250, z: 1.55, dx: -0.3 }], Draw: NailStation },
  { id: 'barber_shop', tod: 'day', shots: [{ x: 540, y: 1180, z: 1.1, dx: 0.25 }, { x: 540, y: 1260, z: 1.85, dx: 0.2 }, { x: 720, y: 1300, z: 1.55, dx: -0.3 }], Draw: BarberShop },
  { id: 'spa_room', tod: 'dusk', shots: [{ x: 540, y: 1180, z: 1.1, dx: 0.25 }, { x: 680, y: 1260, z: 1.8, dx: -0.2 }, { x: 560, y: 1300, z: 1.5, dx: 0.2 }], Draw: SpaRoom },
  { id: 'personal_trainer', tod: 'day', shots: [{ x: 540, y: 1180, z: 1.1, dx: 0.25 }, { x: 580, y: 1300, z: 1.8, dx: 0.2 }, { x: 520, y: 1340, z: 1.55, dx: -0.3 }], Draw: PersonalTrainer },
  { id: 'mechanic_lift', tod: 'day', shots: [{ x: 540, y: 1150, z: 1.1, dx: 0.25 }, { x: 600, y: 1290, z: 1.8, dx: -0.2 }, { x: 480, y: 1260, z: 1.55, dx: 0.3 }], Draw: MechanicLift },
];
