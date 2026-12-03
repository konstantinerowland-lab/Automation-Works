// Second batch of sets for the "office" group (see lib/marketing/story-sets.js for what each one shows).
// Generic offices and shops of any industry, the business's name (kit.brand) on its sign.
import { C } from '../theme';
import { Clock, Glow, hash, wrap } from '../World';
import type { SetDef, SetProps } from './types';
import { Alert, DeskPhone, Room, Steam, StreetWindow, wood } from './parts';
import { Binders, Dark, Guy, Plant, Screen, Sheet, ShopBack, Sign, Stack, paperC, spines, sticky, wkind, type ArmDef } from './office';

// ------------------------------------------------------------------ helpers

const R2D = 180 / Math.PI;
/** An arm that reaches a point given in the figure's own units (forward = +x, head at 0, -70). */
function ikL(lx: number, ly: number, l1 = 15, l2 = 14, hold?: ArmDef['hold']): ArmDef {
  const dx = lx - 3, dy = ly + 50;
  const d = Math.min(l1 + l2 - 0.01, Math.max(Math.abs(l1 - l2) + 0.5, Math.hypot(dx, dy)));
  const th = Math.atan2(dx, dy);
  const al = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const a1 = th - al;
  const ex = Math.sin(a1) * l1, ey = Math.cos(a1) * l1;
  const a2 = Math.atan2(dx - ex, dy - ey);
  return { a1: a1 * R2D, a2: a2 * R2D, l1, l2, hold };
}
/** The same, for a point in the drawing, for a figure at (gx, gy) with scale s facing `face`. */
const ikW = (gx: number, gy: number, s: number, face: 1 | -1, tx: number, ty: number, l1 = 15, l2 = 14, hold?: ArmDef['hold']) =>
  ikL((tx - gx) / (s * face), (ty - gy) / s, l1, l2, hold);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
/** A headset over the figure's head (in its own units). */
const Headset = () => (
  <g>
    <path d="M -10.5 -71 A 10.5 10.5 0 0 1 10.5 -71" stroke="#26292e" strokeWidth={2.4} fill="none" />
    <rect x={7.5} y={-75} width={5} height={9} rx={2} fill="#26292e" />
    <path d="M 10 -67 Q 12 -60 5 -59" stroke="#26292e" strokeWidth={1.6} fill="none" />
    <circle cx={5} cy={-59} r={1.6} fill="#5a6068" />
  </g>
);
/** Big digits on a small display (two characters at most). */
function Digits({ x, y, n, size, fill }: { x: number; y: number; n: number; size: number; fill: string }) {
  return <text x={x} y={y} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={size} fill={fill}>{String(n).slice(0, 2)}</text>;
}

// ------------------------------------------------------------------ the sets

/** A receptionist in a headset, the desk phone in front with every line blinking. */
function ReceptionPhones({ frame, pal, tod, kit, fx }: SetProps) {
  const F = 1360, s = 4.4, ledge = 1160;
  const rx = 520;
  const lines = 8;
  const press = Math.floor(frame / 34) % lines;
  const btn = (k: number) => ({ x: 830 + (k % 2) * 46, y: ledge - 100 + Math.floor(k / 2) * 24 });
  const b = btn(press);
  const poke = Math.sin(((frame % 34) / 34) * Math.PI);
  const ring = fx === 'ring';
  return (
    <g>
      <Room pal={pal} floor={1440} floorFill={wood(tod)} />
      <rect x={-300} y={-400} width={1680} height={760} fill="#000" opacity={0.12} />
      <StreetWindow x={-260} y={520} w={380} h={440} pal={pal} frame={frame} tod={tod} van={{ brand: kit.brand, kind: wkind(kit) }} />
      <Sign x={260} y={440} w={620} h={96} text={kit.brand} fill={pal.trim} color={pal.sign} />
      <Clock x={1000} y={500} r={46} frame={frame} />
      <rect x={880} y={760} width={360} height={14} fill="#3b4047" />
      <Binders x={890} y={760} n={9} h={120} seed={3} />
      {/* The receptionist behind the counter. */}
      <rect x={rx - 80} y={F - 300} width={90} height={200} rx={18} fill="#2f3338" />
      <Guy x={rx} y={F + Math.sin(frame / 22) * 2} s={s} pose="sit" tone="#6f757e" extra={<Headset />}
        arms={[ikW(rx, F, s, 1, lerp(b.x - 30, b.x, poke), lerp(b.y + 30, b.y, poke), 16, 15), ikL(14, -40)]} />
      {/* The reception counter. */}
      <rect x={150} y={ledge} width={980} height={22} fill="#5f656d" />
      <rect x={170} y={ledge + 22} width={940} height={1470 - ledge - 22} fill="#4d535b" />
      <rect x={170} y={ledge + 22} width={940} height={10} fill="#000" opacity={0.15} />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={200 + k * 228} y={ledge + 60} width={200} height={190} fill="none" stroke="#3f444b" strokeWidth={4} />)}
      <Screen x={230} y={ledge} w={190} h={120} tod={tod}><Sheet w={190} h={120} hot={-1} /></Screen>
      {/* The phone: every line lit and blinking. */}
      <Alert x={790} y={ledge - 60} r={ring ? 260 : 170} frame={frame} />
      <g transform={`translate(640 ${ledge})`}>
        {ring && [0, 1].map((k) => {
          const q = ((frame % 24) / 24 + k * 0.5) % 1;
          return <circle key={k} cx={150} cy={-70} r={70 + 120 * q} fill="none" stroke={C.orange} strokeWidth={5} opacity={(1 - q) * 0.85} />;
        })}
        <path d="M 0 0 L 22 -128 L 278 -128 L 300 0 Z" fill="#26292e" />
        <path d="M 6 -126 Q 0 -150 26 -152 L 110 -152 Q 134 -150 128 -126 Z" fill="#1c1e22" />
        <rect x={40} y={-112} width={110} height={34} rx={4} fill="#3a4a52" />
        {Array.from({ length: 12 }, (_, k) => <rect key={k} x={44 + (k % 3) * 34} y={-66 + Math.floor(k / 3) * 15} width={26} height={10} rx={3} fill="#4a4f57" />)}
        {Array.from({ length: lines }, (_, k) => {
          const on = Math.floor((frame + k * 7) / 9) % 2 === 0;
          const p = btn(k);
          return (
            <g key={k}>
              <rect x={p.x - 640} y={p.y - ledge} width={36} height={16} rx={4} fill="#3a3f46" />
              <rect x={p.x - 640 + 4} y={p.y - ledge + 4} width={10} height={8} rx={2} fill={on ? C.orange : '#5a3a2e'} />
            </g>
          );
        })}
      </g>
      {/* Waiting chairs and a plant in front. */}
      <rect x={-300} y={1560} width={1680} height={800} fill="#000" opacity={0.12} />
      {[-150, 120].map((x) => (
        <g key={x}>
          <rect x={x} y={1640} width={230} height={260} rx={24} fill="#3a3f46" />
          <rect x={x - 10} y={1860} width={250} height={70} rx={14} fill="#2f3338" />
          <rect x={x + 20} y={1930} width={14} height={120} fill="#26292e" />
          <rect x={x + 196} y={1930} width={14} height={120} fill="#26292e" />
        </g>
      ))}
      <rect x={520} y={1880} width={300} height={20} fill="#4a4f57" />
      {[0, 1, 2].map((k) => <rect key={k} x={540 + k * 80} y={1860 - k * 4} width={90} height={20} fill={sticky[k]} transform={`rotate(${k * 6 - 6} ${585 + k * 80} 1870)`} />)}
      <Plant x={1000} y={1980} s={2.2} pal={pal} />
    </g>
  );
}

/** The owner at a whiteboard of jobs and names, crossing one out. */
function WhiteboardPlan({ frame, t, pal, tod, kit }: SetProps) {
  const F = 1540, s = 5, gx = 930;
  const BX = 80, BY = 560, cols = 5, rows = 6, cw = 124, rh = 108, nameW = 160;
  const cell = (c: number, r: number) => ({ x: BX + nameW + 20 + c * cw, y: BY + 60 + r * rh });
  const tgt = { x: cell(4, 5).x + cw / 2 - 6, y: cell(4, 5).y + rh / 2 };
  const s1 = clamp01((t - 20) / 28), s2 = clamp01((t - 60) / 28);
  const a = { x: tgt.x - 46, y: tgt.y - 34 }, bb = { x: tgt.x + 46, y: tgt.y + 34 };
  const c = { x: tgt.x + 46, y: tgt.y - 34 }, d = { x: tgt.x - 46, y: tgt.y + 34 };
  let pen = { x: tgt.x + 30, y: tgt.y + 90 };
  if (t >= 14 && t < 50) pen = { x: lerp(a.x, bb.x, s1), y: lerp(a.y, bb.y, s1) };
  else if (t >= 50 && t < 90) pen = { x: lerp(c.x, d.x, s2), y: lerp(c.y, d.y, s2) };
  else if (t >= 90) pen = { x: tgt.x + 20 + Math.sin(frame / 20) * 8, y: tgt.y + 110 };
  const walker = wrap(frame * 3 - 300, -500, 1700);
  return (
    <g>
      <Room pal={pal} floor={1400} floorFill={tod === 'day' ? '#5a5e63' : '#2c2f33'} />
      <rect x={-300} y={-400} width={1680} height={780} fill="#000" opacity={0.12} />
      <Sign x={-280} y={420} w={300} h={70} text={kit.brand.slice(0, 14)} fill={pal.trim} color={pal.sign} />
      <Clock x={1030} y={520} r={46} frame={frame} />
      {/* The whiteboard: names down the side, jobs across the week. */}
      <rect x={BX - 14} y={BY - 14} width={nameW + 40 + cols * cw + 28} height={60 + rows * rh + 28} fill="#8b9399" />
      <rect x={BX} y={BY} width={nameW + 40 + cols * cw} height={60 + rows * rh} fill="#e6e8ea" />
      <rect x={BX + 40} y={BY + 60 + rows * rh + 14} width={500} height={14} fill="#8b9399" />
      {Array.from({ length: cols }, (_, k) => <rect key={k} x={cell(k, 0).x + 20} y={BY + 22} width={cw - 40} height={12} rx={4} fill="#3f5466" />)}
      {Array.from({ length: rows }, (_, r) => (
        <g key={r}>
          <line x1={BX + 10} y1={cell(0, r).y} x2={BX + nameW + 30 + cols * cw} y2={cell(0, r).y} stroke="#b9bfc5" strokeWidth={2} />
          <circle cx={BX + 30} cy={cell(0, r).y + rh / 2} r={14} fill={spines[r % spines.length]} />
          <rect x={BX + 54} y={cell(0, r).y + rh / 2 - 7} width={80 + hash(r + 3) * 40} height={14} rx={4} fill="#3f5466" />
          {Array.from({ length: cols }, (_, cc) => {
            const h = hash(r * 11 + cc);
            if (h < 0.28 && !(r === 5 && cc === 4)) return null;
            const p = cell(cc, r);
            return (
              <g key={cc}>
                <rect x={p.x + 8} y={p.y + 14} width={cw - 16 - (h > 0.8 ? 0 : 20)} height={rh - 28} rx={5} fill={sticky[(r + cc) % 4]} />
                <rect x={p.x + 18} y={p.y + 30} width={50 + h * 30} height={8} rx={3} fill="#5a6068" opacity={0.7} />
                <rect x={p.x + 18} y={p.y + 48} width={30 + h * 20} height={8} rx={3} fill="#5a6068" opacity={0.5} />
              </g>
            );
          })}
        </g>
      ))}
      {Array.from({ length: cols + 1 }, (_, k) => <line key={k} x1={cell(k, 0).x} y1={BY + 10} x2={cell(k, 0).x} y2={BY + 60 + rows * rh - 10} stroke="#b9bfc5" strokeWidth={2} />)}
      {/* The job being crossed out. */}
      <line x1={a.x} y1={a.y} x2={lerp(a.x, bb.x, s1)} y2={lerp(a.y, bb.y, s1)} stroke={C.orange} strokeWidth={9} strokeLinecap="round" opacity={s1 > 0 ? 1 : 0} />
      <line x1={c.x} y1={c.y} x2={lerp(c.x, d.x, s2)} y2={lerp(c.y, d.y, s2)} stroke={C.orange} strokeWidth={9} strokeLinecap="round" opacity={s2 > 0 ? 1 : 0} />
      {/* A desk at the side with a laptop and coffee. */}
      <rect x={-300} y={1240} width={340} height={18} fill="#5a6068" />
      <rect x={-280} y={1258} width={12} height={150} fill="#454a52" />
      <rect x={-200} y={1150} width={150} height={90} rx={6} fill="#8b9399" />
      <rect x={-10} y={1190} width={38} height={50} rx={5} fill="#d9d4ca" />
      <Steam x={0} y={1184} frame={frame} n={1} h={40} />
      {/* The owner with the marker. */}
      <Guy x={gx} y={F} s={s} face={-1} tone="#6f757e"
        arms={[ikW(gx, F, s, -1, pen.x, pen.y, 17, 16, <rect x={-2} y={-9} width={4} height={12} rx={1.5} fill="#26292e" />), ikL(8, -30)]} />
      {/* Someone crossing the floor with a box. */}
      <g opacity={0.95}>
        <Guy x={walker} y={1760} s={4.2} pose="walk" phase={frame / 4} tone="#7d838c"
          arms={[ikL(14, -44, 15, 14, <rect x={-6} y={-14} width={24} height={18} fill="#a3876a" />)]} />
      </g>
      {/* Foreground: a plan chest and a bin. */}
      <rect x={-300} y={1860} width={1680} height={600} fill="#000" opacity={0.1} />
      <rect x={560} y={1900} width={600} height={24} fill="#4a4f57" />
      <rect x={580} y={1924} width={560} height={500} fill="#33373d" />
      {[0, 1].map((k) => <rect key={k} x={600} y={1950 + k * 90} width={520} height={70} fill="none" stroke="#26292e" strokeWidth={4} />)}
      <Stack x={620} y={1900} w={240} n={4} seed={61} tod={tod} th={10} />
      <path d="M 60 1880 L 220 1880 L 205 2080 L 75 2080 Z" fill="#3a3f46" />
      {[0, 1].map((k) => <circle key={k} cx={100 + k * 60} cy={1872} r={26} fill={paperC(tod)} />)}
    </g>
  );
}

/** Closing time: the owner counting the till at the register, chairs up on the tables. */
function CashRegisterClose({ frame, t, pal, tod, kit }: SetProps) {
  const F = 1420, s = 4.4, ox = 780, oy = 1340, top = 1180;
  const cyc = (frame % 28) / 28;
  const flick = Math.sin(cyc * Math.PI);
  const pile = Math.min(14, 3 + Math.floor(t / 28));
  const dark = tod === 'night' ? 0.55 : tod === 'dusk' ? 0.38 : 0;
  const bill = '#9fae94';
  const chairC = tod === 'day' ? '#8a7a66' : '#5a4f44';
  const Table = ({ x, y }: { x: number; y: number }) => (
    <g>
      <rect x={x - 230} y={y} width={460} height={22} fill={wood(tod)} />
      <rect x={x - 14} y={y + 22} width={28} height={230} fill="#2f3338" />
      <rect x={x - 110} y={y + 246} width={220} height={16} rx={6} fill="#2f3338" />
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${x + side * 115} ${y})`}>
          <rect x={-80} y={-18} width={160} height={18} rx={4} fill={chairC} />
          {[-74, 62].map((lx) => <rect key={lx} x={lx} y={-170} width={12} height={152} fill={chairC} />)}
          <rect x={-78} y={-150} width={150} height={8} fill={chairC} />
          <rect x={side > 0 ? 60 : -80} y={0} width={20} height={150} rx={4} fill={chairC} />
          <rect x={side > 0 ? -10 : -70} y={110} width={90} height={40} rx={6} fill={chairC} transform={side > 0 ? '' : ''} />
        </g>
      ))}
    </g>
  );
  return (
    <g>
      <Room pal={pal} floor={F} floorFill={tod === 'day' ? '#5a5e63' : '#2c2f33'} />
      {Array.from({ length: 22 }, (_, k) => <line key={k} x1={-300 + k * 80} y1={F} x2={-500 + k * 80} y2={2320} stroke="#000" strokeWidth={3} opacity={0.1} />)}
      <rect x={-300} y={-400} width={1680} height={760} fill="#000" opacity={0.12} />
      {/* Window onto the street with the CLOSED sign turned. */}
      <StreetWindow x={-260} y={540} w={480} h={560} pal={pal} frame={frame} tod={tod} van={{ kind: 'car', tint: '#6d7f8f' }} />
      <g transform={`rotate(${Math.sin(frame / 40) * 1.5} 0 600)`}>
        <path d="M -50 640 L 0 600 L 50 640" stroke="#2a2d32" strokeWidth={3} fill="none" />
        <rect x={-80} y={640} width={160} height={56} rx={6} fill="#d9d4ca" />
        <text x={0} y={678} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={28} letterSpacing={2} fill="#3a3f46">CLOSED</text>
      </g>
      <Sign x={360} y={420} w={680} h={90} text={kit.brand} fill={pal.trim} color={pal.sign} />
      <ShopBack kit={kit} x={400} y={580} w={620} h={500} tod={tod} frame={frame} />
      {/* One light left on over the register. */}
      <rect x={638} y={360} width={4} height={160} fill="#2a2d32" />
      <path d="M 600 560 L 618 520 L 662 520 L 680 560 Z" fill="#2a2d32" />
      <Glow x={640} y={900} rx={420} ry={360} o={tod === 'day' ? 0.3 : 1} />
      {/* The owner counting. */}
      <Guy x={ox} y={oy} s={s} face={-1} tone="#6f757e" apron={kit.downstairs !== 'front_desk'}
        arms={[ikL(18, -44, 15, 14, <rect x={-3} y={-8} width={14} height={9} fill={bill} />), ikL(lerp(19, 34, flick), lerp(-45, -37, flick))]} />
      {/* Counter, register with the drawer out, the pile of counted cash. */}
      <rect x={340} y={top} width={800} height={22} fill="#5f656d" />
      <rect x={360} y={top + 22} width={760} height={F + 40 - top - 22} fill="#4d535b" />
      {[0, 1, 2].map((k) => <rect key={k} x={380 + k * 250} y={top + 50} width={230} height={170} fill="none" stroke="#3f444b" strokeWidth={4} />)}
      <g transform={`translate(420 ${top})`}>
        <rect x={0} y={-90} width={200} height={90} rx={8} fill="#2f3338" />
        <rect x={86} y={-190} width={14} height={100} fill="#3a3f46" />
        <rect x={40} y={-236} width={110} height={56} rx={6} fill="#26292e" />
        <rect x={52} y={-226} width={86} height={22} rx={3} fill={C.orange} opacity={0.85} />
        <rect x={-10} y={0} width={220} height={40} fill="#3a3f46" />
        {[0, 1, 2, 3].map((k) => <rect key={k} x={4 + k * 52} y={4} width={46} height={24} fill={k < 2 ? bill : '#b8ac94'} />)}
      </g>
      {Array.from({ length: pile }, (_, k) => <rect key={k} x={640 + (hash(k) - 0.5) * 8} y={top - 5 - k * 5} width={64} height={5} fill={k % 2 ? bill : '#8b9a82'} />)}
      {[0, 1, 2].map((k) => Array.from({ length: 3 + k }, (_, j) => <ellipse key={`${k}${j}`} cx={560 + k * 26} cy={top - 4 - j * 5} rx={11} ry={3} fill="#b8ac94" />))}
      {/* Mop and bucket, tables with chairs up. */}
      <path d="M 1000 1480 L 1100 1480 L 1090 1580 L 1010 1580 Z" fill="#5b6c7a" />
      <line x1={1060} y1={1500} x2={1000} y2={1180} stroke="#7a6550" strokeWidth={10} />
      <Table x={60} y={1640} />
      <Table x={920} y={1720} />
      <Dark id="of2-till-dark" cx={640} cy={1080} r={1100} o={dark} />
    </g>
  );
}

/** A desk phone in a dark office, its message light blinking, the count of messages on the display. */
function VoicemailLight({ frame, t, pal, tod, kit, fx }: SetProps) {
  const D = 1300;
  const on = Math.floor(frame / 18) % 2 === 0;
  const n = Math.min(19, 7 + Math.floor(t / 70));
  const ring = fx === 'ring';
  const dark = tod === 'night' ? 0.62 : tod === 'dusk' ? 0.42 : 0.12;
  return (
    <g>
      <Room pal={pal} floor={1760} floorFill={wood(tod)} />
      <rect x={-300} y={-400} width={1680} height={700} fill="#000" opacity={0.14} />
      <StreetWindow x={620} y={380} w={440} h={420} pal={pal} frame={frame} tod={tod} van={{ brand: kit.brand, kind: wkind(kit) }} />
      <Clock x={300} y={470} r={46} frame={frame} />
      <rect x={-300} y={760} width={560} height={14} fill="#3b4047" />
      <Binders x={-280} y={760} n={14} h={130} seed={5} />
      {/* Empty chair and a switched-off monitor. */}
      <rect x={-180} y={980} width={300} height={190} rx={8} fill="#16171a" />
      <rect x={-166} y={994} width={272} height={162} fill="#22252a" />
      <rect x={-40} y={1170} width={24} height={110} fill="#3a3f46" />
      <rect x={-90} y={1280} width={124} height={20} rx={4} fill="#3a3f46" />
      <rect x={1000} y={840} width={120} height={300} rx={30} fill="#26292e" />
      {/* The desk. */}
      <rect x={-300} y={D} width={1680} height={22} fill="#5a6068" />
      <rect x={-300} y={D + 22} width={1680} height={1760 - D - 22} fill="#4d535b" />
      {[0, 1].map((k) => <rect key={k} x={-200 + k * 900} y={D + 70} width={420} height={160} fill="none" stroke="#3a3f46" strokeWidth={4} />)}
      <rect x={140} y={D - 10} width={150} height={10} fill={paperC(tod)} />
      <rect x={160} y={D - 16} width={120} height={6} fill={paperC(tod)} />
      <rect x={840} y={D - 70} width={50} height={70} rx={6} fill="#d9d4ca" />
      {/* The phone. */}
      {on && <Alert x={640} y={D - 220} r={300} frame={frame} />}
      <g transform={`translate(330 ${D})`}>
        {ring && [0, 1].map((k) => {
          const q = ((frame % 24) / 24 + k * 0.5) % 1;
          return <circle key={k} cx={210} cy={-120} r={110 + 160 * q} fill="none" stroke={C.orange} strokeWidth={6} opacity={(1 - q) * 0.85} />;
        })}
        <path d="M 0 0 L 34 -190 L 386 -190 L 420 0 Z" fill="#26292e" />
        <path d="M 20 -186 Q 8 -236 54 -240 L 200 -240 Q 244 -236 232 -186 Z" fill="#1c1e22" />
        <rect x={60} y={-170} width={170} height={74} rx={6} fill="#2a3a33" />
        <rect x={60} y={-170} width={170} height={74} rx={6} fill="#9fd0b4" opacity={0.18 + 0.05 * Math.sin(frame / 8)} />
        <Digits x={145} y={-112} n={n} size={56} fill="#cfe9d9" />
        {Array.from({ length: 12 }, (_, k) => <rect key={k} x={64 + (k % 3) * 56} y={-80 + Math.floor(k / 3) * 18} width={44} height={13} rx={4} fill="#4a4f57" />)}
        {Array.from({ length: 4 }, (_, k) => <rect key={k} x={262} y={-170 + k * 30} width={90} height={20} rx={5} fill="#3a3f46" />)}
        <rect x={262} y={-46} width={110} height={26} rx={6} fill={on ? C.orange : '#5a3a2e'} />
        {on && <Glow x={317} y={-33} rx={80} ry={40} o={0.8} />}
      </g>
      {/* Floor: the wheel base of a chair, a bag left behind. */}
      <rect x={-300} y={1760} width={1680} height={30} fill="#000" opacity={0.2} />
      <path d="M 760 1900 L 1000 1900 L 980 2100 L 780 2100 Z" fill="#3a3f46" />
      <path d="M 820 1900 Q 880 1830 940 1900" stroke="#3a3f46" strokeWidth={12} fill="none" />
      <Dark id="of2-vm-dark" cx={540} cy={1120} r={1000} o={dark} />
    </g>
  );
}

/** A laptop filling with new emails while someone holds their head. */
function EmailFlood({ frame, pal, tod, kit, fx }: SetProps) {
  const F = 1380, s = 4.4, gx = 290, top = F - 40 * s;
  const step = 16;
  const k0 = Math.floor(frame / step), slide = clamp01((frame % step) / 6);
  const count = 40 + (k0 % 59);
  const sway = Math.sin(frame / 24) * 0.8;
  const SX = 470, SY = 860, SW = 420, SH = 300;
  const rowH = 44;
  return (
    <g>
      <Room pal={pal} floor={F} floorFill={wood(tod)} />
      <rect x={-300} y={-400} width={1680} height={720} fill="#000" opacity={0.12} />
      <StreetWindow x={-260} y={460} w={400} h={420} pal={pal} frame={frame} tod={tod} van={{ brand: kit.brand, kind: wkind(kit) }} />
      <Clock x={1000} y={480} r={46} frame={frame} />
      <rect x={940} y={700} width={360} height={14} fill="#3b4047" />
      <Binders x={950} y={700} n={9} h={120} seed={9} />
      {/* The person holding their head. */}
      <Guy x={gx + sway} y={F} s={s} pose="sit" chair tone="#6f757e" arms={[ikL(7, -74, 15, 14), ikL(-7, -74, 15, 14)]} />
      {/* The desk. */}
      <rect x={360} y={top} width={720} height={18} fill="#5a6068" />
      <rect x={380} y={top + 18} width={12} height={F - top - 18} fill="#454a52" />
      <rect x={920} y={top + 18} width={150} height={F - top - 18} fill="#4d535b" />
      {/* The laptop, inbox filling from the top. */}
      <ellipse cx={SX + SW / 2} cy={SY + SH / 2} rx={SW * 0.9} ry={SH} fill="url(#screenglow)" opacity={tod === 'day' ? 0.5 : 1} />
      <rect x={SX - 14} y={SY - 14} width={SW + 28} height={SH + 28} rx={10} fill="#16171a" />
      <path d={`M ${SX - 40} ${top} L ${SX - 10} ${SY + SH + 14} L ${SX + SW + 10} ${SY + SH + 14} L ${SX + SW + 40} ${top} Z`} fill="#8b9399" />
      <clipPath id="of2-inbox"><rect x={SX} y={SY} width={SW} height={SH} /></clipPath>
      <g clipPath="url(#of2-inbox)">
        <rect x={SX} y={SY} width={SW} height={SH} fill="#eef0f2" />
        <rect x={SX} y={SY} width={110} height={SH} fill="#d9dde1" />
        {Array.from({ length: 6 }, (_, k) => <rect key={k} x={SX + 14} y={SY + 50 + k * 30} width={70} height={9} rx={3} fill="#8b9399" />)}
        {Array.from({ length: 8 }, (_, k) => {
          const y = SY + 40 + (k - 1 + slide) * rowH;
          const id = k0 - k;
          const fresh = k === 0;
          return (
            <g key={id} opacity={fresh ? slide : 1}>
              <rect x={SX + 118} y={y} width={SW - 124} height={rowH - 6} rx={4} fill={fresh || k === 1 ? 'rgba(255,91,31,0.16)' : '#fff'} />
              <circle cx={SX + 134} cy={y + rowH / 2 - 3} r={5} fill="#5b6c7a" />
              <rect x={SX + 148} y={y + 9} width={70 + hash(id) * 30} height={9} rx={3} fill="#3a3f46" />
              <rect x={SX + 148} y={y + 23} width={130 + hash(id + 5) * 80} height={7} rx={3} fill="#a3a8ae" />
            </g>
          );
        })}
        <rect x={SX + 110} y={SY} width={SW - 110} height={30} fill="#d9dde1" />
      </g>
      <circle cx={SX + SW - 6} cy={SY - 6} r={30} fill={C.orange} />
      <Digits x={SX + SW - 6} y={SY + 5} n={count} size={30} fill="#fff" />
      {/* New-message toasts floating up off the screen. */}
      {[0, 1, 2].map((k) => {
        const q = ((frame / 40) + k / 3) % 1;
        return (
          <g key={k} opacity={(1 - q) * 0.9} transform={`translate(${SX + SW - 170 + Math.sin(q * 6 + k) * 20} ${SY - 40 - q * 260})`}>
            <rect x={0} y={0} width={150} height={44} rx={8} fill="#eef0f2" />
            <circle cx={22} cy={22} r={9} fill="#5b6c7a" />
            <rect x={40} y={14} width={90} height={8} rx={3} fill="#3a3f46" />
            <rect x={40} y={27} width={60} height={6} rx={3} fill="#a3a8ae" />
          </g>
        );
      })}
      <rect x={950} y={top - 56} width={40} height={56} rx={5} fill="#d9d4ca" />
      <Steam x={960} y={top - 60} frame={frame} n={1} h={40} />
      <DeskPhone x={830} y={top - 12} frame={frame} ring={fx === 'ring'} scale={0.5} angle={-90} />
      <Stack x={980} y={top} w={80} n={8} seed={23} tod={tod} />
      {/* Floor: bag, bin; foreground desk edge. */}
      <path d="M 110 1420 L 190 1420 L 182 1520 L 118 1520 Z" fill="#3a3f46" />
      <rect x={-300} y={1600} width={1680} height={800} fill="#000" opacity={0.1} />
      <rect x={-300} y={1800} width={1680} height={24} fill="#4a4f57" />
      <rect x={-300} y={1824} width={1680} height={600} fill="#33373d" />
      <Stack x={620} y={1800} w={260} n={5} seed={31} tod={tod} th={10} />
      <Plant x={60} y={1780} s={1.8} pal={pal} />
    </g>
  );
}

/** A cork board covered in job cards and pins, a hand pinning a new one. */
function JobBoardWall({ frame, t, pal, tod, kit }: SetProps) {
  const F = 1560, s = 5.6, gx = 960;
  const BX = 60, BY = 520, BW = 860, BH = 780;
  const targets = [{ x: 830, y: 1200 }, { x: 860, y: 1130 }, { x: 790, y: 1250 }];
  const cyc = Math.floor(t / 140), p = (t % 140) / 140;
  const up = p < 0.3 ? p / 0.3 : p < 0.55 ? 1 : Math.max(0, 1 - (p - 0.55) / 0.3);
  const tg = targets[cyc % 3];
  const rest = { x: gx - 70, y: F - 140 };
  const hand = { x: lerp(rest.x, tg.x, up), y: lerp(rest.y, tg.y, up) };
  const pinned = Array.from({ length: Math.min(3, cyc + (p >= 0.3 ? 1 : 0)) }, (_, k) => ({ ...targets[k % 3], k }));
  const Card = ({ x, y, r, head, newest }: { x: number; y: number; r: number; head: string; newest?: boolean }) => (
    <g transform={`rotate(${r} ${x} ${y})`}>
      <rect x={x - 66} y={y - 50} width={132} height={104} fill={paperC(tod)} stroke="#a9a397" strokeWidth={1.5} />
      <rect x={x - 66} y={y - 50} width={132} height={20} fill={newest ? C.orange : head} />
      {[0, 1, 2].map((k) => <rect key={k} x={x - 54} y={y - 18 + k * 18} width={100 - k * 22} height={7} rx={3} fill="#7d838a" />)}
      <circle cx={x} cy={y - 40} r={7} fill={newest ? '#26292e' : '#7a4a4a'} />
    </g>
  );
  return (
    <g>
      <Room pal={pal} floor={1420} floorFill={tod === 'day' ? '#5a5e63' : '#2c2f33'} />
      <rect x={-300} y={-400} width={1680} height={760} fill="#000" opacity={0.12} />
      <Sign x={160} y={400} w={660} h={80} text={kit.brand} fill={pal.trim} color={pal.sign} />
      <Clock x={1060} y={480} r={46} frame={frame} />
      {/* The cork board, full. */}
      <rect x={BX - 18} y={BY - 18} width={BW + 36} height={BH + 36} fill="#5b4e3e" />
      <rect x={BX} y={BY} width={BW} height={BH} fill="#a3876a" />
      {Array.from({ length: 40 }, (_, k) => <circle key={k} cx={BX + hash(k + 200) * BW} cy={BY + hash(k + 300) * BH} r={2} fill="#7a6550" opacity={0.6} />)}
      {Array.from({ length: 22 }, (_, k) => {
        const c = k % 6, r = Math.floor(k / 6);
        return <Card key={k} x={BX + 80 + c * 140 + (hash(k) - 0.5) * 24} y={BY + 90 + r * 180 + (hash(k + 9) - 0.5) * 30} r={(hash(k + 4) - 0.5) * 10} head={spines[k % spines.length]} />;
      })}
      <path d={`M ${BX + 80} ${BY + 50} Q ${BX + 300} ${BY + 160} ${BX + 500} ${BY + 230}`} stroke="#7a4a4a" strokeWidth={2.5} fill="none" opacity={0.6} />
      {pinned.map((c) => <Card key={c.k} x={c.x} y={c.y} r={c.k % 2 ? 5 : -4} head={spines[(c.k + 2) % spines.length]} newest={c.k === pinned.length - 1} />)}
      {/* A bench below: toolbox, hard hat, clipboard. */}
      <rect x={-300} y={1340} width={380} height={18} fill="#5a6068" />
      <rect x={-280} y={1358} width={12} height={110} fill="#454a52" />
      <rect x={-220} y={1270} width={170} height={70} rx={6} fill="#5b6c7a" />
      <rect x={-170} y={1250} width={70} height={20} rx={6} fill="none" stroke="#3a3f46" strokeWidth={6} />
      <path d="M -20 1340 a 40 34 0 0 1 80 0 z" fill="#c9ccd1" />
      {/* The person pinning the card. */}
      <Guy x={gx} y={F} s={s} face={-1} tone="#6f757e" arms={[
        ikW(gx, F, s, -1, hand.x, hand.y, 17, 16, p < 0.3 ? <g transform="scale(0.18)"><rect x={-66} y={-50} width={132} height={104} fill={paperC(tod)} /><rect x={-66} y={-50} width={132} height={20} fill={C.orange} /></g> : undefined),
        ikL(6, -28),
      ]} />
      {/* Foreground: crates and a floor of the shop office. */}
      <rect x={-300} y={1760} width={1680} height={800} fill="#000" opacity={0.1} />
      {[0, 1].map((k) => (
        <g key={k}>
          <rect x={-200 + k * 230} y={1840 - k * 40} width={220} height={180} fill="#8b7b5e" stroke="#5b4e3e" strokeWidth={5} />
          <line x1={-200 + k * 230} y1={1900 - k * 40} x2={20 + k * 230} y2={1900 - k * 40} stroke="#5b4e3e" strokeWidth={4} />
        </g>
      ))}
      <rect x={640} y={1960} width={600} height={24} fill="#4a4f57" />
      <rect x={660} y={1984} width={560} height={400} fill="#33373d" />
    </g>
  );
}

/** A staff break room: coffee maker, microwave, a worker scrolling their phone. */
function BreakRoom({ frame, pal, tod, kit }: SetProps) {
  const F = 1420, top = 1080;
  const sx = 300, sy = 1600, s = 4.4, tableTop = sy - 40 * s;
  const drip = (frame % 20) / 20;
  const spin = Math.cos(frame / 10);
  const thumb = Math.sin(frame / 5) * 2;
  return (
    <g>
      <Room pal={pal} floor={F} floorFill={tod === 'day' ? '#5f6366' : '#2c2f33'} />
      {Array.from({ length: 24 }, (_, k) => <line key={k} x1={-300 + k * 80} y1={F} x2={-300 + k * 80 - 160} y2={2320} stroke="#000" strokeWidth={3} opacity={0.1} />)}
      <StreetWindow x={-260} y={500} w={380} h={420} pal={pal} frame={frame} tod={tod} van={{ brand: kit.brand, kind: wkind(kit) }} />
      <Clock x={240} y={540} r={44} frame={frame} />
      {/* Notice board. */}
      <rect x={160} y={680} width={180} height={220} fill="#a3876a" stroke="#5b4e3e" strokeWidth={8} />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={176 + (k % 2) * 80} y={696 + Math.floor(k / 2) * 100} width={66} height={84} fill={k === 2 ? sticky[1] : paperC(tod)} transform={`rotate(${(k - 1.5) * 4} ${209 + (k % 2) * 80} ${738 + Math.floor(k / 2) * 100})`} />)}
      {/* Kitchenette: upper cabinets, counter, sink, cupboards. */}
      <rect x={380} y={500} width={700} height={240} fill="#6a7079" />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={392 + k * 172} y={512} width={160} height={216} fill="none" stroke="#4d535b" strokeWidth={4} />)}
      <rect x={380} y={top} width={760} height={22} fill="#5f656d" />
      <rect x={390} y={top + 22} width={740} height={F - top - 22} fill="#4d535b" />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={404 + k * 182} y={top + 40} width={170} height={F - top - 60} fill="none" stroke="#3f444b" strokeWidth={4} />)}
      {/* Coffee maker, dripping. */}
      <g transform={`translate(410 ${top})`}>
        <rect x={0} y={-200} width={130} height={200} rx={8} fill="#2f3338" />
        <rect x={0} y={-200} width={130} height={50} rx={8} fill="#26292e" />
        <rect x={20} y={-110} width={90} height={100} rx={10} fill="#9aa8b2" opacity={0.5} />
        <rect x={24} y={-60} width={82} height={50} rx={6} fill="#4a3a2e" />
        <circle cx={65} cy={-140 + drip * 70} r={4} fill="#4a3a2e" opacity={1 - drip * 0.4} />
        <Steam x={45} y={-206} frame={frame} n={2} h={50} />
      </g>
      {/* Microwave, a plate turning inside. */}
      <g transform={`translate(590 ${top})`}>
        <rect x={0} y={-180} width={260} height={180} rx={8} fill="#8b9399" />
        <rect x={16} y={-164} width={170} height={148} rx={6} fill="#e9cf94" opacity={0.85} />
        <ellipse cx={101} cy={-34} rx={70 * Math.abs(spin) + 10} ry={8} fill="#c9ccd1" />
        <rect x={86 + spin * 30} y={-62} width={30} height={22} rx={4} fill="#a3876a" />
        <rect x={198} y={-160} width={48} height={20} rx={3} fill="#26292e" />
        {Array.from({ length: 6 }, (_, k) => <circle key={k} cx={210 + (k % 2) * 24} cy={-114 + Math.floor(k / 2) * 22} r={6} fill="#5a6068" />)}
      </g>
      <rect x={900} y={top - 6} width={150} height={10} rx={4} fill="#3a3f46" />
      <path d={`M 990 ${top - 6} L 990 ${top - 70} Q 990 ${top - 90} 1010 ${top - 90} L 1030 ${top - 90}`} stroke="#9aa0a8" strokeWidth={8} fill="none" />
      {/* Fridge. */}
      <rect x={1140} y={640} width={240} height={F - 640} rx={10} fill="#a0a5aa" />
      <line x1={1140} y1={900} x2={1380} y2={900} stroke="#6a7079" strokeWidth={4} />
      <rect x={1160} y={700} width={10} height={140} rx={4} fill="#6a7079" />
      {[0, 1, 2].map((k) => <rect key={k} x={1200 + k * 50} y={960 + (k % 2) * 30} width={40} height={50} fill={sticky[k]} />)}
      {/* A coworker waiting for the coffee. */}
      <Guy x={640} y={1480} s={4.2} face={-1} tone="#8a9099" arms={[ikL(14, -40, 15, 14, <rect x={-2} y={-12} width={12} height={14} rx={2} fill="#d9d4ca" />)]} />
      {/* The table, the worker on their phone. */}
      <Guy x={sx} y={sy} s={s} pose="sit" chair face={1} tone="#6f757e"
        arms={[ikL(16, -58, 15, 14, <g><rect x={-3} y={-10} width={9} height={15} rx={1.6} fill="#1c1e22" /><rect x={-2} y={-9} width={7} height={12} rx={1} fill="#cfe6ff" /><circle cx={3.5} cy={-6} r={1.4} fill={C.orange} /></g>), ikL(16 + thumb * 0.3, -54 + thumb)]} />
      <ellipse cx={sx + 70} cy={sy - 260} rx={70} ry={60} fill="#9fd0ff" opacity={0.12} />
      <rect x={sx + 20} y={tableTop} width={520} height={20} fill={wood(tod)} />
      <rect x={sx + 260} y={tableTop + 20} width={24} height={sy - tableTop + 40} fill="#2f3338" />
      <rect x={sx + 170} y={sy + 50} width={200} height={14} rx={6} fill="#2f3338" />
      <rect x={sx + 320} y={tableTop - 50} width={40} height={50} rx={5} fill="#d9d4ca" />
      <Steam x={sx + 330} y={tableTop - 54} frame={frame} n={1} h={40} />
      <rect x={sx + 400} y={tableTop - 40} width={110} height={40} rx={8} fill="#5b6c7a" />
      {/* Foreground: an empty chair back. */}
      <g transform="translate(860 2060)">
        <rect x={-110} y={-300} width={220} height={260} rx={30} fill="#2a2d32" />
        <rect x={-10} y={-40} width={20} height={120} fill="#3a3f46" />
      </g>
    </g>
  );
}

/** The owner at home late, on a laptop at the kitchen counter, the house dark behind. */
function OwnerHomeLate({ frame, pal, tod, fx }: SetProps) {
  const ox = 400, oy = 1480, s = 4.4, isl = 1340;
  const tap = Math.sin(frame / 2.4);
  const dark = tod === 'night' ? 0.66 : tod === 'dusk' ? 0.45 : 0;
  const scroll = (frame * 0.6) % 26;
  return (
    <g>
      <Room pal={pal} floor={1300} floorFill={wood(tod)} />
      {/* Back counter, cabinets, the window over the sink. */}
      <rect x={-300} y={480} width={420} height={280} fill="#4d535b" />
      {[0, 1].map((k) => <rect key={k} x={-290 + k * 205} y={490} width={195} height={260} fill="none" stroke="#3a3f46" strokeWidth={4} />)}
      <clipPath id="of2-home-win"><rect x={160} y={480} width={400} height={330} /></clipPath>
      <g clipPath="url(#of2-home-win)">
        <rect x={160} y={480} width={400} height={330} fill="url(#sky)" />
        {Array.from({ length: 10 }, (_, k) => <circle key={k} cx={170 + hash(k + 40) * 380} cy={490 + hash(k + 60) * 160} r={2} fill="#fff" opacity={tod === 'day' ? 0 : 0.4 + 0.3 * Math.sin(frame / 10 + k)} />)}
        {tod !== 'day' && <circle cx={480} cy={550} r={30} fill="#e9e4d6" opacity={0.85} />}
        <path d="M 140 820 L 140 720 L 260 650 L 380 720 L 380 820 Z" fill={pal.far} />
        <rect x={240} y={730} width={40} height={44} fill={tod === 'day' ? pal.glass : '#e9cf94'} />
        <rect x={400} y={700} width={200} height={120} fill={pal.far} />
      </g>
      <rect x={150} y={470} width={420} height={350} fill="none" stroke="#3a3f46" strokeWidth={18} />
      <rect x={358} y={480} width={6} height={330} fill="#3a3f46" />
      <rect x={-300} y={1080} width={940} height={20} fill="#5f656d" />
      <rect x={-300} y={1100} width={940} height={200} fill="#4d535b" />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={-290 + k * 232} y={1110} width={220} height={180} fill="none" stroke="#3a3f46" strokeWidth={4} />)}
      <rect x={300} y={1066} width={160} height={14} rx={4} fill="#3a3f46" />
      <path d="M 400 1066 L 400 1010 Q 400 990 420 990" stroke="#9aa0a8" strokeWidth={8} fill="none" />
      {[0, 1, 2].map((k) => <rect key={k} x={-200 + k * 70} y={1010 + (k % 2) * 10} width={44} height={70 - (k % 2) * 10} rx={6} fill={spines[k + 2]} />)}
      {/* Fridge with the kids' drawings. */}
      <rect x={680} y={620} width={240} height={680} rx={10} fill="#8b9399" />
      <line x1={680} y1={880} x2={920} y2={880} stroke="#5a6068" strokeWidth={4} />
      <rect x={700} y={680} width={10} height={140} rx={4} fill="#5a6068" />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={730 + (k % 2) * 90} y={920 + Math.floor(k / 2) * 120} width={76} height={92} fill={k === 1 ? sticky[0] : paperC(tod)} transform={`rotate(${(k - 1.5) * 5} ${768 + (k % 2) * 90} ${966 + Math.floor(k / 2) * 120})`} />)}
      {[0, 1, 2, 3].map((k) => <path key={k} d={`M ${740 + (k % 2) * 90} ${980 + Math.floor(k / 2) * 120} q 14 -20 28 0 t 28 0`} stroke={['#5b6c7a', '#7a4a4a', '#6b8a5c', '#5b6c7a'][k]} strokeWidth={4} fill="none" />)}
      {/* The dark hall and stairs up to bed. */}
      <rect x={980} y={600} width={300} height={700} fill="#0f1012" />
      {Array.from({ length: 8 }, (_, k) => <rect key={k} x={1000 + k * 34} y={1260 - k * 70} width={300} height={14} fill="#1c1e22" />)}
      <circle cx={1010} cy={1270} r={6} fill="#e9cf94" opacity={0.7} />
      {/* The owner on a stool at the island, typing. */}
      <Guy x={ox} y={oy} s={s} pose="sit" tone="#6f757e" arms={[ikL(28 + tap, -34 - Math.abs(tap) * 2), ikL(24 - tap, -33)]} />
      {/* The island and the laptop. */}
      <ellipse cx={620} cy={1230} rx={340} ry={240} fill="url(#screenglow)" />
      <rect x={470} y={1140} width={300} height={190} rx={10} fill="#16171a" />
      <g transform="translate(484 1154)">
        <rect x={0} y={0} width={272} height={162} fill="#dfe6ec" />
        <clipPath id="of2-home-scr"><rect x={0} y={0} width={272} height={162} /></clipPath>
        <g clipPath="url(#of2-home-scr)">
          {Array.from({ length: 8 }, (_, k) => <rect key={k} x={14} y={12 + k * 26 - scroll} width={100 + hash(k + Math.floor(frame / 43)) * 120} height={10} rx={3} fill={k === 3 ? C.orange : '#7d8790'} opacity={k === 3 ? 0.8 : 1} />)}
        </g>
      </g>
      <path d={`M 440 ${isl} L 470 1330 L 770 1330 L 800 ${isl} Z`} fill="#8b9399" />
      <rect x={140} y={isl} width={900} height={24} fill="#6a7079" />
      <rect x={160} y={isl + 24} width={860} height={300} fill="#4d535b" />
      {[0, 1, 2].map((k) => <rect key={k} x={180 + k * 280} y={isl + 50} width={260} height={250} fill="none" stroke="#3a3f46" strokeWidth={4} />)}
      <rect x={860} y={isl - 56} width={44} height={56} rx={6} fill="#d9d4ca" />
      <Steam x={870} y={isl - 60} frame={frame} n={2} h={44} />
      <DeskPhone x={940} y={isl - 10} frame={frame} ring={fx === 'ring'} scale={0.5} angle={-90} />
      {/* Stools and the floor: a school bag, a ball. */}
      {[300, 860].map((x) => (
        <g key={x}>
          <rect x={x - 60} y={1660} width={120} height={20} rx={6} fill="#2f3338" />
          <rect x={x - 50} y={1680} width={10} height={200} fill="#2f3338" />
          <rect x={x + 40} y={1680} width={10} height={200} fill="#2f3338" />
        </g>
      ))}
      <path d="M 520 1760 Q 520 1700 580 1700 L 660 1700 Q 720 1700 720 1760 L 720 1880 L 520 1880 Z" fill="#5b6c7a" />
      <path d="M 560 1700 Q 620 1640 680 1700" stroke="#5b6c7a" strokeWidth={10} fill="none" />
      <circle cx={-120} cy={1900} r={50} fill="#7a6a58" />
      <rect x={-300} y={1980} width={1680} height={400} fill="#000" opacity={0.2} />
      <Dark id="of2-home-dark" cx={600} cy={1220} r={1000} o={dark} />
    </g>
  );
}

/** A waiting room: chairs, a reception window, a person checking their watch. */
function ClinicWaiting({ frame, t, pal, tod, kit }: SetProps) {
  const F = 1440, s = 4.2;
  const look = Math.floor(frame / 60) % 3 !== 2;
  const sway = Math.sin(frame / 30) * 4;
  const num = 20 + Math.floor(t / 200) % 9;
  const bubble = (frame % 50) / 50;
  return (
    <g>
      <Room pal={pal} floor={F - 60} floorFill={tod === 'day' ? '#6a6f73' : '#2c2f33'} />
      {Array.from({ length: 24 }, (_, k) => <line key={k} x1={-300 + k * 80} y1={F - 60} x2={-300 + k * 80 - 160} y2={2320} stroke="#000" strokeWidth={3} opacity={0.08} />)}
      <g transform="translate(-110 0)">
      <rect x={-190} y={-400} width={1790} height={760} fill="#000" opacity={0.1} />
      <rect x={-300} y={1060} width={1020} height={14} fill="#000" opacity={0.1} />
      {/* TV on the wall and a clock. */}
      <rect x={-200} y={520} width={330} height={200} rx={8} fill="#16171a" />
      <rect x={-188} y={532} width={306} height={176} fill={tod === 'day' ? '#7d8d99' : '#3c5266'} />
      <rect x={-188 + ((frame * 2) % 306)} y={660} width={60} height={30} fill="#c9ccd1" opacity={0.5} />
      <Clock x={360} y={560} r={50} frame={frame} />
      {/* The now-serving number. */}
      <rect x={540} y={600} width={130} height={86} rx={8} fill="#26292e" />
      <Digits x={605} y={663} n={num} size={54} fill={C.orange} />
      {/* The reception window with someone behind it. */}
      <rect x={720} y={480} width={780} height={F - 60 - 480} fill={pal.wall[1]} />
      <Sign x={760} y={540} w={480} h={80} text={kit.brand} fill={pal.trim} color={pal.sign} />
      <rect x={780} y={720} width={420} height={330} fill={pal.inside} />
      <Guy x={980} y={1140} s={3.4} tone="#8a9099" pose="sit" extra={<rect x={-14} y={-80} width={0} height={0} />} arms={[ikL(18, -40)]} />
      <rect x={1060} y={900} width={110} height={70} rx={4} fill="#16171a" />
      <rect x={1066} y={906} width={98} height={58} fill="#cfd6dc" />
      <rect x={780} y={720} width={210} height={330} fill={pal.glass} opacity={0.5} />
      <path d="M 800 1050 L 900 720 L 930 720 L 830 1050 Z" fill="#fff" opacity={0.08} />
      <rect x={770} y={710} width={440} height={350} fill="none" stroke="#3a3f46" strokeWidth={16} />
      <rect x={760} y={1050} width={460} height={24} fill="#5f656d" />
      <rect x={820} y={1030} width={120} height={20} fill={paperC(tod)} />
      {/* Water cooler. */}
      <g transform={`translate(560 ${F - 60})`}>
        <rect x={0} y={-260} width={100} height={260} rx={8} fill="#c9ccd1" />
        <path d="M 10 -260 L 10 -380 Q 10 -400 50 -400 Q 90 -400 90 -380 L 90 -260 Z" fill="#9fc6e8" opacity={0.6} />
        {[0, 1].map((k) => { const q = (bubble + k * 0.5) % 1; return <circle key={k} cx={40 + k * 20} cy={-270 - q * 120} r={6 - q * 2} fill="#fff" opacity={0.7 * (1 - q)} />; })}
        <rect x={34} y={-200} width={30} height={14} rx={3} fill="#5a6068" />
      </g>
      {/* Row of chairs with people waiting. */}
      {Array.from({ length: 4 }, (_, k) => (
        <g key={k}>
          <rect x={-280 + k * 190} y={F - 260} width={170} height={150} rx={18} fill="#5b6c7a" />
          <rect x={-290 + k * 190} y={F - 120} width={190} height={34} rx={10} fill="#4f5f6c" />
        </g>
      ))}
      <rect x={-300} y={F - 86} width={780} height={14} fill="#3a3f46" />
      {[-200, 140, 420].map((x) => <rect key={x} x={x} y={F - 72} width={14} height={72} fill="#3a3f46" />)}
      <Guy x={-180} y={F} s={s} pose="sit" tone="#8e949c" arms={[ikL(18, -42, 15, 14, <rect x={-2} y={-20} width={20} height={26} fill={sticky[1]} />)]} />
      <Guy x={200} y={F} s={s} pose="sit" tone="#7a8089" phone />
      {/* The one checking their watch. */}
      <Guy x={700 + sway} y={F + 40} s={s * 1.05} face={look ? 1 : -1} tone="#6f757e"
        arms={[ikL(14, -62, 15, 14, <circle cx={0} cy={4} r={3.2} fill="#26292e" />)]} />
      {/* Foreground: a low table with magazines and the backs of more chairs. */}
      <rect x={-190} y={1640} width={1790} height={800} fill="#000" opacity={0.1} />
      <rect x={200} y={1760} width={560} height={22} fill={wood(tod)} />
      <rect x={230} y={1782} width={20} height={160} fill="#3a3f46" />
      <rect x={710} y={1782} width={20} height={160} fill="#3a3f46" />
      {[0, 1, 2].map((k) => <rect key={k} x={260 + k * 120} y={1744 - k * 4} width={110} height={16} fill={sticky[(k + 1) % 4]} transform={`rotate(${k * 5 - 5} ${315 + k * 120} 1752)`} />)}
      {Array.from({ length: 4 }, (_, k) => <rect key={k} x={-280 + k * 420} y={2000} width={360} height={300} rx={30} fill="#3f4a55" />)}
      <Plant x={1180} y={1700} s={2} pal={pal} />
      </g>
    </g>
  );
}

export const OFFICE2_SETS: SetDef[] = [
  { id: 'reception_phones', tod: 'day', shots: [{ x: 540, y: 1100, z: 1.05 }, { x: 680, y: 1080, z: 1.9, dx: -0.2, dz: 0.0008 }, { x: 620, y: 1120, z: 1.7, dx: 0.2, dz: 0.0008 }], Draw: ReceptionPhones },
  { id: 'whiteboard_plan', tod: 'day', shots: [{ x: 540, y: 1100, z: 1.05 }, { x: 870, y: 1150, z: 1.9, dx: 0, dz: 0.0008 }, { x: 720, y: 1080, z: 1.6, dx: 0, dz: 0.0008 }], Draw: WhiteboardPlan },
  { id: 'cash_register_close', tod: 'dusk', shots: [{ x: 560, y: 1150, z: 1.05 }, { x: 640, y: 1120, z: 1.8, dx: 0.2, dz: 0.0008 }, { x: 680, y: 1400, z: 1.5, dx: -0.2, dz: 0.0008 }], Draw: CashRegisterClose },
  { id: 'voicemail_light', tod: 'night', shots: [{ x: 540, y: 1100, z: 1.05 }, { x: 560, y: 1160, z: 1.8, dx: 0.2, dz: 0.0008 }, { x: 560, y: 1180, z: 1.9, dx: -0.2, dz: 0.0008 }], Draw: VoicemailLight },
  { id: 'email_flood', tod: 'day', shots: [{ x: 540, y: 1080, z: 1.05 }, { x: 470, y: 1060, z: 1.5, dx: 0, dz: 0.0008 }, { x: 430, y: 1000, z: 1.6, dx: 0.1, dz: 0.0008 }], Draw: EmailFlood },
  { id: 'job_board_wall', tod: 'day', shots: [{ x: 540, y: 1080, z: 1.05 }, { x: 890, y: 1150, z: 1.9, dx: 0, dz: 0.0008 }, { x: 760, y: 1100, z: 1.6, dx: 0, dz: 0.0008 }], Draw: JobBoardWall },
  { id: 'break_room', tod: 'day', shots: [{ x: 560, y: 1150, z: 1.05 }, { x: 360, y: 1300, z: 1.9, dx: 0.2, dz: 0.0008 }, { x: 640, y: 1080, z: 1.7, dx: -0.2, dz: 0.0008 }], Draw: BreakRoom },
  { id: 'owner_home_late', tod: 'night', shots: [{ x: 560, y: 1150, z: 1.05 }, { x: 500, y: 1220, z: 1.9, dx: 0.2, dz: 0.0008 }, { x: 560, y: 1230, z: 1.8, dx: -0.2, dz: 0.0008 }], Draw: OwnerHomeLate },
  { id: 'clinic_waiting', tod: 'day', shots: [{ x: 540, y: 1120, z: 1.05 }, { x: 560, y: 1180, z: 1.9, dx: -0.2, dz: 0.0008 }, { x: 890, y: 920, z: 1.5, dx: 0, dz: 0.0008 }], Draw: ClinicWaiting },
];
