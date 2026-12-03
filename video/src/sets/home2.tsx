// Second batch of sets for the "home" group (see lib/marketing/story-sets.js for what each one shows).
// Same look as home.tsx: flat shapes, muted greys from the palette, faceless people, one orange accent.
import type React from 'react';
import { C } from '../theme';
import { Glow, Person, Vehicle, Win, hash, wrap, type Kit, type Tod } from '../World';
import type { SetDef, SetProps } from './types';
import { Alert, Clouds, Room, Sky, Steam, StreetWindow, grass, wood } from './parts';

// ------------------------------------------------------------------ small pieces

/** A colour for each time of day. */
const by = (tod: Tod, day: string, dusk: string, night: string) => (tod === 'day' ? day : tod === 'dusk' ? dusk : night);
const SKIN = '#c9ccd1';
const smooth = (v: number) => { const c = Math.min(1, Math.max(0, v)); return c * c * (3 - 2 * c); };
const tri = (v: number) => { const f = ((v % 1) + 1) % 1; return f < 0.5 ? f * 2 : 2 - f * 2; };

/** Two orange rings spreading from (x, y): a phone ringing. */
function Rings({ x, y, frame, r = 30, w = 5 }: { x: number; y: number; frame: number; r?: number; w?: number }) {
  const p = (frame % 24) / 24;
  return (
    <g>
      {[0, 1].map((k) => {
        const q = (p + k * 0.5) % 1;
        return <circle key={k} cx={x} cy={y} r={r + r * 2.2 * q} fill="none" stroke={C.orange} strokeWidth={w} opacity={(1 - q) * 0.85} />;
      })}
    </g>
  );
}

type Arm = [number, number, number, number]; // elbow x, y, hand x, y in the person's own units (x towards where they face)

/** A set-scale person with arms (and a kneeling pose). (x, y) = where they meet the floor; props in `children`
 *  are drawn in the person's own units, mirrored to the way they face. */
function Guy({ x, y, s = 3.6, pose = 'stand', phase = 0, face = 1, tone = '#7a8089', hard, cap, brim, apron, arms = [], children }: {
  x: number; y: number; s?: number; pose?: 'stand' | 'walk' | 'sit' | 'kneel'; phase?: number; face?: 1 | -1; tone?: string;
  hard?: boolean; cap?: string; brim?: boolean; apron?: boolean; arms?: Arm[]; children?: React.ReactNode;
}) {
  const kneel = pose === 'kneel';
  const head = kneel ? -66 : -70;
  const sh = kneel ? -50 : -54;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {kneel ? (
        <g>
          <path d={`M ${3 * face} -22 L ${16 * face} -20 L ${16 * face} 0`} stroke={tone} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M ${-3 * face} -22 L ${-4 * face} -3 L ${-20 * face} -1`} stroke={tone} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <rect x={-11} y={-56} width={22} height={38} rx={9} fill={tone} />
          {apron && <rect x={-8} y={-44} width={16} height={24} rx={3} fill="#d9d4ca" opacity={0.9} />}
          <circle cx={0} cy={head} r={9.5} fill={SKIN} />
          {hard && <path d={`M -11 ${head - 1} a 11 10 0 0 1 22 0 z`} fill={C.orange} />}
        </g>
      ) : <Person x={0} y={0} pose={pose} phase={phase} hat={hard} tone={tone} apron={apron} face={face} />}
      {cap && <path d={`M -10.5 ${head - 1} a 10.5 10 0 0 1 21 0 z`} fill={cap} />}
      {cap && brim && <rect x={face > 0 ? 3 : -15} y={head - 2.5} width={12} height={3} rx={1.5} fill={cap} />}
      <g transform={`scale(${face} 1)`}>
        {children}
        {arms.map(([ex, ey, hx, hy], k) => (
          <g key={k}>
            <path d={`M 2 ${sh} L ${ex} ${ey} L ${hx} ${hy}`} stroke="#5c626a" strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={hx} cy={hy} r={2.8} fill={SKIN} />
          </g>
        ))}
      </g>
    </g>
  );
}

/** A phone held to the ear (inside a Guy's children; mirrored with them). */
function EarPhone({ lit = true }: { lit?: boolean }) {
  return (
    <g transform="rotate(-12 9 -71)">
      <rect x={6.5} y={-78} width={6} height={12} rx={1.5} fill="#0f1012" />
      {lit && <rect x={7.5} y={-77} width={4} height={10} rx={1} fill="#9fd0ff" opacity={0.35} />}
    </g>
  );
}

/** The arm that holds a phone to the ear. */
const EAR_ARM: Arm = [15, -50, 10, -68];

/** A phone lying flat on a table or shelf (side view); (x, y) = its left end on the surface. */
function FlatPhone({ x, y, frame, ring }: { x: number; y: number; frame: number; ring: boolean }) {
  const buzz = ring ? Math.sin(frame * 2.2) * 2 : 0;
  return (
    <g transform={`translate(${x + buzz} ${y})`}>
      {ring && <ellipse cx={30} cy={-12} rx={70} ry={40} fill="url(#screenglow)" />}
      {ring && <Rings x={30} y={-5} frame={frame} r={22} w={4} />}
      <rect x={0} y={-9} width={60} height={9} rx={3} fill="#0f1012" />
      <rect x={4} y={-10} width={52} height={3} rx={1.5} fill={ring ? C.orange : '#3a4250'} />
    </g>
  );
}

/** A taped cardboard box; (x, y) = its bottom-left corner. */
function Box({ x, y, w, h, tod }: { x: number; y: number; w: number; h: number; tod: Tod }) {
  return (
    <g>
      <rect x={x} y={y - h} width={w} height={h} fill={by(tod, '#a38a68', '#5f513f', '#463c30')} />
      <rect x={x} y={y - h} width={w} height={Math.max(6, h * 0.08)} fill="#000" opacity={0.12} />
      <rect x={x + w / 2 - 6} y={y - h} width={12} height={h * 0.45} fill="#c9b48f" opacity={0.7} />
      <rect x={x + w - 6} y={y - h} width={6} height={h} fill="#000" opacity={0.12} />
    </g>
  );
}

/** A potted plant on the floor (y), its leaves swaying a little. */
function Plant({ x, y, s = 1, frame, tod, i = 0 }: { x: number; y: number; s?: number; frame: number; tod: Tod; i?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {Array.from({ length: 7 }, (_, k) => (
        <ellipse key={k} cx={0} cy={-120} rx={14} ry={52} fill={k % 2 ? by(tod, '#5d6f62', '#2c3530', '#222926') : by(tod, '#4f6155', '#252d29', '#1c2220')} transform={`rotate(${-70 + k * 23 + Math.sin(frame / 45 + i + k) * 3} 0 -50)`} />
      ))}
      <path d="M -36 -56 L 36 -56 L 28 0 L -28 0 Z" fill={by(tod, '#7a6a58', '#4a4037', '#352e28')} />
      <rect x={-40} y={-62} width={80} height={10} rx={3} fill={by(tod, '#6b5d4e', '#40372f', '#2e2823')} />
    </g>
  );
}

/** Floor boards running towards the camera. */
function Boards({ y, tod }: { y: number; tod: Tod }) {
  return <g>{Array.from({ length: 11 }, (_, k) => <rect key={k} x={-300} y={y + 30 + k * 46 + k * k * 6} width={1680} height={3} fill="#000" opacity={tod === 'day' ? 0.1 : 0.16} />)}</g>;
}

/** The ceiling line of a room (everything above it a shade darker). */
function Ceiling({ y = 560, tod }: { y?: number; tod: Tod }) {
  return (
    <g>
      <rect x={-300} y={-400} width={1680} height={y + 400} fill="#000" opacity={tod === 'day' ? 0.12 : 0.22} />
      <rect x={-300} y={y} width={1680} height={14} fill="#fff" opacity={tod === 'day' ? 0.14 : 0.06} />
      <rect x={-300} y={y + 14} width={1680} height={6} fill="#000" opacity={0.12} />
    </g>
  );
}

/** Snow falling inside a box (the whole set by default). */
function Snow({ frame, n = 120, x0 = -300, x1 = 1380, y0 = -400, y1 = 2320, o = 0.85 }: { frame: number; n?: number; x0?: number; x1?: number; y0?: number; y1?: number; o?: number }) {
  const w = x1 - x0, h = y1 - y0;
  return (
    <g>
      {Array.from({ length: n }, (_, k) => (
        <circle key={k} cx={x0 + wrap(hash(k) * w + Math.sin(frame / 28 + k) * 14 + frame * 0.4, 0, w)} cy={y0 + wrap(hash(k + 9) * h + frame * (1.4 + hash(k + 2) * 1.8), 0, h)} r={2 + hash(k + 4) * 3.5} fill="#f2f4f6" opacity={o * (0.5 + 0.5 * hash(k + 1))} />
      ))}
    </g>
  );
}

/** Breath in cold air: puffs leaving a mouth at (x, y) towards `dir`. */
function Breath({ x, y, frame, off = 0, dir = 1 }: { x: number; y: number; frame: number; off?: number; dir?: 1 | -1 }) {
  return (
    <g>
      {[0, 1].map((k) => {
        const p = ((frame + off + k * 35) % 70) / 70;
        return <ellipse key={k} cx={x + dir * p * 60} cy={y - p * 26} rx={8 + p * 22} ry={6 + p * 14} fill="#e8eef2" opacity={(1 - p) * 0.55} />;
      })}
    </g>
  );
}

/** A wall clock whose second hand ticks once a second (orange when it's the thing to watch). */
function TickClock({ x, y, r, frame, hand = '#26292e' }: { x: number; y: number; r: number; frame: number; hand?: string }) {
  const sec = Math.floor(frame / 30);
  const rad = (a: number) => (a * Math.PI) / 180;
  const line = (a: number, l: number) => ({ x2: x + Math.sin(rad(a)) * r * l, y2: y - Math.cos(rad(a)) * r * l });
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#e4e1da" stroke="#3a3f46" strokeWidth={r * 0.12} />
      {Array.from({ length: 12 }, (_, k) => <rect key={k} x={x - 1.5} y={y - r * 0.86} width={3} height={r * 0.12} fill="#5a6068" transform={`rotate(${k * 30} ${x} ${y})`} />)}
      <line x1={x} y1={y} {...line(130 + sec * 0.008, 0.5)} stroke="#26292e" strokeWidth={r * 0.1} strokeLinecap="round" />
      <line x1={x} y1={y} {...line(310 + sec * 0.1, 0.75)} stroke="#26292e" strokeWidth={r * 0.07} strokeLinecap="round" />
      <line x1={x} y1={y} {...line(sec * 6, 0.82)} stroke={hand} strokeWidth={r * 0.04} strokeLinecap="round" />
      <circle cx={x} cy={y} r={r * 0.07} fill={hand} />
    </g>
  );
}

/** The business's vehicle parked side-on, its name on the side (no stripe: the set keeps one orange accent). */
function KitVehicle({ kit, x, y, s, frame, tod }: { kit: Kit; x: number; y: number; s: number; frame: number; tod: Tod }) {
  const kind = kit.vehicle === 'pickup' ? 'pickup' : kit.vehicle === 'car' ? 'car' : 'van';
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <Vehicle kind={kind} x={0} y={0} dir={1} frame={0 * frame} tint={by(tod, '#d9dcdf', '#8f949a', '#6f747a')} lights={tod !== 'day'} />
      {kind === 'van' && <text x={12} y={-56} fontFamily="DM Sans" fontWeight={800} fontSize={10} letterSpacing={0.5} fill="#5c6168">{kit.brand.slice(0, 16)}</text>}
      {kind === 'pickup' && <text x={104} y={-46} fontFamily="DM Sans" fontWeight={800} fontSize={6.5} fill="#5c6168">{kit.brand.slice(0, 12)}</text>}
    </g>
  );
}

// ------------------------------------------------------------------ the sets

/** A cold house: the family on the couch under blankets, breath showing, the furnace closet open and dark. */
function FurnaceCold({ frame, pal, tod }: SetProps) {
  const F = 1420;
  const lit = tod !== 'day';
  const couch = by(tod, '#6d7682', '#3e444c', '#33383f');
  const couchDark = by(tod, '#606873', '#353a41', '#2b3035');
  const on = Math.floor(frame / 14) % 2 === 0;
  const flick = 0.8 + 0.2 * Math.sin(frame / 3) * Math.sin(frame / 7);
  const people: { x: number; y: number; s: number; tone: string; cap: string }[] = [
    { x: 260, y: 1411, s: 3.6, tone: '#7a8089', cap: '#8a6f6a' },
    { x: 410, y: 1391, s: 2.9, tone: '#8a9099', cap: '#6f8a7a' },
    { x: 560, y: 1411, s: 3.6, tone: '#6f757e', cap: '#7d7a92' },
  ];
  return (
    <g>
      <defs><clipPath id="h2FcWin"><rect x={150} y={650} width={360} height={340} /></clipPath></defs>
      <Room pal={pal} wall={by(tod, '#7f8a94', '#3f4750', '#2c333a')} floor={F} floorFill={wood(tod)} />
      <Boards y={F} tod={tod} />
      <Ceiling tod={tod} />
      {/* The window: snow outside, frost in the corners. */}
      <StreetWindow x={150} y={650} w={360} h={340} pal={pal} frame={frame} tod={tod} />
      <g clipPath="url(#h2FcWin)">
        <Snow frame={frame} n={40} x0={150} x1={510} y0={650} y1={990} />
        <rect x={150} y={950} width={360} height={40} fill="#e8eef2" opacity={0.7} />
        <path d="M 150 650 L 230 650 Q 190 680 150 740 Z M 510 650 L 430 650 Q 470 690 510 730 Z M 150 990 L 150 900 Q 190 950 250 990 Z" fill="#e8eef2" opacity={0.4} />
      </g>
      <path d="M 104 620 L 156 620 L 150 1060 L 112 1060 Z M 504 620 L 556 620 L 548 1060 L 510 1060 Z" fill={by(tod, '#8a8378', '#4a453f', '#3a3632')} />
      <rect x={100} y={612} width={460} height={10} rx={5} fill="#2f3338" />
      {/* A picture and the thermostat turned right down. */}
      <rect x={620} y={760} width={150} height={120} fill="#2f3338" />
      <rect x={630} y={770} width={130} height={100} fill={by(tod, '#8a9aa8', '#3c454e', '#2b3238')} />
      <rect x={760} y={980} width={64} height={84} rx={10} fill={by(tod, '#d9d4ca', '#6e6b64', '#55524d')} />
      <circle cx={792} cy={1022} r={22} fill={by(tod, '#b9b4a8', '#5c5850', '#45423c')} />
      <line x1={792} y1={1022} x2={776} y2={1036} stroke="#2a2d32" strokeWidth={4} strokeLinecap="round" />
      {/* The couch, the family under blankets in hats. */}
      <rect x={140} y={1190} width={580} height={150} rx={22} fill={couch} />
      <rect x={160} y={1206} width={260} height={110} rx={18} fill={couchDark} />
      <rect x={440} y={1206} width={260} height={110} rx={18} fill={couchDark} />
      <rect x={150} y={1310} width={560} height={50} rx={12} fill={couchDark} />
      <rect x={120} y={1355} width={620} height={40} rx={8} fill={couch} />
      <rect x={140} y={1395} width={14} height={25} fill="#2a2d32" />
      <rect x={706} y={1395} width={14} height={25} fill="#2a2d32" />
      {people.map((p) => <Guy key={p.x} x={p.x} y={p.y} s={p.s} pose="sit" tone={p.tone} cap={p.cap} face={1} />)}
      <path d="M 150 1262 Q 230 1214 300 1232 Q 360 1250 410 1266 Q 470 1250 520 1232 Q 590 1214 670 1256 L 712 1400 Q 420 1424 130 1400 Z" fill={by(tod, '#8a7f9a', '#4d4657', '#3d3746')} />
      <path d="M 470 1240 Q 560 1214 660 1250 L 700 1330 Q 600 1300 480 1320 Z" fill={by(tod, '#7b8fa0', '#445260', '#35414c')} />
      {[0, 1, 2].map((k) => <path key={k} d={`M ${220 + k * 150} 1290 q 20 50 0 100`} stroke="#000" strokeWidth={4} fill="none" opacity={0.12} />)}
      <rect x={96} y={1250} width={60} height={150} rx={24} fill={couch} />
      <rect x={704} y={1250} width={60} height={150} rx={24} fill={couch} />
      {people.map((p, k) => <Breath key={p.x} x={p.x + 14 * p.s} y={p.y - 66 * p.s} frame={frame} off={k * 23} />)}
      {/* Coffee table: candles and hot drinks. */}
      <rect x={180} y={1540} width={480} height={18} rx={4} fill={by(tod, '#5a5048', '#3a332d', '#2c2622')} />
      <rect x={200} y={1558} width={14} height={90} fill="#2f2a25" />
      <rect x={626} y={1558} width={14} height={90} fill="#2f2a25" />
      {[250, 296].map((x, k) => (
        <g key={x}>
          {lit && <Glow x={x} y={1480} rx={120} ry={90} o={flick} />}
          <rect x={x - 12} y={1490 + k * 14} width={24} height={50 - k * 14} fill="#e4e1da" />
          <ellipse cx={x} cy={1478 + k * 14 + Math.sin(frame / 3 + k)} rx={5} ry={10 * flick} fill={lit ? '#f2d675' : '#d9d4ca'} opacity={lit ? 1 : 0.4} />
        </g>
      ))}
      {[480, 560].map((x, k) => (
        <g key={x}>
          <rect x={x} y={1498} width={40} height={42} rx={6} fill={k ? '#b8ac94' : '#d9d4ca'} />
          <Steam x={x + 10} y={1494} frame={frame + k * 20} n={2} h={50} />
        </g>
      ))}
      {/* The furnace closet: door open, the furnace dark, its fault light blinking. */}
      <rect x={810} y={960} width={330} height={460} fill={pal.trim} />
      <rect x={826} y={976} width={298} height={444} fill="#0e0f11" />
      <rect x={960} y={976} width={30} height={104} fill={by(tod, '#3a3e44', '#26292d', '#1c1e21')} />
      <rect x={860} y={1080} width={230} height={340} rx={4} fill={by(tod, '#4a4f56', '#2e3237', '#23262a')} />
      {Array.from({ length: 6 }, (_, k) => <rect key={k} x={890} y={1250 + k * 18} width={170} height={7} rx={3} fill="#000" opacity={0.3} />)}
      <rect x={890} y={1110} width={170} height={110} rx={3} fill="#000" opacity={0.18} />
      <Alert x={975} y={1150} r={60} frame={frame} />
      <circle cx={975} cy={1150} r={8} fill={on ? C.orange : '#5a3a2c'} />
      <path d="M 1140 960 L 1210 984 L 1210 1440 L 1140 1420 Z" fill={by(tod, '#9aa0a6', '#52575d', '#3f4348')} />
      <rect x={1152} y={1180} width={8} height={36} rx={4} fill="#2a2d32" />
      {/* Close to the camera: a basket of more blankets, an armchair. */}
      <path d="M 0 1660 L 280 1660 L 260 1840 L 20 1840 Z" fill={by(tod, '#8a7f72', '#3d3833', '#2c2925')} />
      <path d="M 0 1666 Q 70 1590 140 1630 Q 210 1580 290 1666 Z" fill={by(tod, '#9aa6b4', '#454c55', '#30363d')} />
      <rect x={780} y={1700} width={700} height={700} rx={90} fill={by(tod, '#4a525c', '#262b31', '#1d2126')} />
      <rect x={-300} y={1650} width={1680} height={670} fill="url(#shade)" opacity={0.7} />
    </g>
  );
}

/** A homeowner with a flashlight at an open breaker panel in a dark hallway, the lights out. */
function ElectricalPanel({ frame, pal, tod, fx }: SetProps) {
  const ring = fx === 'ring';
  const F = 1420;
  const ty = 1180 + Math.sin(frame / 25) * 22;
  const tipX = 572, tipY = 1212;
  const flick = 0.8 + 0.2 * Math.sin(frame / 3) * Math.sin(frame / 8);
  return (
    <g>
      <Room pal={pal} wall={by(tod, '#5c6167', '#2c2f34', '#1e2024')} floor={F} floorFill={wood(tod)} />
      <Boards y={F} tod={tod} />
      <Ceiling tod={tod} />
      <ellipse cx={560} cy={584} rx={50} ry={14} fill={by(tod, '#8d9297', '#45484c', '#36393c')} />
      {/* A dark doorway, pictures, the window at the end of the hall. */}
      <rect x={30} y={990} width={210} height={430} fill={pal.trim} />
      <rect x={44} y={1004} width={182} height={416} fill="#0b0c0d" />
      <rect x={300} y={860} width={130} height={100} fill="#2f3338" />
      <rect x={310} y={870} width={110} height={80} fill={by(tod, '#6c7a88', '#2f363e', '#23292e')} />
      <StreetWindow x={900} y={740} w={220} h={260} pal={pal} frame={frame} tod={tod} />
      <path d="M 900 1000 L 1120 1000 L 1200 1420 L 840 1420 Z" fill="#c9d2da" opacity={tod === 'day' ? 0.08 : 0.05} />
      {/* A console table: a candle burning, a phone. */}
      <rect x={870} y={1280} width={260} height={14} fill={by(tod, '#5a5048', '#3a332d', '#2c2622')} />
      <rect x={884} y={1294} width={12} height={126} fill="#2f2a25" />
      <rect x={1104} y={1294} width={12} height={126} fill="#2f2a25" />
      <FlatPhone x={1020} y={1280} frame={frame} ring={ring} />
      {/* The breaker panel, door open, one breaker tripped. */}
      <path d="M 640 1060 L 596 1078 L 596 1318 L 640 1300 Z" fill={by(tod, '#8a8f95', '#4f5459', '#3e4247')} />
      <rect x={640} y={1060} width={150} height={240} rx={4} fill={by(tod, '#9aa0a6', '#5c6168', '#4a4f55')} />
      <rect x={652} y={1072} width={126} height={216} fill="#26292e" />
      <rect x={712} y={1076} width={6} height={208} fill="#3a3f46" />
      {Array.from({ length: 9 }, (_, r) => [0, 1].map((c) => {
        const trip = r === 3 && c === 0;
        return <rect key={`${r}${c}`} x={658 + c * 62 + (trip ? 8 : 0)} y={1080 + r * 23} width={48} height={16} rx={2} fill={trip ? C.orange : '#b9bdc2'} />;
      }))}
      {/* Everything dark... */}
      <rect x={-300} y={-400} width={1680} height={2720} fill="#000" opacity={tod === 'day' ? 0.3 : 0.4} />
      {/* ...except the candle, the window, the beam. */}
      <Glow x={930} y={1250} rx={170} ry={130} o={flick} />
      <rect x={922} y={1240} width={20} height={40} fill="#e4e1da" />
      <ellipse cx={932} cy={1230 + Math.sin(frame / 3)} rx={5} ry={10 * flick} fill="#f2d675" />
      <path d={`M ${tipX} ${tipY - 6} L 840 ${ty - 120} L 840 ${ty + 120} L ${tipX} ${tipY + 6} Z`} fill="url(#beam)" />
      <path d={`M ${tipX} ${tipY - 6} L 840 ${ty - 120} L 840 ${ty + 120} L ${tipX} ${tipY + 6} Z`} fill="url(#beam)" />
      <ellipse cx={715} cy={ty} rx={95} ry={115} fill="#fff2c8" opacity={0.16} />
      {Array.from({ length: 10 }, (_, k) => {
        const p = wrap(hash(k) + frame / 300, 0, 1);
        return <circle key={k} cx={tipX + p * 250} cy={tipY + (ty - tipY) * p + Math.sin(frame / 20 + k) * 40 * p} r={2} fill="#fff2c8" opacity={0.5 * (1 - p)} />;
      })}
      <circle cx={715} cy={1149} r={26} fill="url(#alert)" />
      {/* The homeowner, flashlight up. */}
      <Guy x={430} y={F} s={4} tone="#7a8089" face={1} arms={[[8, -36, 10, -24], [14, -48, 22, -52]]}>
        <g transform="rotate(-6 22 -52)">
          <rect x={18} y={-55} width={16} height={6} rx={2} fill="#2a2d32" />
          <rect x={33} y={-56} width={3} height={8} rx={1} fill="#fff2c8" />
        </g>
      </Guy>
      {/* Close to the camera: a runner rug, shoes by the door. */}
      <rect x={-300} y={F + 4} width={1680} height={20} rx={8} fill={by(tod, '#4f4844', '#2a2725', '#1f1d1c')} />
      <ellipse cx={120} cy={1700} rx={60} ry={16} fill="#16171a" />
      <ellipse cx={200} cy={1710} rx={60} ry={16} fill="#16171a" />
      <rect x={760} y={1660} width={700} height={700} rx={20} fill="#0f1012" opacity={0.8} />
      <rect x={-300} y={1600} width={1680} height={720} fill="url(#shade)" opacity={0.8} />
    </g>
  );
}

/** A family at the dinner table, opening takeout bags and containers. */
function FamilyTakeoutDinner({ frame, pal, tod, fx }: SetProps) {
  const ring = fx === 'ring';
  const F = 1420;
  const lit = tod !== 'day';
  const lift = Math.sin(frame / 22) * 6;
  const chair = by(tod, '#5a5048', '#3a332d', '#2c2622');
  const kraft = by(tod, '#b8a07a', '#6e604a', '#544939');
  const box = by(tod, '#e4e1da', '#9a978f', '#7a7770');
  return (
    <g>
      <Room pal={pal} wall={pal.wall[3]} floor={F} floorFill={wood(tod)} />
      <Boards y={F} tod={tod} />
      <Ceiling tod={tod} />
      <StreetWindow x={60} y={700} w={330} h={300} pal={pal} frame={frame} tod={tod} van={{ kind: 'car', tint: '#9aa0a8' }} />
      <rect x={700} y={760} width={170} height={130} fill="#2f3338" />
      <rect x={712} y={772} width={146} height={106} fill={by(tod, '#8a9aa8', '#3c454e', '#2b3238')} />
      {/* The sideboard. */}
      <rect x={920} y={1240} width={400} height={180} fill={by(tod, '#6b5d4e', '#3c342d', '#2c2622')} />
      {[0, 1, 2].map((k) => <rect key={k} x={930 + k * 130} y={1252} width={122} height={156} fill="#000" opacity={0.1} />)}
      <Plant x={1180} y={1240} s={0.8} frame={frame} tod={tod} i={1} />
      {/* The pendant over the table. */}
      <rect x={520} y={572} width={40} height={10} rx={3} fill="#2a2d32" />
      <rect x={538} y={580} width={4} height={420} fill="#2a2d32" />
      {lit && <Glow x={540} y={1100} rx={360} ry={240} o={0.9} />}
      <path d="M 480 1040 L 600 1040 L 572 990 L 508 990 Z" fill="#2f3338" />
      <ellipse cx={540} cy={1042} rx={36} ry={7} fill={lit ? '#fff0c4' : '#8d9297'} />
      {/* Chairs and the family: a parent sitting, one standing at the bags, a kid on a tall chair. */}
      <rect x={136} y={1160} width={14} height={260} rx={5} fill={chair} />
      <rect x={136} y={1319} width={110} height={12} rx={4} fill={chair} />
      <Guy x={200} y={F} s={3.6} pose="sit" tone="#7a8089" face={1} arms={[[12, -40, 26, -42]]} />
      <Guy x={560} y={F} s={3.6} tone="#6f757e" face={1} arms={[[12, -40, 20, -36], [8, -48, 6, -50 + lift / 3.6]]}>
        <path d={`M -2 ${-54 + lift / 3.6} l 16 0 l -3 12 l -10 0 z`} fill={box} />
      </Guy>
      <rect x={930} y={1180} width={14} height={240} rx={5} fill={chair} />
      <rect x={830} y={1309} width={114} height={12} rx={4} fill={chair} />
      <rect x={836} y={1321} width={10} height={99} fill={chair} />
      <Guy x={890} y={1390} s={2.9} pose="sit" tone="#8a9099" face={-1} arms={[[-4, -36, -12, -40]]} />
      {/* The table, bags and containers, steam. */}
      <rect x={250} y={1285} width={590} height={16} rx={3} fill={by(tod, '#7a6a58', '#4a4037', '#352e28')} />
      <rect x={268} y={1301} width={14} height={119} fill={by(tod, '#5a4c3e', '#3a3029', '#2a231e')} />
      <rect x={808} y={1301} width={14} height={119} fill={by(tod, '#5a4c3e', '#3a3029', '#2a231e')} />
      <path d="M 600 1285 L 600 1185 L 612 1176 L 680 1176 L 692 1185 L 692 1285 Z" fill={kraft} />
      <path d="M 600 1185 L 692 1185" stroke="#000" strokeWidth={3} opacity={0.15} />
      <rect x={628} y={1212} width={36} height={24} rx={3} fill={C.orange} />
      <path d="M 700 1285 L 790 1285 L 796 1262 L 694 1262 Z" fill={kraft} opacity={0.9} />
      <path d="M 450 1285 L 520 1285 L 528 1240 L 442 1240 Z" fill={box} />
      <path d="M 442 1240 L 470 1222 L 500 1222 L 528 1240" fill="none" stroke={box} strokeWidth={4} />
      <Steam x={474} y={1232} frame={frame} n={2} h={70} />
      <rect x={360} y={1254} width={60} height={31} rx={4} fill={box} />
      <ellipse cx={390} cy={1254} rx={30} ry={6} fill={by(tod, '#b0845c', '#6a5038', '#52402d')} />
      <Steam x={380} y={1250} frame={frame + 30} n={2} h={60} />
      <rect x={730} y={1240} width={50} height={22} rx={4} fill={box} />
      {[300, 560].map((x) => <ellipse key={x} cx={x} cy={1283} rx={36} ry={5} fill="#d9d4ca" />)}
      <rect x={780} y={1244} width={20} height={40} rx={3} fill="#c9d2da" opacity={0.6} />
      <FlatPhone x={250} y={1285} frame={frame} ring={ring} />
      {/* Close to the camera: the backs of two empty chairs, the rug edge. */}
      <rect x={-300} y={1600} width={1680} height={24} rx={8} fill={by(tod, '#6b6460', '#3d3936', '#2f2c2a')} />
      {[160, 760].map((x) => (
        <g key={x}>
          <rect x={x} y={1700} width={24} height={640} rx={8} fill={chair} />
          <rect x={x + 216} y={1700} width={24} height={640} rx={8} fill={chair} />
          <rect x={x} y={1730} width={240} height={24} rx={8} fill={chair} />
          <rect x={x} y={1800} width={240} height={18} rx={8} fill={chair} />
        </g>
      ))}
      <rect x={-300} y={1640} width={1680} height={680} fill="url(#shade)" opacity={0.7} />
    </g>
  );
}

/** Someone pacing the kitchen with the phone to their ear, on hold, the clock ticking over the stove. */
function OnHoldKitchen({ frame, pal, tod, fx }: SetProps) {
  const ring = fx === 'ring';
  const F = 1420;
  const u = (frame % 220) / 220;
  const right = u < 0.5;
  const moving = (u > 0.02 && u < 0.4) || (u > 0.52 && u < 0.9);
  const px = right ? 260 + 300 * smooth((u - 0.02) / 0.38) : 560 - 300 * smooth((u - 0.52) / 0.38);
  const face: 1 | -1 = right ? 1 : -1;
  const cab = by(tod, '#8a8378', '#4a453f', '#3a3632');
  const s = 4;
  return (
    <g>
      <Room pal={pal} wall={pal.wall[3]} floor={F} floorFill={wood(tod)} />
      <Boards y={F} tod={tod} />
      <Ceiling tod={tod} />
      {/* The fridge and the window. */}
      <rect x={-260} y={1020} width={300} height={400} rx={12} fill={by(tod, '#c3c6c9', '#5d6268', '#4a4e54')} />
      <rect x={-260} y={1150} width={300} height={5} fill="#000" opacity={0.2} />
      <rect x={20} y={1050} width={8} height={70} rx={4} fill="#7a8089" />
      <rect x={20} y={1180} width={8} height={120} rx={4} fill="#7a8089" />
      <StreetWindow x={140} y={740} w={300} h={260} pal={pal} frame={frame} tod={tod} van={{ kind: 'car', tint: '#9aa0a8' }} />
      {/* Upper cupboards, backsplash, counters, the stove with its clock, the wall clock. */}
      <rect x={600} y={700} width={150} height={260} fill={cab} />
      <rect x={1000} y={700} width={400} height={260} fill={cab} />
      {[1010, 1140, 1270].map((x) => <rect key={x} x={x} y={710} width={120} height={240} fill="#000" opacity={0.07} />)}
      <rect x={600} y={1080} width={800} height={176} fill={by(tod, '#a6a9a6', '#55585a', '#414446')} />
      {Array.from({ length: 4 }, (_, r) => <rect key={r} x={600} y={1080 + r * 44} width={800} height={2} fill="#000" opacity={0.15} />)}
      <TickClock x={870} y={860} r={70} frame={frame} hand={C.orange} />
      <rect x={600} y={1256} width={160} height={164} fill={cab} />
      <rect x={980} y={1256} width={420} height={164} fill={cab} />
      <rect x={590} y={1246} width={180} height={16} fill={by(tod, '#7a756d', '#45413c', '#35322e')} />
      <rect x={970} y={1246} width={420} height={16} fill={by(tod, '#7a756d', '#45413c', '#35322e')} />
      <rect x={760} y={1150} width={220} height={100} rx={4} fill={by(tod, '#9aa0a6', '#5c6168', '#464a50')} />
      <rect x={820} y={1176} width={100} height={36} rx={3} fill="#16171a" />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={830 + k * 20 + (k > 1 ? 6 : 0)} y={1184} width={12} height={20} rx={1} fill="#8fc0a8" opacity={0.6} />)}
      {Math.floor(frame / 15) % 2 === 0 && <g><circle cx={870} cy={1189} r={2} fill="#8fc0a8" /><circle cx={870} cy={1199} r={2} fill="#8fc0a8" /></g>}
      <rect x={760} y={1250} width={220} height={170} fill={by(tod, '#b9bdc2', '#62666c', '#4c5055')} />
      <rect x={780} y={1290} width={180} height={100} rx={6} fill="#26292e" />
      <rect x={780} y={1266} width={180} height={10} rx={5} fill="#5a6068" />
      <path d={`M 830 1276 l 0 34 q ${Math.sin(frame / 25) * 6} 20 0 40 l 30 0 q ${Math.sin(frame / 25) * 6} -20 0 -40 l 0 -34`} fill="#8a9aa8" opacity={0.9} />
      <rect x={800} y={1208} width={90} height={42} rx={8} fill="#3a3f46" />
      <rect x={790} y={1204} width={110} height={8} rx={4} fill="#2a2d32" />
      <Steam x={830} y={1200} frame={frame} n={3} h={80} />
      <rect x={1060} y={1206} width={60} height={40} rx={10} fill={by(tod, '#6c7a88', '#3a434c', '#2d343b')} />
      {/* The person pacing, phone to the ear. */}
      <Guy x={px} y={F} s={s} pose={moving ? 'walk' : 'stand'} phase={frame / 4} tone="#7a8089" face={face} arms={[[6, -38, 8, -24], EAR_ARM]}>
        <EarPhone />
      </Guy>
      {ring && <Rings x={px + 10 * face * s} y={F - 72 * s} frame={frame} r={18} w={4} />}
      {/* Close to the camera: the island with a fruit bowl and a dish towel. */}
      <rect x={-300} y={1740} width={1680} height={600} fill={by(tod, '#5c5650', '#34302c', '#282522')} />
      <rect x={-300} y={1720} width={1680} height={30} fill={by(tod, '#7a756d', '#45413c', '#35322e')} />
      <path d="M 140 1720 Q 250 1810 360 1720 Z" fill="#c9c6bd" />
      {[0, 1, 2, 3].map((k) => <circle key={k} cx={190 + k * 40} cy={1702 - (k % 2) * 16} r={24} fill={['#a7a35c', '#9a6f5c', '#b8a06a', '#7f8f5c'][k]} />)}
      <path d={`M 860 1750 L 960 1750 L ${966 + Math.sin(frame / 30) * 4} 1900 L ${854 + Math.sin(frame / 30) * 4} 1900 Z`} fill={by(tod, '#8a9aa8', '#3c454e', '#2b3238')} />
      <rect x={-300} y={1640} width={1680} height={680} fill="url(#shade)" opacity={0.6} />
    </g>
  );
}

/** An air conditioner beside a house on a hot day, a technician kneeling at it with tools. */
function HvacOutside({ frame, pal, tod, kit }: SetProps) {
  const unit = by(tod, '#c9ccd0', '#6e737a', '#55595f');
  const turn = Math.sin(frame / 10) * 3;
  const lawn = by(tod, '#6c7260', '#2c322b', '#1e231f');
  const sun = tod === 'day';
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={1100} />
      {sun && <circle cx={900} cy={180} r={90} fill="#efe6cf" opacity={0.55} />}
      {sun && <circle cx={900} cy={180} r={160} fill="#efe6cf" opacity={0.12} />}
      {/* Neighbours and the back fence. */}
      {[0, 1, 2].map((k) => (
        <g key={k}>
          <rect x={700 + k * 360} y={760 - (k % 2) * 40} width={300} height={400} fill={pal.far} />
          <path d={`M ${680 + k * 360} ${760 - (k % 2) * 40} L ${850 + k * 360} ${640 - (k % 2) * 40} L ${1020 + k * 360} ${760 - (k % 2) * 40} Z`} fill={pal.far} />
        </g>
      ))}
      {Array.from({ length: 36 }, (_, k) => <rect key={k} x={-300 + k * 48} y={1080} width={40} height={140} fill={k % 2 ? pal.wall[2] : pal.wall[0]} opacity={0.6} />)}
      <rect x={-300} y={1200} width={1680} height={1120} fill={lawn} />
      {/* The business's van out on the street, past the fence. */}
      <KitVehicle kit={kit} x={770} y={1210} s={1.6} frame={frame} tod={tod} />
      {/* The side of the house. */}
      <rect x={-300} y={560} width={1040} height={760} fill={pal.wall[1]} />
      {Array.from({ length: 27 }, (_, k) => <rect key={k} x={-300} y={580 + k * 28} width={1040} height={3} fill="#000" opacity={0.07} />)}
      <rect x={-320} y={520} width={1090} height={50} fill={pal.roof} />
      <rect x={-320} y={566} width={1090} height={14} fill={pal.trim} />
      <rect x={724} y={580} width={16} height={740} fill={pal.trim} />
      <rect x={30} y={740} width={250} height={240} fill={pal.trim} />
      <Win x={44} y={754} w={222} h={212} lit={tod !== 'day'} pal={pal} />
      <rect x={540} y={940} width={70} height={90} rx={4} fill={by(tod, '#8a8f95', '#4f5459', '#3e4247')} />
      <path d="M 575 1030 L 575 1120 L 600 1120" stroke="#3a3f46" strokeWidth={8} fill="none" />
      {/* The condenser on its pad, fan turning, pipes into the wall. */}
      <rect x={-300} y={1320} width={1680} height={30} fill="#000" opacity={0.12} />
      <rect x={470} y={1300} width={320} height={26} fill={by(tod, '#a6a39b', '#5a5853', '#45433f')} />
      <path d="M 500 1160 L 500 1000 L 740 1000" stroke={by(tod, '#8c7360', '#544538', '#40352b')} strokeWidth={10} fill="none" />
      <path d="M 520 1160 L 520 1020 L 740 1020" stroke="#2a2d32" strokeWidth={14} fill="none" />
      <rect x={490} y={1090} width={280} height={210} rx={6} fill={unit} />
      {Array.from({ length: 10 }, (_, k) => <rect key={k} x={500} y={1104 + k * 18} width={84} height={4} fill="#000" opacity={0.2} />)}
      <circle cx={672} cy={1195} r={84} fill="#2a2d32" />
      {[0, 1, 2].map((k) => <ellipse key={k} cx={672} cy={1160} rx={18} ry={34} fill="#6c7178" transform={`rotate(${frame * 9 + k * 120} 672 1195)`} />)}
      {[30, 55, 80].map((r) => <circle key={r} cx={672} cy={1195} r={r} fill="none" stroke={unit} strokeWidth={3} opacity={0.8} />)}
      <circle cx={672} cy={1195} r={10} fill={unit} />
      <rect x={790} y={1150} width={24} height={160} rx={3} fill={unit} transform="rotate(8 802 1310)" />
      {/* Heat coming off the unit and the ground. */}
      {[0, 1, 2, 3].map((k) => (
        <path key={k} d={`M ${560 + k * 60} 1080 q ${10 * Math.sin(frame / 10 + k)} -40 0 -80 q ${-10 * Math.sin(frame / 10 + k)} -40 0 -80`} stroke="#fff" strokeWidth={4} fill="none" opacity={sun ? 0.18 : 0.08} />
      ))}
      {/* Gauges hooked on the unit, hoses to the service ports and the tank. */}
      <path d="M 520 1124 Q 470 1260 506 1290" stroke="#3a4a5c" strokeWidth={5} fill="none" />
      <path d="M 560 1124 Q 600 1240 560 1268" stroke="#5c3a3a" strokeWidth={5} fill="none" />
      <path d="M 540 1124 Q 400 1300 300 1330" stroke="#c9b48f" strokeWidth={5} fill="none" />
      <rect x={506} y={1090} width={70} height={36} rx={6} fill={C.orange} />
      {[524, 558].map((x) => <g key={x}><circle cx={x} cy={1084} r={15} fill="#e4e1da" stroke="#2a2d32" strokeWidth={3} /><line x1={x} y1={1084} x2={x + 10 * Math.cos(frame / 20 + x)} y2={1084 - 10 * Math.abs(Math.sin(frame / 20 + x))} stroke="#2a2d32" strokeWidth={2} /></g>)}
      <rect x={280} y={1250} width={60} height={110} rx={26} fill="#6c8a9a" />
      <rect x={296} y={1236} width={28} height={18} rx={4} fill="#3a3f46" />
      {/* The technician, kneeling at the service ports with a wrench. */}
      <Guy x={400} y={1420} s={3.8} pose="kneel" tone="#5f656d" cap="#3a4a5c" brim face={1} arms={[[14, -40, 24, -50 + turn], [12, -30, 20, -30]]}>
        <g transform={`rotate(${turn * 6} 24 ${-50 + turn})`}><rect x={22} y={-60 + turn} width={4} height={18} rx={1} fill="#8a8f95" /></g>
      </Guy>
      {/* The open toolbox and a water bottle. */}
      <rect x={110} y={1380} width={160} height={70} rx={4} fill="#3a434c" />
      <path d="M 110 1380 L 90 1330 L 250 1330 L 270 1380 Z" fill="#4a5560" />
      {[0, 1, 2].map((k) => <rect key={k} x={130 + k * 40} y={1360 - k * 6} width={8} height={24} fill={['#8a8f95', '#c9a640', '#6c7178'][k]} />)}
      <rect x={60} y={1400} width={26} height={54} rx={8} fill="#c9d2da" opacity={0.7} />
      {/* Close to the camera: a dry garden bed, shrubs, a coiled hose. */}
      <rect x={-300} y={1600} width={1680} height={120} fill={by(tod, '#6a5848', '#3b3129', '#2a231d')} />
      {Array.from({ length: 10 }, (_, k) => <circle key={k} cx={-260 + k * 180} cy={1860 + (k % 2) * 30} r={100 + (k % 3) * 18} fill={pal.tree[k % 3]} />)}
      {[0, 1, 2].map((k) => <ellipse key={k} cx={880} cy={1650} rx={90 - k * 22} ry={30 - k * 6} fill="none" stroke="#4f6f5a" strokeWidth={8} />)}
      <rect x={-300} y={1700} width={1680} height={620} fill="url(#shade)" opacity={0.5} />
    </g>
  );
}

/** A painter up a ladder painting the outside of a house, drop cloths and paint cans below. */
function HousePainting({ frame, pal, tod, t }: SetProps) {
  const fresh = by(tod, '#7f93a3', '#46525c', '#363f47');
  const wet = Math.min(330, 60 + t * 2.4);
  const roll = Math.sin(frame / 12) * 12;
  const brush = Math.sin(frame / 7) * 3;
  const cloth = by(tod, '#d9d4ca', '#7a766e', '#5e5b55');
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={700} />
      <Clouds pal={pal} frame={frame} y={60} />
      {/* The house front: new colour up to the ladder, old colour past it. */}
      <path d="M -340 440 L 540 120 L 1420 440 Z" fill={pal.roof} />
      <rect x={-300} y={430} width={1680} height={940} fill={pal.wall[1]} />
      <rect x={-300} y={430} width={900} height={940} fill={fresh} />
      <rect x={600} y={600} width={100} height={wet} fill={fresh} />
      <rect x={600} y={600 + wet - 6} width={100} height={6} fill="#fff" opacity={0.15} />
      {Array.from({ length: 33 }, (_, k) => <rect key={k} x={-300} y={450 + k * 28} width={1680} height={3} fill="#000" opacity={0.08} />)}
      {[[60, 520], [860, 520], [60, 900], [860, 900]].map(([x, y]) => (
        <g key={`${x}${y}`}>
          <rect x={x - 14} y={y - 14} width={208} height={218} fill="#d9d6cf" opacity={0.85} />
          <Win x={x} y={y} w={180} h={190} lit={hash(x + y) < pal.lit} pal={pal} />
        </g>
      ))}
      <rect x={410} y={1050} width={150} height={320} fill="#d9d6cf" opacity={0.85} />
      <rect x={424} y={1064} width={122} height={306} fill={by(tod, '#5a6470', '#323840', '#272c32')} />
      <rect x={-300} y={1330} width={1680} height={40} fill="#d9d6cf" opacity={0.7} />
      <rect x={-300} y={1330} width={720} height={40} fill="#fff" opacity={0.15} />
      {/* The ground, drop cloths, cans and a tray. */}
      <rect x={-300} y={1370} width={1680} height={950} fill={grass(tod)} />
      <path d="M -120 1380 L 1100 1380 Q 1140 1430 1090 1490 L -100 1500 Q -150 1440 -120 1380 Z" fill={cloth} />
      {[0, 1, 2, 3].map((k) => <path key={k} d={`M ${40 + k * 260} 1390 q 30 50 -10 100`} stroke="#000" strokeWidth={4} fill="none" opacity={0.08} />)}
      {[[200, 0], [270, 1], [930, 2]].map(([x, k]) => (
        <g key={x}>
          <rect x={x} y={1400} width={56} height={66} rx={4} fill={by(tod, '#a9adb2', '#5c6066', '#45494e')} />
          <rect x={x - 2} y={1398} width={60} height={8} rx={3} fill={k === 1 ? fresh : '#6c7178'} />
          <rect x={x + 8} y={1420} width={40} height={20} fill={fresh} opacity={0.8} />
        </g>
      ))}
      <path d="M 340 1470 L 480 1470 L 470 1440 L 360 1440 Z" fill="#5c6168" />
      <rect x={372} y={1444} width={90} height={10} fill={fresh} />
      {/* The ladder against the wall, the painter on it with a roller. */}
      <g>
        <rect x={628} y={560} width={10} height={920} fill="#a9adb2" />
        <rect x={712} y={560} width={10} height={920} fill="#a9adb2" />
        {Array.from({ length: 20 }, (_, k) => <rect key={k} x={638} y={600 + k * 44} width={74} height={7} fill="#a9adb2" />)}
      </g>
      <rect x={714} y={950} width={44} height={50} rx={4} fill={by(tod, '#a9adb2', '#5c6066', '#45494e')} />
      <Guy x={676} y={1040} s={3.4} tone="#d9d6cf" hard face={-1} arms={[[10, -60, 18, -78 + roll / 3.4], [12, -40, 18, -44]]}>
        <rect x={16} y={-80 + roll / 3.4} width={4} height={16} fill="#3a3f46" />
        <rect x={10} y={-86 + roll / 3.4} width={20} height={7} rx={3} fill={fresh} />
      </Guy>
      {/* A second painter cutting in the trim by the door. */}
      <Guy x={820} y={1470} s={3.4} tone="#d9d6cf" cap="#c9c6bd" brim face={-1} arms={[[14, -38, 22, -36 + brush], [8, -36, 10, -24]]}>
        <rect x={20} y={-40 + brush} width={4} height={10} fill="#6b5d4e" />
        <rect x={19} y={-32 + brush} width={6} height={5} fill={fresh} />
      </Guy>
      {/* Close to the camera: shrubs and a sawhorse. */}
      {Array.from({ length: 10 }, (_, k) => <circle key={k} cx={-260 + k * 180} cy={1900 + (k % 2) * 30} r={110 + (k % 3) * 18} fill={pal.tree[k % 3]} />)}
      <path d="M 980 1820 L 1240 1820 M 1000 1820 L 980 1920 M 1020 1820 L 1040 1920 M 1200 1820 L 1180 1920 M 1220 1820 L 1240 1920" stroke={by(tod, '#8a7458', '#4f4334', '#3b3228')} strokeWidth={14} />
      <rect x={-300} y={1700} width={1680} height={620} fill="url(#shade)" opacity={0.5} />
    </g>
  );
}

/** A snowed-in driveway at dawn: a homeowner shovelling, a plow truck going past. */
function SnowDriveway({ frame, pal, tod, t }: SetProps) {
  const snow = by(tod, '#e4e8ec', '#a9b2bd', '#7f8894');
  const snowDark = by(tod, '#cdd3da', '#8e98a4', '#69727e');
  const c = (frame % 64) / 64;
  const dig = c < 0.4 ? smooth(c / 0.4) : c < 0.6 ? 1 : 1 - smooth((c - 0.6) / 0.4);
  const toss = c > 0.55 && c < 0.95 ? (c - 0.55) / 0.4 : -1;
  const pile = Math.min(70, 30 + t * 0.4);
  const plow = wrap(-300 + frame * 7, -700, 1700);
  const beacon = Math.floor(frame / 6) % 2 === 0;
  return (
    <g>
      <defs>
        <linearGradient id="h2Dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c9a58a" stopOpacity="0" /><stop offset="1" stopColor="#c9a58a" stopOpacity="0.45" /></linearGradient>
      </defs>
      <Sky pal={pal} tod={tod} frame={frame} horizon={1000} />
      {tod !== 'night' && <rect x={-300} y={400} width={1680} height={600} fill="url(#h2Dawn)" />}
      {/* Houses across the way with snow on their roofs, bare trees. */}
      {[0, 1, 2].map((k) => (
        <g key={k}>
          <rect x={560 + k * 330} y={780 - (k % 2) * 40} width={280} height={300} fill={pal.far} />
          <path d={`M ${540 + k * 330} ${780 - (k % 2) * 40} L ${700 + k * 330} ${660 - (k % 2) * 40} L ${860 + k * 330} ${780 - (k % 2) * 40} Z`} fill={snowDark} opacity={0.8} />
          <Win x={600 + k * 330} y={840 - (k % 2) * 40} w={60} h={70} lit={hash(k + 3) < 0.7} pal={pal} />
        </g>
      ))}
      {[480, 1300].map((x) => (
        <g key={x} stroke={pal.trunk} strokeWidth={8} fill="none">
          <path d={`M ${x} 1080 L ${x} 760 M ${x} 900 L ${x - 60} 820 M ${x} 860 L ${x + 70} 790 M ${x} 980 L ${x + 50} 930`} />
        </g>
      ))}
      <rect x={-300} y={1060} width={1680} height={1260} fill={snow} />
      {/* The house: snow on the roof, the garage door, the porch light on. */}
      <rect x={-300} y={640} width={860} height={440} fill={pal.wall[1]} />
      <path d="M -330 650 L 130 400 L 590 650 Z" fill={pal.roof} />
      <path d="M -330 650 L 130 400 L 590 650 L 560 660 L 130 430 L -300 660 Z" fill={snow} />
      <Win x={-220} y={740} w={120} h={130} lit={tod !== 'day'} pal={pal} />
      <rect x={140} y={820} width={380} height={260} fill={pal.trim} />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={152} y={832 + k * 62} width={356} height={56} fill={by(tod, '#c9ccd0', '#6e737a', '#55595f')} />)}
      <rect x={-60} y={880} width={110} height={200} fill={pal.trim} />
      <Glow x={70} y={900} rx={120} ry={100} o={tod === 'day' ? 0.3 : 1} />
      <rect x={60} y={890} width={18} height={26} fill="#fff0c4" />
      {/* The buried car, snowbanks, the cleared bit of driveway and the pile. */}
      <path d="M -260 1120 Q -250 1000 -150 990 L 0 990 Q 80 1000 110 1080 L 120 1120 Z" fill={snow} />
      <rect x={-150} y={1040} width={140} height={22} fill="#2b3038" opacity={0.6} />
      <path d="M 140 1080 L 500 1080 L 560 1460 L 120 1460 Z" fill={by(tod, '#6a6e73', '#3a3e43', '#2c2f33')} />
      {[0, 1, 2, 3].map((k) => <path key={k} d={`M ${150 + k * 100} ${1100 + k * 6} q 40 ${10 + k * 4} 90 0`} stroke={snow} strokeWidth={10} fill="none" opacity={0.7} />)}
      <path d={`M 560 1470 Q 600 ${1470 - pile - 30} 660 ${1470 - pile} Q 740 ${1470 - pile - 20} 800 1470 Z`} fill={snow} />
      <path d="M 100 1470 Q 80 1300 130 1080 L 60 1080 Q 0 1300 20 1470 Z" fill={snowDark} />
      {/* The homeowner with the shovel. */}
      <Guy x={420} y={1470} s={3.6} tone="#5f656d" cap="#6f7f8a" face={1} arms={[[10, -46, 14, -40 + dig * 8], [16, -34, 24, -22 + dig * 6]]}>
        <path d={`M 10 ${-48 + dig * 8} L ${34 + dig * 4} ${-6 + dig * 6}`} stroke={by(tod, '#8a7458', '#4f4334', '#3b3228')} strokeWidth={3} />
        <path d={`M ${30 + dig * 4} ${-10 + dig * 6} l 14 0 l 2 10 l -16 0 z`} fill="#3a3f46" />
        {dig > 0.5 && <ellipse cx={38 + dig * 4} cy={-10 + dig * 6} rx={8} ry={4} fill={snow} />}
      </Guy>
      <rect x={414} y={1260} width={30} height={14} rx={6} fill="#6f7f8a" />
      {toss >= 0 && Array.from({ length: 7 }, (_, k) => (
        <circle key={k} cx={560 + toss * 120 + k * 8} cy={1340 - Math.sin(toss * Math.PI) * 90 + k * 6} r={6 + (k % 3) * 3} fill={snow} opacity={1 - toss * 0.6} />
      ))}
      {/* The street in front, banks along the curb, the plow going past. */}
      <rect x={-300} y={1640} width={1680} height={80} fill={snow} />
      {Array.from({ length: 8 }, (_, k) => <ellipse key={k} cx={-260 + k * 220} cy={1700} rx={130} ry={40} fill={snowDark} />)}
      <rect x={-300} y={1720} width={1680} height={600} fill={by(tod, '#8a9099', '#4a5058', '#373c43')} />
      {[1820, 1900].map((y) => <rect key={y} x={-300} y={y} width={1680} height={10} fill="#000" opacity={0.12} />)}
      <g transform={`translate(${plow} 1990) scale(2.4)`}>
        {tod !== 'day' && <path d="M 170 -42 L 320 -70 L 320 -10 L 170 -20 Z" fill="url(#beam)" />}
        <Vehicle kind="pickup" x={0} y={0} dir={1} frame={frame} tint={by(tod, '#8a9aa8', '#4d5862', '#3c454d')} lights={false} />
        <path d="M 172 -40 L 196 -46 L 204 -2 L 176 -6 Z" fill="#5c6168" />
        <rect x={164} y={-30} width={10} height={6} fill="#2a2d32" />
        {beacon && <circle cx={122} cy={-98} r={14} fill="url(#alert)" />}
        <rect x={114} y={-100} width={16} height={8} rx={3} fill={beacon ? C.orange : '#7a4a35'} />
        {[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={210 + k * 8 + ((frame * 3 + k * 7) % 20)} cy={-18 - ((frame * 2 + k * 11) % 24)} r={3 + (k % 2)} fill={snow} opacity={0.8} />)}
      </g>
      <Snow frame={frame} n={160} />
    </g>
  );
}

/** A landscaping crew mowing and trimming a front lawn, their truck and trailer at the curb. */
function LawnMowing({ frame, pal, tod, kit }: SetProps) {
  const m = tri(frame / 260);
  const dir = Math.floor(frame / 130) % 2 === 0 ? 1 : -1;
  const mx = 320 + m * 160;
  const face: 1 | -1 = dir === 1 ? 1 : -1;
  const lawnA = by(tod, '#5f6b60', '#2a312c', '#1c211e');
  const lawnB = by(tod, '#6b786b', '#323a34', '#222824');
  const sway = Math.sin(frame / 18) * 8;
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={1000} />
      <Clouds pal={pal} frame={frame} y={180} />
      {/* The house and a big tree. */}
      <rect x={-300} y={700} width={1060} height={520} fill={pal.wall[1]} />
      <path d="M -340 710 L 230 470 L 800 710 Z" fill={pal.roof} />
      {[-200, 500].map((x) => <Win key={x} x={x} y={840} w={180} h={170} lit={tod !== 'day'} pal={pal} />)}
      <rect x={180} y={900} width={140} height={320} fill={pal.trim} />
      <rect x={194} y={914} width={112} height={306} fill={by(tod, '#5a6470', '#323840', '#272c32')} />
      <g transform={`rotate(${Math.sin(frame / 40) * 1.2} 1040 1220)`}>
        <rect x={1024} y={900} width={32} height={320} fill={pal.trunk} />
        <circle cx={1040} cy={800} r={170} fill={pal.tree[0]} />
        <circle cx={930} cy={880} r={110} fill={pal.tree[1]} />
        <circle cx={1160} cy={870} r={120} fill={pal.tree[2]} />
      </g>
      {/* Flower bed along the front, the lawn in mown stripes, the walk to the door. */}
      <rect x={-300} y={1200} width={1680} height={60} fill={by(tod, '#6a5848', '#3b3129', '#2a231d')} />
      {Array.from({ length: 16 }, (_, k) => <circle key={k} cx={-280 + k * 70} cy={1196} r={22} fill={pal.tree[k % 3]} />)}
      {Array.from({ length: 6 }, (_, k) => <rect key={k} x={-300} y={1260 + k * 80} width={1680} height={80} fill={k % 2 ? lawnA : lawnB} />)}
      <rect x={190} y={1260} width={120} height={480} fill={by(tod, '#8a8a84', '#44443f', '#33332f')} />
      {/* The trimmer along the bed. */}
      <Guy x={760 + sway} y={1300} s={3.4} tone="#6f757e" cap="#5c6b73" brim face={-1} arms={[[12, -40, 18, -40], [14, -32, 22, -30]]}>
        <path d="M 14 -44 L 40 -2" stroke="#3a3f46" strokeWidth={3} />
        <ellipse cx={41} cy={-1} rx={10} ry={2} fill="#c9ccd1" opacity={0.5 + 0.4 * Math.sin(frame * 1.7)} />
      </Guy>
      {[0, 1, 2, 3, 4].map((k) => {
        const p = ((frame + k * 5) % 25) / 25;
        return <rect key={k} x={760 + sway - 140 - p * 60 + k * 6} y={1296 - p * 40} width={4} height={8} fill={lawnB} transform={`rotate(${k * 40 + frame * 10} ${760 + sway - 140 - p * 60} ${1296 - p * 40})`} />;
      })}
      {/* The mower going up and down the lawn. */}
      <Guy x={mx} y={1520} s={3.6} pose="walk" phase={frame / 4} tone="#6f757e" cap="#5c6b73" brim face={face} arms={[[12, -40, 20, -38], [14, -36, 22, -36]]}>
        <path d="M 20 -38 L 36 -6" stroke="#2a2d32" strokeWidth={2.5} />
        <path d="M 30 -10 L 62 -10 L 64 -2 L 28 -2 Z" fill={C.orange} />
        <rect x={34} y={-16} width={12} height={7} rx={2} fill="#3a3f46" />
        <circle cx={34} cy={-1} r={3.5} fill="#16171a" />
        <circle cx={58} cy={-1} r={3.5} fill="#16171a" />
      </Guy>
      {[0, 1, 2, 3, 4, 5].map((k) => {
        const p = ((frame + k * 4) % 24) / 24;
        return <circle key={k} cx={mx + face * (3.6 * 30) - face * p * 80} cy={1508 - p * 30 + (k % 3) * 4} r={3} fill={lawnB} opacity={1 - p} />;
      })}
      {/* The sidewalk, curb and street with the crew's truck and trailer. */}
      <rect x={-300} y={1740} width={1680} height={70} fill={pal.pave} />
      <rect x={-300} y={1810} width={1680} height={16} fill={pal.kerb} />
      <rect x={-300} y={1826} width={1680} height={500} fill={pal.road} />
      <g>
        <rect x={60} y={1890} width={420} height={60} fill="#3a3f46" />
        {Array.from({ length: 10 }, (_, k) => <rect key={k} x={70 + k * 41} y={1850} width={4} height={40} fill="#5c6168" />)}
        <rect x={60} y={1846} width={420} height={6} fill="#5c6168" />
        <path d="M 60 1890 L 20 1830 L 28 1826 L 70 1886 Z" fill="#5c6168" />
        <rect x={160} y={1854} width={120} height={36} rx={6} fill="#6c7a88" />
        <rect x={300} y={1856} width={30} height={34} rx={4} fill="#8a5a50" opacity={0.8} />
        <circle cx={270} cy={1958} r={26} fill="#111214" />
        <circle cx={270} cy={1958} r={10} fill="#6c7178" />
        <rect x={480} y={1930} width={80} height={8} fill="#3a3f46" />
      </g>
      <KitVehicle kit={kit} x={550} y={1990} s={2.6} frame={frame} tod={tod} />
      <rect x={-300} y={2000} width={1680} height={320} fill="url(#shade)" opacity={0.5} />
    </g>
  );
}

/** A customer at their own office job, sneaking a call at their cubicle. */
function CustomerAtWork({ frame, pal, tod, fx }: SetProps) {
  const ring = fx === 'ring';
  const F = 1420;
  const s = 3.8;
  const peek = Math.floor(frame / 70) % 3 === 2;
  const face: 1 | -1 = peek ? -1 : 1;
  const boss = wrap(frame * 1.6 - 200, -300, 1500);
  const panel = by(tod, '#6c7a88', '#3a434c', '#2d343b');
  const hot = Math.floor(frame / 20) % 5;
  return (
    <g>
      <Room pal={pal} wall={pal.wall[3]} floor={F} floorFill={by(tod, '#5c6167', '#33373c', '#26292d')} />
      <Ceiling tod={tod} />
      {[100, 520, 940].map((x) => <g key={x}><rect x={x} y={574} width={200} height={16} rx={3} fill="#e4e8ec" opacity={0.9} /><Glow x={x + 100} y={600} rx={200} ry={60} o={0.5} /></g>)}
      <StreetWindow x={60} y={680} w={420} h={300} pal={pal} frame={frame} tod={tod} van={{ kind: 'car', tint: '#9aa0a8' }} />
      <StreetWindow x={620} y={680} w={420} h={300} pal={pal} frame={frame + 90} tod={tod} />
      {/* Cubicles further back: coworkers' heads and screens over the partitions. */}
      {[60, 380, 700, 1020].map((x, k) => (
        <g key={x}>
          <circle cx={x + 120} cy={1090 + (k === 1 ? Math.sin(frame / 8) * 2 : 0)} r={26} fill={SKIN} opacity={0.85} />
          <rect x={x + 150} y={1060} width={90} height={60} rx={4} fill="#9fb6cc" opacity={0.7} />
        </g>
      ))}
      <rect x={-300} y={1100} width={1680} height={60} fill={by(tod, '#7d8a96', '#434c55', '#343b42')} />
      <rect x={-300} y={1096} width={1680} height={8} fill="#3a3f46" />
      {/* The manager walking down the aisle behind. */}
      <g transform={`translate(${boss} 1320) scale(3)`}>
        <Person x={0} y={0} pose="walk" phase={frame / 4} tone="#4f555d" face={1} />
      </g>
      {/* Our customer's cubicle: the back panel, pinned papers, the desk, the monitor. */}
      <rect x={60} y={1160} width={900} height={260} fill={panel} />
      <rect x={52} y={1150} width={916} height={14} rx={4} fill="#3a3f46" />
      <rect x={960} y={1150} width={24} height={270} fill="#3a3f46" />
      {[0, 1, 2].map((k) => <rect key={k} x={110 + k * 70} y={1180 + (k % 2) * 10} width={50} height={64} fill="#e8e3d8" opacity={0.8} transform={`rotate(${(k - 1) * 4} ${135 + k * 70} 1212)`} />)}
      <rect x={340} y={1190} width={44} height={36} fill="#2f3338" />
      <rect x={344} y={1194} width={36} height={28} fill="#8a9aa8" />
      <rect x={100} y={1290} width={860} height={14} rx={3} fill={by(tod, '#9a958c', '#5d5a55', '#46443f')} />
      <rect x={800} y={1304} width={150} height={116} fill={by(tod, '#7d838a', '#41464d', '#34383e')} />
      <rect x={110} y={1304} width={12} height={116} fill="#3a3f46" />
      <ellipse cx={690} cy={1200} rx={180} ry={120} fill="url(#screenglow)" />
      <rect x={580} y={1080} width={230} height={160} rx={8} fill="#16171a" />
      <rect x={590} y={1090} width={210} height={140} fill="#eef0f2" />
      {Array.from({ length: 6 }, (_, r) => <rect key={r} x={598} y={1100 + r * 21} width={194} height={17} fill={r === hot ? '#dbe6f0' : '#fff'} />)}
      {Array.from({ length: 3 }, (_, c) => <rect key={c} x={660 + c * 46} y={1098} width={2} height={128} fill="#c3c8ce" />)}
      <rect x={680} y={1240} width={30} height={40} fill="#2a2d32" />
      <rect x={650} y={1278} width={90} height={12} rx={3} fill="#2a2d32" />
      <rect x={560} y={1278} width={80} height={10} rx={3} fill="#3a3f46" />
      <rect x={860} y={1250} width={34} height={40} rx={6} fill="#d9d4ca" />
      <Steam x={866} y={1246} frame={frame} n={2} h={50} />
      {/* The office chair, the customer hunched over a call. */}
      <rect x={230} y={1160} width={34} height={180} rx={12} fill="#2f3338" />
      <rect x={240} y={1322} width={120} height={16} rx={6} fill="#2f3338" />
      <rect x={296} y={1338} width={10} height={52} fill="#5a6068" />
      <rect x={236} y={1390} width={130} height={8} rx={4} fill="#3a3f46" />
      {[246, 301, 356].map((x) => <circle key={x} cx={x} cy={1408} r={10} fill="#16171a" />)}
      <Alert x={300 + 10 * face * s} y={F - 72 * s} r={60} frame={frame} />
      <Guy x={300} y={F} s={s} pose="sit" tone="#7a8089" face={face} arms={[[18, -42, 22, -46], EAR_ARM]}>
        <EarPhone />
      </Guy>
      {ring && <Rings x={300 + 10 * face * s} y={F - 72 * s} frame={frame} r={18} w={4} />}
      {/* Close to the camera: the top of the next cubicle's partition, with a plant on it. */}
      <rect x={-300} y={1700} width={1680} height={640} fill={panel} />
      <rect x={-300} y={1688} width={1680} height={18} rx={4} fill="#3a3f46" />
      {Array.from({ length: 6 }, (_, k) => <rect key={k} x={-300 + k * 300} y={1706} width={8} height={640} fill="#000" opacity={0.15} />)}
      <Plant x={980} y={1688} s={0.8} frame={frame} tod={tod} i={4} />
      <rect x={-300} y={1640} width={1680} height={680} fill="url(#shade)" opacity={0.6} />
    </g>
  );
}

export const HOME2_SETS: SetDef[] = [
  { id: 'furnace_cold', tod: 'night', shots: [{ x: 600, y: 1180, z: 1.06, dx: 0.2 }, { x: 420, y: 1260, z: 1.7, dx: 0.15 }, { x: 740, y: 1240, z: 1.5, dx: 0.05 }], Draw: FurnaceCold },
  { id: 'electrical_panel', tod: 'night', shots: [{ x: 560, y: 1170, z: 1.06, dx: 0.2 }, { x: 590, y: 1190, z: 1.7, dx: 0.1 }, { x: 520, y: 1220, z: 1.5, dx: 0.15 }], Draw: ElectricalPanel },
  { id: 'family_takeout_dinner', tod: 'dusk', shots: [{ x: 560, y: 1180, z: 1.06, dx: 0.2 }, { x: 600, y: 1200, z: 1.7, dx: 0.1 }, { x: 360, y: 1220, z: 1.6, dx: 0.15 }], Draw: FamilyTakeoutDinner },
  { id: 'on_hold_kitchen', shots: [{ x: 540, y: 1150, z: 1.06, dx: 0.2 }, { x: 600, y: 1150, z: 1.5, dx: 0.1 }, { x: 430, y: 1200, z: 1.8, dx: 0.1 }], Draw: OnHoldKitchen },
  { id: 'hvac_outside', tod: 'day', shots: [{ x: 540, y: 1150, z: 1.06, dx: 0.2 }, { x: 520, y: 1230, z: 1.7, dx: 0.1 }, { x: 440, y: 1260, z: 1.6, dx: 0.15 }], Draw: HvacOutside },
  { id: 'house_painting', tod: 'day', shots: [{ x: 560, y: 1060, z: 1.05, dx: 0.2 }, { x: 650, y: 880, z: 1.6, dx: 0.1 }, { x: 760, y: 1280, z: 1.7, dx: -0.1 }], Draw: HousePainting },
  { id: 'snow_driveway', tod: 'dusk', shots: [{ x: 540, y: 1200, z: 1.06, dx: 0.2 }, { x: 470, y: 1320, z: 1.7, dx: 0.1 }, { x: 480, y: 1600, z: 1.5, dx: 0.15 }], Draw: SnowDriveway },
  { id: 'lawn_mowing', tod: 'day', shots: [{ x: 560, y: 1250, z: 1.06, dx: 0.2 }, { x: 420, y: 1400, z: 1.5, dx: 0 }, { x: 760, y: 1200, z: 1.7, dx: -0.1 }], Draw: LawnMowing },
  { id: 'customer_at_work', shots: [{ x: 540, y: 1170, z: 1.06, dx: 0.2 }, { x: 520, y: 1200, z: 1.5, dx: 0.05 }, { x: 360, y: 1180, z: 1.6, dx: 0.1 }], Draw: CustomerAtWork },
];
