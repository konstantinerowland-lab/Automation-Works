// Second batch of sets for the "freight" group (see lib/marketing/story-sets.js for what each one shows):
// couriers, ports, truck stops, shipping counters, real estate moments and a car wash. Same look as the
// first batch (freight.tsx): flat shapes, muted palette greys, faceless people, one orange accent.
import { C } from '../theme';
import { Glow, Smoke, Vehicle, Win, hash, wrap, type Kit, type Pal, type Tod } from '../World';
import type { SetDef, SetProps } from './types';
import { Clouds, DeskPhone, Room, Sky, Steam, StreetWindow, grass, wood } from './parts';
import { Arm, F, Hedges, Rig, Vest, YardSign, card, cardDark, paper, sm, tc } from './freight';

/** A flat cap with a short brim, in person units. */
const Cap = ({ col = '#3a3f46', face = 1 }: { col?: string; face?: 1 | -1 }) => (
  <g>
    <path d="M -10 -72 a 10 9 0 0 1 20 0 z" fill={col} />
    <rect x={face === 1 ? 2 : -14} y={-73} width={12} height={3} rx={1.5} fill={col} />
  </g>
);

/** A parcel with orange tape, (x, y) its bottom-left. */
function Parcel({ x, y, w = 60, h = 46, tod, op = 1 }: { x: number; y: number; w?: number; h?: number; tod: Tod; op?: number }) {
  return (
    <g opacity={op}>
      <rect x={x} y={y - h} width={w} height={h} fill={card(tod)} />
      <rect x={x} y={y - h} width={w} height={6} fill={cardDark(tod)} />
      <rect x={x + w / 2 - 4} y={y - h} width={8} height={h} fill={C.orange} opacity={0.9} />
      <rect x={x + 6} y={y - h + 14} width={16} height={12} fill={paper(tod)} />
    </g>
  );
}

/** The vehicle a business would send to a doorstep (a van stands in for a semi). */
const doorVehicle = (kit: Kit) => (kit.vehicle === 'semi' || kit.vehicle === 'car' ? 'van' : kit.vehicle);

/** A plain house front: walls, gable roof, windows, a door; (x, base) its bottom-left. */
function House({ x, base, w, h, roof, pal, tod, frame, wall, k = 0, door = true }: { x: number; base: number; w: number; h: number; roof: number; pal: Pal; tod: Tod; frame: number; wall: string; k?: number; door?: boolean }) {
  return (
    <g>
      <rect x={x + w * 0.7} y={base - h - roof + 10} width={24} height={60} fill={pal.trim} />
      <Smoke x={x + w * 0.7 + 12} y={base - h - roof + 8} frame={frame} i={k} />
      <rect x={x} y={base - h} width={w} height={h} fill={wall} />
      {Array.from({ length: Math.floor(h / 30) }, (_, i) => <rect key={i} x={x} y={base - h + 20 + i * 30} width={w} height={2} fill="#000" opacity={0.06} />)}
      <path d={`M ${x - 18} ${base - h} L ${x + w / 2} ${base - h - roof} L ${x + w + 18} ${base - h} Z`} fill={pal.roof} />
      <Win x={x + w * 0.12} y={base - h + 36} w={w * 0.24} h={h * 0.3} lit={hash(k + 50) < pal.lit + (tod === 'night' ? 0.3 : 0)} pal={pal} />
      <Win x={x + w * 0.64} y={base - h + 36} w={w * 0.24} h={h * 0.3} lit={hash(k + 60) < pal.lit} pal={pal} />
      {door && <rect x={x + w * 0.42} y={base - h * 0.42} width={w * 0.16} height={h * 0.42} fill="#30343a" />}
      <Win x={x + w * 0.1} y={base - h * 0.4} w={w * 0.26} h={h * 0.24} lit={tod !== 'day' && hash(k + 70) < 0.7} pal={pal} />
    </g>
  );
}

// ------------------------------------------------------------------ shipping and logistics

/** A courier at a front door handing over a parcel; the delivery van at the curb, hazards blinking. */
function CourierDoorstep({ frame, pal, tod, kit }: SetProps) {
  const BASE = 1230;
  const lawn = grass(tod);
  const p = (frame % 220) / 220;
  // The parcel goes from the courier's hands to the resident's, then the resident takes it inside.
  const px = p < 0.3 ? 494 : p < 0.55 ? 494 + 46 * sm((p - 0.3) / 0.25) : 540;
  const pop = p < 0.06 ? p / 0.06 : p > 0.85 ? Math.max(0, 1 - (p - 0.85) / 0.1) : 1;
  const giving = p < 0.62;
  const blink = (frame % 30) < 15;
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={1000} />
      <Clouds pal={pal} frame={frame} y={220} />
      {/* Neighbours. */}
      <House x={-330} base={BASE} w={300} h={300} roof={110} pal={pal} tod={tod} frame={frame} wall={pal.wall[0]} k={1} />
      <House x={1060} base={BASE} w={320} h={320} roof={120} pal={pal} tod={tod} frame={frame} wall={pal.wall[2]} k={2} />
      {/* The customer's house. */}
      <rect x={60} y={700} width={940} height={BASE - 700} fill={pal.wall[3]} />
      {Array.from({ length: 17 }, (_, i) => <rect key={i} x={60} y={720 + i * 30} width={940} height={2} fill="#000" opacity={0.07} />)}
      <path d="M 30 708 L 530 480 L 1030 708 Z" fill={pal.roof} />
      <rect x={60} y={920} width={940} height={12} fill={pal.trim} />
      {[140, 420, 760].map((wx) => <Win key={wx} x={wx} y={760} w={130} h={130} lit={tod !== 'day'} pal={pal} />)}
      <Win x={130} y={980} w={240} h={150} lit={tod !== 'day'} pal={pal} />
      <Win x={770} y={980} w={160} h={150} lit={tod === 'night'} pal={pal} />
      {/* Porch, open door, light inside. */}
      <rect x={430} y={950} width={290} height={18} fill={pal.roof} />
      {[440, 704].map((x) => <rect key={x} x={x} y={966} width={12} height={BASE - 966} fill={pal.trim} />)}
      <rect x={520} y={1010} width={96} height={BASE - 1010} fill="#e9cf94" opacity={tod === 'day' ? 0.55 : 0.95} />
      <Glow x={568} y={1120} rx={130} ry={110} o={tod === 'day' ? 0.4 : 1} />
      <path d={`M 616 1010 L 640 1018 L 640 ${BASE - 6} L 616 ${BASE}`} fill="#30343a" />
      {tod !== 'day' && <circle cx={680} cy={1000} r={8} fill="#fff0c4" />}
      {/* The resident in the doorway, the courier on the step. */}
      <Rig x={584} y={BASE} s={3} tone="#8a9099" face={-1}>
        {!giving && <Arm hx={-14} hy={-44} tone="#8a9099" face={-1} />}
        {giving && p > 0.3 && <Arm hx={-18} hy={-46} tone="#8a9099" face={-1} />}
      </Rig>
      <rect x={420} y={BASE} width={310} height={20} fill={pal.kerb} />
      <rect x={400} y={BASE + 20} width={350} height={20} fill={pal.kerb} opacity={0.8} />
      <Rig x={448} y={BASE + 20} s={3} tone="#5f656d" face={1}>
        <Cap face={1} />
        {giving && <Arm hx={16} hy={-46} tone="#5f656d" />}
        {!giving && <rect x={8} y={-50} width={9} height={13} rx={2} fill="#26292e" />}
      </Rig>
      <Parcel x={px} y={BASE - 92} tod={tod} op={pop} />
      <Parcel x={660} y={BASE} w={50} h={36} tod={tod} />
      {/* Path, lawn, a tree, a mailbox. */}
      <rect x={-300} y={BASE + 40} width={1680} height={60} fill={pal.pave} />
      <rect x={-300} y={BASE + 100} width={1680} height={1560 - BASE - 100} fill={lawn} />
      {[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={100 + k * 70} cy={BASE - 10} r={32 + (k % 2) * 8} fill={pal.tree[k % 3]} />)}
      <g transform={`rotate(${Math.sin(frame / 40) * 1.2} 900 1500)`}>
        <rect x={892} y={1260} width={16} height={240} fill={pal.trunk} />
        <circle cx={900} cy={1210} r={110} fill={pal.tree[0]} />
        <circle cx={830} cy={1260} r={70} fill={pal.tree[1]} />
        <circle cx={975} cy={1250} r={70} fill={pal.tree[2]} />
      </g>
      <rect x={190} y={1440} width={12} height={110} fill="#3a3f46" />
      <rect x={160} y={1400} width={72} height={46} rx={18} fill="#3a3f46" />
      {Array.from({ length: 14 }, (_, k) => <path key={k} d={`M ${-200 + k * 110} 1520 q 6 -40 14 0 q 6 -30 12 0`} stroke={pal.tree[0]} strokeWidth={5} fill="none" />)}
      {/* Sidewalk and street, the van parked with its hazards on. */}
      <rect x={-300} y={1560} width={1680} height={60} fill={pal.pave} />
      <rect x={-300} y={1620} width={1680} height={14} fill={pal.kerb} />
      <rect x={-300} y={1634} width={1680} height={250} fill={pal.road} />
      <g transform={`translate(${wrap(-frame * 3.4 + 300, -600, 1900)} 1712) scale(1.9)`}><Vehicle kind="car" x={0} y={0} dir={-1} frame={frame} tint="#6d7680" lights={tod !== 'day'} /></g>
      <g transform="translate(320 1850) scale(2.7)"><Vehicle kind={doorVehicle(kit)} x={0} y={0} dir={1} frame={0} tint="#d9dcdf" brand={kit.brand} lights={tod !== 'day'} /></g>
      {blink && [322, 742].map((hx) => <g key={hx}><circle cx={hx} cy={1742} r={9} fill="#e9b25a" /><Glow x={hx} y={1742} rx={50} ry={40} /></g>)}
      <rect x={-300} y={1884} width={1680} height={14} fill={pal.kerb} />
      <rect x={-300} y={1898} width={1680} height={80} fill={pal.pave} />
      <Hedges pal={pal} y={2050} />
    </g>
  );
}

/** One shipping container seen side-on, (x, y) its bottom-left. */
function Container({ x, y, w = 380, h = 150, col, tod, op = 1 }: { x: number; y: number; w?: number; h?: number; col: string; tod: Tod; op?: number }) {
  return (
    <g opacity={op}>
      <rect x={x} y={y - h} width={w} height={h} fill={col} />
      {Array.from({ length: Math.floor(w / 16) }, (_, k) => <rect key={k} x={x + 8 + k * 16} y={y - h + 8} width={6} height={h - 16} fill="#000" opacity={0.1} />)}
      <rect x={x} y={y - h} width={w} height={8} fill="#000" opacity={0.18} />
      <rect x={x} y={y - 8} width={w} height={8} fill="#000" opacity={0.25} />
      {[x, x + w - 10].map((cx) => <rect key={cx} x={cx} y={y - h} width={10} height={h} fill="#000" opacity={0.25} />)}
      <rect x={x} y={y - h} width={w} height={h} fill="#000" opacity={tod === 'day' ? 0 : tod === 'dusk' ? 0.45 : 0.55} />
    </g>
  );
}
const BOX_COLS = ['#8a5a50', '#4f6f86', '#5f7a62', '#9a958c', '#6c7178', '#7d6a55'];

/** A port: stacks of containers, a gantry crane lifting one onto a truck, the truck driving off. */
function PortContainers({ frame, pal, tod }: SetProps) {
  const G = 1450;
  const night = tod !== 'day';
  const steel = tc(tod, '#c9b458', '#6e6440', '#5a5236');
  const p = (frame % 320) / 320;
  const seg = (a: number, b: number) => sm((p - a) / (b - a));
  let tx = 230, sy = 980, onHook = true;
  if (p < 0.18) { sy = 980 - 260 * seg(0, 0.18); }
  else if (p < 0.42) { sy = 720; tx = 230 + 540 * seg(0.18, 0.42); }
  else if (p < 0.6) { tx = 770; sy = 720 + 440 * seg(0.42, 0.6); }
  else if (p < 0.66) { tx = 770; sy = 1160 - 40 * seg(0.6, 0.66); onHook = false; }
  else if (p < 0.86) { tx = 770 - 540 * seg(0.66, 0.86); sy = 1120 - 400 * seg(0.66, 0.78); onHook = false; }
  else { tx = 230; sy = 720 + 260 * seg(0.86, 1); onHook = false; }
  const truckX = p < 0.66 ? 0 : p < 0.86 ? -1100 * seg(0.66, 0.86) : 900 - 900 * seg(0.86, 1);
  const loaded = p >= 0.6 && p < 0.86;
  const stackTop = p >= 0.66 ? seg(0.66, 0.86) : 0;
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={960} />
      <Clouds pal={pal} frame={frame} y={200} />
      {/* The harbour behind: water, a ship, a big quay crane. */}
      <rect x={-300} y={880} width={1680} height={140} fill={tc(tod, '#56636e', '#23292f', '#171b1f')} />
      {Array.from({ length: 8 }, (_, k) => <rect key={k} x={wrap(-260 + k * 220 + frame * 0.4, -300, 1460)} y={930 + (k % 3) * 22} width={90} height={3} fill="#fff" opacity={0.08} />)}
      <path d="M -320 860 L 640 860 L 600 960 L -320 960 Z" fill={tc(tod, '#3a3f46', '#1d2025', '#15171a')} />
      {Array.from({ length: 9 }, (_, k) => <rect key={k} x={-300 + k * 100} y={800 - (k % 3) * 30} width={92} height={60 + (k % 3) * 30} fill={BOX_COLS[k % 6]} opacity={0.55} />)}
      <rect x={480} y={720} width={90} height={140} fill={tc(tod, '#d9dcdf', '#5c6168', '#464a50')} />
      {[0, 1].map((r) => [0, 1, 2].map((c) => <Win key={`${r}${c}`} x={490 + c * 28} y={734 + r * 40} w={18} h={20} lit={night} pal={pal} />))}
      <g fill={pal.far}>
        <rect x={760} y={300} width={24} height={720} />
        <rect x={980} y={300} width={24} height={720} />
        <rect x={600} y={300} width={760} height={30} />
        <path d="M 772 330 L 992 520 L 1004 500 L 784 310 Z" />
        <rect x={860} y={330} width={60} height={40} />
      </g>
      {/* The yard: a far row of stacks, then ours. */}
      <rect x={-300} y={1020} width={1680} height={1300} fill={tc(tod, '#6f7276', '#33363a', '#28292c')} />
      {Array.from({ length: 6 }, (_, k) => (
        <g key={k}>
          <Container x={-300 + k * 300} y={1160} w={290} h={120} col={BOX_COLS[(k + 2) % 6]} tod={tod} />
          {k % 2 === 0 && <Container x={-300 + k * 300} y={1040} w={290} h={120} col={BOX_COLS[(k + 4) % 6]} tod={tod} />}
        </g>
      ))}
      <rect x={-300} y={1160} width={1680} height={1160} fill={tc(tod, '#7b7e82', '#3a3d41', '#2e3033')} />
      <Container x={-360} y={G} col={BOX_COLS[1]} tod={tod} />
      <Container x={-360} y={G - 150} col={BOX_COLS[3]} tod={tod} />
      <Container x={-360} y={G - 300} col={BOX_COLS[0]} tod={tod} />
      <Container x={-360} y={G - 450} col={BOX_COLS[2]} tod={tod} />
      <Container x={40} y={G} col={BOX_COLS[4]} tod={tod} />
      <Container x={40} y={G - 150} col={BOX_COLS[5]} tod={tod} />
      {stackTop > 0 && <Container x={40} y={G - 300} col={C.orange} tod={tod} op={stackTop} />}
      {/* The truck under the crane, the container set down on its chassis. */}
      <g transform={`translate(${970 + truckX} ${G}) scale(-1 1)`}>
        <rect x={0} y={-122} width={400} height={20} fill="#2a2d32" />
        <rect x={20} y={-102} width={360} height={14} fill="#1d2025" />
        {[50, 104, 340].map((wx) => <g key={wx}><circle cx={wx} cy={-30} r={30} fill="#111214" /><circle cx={wx} cy={-30} r={12} fill="#6c7178" /></g>)}
        {loaded && <Container x={10} y={-122} col={C.orange} tod={tod} />}
        <path d="M 410 -20 L 410 -230 Q 410 -240 420 -240 L 500 -240 L 530 -170 L 556 -164 Q 566 -160 566 -148 L 566 -20 Z" fill={tc(tod, '#7d8a94', '#40474e', '#33383e')} />
        <path d="M 488 -228 L 500 -228 L 522 -176 L 488 -176 Z" fill={night ? '#3a4552' : pal.glass} />
        <circle cx={480} cy={-200} r={10} fill="#c9ccd1" opacity={0.9} />
        <rect x={418} y={-300} width={10} height={70} fill="#9aa0a8" />
        {night && <path d="M 566 -110 L 760 -130 L 760 -70 L 566 -100 Z" fill="url(#beam)" />}
        {[450, 540].map((wx) => <g key={wx}><circle cx={wx} cy={-30} r={30} fill="#111214" /><circle cx={wx} cy={-30} r={12} fill="#6c7178" /></g>)}
        <Smoke x={423} y={-300} frame={frame} i={3} />
      </g>
      {/* The gantry crane: legs, beam, trolley, cables, spreader and the container on the hook. */}
      {[[-20, 40], [1040, 1100]].map(([a, b]) => (
        <g key={a}>
          <rect x={a} y={560} width={b - a} height={G - 560} fill={steel} />
          <rect x={a - 20} y={G - 40} width={b - a + 40} height={30} fill="#2a2d32" />
          {[a - 6, b + 6].map((wx) => <circle key={wx} cx={wx} cy={G - 12} r={14} fill="#111214" />)}
        </g>
      ))}
      <rect x={-60} y={540} width={1200} height={70} fill={steel} />
      {Array.from({ length: 12 }, (_, k) => <path key={k} d={`M ${-40 + k * 100} 545 L ${10 + k * 100} 605 L ${60 + k * 100} 545`} stroke="#000" strokeOpacity={0.2} strokeWidth={5} fill="none" />)}
      <path d="M 40 610 L 160 760 M 1040 610 L 920 760" stroke={steel} strokeWidth={18} />
      <g transform={`translate(${tx} 0)`}>
        <rect x={-70} y={610} width={140} height={60} fill="#3a3f46" />
        <rect x={-50} y={670} width={70} height={56} rx={4} fill="#2a2d32" />
        <rect x={-44} y={676} width={58} height={34} fill={night ? '#e9cf94' : pal.glass} />
        {[-150, 150].map((cx) => <line key={cx} x1={cx / 5} y1={670} x2={cx} y2={sy} stroke="#1d2025" strokeWidth={4} />)}
        <rect x={-200} y={sy} width={400} height={22} fill="#2a2d32" />
        {[-196, 186].map((cx) => <rect key={cx} x={cx} y={sy + 18} width={10} height={10} fill="#2a2d32" />)}
        {onHook && <Container x={-190} y={sy + 172} col={C.orange} tod={tod} />}
      </g>
      {/* A checker at the stack with a tablet, watching the box come down. */}
      <Rig x={300} y={G + 10} s={2.6} tone="#7a8089" face={1}>
        <Vest />
        <path d="M -11 -71 a 11 10.5 0 0 1 22 0 z" fill="#d9d6cf" />
        <Arm hx={13} hy={-50} tone="#7a8089" face={1} />
        <rect x={10} y={-58 + Math.sin(frame / 30) * 1.5} width={14} height={18} rx={2} fill="#26292e" />
        <rect x={12} y={-56 + Math.sin(frame / 30) * 1.5} width={10} height={12} fill="#8fb3c9" opacity={0.8} />
      </Rig>
      {/* A signaller with a radio, lane lines, a yard tractor, foreground stacks. */}
      <Rig x={1010} y={G + 10} s={2.6} tone="#6f757e" face={-1}>
        <Vest />
        <path d="M -11 -71 a 11 10.5 0 0 1 22 0 z" fill="#d9d6cf" />
        <Arm hx={-10} hy={-76 + Math.sin(frame / 10) * 2} tone="#6f757e" face={-1} />
        <rect x={-13} y={-84} width={6} height={12} rx={1.5} fill="#26292e" />
      </Rig>
      <rect x={-300} y={G + 30} width={1680} height={10} fill="#b8ac6a" opacity={0.4} />
      <rect x={-300} y={1720} width={1680} height={10} fill="#b8ac6a" opacity={0.4} />
      {Array.from({ length: 9 }, (_, k) => <rect key={k} x={-280 + k * 200} y={1600} width={100} height={8} fill="#d9dcdf" opacity={0.35} />)}
      <g transform={`translate(${wrap(frame * 2.2, -700, 1800)} 1700) scale(1.6)`}><Vehicle kind="semi" x={0} y={0} dir={1} frame={frame} tint={BOX_COLS[1]} lights={night} /></g>
      <Container x={-260} y={2000} w={520} h={190} col={BOX_COLS[0]} tod={tod} />
      <Container x={-260} y={1810} w={520} h={190} col={BOX_COLS[3]} tod={tod} />
      <Container x={720} y={2000} w={600} h={190} col={BOX_COLS[2]} tod={tod} />
      <rect x={-300} y={2000} width={1680} height={320} fill={tc(tod, '#5d6063', '#2a2c2f', '#202224')} />
      {[340, 560].map((bx) => <g key={bx}><rect x={bx} y={1880} width={40} height={60} rx={8} fill="#2a2d32" /><rect x={bx - 8} y={1872} width={56} height={14} rx={6} fill="#2a2d32" /></g>)}
      {night && [-20, 1060].map((lx) => <Glow key={lx} x={lx + 30} y={580} rx={200} ry={90} />)}
    </g>
  );
}

/** A truck stop at night: rigs parked under tall lights, the diner lit, a driver walking back with a coffee. */
function TruckStopNight({ frame, pal, tod, t, kit }: SetProps) {
  const G = 1460;
  const lit = tod !== 'day';
  const walk = Math.min(1, t / 380);
  const dx = 860 - 540 * walk;
  const arrived = t >= 380;
  const fade = arrived ? Math.max(0, 1 - (t - 400) / 40) : 1;
  const openOn = (frame % 50) < 38;
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={960} />
      <Clouds pal={pal} frame={frame} y={240} />
      {/* The highway on its embankment, traffic going by. */}
      <path d="M -300 900 L 1380 880 L 1380 960 L -300 960 Z" fill={pal.far} />
      {Array.from({ length: 6 }, (_, k) => {
        const x = wrap(k * 300 + frame * (k % 2 ? 7 : -8), -300, 1500);
        return <rect key={k} x={x} y={882 - (x + 300) / 1680 * 20 + (k % 2) * 6} width={14} height={5} rx={2} fill={k % 2 ? '#e0473a' : '#fff4cf'} opacity={lit ? 0.9 : 0.4} />;
      })}
      <rect x={-300} y={960} width={1680} height={1360} fill={pal.road} />
      {/* Fuel canopy with a rig at the pumps. */}
      <rect x={-300} y={640} width={700} height={56} fill={pal.trim} />
      <rect x={-300} y={692} width={700} height={8} fill={lit ? '#fff0c4' : '#c9ccd1'} />
      {lit && <path d="M -300 700 L 400 700 L 480 1180 L -300 1180 Z" fill="url(#cone)" />}
      {lit && <Glow x={50} y={900} rx={420} ry={260} o={0.9} />}
      {[-200, 120, 360].map((x) => <rect key={x} x={x} y={700} width={18} height={480} fill={pal.trim} />)}
      {[-60, 230].map((x) => <g key={x}><rect x={x} y={1060} width={54} height={120} rx={4} fill="#3a3f46" /><rect x={x + 10} y={1076} width={34} height={22} fill={lit ? '#9fd0ff' : '#5a6068'} opacity={0.7} /></g>)}
      <g transform="translate(-520 1180) scale(1.9)"><Vehicle kind="semi" x={0} y={0} dir={1} frame={0} tint={tc(tod, '#b0b5ba', '#5c6168', '#4a4f56')} lights={false} /></g>
      {/* The diner. */}
      <rect x={560} y={820} width={780} height={360} fill={pal.wall[1]} />
      <rect x={550} y={806} width={800} height={18} fill={pal.roof} />
      <rect x={600} y={920} width={420} height={150} fill={lit ? '#e9cf94' : pal.glass} />
      {lit && <Glow x={810} y={1000} rx={360} ry={180} />}
      {[0, 1, 2, 3].map((k) => <g key={k} opacity={0.55}><Rig x={640 + k * 104} y={1070} s={1.8} pose="sit" tone="#4a4f57" face={k % 2 ? -1 : 1} /></g>)}
      {[0, 1, 2, 3].map((k) => <rect key={k} x={600 + k * 105} y={920} width={6} height={150} fill={pal.trim} />)}
      <g opacity={openOn ? 1 : 0.35}>
        <rect x={930} y={934} width={74} height={30} rx={5} fill="none" stroke={C.orange} strokeWidth={4} />
        <text x={967} y={956} textAnchor="middle" fontFamily={F} fontWeight={800} fontSize={18} fill={C.orange}>OPEN</text>
      </g>
      <rect x={1080} y={1000} width={80} height={180} fill={lit ? '#e9cf94' : '#30343a'} opacity={lit ? 0.9 : 1} />
      <rect x={1200} y={930} width={110} height={100} fill={lit ? '#e9cf94' : pal.glass} />
      {/* Tall lot lights. */}
      {[500, 1180].map((x) => (
        <g key={x}>
          {lit && <path d={`M ${x + 40} 560 L ${x - 220} ${G + 120} L ${x + 300} ${G + 120} Z`} fill="url(#cone)" />}
          <rect x={x} y={540} width={14} height={G - 540 + 40} fill="#24272c" />
          <rect x={x} y={540} width={70} height={10} fill="#24272c" />
          <rect x={x + 40} y={548} width={40} height={10} rx={3} fill={lit ? '#fff0c4' : '#8d9297'} />
        </g>
      ))}
      {/* Front row: two rigs nose to nose, idling. */}
      {Array.from({ length: 8 }, (_, k) => <rect key={k} x={-280 + k * 220} y={G + 40} width={10} height={160} fill="#d9dcdf" opacity={0.25} />)}
      <g transform={`translate(-480 ${G}) scale(2.4)`}><Vehicle kind="semi" x={0} y={0} dir={1} frame={0} tint={tc(tod, '#cdd0d4', '#6c727a', '#52575e')} brand={kit.vehicle === 'semi' ? kit.brand : undefined} lights={false} /></g>
      <rect x={180} y={1222} width={42} height={36} fill={lit ? '#e9cf94' : pal.glass} opacity={0.9} />
      {lit && <Glow x={200} y={1240} rx={70} ry={50} />}
      {[0, 1, 2].map((k) => <circle key={k} cx={-460 + k * 260} cy={1140} r={5} fill="#e9b25a" opacity={lit ? 1 : 0.5} />)}
      <g transform={`translate(640 ${G}) scale(2.4)`}><Vehicle kind="semi" x={0} y={0} dir={-1} frame={0} tint={tc(tod, '#b9b4a8', '#5e5a52', '#4a4741')} lights={false} /></g>
      <rect x={690} y={1240} width={12} height={90} fill="#9aa0a8" transform="translate(0 -60)" />
      <Steam x={696} y={1176} frame={frame} n={2} h={70} />
      {/* The driver walking back with a coffee (one walk per scene), then climbing up into the cab. */}
      <g opacity={fade}>
        <Rig x={dx} y={G + 40} s={3} pose={arrived ? 'stand' : 'walk'} phase={t / 4} tone="#7a8089" face={-1}>
          <Cap face={-1} />
          <Arm hx={-14} hy={-42} tone="#7a8089" face={-1} />
          <rect x={-18} y={-50} width={8} height={12} rx={1.5} fill="#e4e1d6" />
          <rect x={-18} y={-46} width={8} height={4} fill={C.orange} />
        </Rig>
        <Steam x={dx - 42} y={G + 40 - 156} frame={frame} n={1} h={40} />
      </g>
      {/* Puddles catching the light, the kerb, a bin and the dark verge. */}
      {[[300, 1620, 160], [900, 1660, 200]].map(([x, y, r], i) => <g key={i}><ellipse cx={x} cy={y} rx={r} ry={18} fill="#000" opacity={0.25} /><ellipse cx={x} cy={y} rx={r * 0.6} ry={8} fill="#fff0c4" opacity={lit ? 0.18 : 0.06} /></g>)}
      <rect x={-300} y={1760} width={1680} height={18} fill={pal.kerb} />
      <rect x={-300} y={1778} width={1680} height={560} fill={grass(tod)} />
      <rect x={980} y={1690} width={60} height={80} rx={6} fill="#2f3237" />
      <Hedges pal={pal} y={1960} />
    </g>
  );
}

/** A shipping counter: a customer dropping off boxes, the clerk weighing one on the scale, a label printing. */
function ShippingCounter({ frame, pal, tod, kit, t, fx }: SetProps) {
  const FLOOR = 1450, TOP = 1300;
  const dw = wood(tod);
  const settle = Math.sin(t / 2) * 6 * Math.max(0, 1 - t / 30);
  const bars = Math.floor(frame / 6) % 5;
  const label = 10 + ((frame % 150) / 150) * 50;
  const cart = 700 + 360 * (0.5 - 0.5 * Math.cos(frame / 80));
  const nameSize = Math.min(44, 560 / Math.max(8, kit.brand.length * 0.66));
  return (
    <g>
      <Room pal={pal} floor={FLOOR} wall={tc(tod, '#8a9097', '#41464d', '#33373d')} floorFill={tc(tod, '#6a6d70', '#3a3c3f', '#2e3033')} />
      {[100, 560, 1020].map((lx) => <Glow key={lx} x={lx} y={420} rx={280} ry={150} o={tod === 'day' ? 0.4 : 0.85} />)}
      <StreetWindow x={-240} y={520} w={420} h={340} pal={pal} frame={frame} tod={tod} van={{ kind: kit.vehicle === 'pickup' ? 'pickup' : 'van', brand: kit.brand }} />
      {/* The brand sign and the back shelves of boxes and mailers. */}
      <rect x={300} y={520} width={620} height={90} rx={6} fill={pal.trim} />
      <rect x={300} y={604} width={620} height={5} fill={C.orange} opacity={0.8} />
      <text x={610} y={580} textAnchor="middle" fontFamily={F} fontWeight={800} fontSize={nameSize} letterSpacing={2} fill={pal.sign}>{kit.brand}</text>
      {[760, 940].map((y) => <rect key={y} x={300} y={y} width={960} height={12} fill="#3b4047" />)}
      {Array.from({ length: 10 }, (_, k) => <rect key={k} x={310 + k * 94} y={760 - 60 - (k % 3) * 14} width={84} height={60 + (k % 3) * 14} fill={k % 2 ? card(tod) : cardDark(tod)} />)}
      {Array.from({ length: 14 }, (_, k) => <rect key={k} x={310 + k * 67} y={940 - 90} width={58} height={90} fill={k % 3 === 0 ? paper(tod) : tc(tod, '#c9c2b0', '#6e695f', '#57534b')} />)}
      {/* A colleague in back pushing a cage cart of parcels. */}
      <g>
        <rect x={cart} y={1060} width={150} height={210} fill="none" stroke="#5a6068" strokeWidth={5} />
        {[0, 1, 2].map((k) => <rect key={k} x={cart + 10 + k * 44} y={1170 - (k % 2) * 20} width={40} height={100 + (k % 2) * 20} fill={card(tod)} />)}
        <Rig x={cart - 40} y={1280} s={2.8} pose="walk" phase={frame / 5} tone="#7a8089" face={Math.sin(frame / 80) > 0 ? 1 : -1} />
      </g>
      {/* The counter. */}
      <rect x={140} y={TOP} width={880} height={22} fill={dw} />
      <rect x={160} y={TOP + 22} width={840} height={FLOOR - TOP - 22} fill={tc(tod, '#5c6167', '#33373d', '#2a2d32')} />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={180 + k * 205} y={TOP + 40} width={185} height={90} rx={4} fill="#000" opacity={0.12} />)}
      {/* The clerk behind it. */}
      <Rig x={780} y={FLOOR - 20} s={3.2} tone="#6f757e" face={-1} apron>
        <Arm hx={-30} hy={-56} tone="#6f757e" face={-1} />
      </Rig>
      <rect x={140} y={TOP} width={880} height={22} fill={dw} />
      {/* The scale with a box settling on it, its readout. */}
      <rect x={500} y={TOP - 14} width={160} height={14} rx={3} fill="#3a3f46" />
      <rect x={520} y={TOP - 18} width={120} height={6} fill="#5a6068" />
      <g transform={`translate(0 ${settle})`}>
        <rect x={510} y={TOP - 150} width={140} height={132} fill={card(tod)} />
        <rect x={510} y={TOP - 150} width={140} height={12} fill={cardDark(tod)} />
        <rect x={572} y={TOP - 150} width={16} height={132} fill={C.orange} opacity={0.9} />
      </g>
      <rect x={668} y={TOP - 70} width={10} height={56} fill="#2a2d32" />
      <rect x={650} y={TOP - 110} width={70} height={44} rx={5} fill="#1d2025" />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={658 + k * 14} y={TOP - 98} width={10} height={20} rx={2} fill="#9fd0ff" opacity={k <= bars ? 0.9 : 0.2} />)}
      {/* The label printer, a label coming out. */}
      <rect x={860} y={TOP - 60} width={90} height={60} rx={6} fill="#26292e" />
      <rect x={872} y={TOP - 60 - label} width={60} height={label} fill={paper(tod)} />
      {[0, 1, 2].map((k) => label > 20 + k * 14 && <rect key={k} x={880} y={TOP - 50 - label + k * 12} width={30 + (k % 2) * 12} height={4} fill="#3a3f46" />)}
      <DeskPhone x={970} y={TOP - 84} frame={frame} ring={fx === 'ring'} scale={0.45} angle={6} />
      {/* The customer with more boxes, and the next one waiting behind the rope. */}
      <Rig x={380} y={FLOOR + 10} s={3.3} tone="#8a9099" face={1}>
        <Arm hx={34} hy={-50} tone="#8a9099" />
      </Rig>
      <rect x={196} y={FLOOR - 84} width={110} height={94} fill={card(tod)} />
      <rect x={210} y={FLOOR - 160} width={84} height={76} fill={cardDark(tod)} />
      <rect x={244} y={FLOOR - 160} width={14} height={170} fill="#d9d0bc" opacity={0.4} />
      {[-20, 120].map((x) => <g key={x}><rect x={x} y={FLOOR - 120} width={10} height={130} fill="#3a3f46" /><rect x={x - 14} y={FLOOR + 4} width={38} height={8} rx={3} fill="#3a3f46" /></g>)}
      <path d={`M -10 ${FLOOR - 110} Q 60 ${FLOOR - 80} 130 ${FLOOR - 110}`} stroke="#5a6068" strokeWidth={6} fill="none" />
      <Rig x={40} y={FLOOR + 10} s={3.1} tone="#7a8089" face={1}>
        <rect x={8} y={-48} width={14} height={10} fill={paper(tod)} />
      </Rig>
      {/* Foreground: a hand truck of boxes, a roll of tape, the floor. */}
      <g transform="translate(760 1880)">
        <path d="M 0 0 L 0 -320 L -30 -350" stroke="#2a2d32" strokeWidth={10} fill="none" strokeLinecap="round" />
        <rect x={0} y={-10} width={120} height={10} fill="#2a2d32" />
        <circle cx={10} cy={10} r={24} fill="#111214" />
        <rect x={8} y={-130} width={150} height={120} fill={card(tod)} />
        <rect x={20} y={-230} width={120} height={100} fill={cardDark(tod)} />
        <rect x={74} y={-230} width={14} height={220} fill="#d9d0bc" opacity={0.4} />
      </g>
      <circle cx={300} cy={1840} r={40} fill="#c9c2b0" />
      <circle cx={300} cy={1840} r={18} fill={tc(tod, '#6a6d70', '#3a3c3f', '#2e3033')} />
      <rect x={-300} y={1960} width={1680} height={360} fill="#000" opacity={0.2} />
    </g>
  );
}

// ------------------------------------------------------------------ real estate

/** An agent on the porch handing the keys to a young couple at the foot of the steps. */
function KeyHandover({ frame, pal, tod, kit }: SetProps) {
  const PORCH = 1190, PATH = 1290;
  const lawn = grass(tod);
  const p = (frame % 200) / 200;
  const kx = p < 0.35 ? 556 : p < 0.6 ? 556 + 120 * sm((p - 0.35) / 0.25) : 676;
  const ky = p < 0.35 ? 1052 : p < 0.6 ? 1052 + 18 * sm((p - 0.35) / 0.25) : 1070;
  const swing = Math.sin(frame / 5) * 14;
  const glint = (frame % 60) < 8;
  const hop = p > 0.62 && p < 0.8 ? Math.sin(((p - 0.62) / 0.18) * Math.PI) * 10 : 0;
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={1000} />
      <Clouds pal={pal} frame={frame} y={230} />
      <House x={1040} base={PATH} w={330} h={330} roof={120} pal={pal} tod={tod} frame={frame} wall={pal.wall[2]} k={3} />
      {/* The house: porch on the left, steps down to the path. */}
      <rect x={-200} y={700} width={1000} height={PORCH - 700} fill={pal.wall[1]} />
      {Array.from({ length: 16 }, (_, i) => <rect key={i} x={-200} y={720 + i * 30} width={1000} height={2} fill="#000" opacity={0.07} />)}
      <path d="M -230 710 L 300 480 L 830 710 Z" fill={pal.roof} />
      <rect x={560} y={500} width={56} height={150} fill={pal.trim} />
      <Smoke x={588} y={498} frame={frame} i={5} />
      {[-120, 160, 440].map((wx) => <Win key={wx} x={wx} y={760} w={130} h={130} lit={tod !== 'day'} pal={pal} />)}
      <Win x={-140} y={960} w={200} h={150} lit={tod !== 'day'} pal={pal} />
      <rect x={100} y={930} width={520} height={18} fill={pal.roof} />
      {[110, 604].map((x) => <rect key={x} x={x} y={946} width={12} height={PORCH - 946} fill={pal.trim} />)}
      <rect x={270} y={980} width={110} height={PORCH - 980} fill="#3d4a5a" />
      <circle cx={325} cy={1030} r={22} fill="none" stroke={pal.tree[0]} strokeWidth={10} />
      <circle cx={364} cy={1090} r={5} fill="#c9b458" />
      <rect x={90} y={PORCH} width={560} height={24} fill={pal.kerb} />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={620 + k * 30} y={PORCH + 24 + k * 19} width={120 - k * 30 + 40} height={19} fill={pal.kerb} opacity={0.9} />)}
      {[0, 1, 2, 3, 4].map((k) => <rect key={k} x={110 + k * 100} y={PORCH - 60} width={8} height={60} fill={pal.trim} />)}
      <rect x={110} y={PORCH - 64} width={400} height={8} fill={pal.trim} />
      {/* The agent on the porch, holding out the keys. */}
      <Rig x={520} y={PORCH} s={3} tone="#6f757e" face={1}>
        <Arm hx={p < 0.6 ? 12 : 9} hy={-46} tone="#6f757e" />
        <rect x={-16} y={-50} width={10} height={14} rx={1.5} fill={paper(tod)} />
      </Rig>
      {/* The keys: an orange tag, a ring, swinging, a glint now and then. */}
      <g transform={`rotate(${swing} ${kx} ${ky})`}>
        <circle cx={kx} cy={ky} r={7} fill="none" stroke="#c9ccd1" strokeWidth={3} />
        <rect x={kx - 4} y={ky + 6} width={8} height={22} rx={2} fill="#c9ccd1" />
        <rect x={kx + 4} y={ky + 2} width={14} height={20} rx={3} fill={C.orange} />
      </g>
      {glint && <path d={`M ${kx} ${ky - 26} l 4 16 l 16 4 l -16 4 l -4 16 l -4 -16 l -16 -4 l 16 -4 z`} fill="#fff" opacity={0.85} />}
      {/* The couple at the foot of the steps. */}
      <Rig x={720} y={PATH - hop} s={3} tone="#8a9099" face={-1}>
        <Arm hx={-15} hy={p > 0.45 ? -50 : -40} tone="#8a9099" face={-1} />
      </Rig>
      <Rig x={796} y={PATH} s={3} tone="#7a8089" face={-1}>
        <Arm hx={-22} hy={-36} tone="#7a8089" face={-1} />
      </Rig>
      {/* Path, lawn, flowers, sidewalk, the agent's car at the curb. */}
      <rect x={-300} y={PATH} width={1680} height={50} fill={pal.pave} />
      <rect x={-300} y={PATH + 50} width={1680} height={1570 - PATH - 50} fill={lawn} />
      {Array.from({ length: 9 }, (_, k) => <circle key={k} cx={-160 + k * 80} cy={PORCH + 6} r={28 + (k % 2) * 8} fill={pal.tree[k % 3]} opacity={k > 5 ? 0 : 1} />)}
      {Array.from({ length: 12 }, (_, k) => <circle key={k} cx={-200 + k * 110 + Math.sin(frame / 30 + k) * 2} cy={1440 + (k % 2) * 16} r={7} fill={k % 3 === 0 ? '#d9d4ca' : '#b8a0b0'} opacity={0.8} />)}
      {Array.from({ length: 14 }, (_, k) => <path key={k} d={`M ${-200 + k * 110} 1500 q 6 -40 14 0 q 6 -30 12 0`} stroke={pal.tree[0]} strokeWidth={5} fill="none" />)}
      <rect x={-300} y={1570} width={1680} height={60} fill={pal.pave} />
      <rect x={-300} y={1630} width={1680} height={14} fill={pal.kerb} />
      <rect x={-300} y={1644} width={1680} height={240} fill={pal.road} />
      <g transform="translate(120 1800) scale(2.4)"><Vehicle kind={kit.vehicle === 'semi' ? 'car' : kit.vehicle} x={0} y={0} dir={1} frame={0} tint="#5c6b78" brand={kit.brand} lights={false} /></g>
      <g transform={`translate(${wrap(frame * 3.6, -600, 1900)} 1868) scale(2.4)`}><Vehicle kind="van" x={0} y={0} dir={1} frame={frame} tint="#9aa0a6" lights={tod !== 'day'} /></g>
      <Hedges pal={pal} y={2020} />
    </g>
  );
}

/** An agent showing a couple around a bright kitchen: island, pendant lights, a bowl of oranges. */
function HouseTour({ frame, pal, tod, fx }: SetProps) {
  const FLOOR = 1420, TOP = 1150;
  const wall = tc(tod, '#c3c6c8', '#6b7076', '#4c5056');
  const cab = tc(tod, '#e6e8ea', '#8d9297', '#6a6f75');
  const counter = tc(tod, '#9aa0a6', '#4a4f56', '#3a3e44');
  const sway = Math.sin(frame / 45) * 1.5;
  const gesture = Math.sin(frame / 30);
  return (
    <g>
      <Room pal={pal} wall={wall} floor={FLOOR} floorFill={tc(tod, '#a7a39a', '#5a5751', '#45433e')} />
      {Array.from({ length: 12 }, (_, k) => <rect key={k} x={-300 + k * 150} y={FLOOR} width={3} height={900} fill="#000" opacity={0.1} />)}
      {Array.from({ length: 6 }, (_, k) => <rect key={k} x={-300} y={FLOOR + 80 + k * 150} width={1680} height={3} fill="#000" opacity={0.1} />)}
      {/* The window over the sink, trees outside, light on the floor. */}
      <clipPath id="htw"><rect x={380} y={600} width={320} height={300} /></clipPath>
      <g clipPath="url(#htw)">
        <rect x={380} y={600} width={320} height={300} fill="url(#sky)" />
        {[0, 1, 2].map((k) => <circle key={k} cx={410 + k * 130 + Math.sin(frame / 40 + k) * 4} cy={830 - (k % 2) * 50} r={80} fill={pal.tree[k]} />)}
      </g>
      <rect x={368} y={588} width={344} height={324} fill="none" stroke={cab} strokeWidth={24} />
      <rect x={536} y={600} width={10} height={300} fill={cab} />
      {tod === 'day' && <path d={`M 380 ${FLOOR} L 700 ${FLOOR} L 860 ${FLOOR + 260} L 540 ${FLOOR + 260} Z`} fill="#fff" opacity={0.12} />}
      {/* Upper cabinets, range hood, fridge. */}
      {[[-300, 340], [740, 860]].map(([a, b]) => (
        <g key={a}>
          <rect x={a} y={600} width={b - a} height={220} fill={cab} />
          {Array.from({ length: Math.floor((b - a) / 120) }, (_, k) => <g key={k}><rect x={a + 10 + k * 120} y={610} width={110} height={200} fill="#000" opacity={0.05} /><rect x={a + 100 + k * 120} y={760} width={6} height={30} rx={3} fill="#5a6068" /></g>)}
        </g>
      ))}
      <path d="M 880 640 L 1060 640 L 1080 790 L 860 790 Z" fill={tc(tod, '#b0b5ba', '#5c6168', '#4a4f56')} />
      <rect x={1080} y={660} width={300} height={FLOOR - 660} fill={tc(tod, '#d9dcdf', '#7d838a', '#5f646a')} />
      <rect x={1080} y={960} width={300} height={6} fill="#000" opacity={0.2} />
      <rect x={1100} y={720} width={10} height={140} rx={5} fill="#7d838a" />
      <rect x={1100} y={1000} width={10} height={180} rx={5} fill="#7d838a" />
      {/* Back counter with sink and range, a kettle steaming. */}
      <rect x={-300} y={TOP} width={1380} height={20} fill={counter} />
      <rect x={-300} y={TOP + 20} width={1380} height={FLOOR - TOP - 20} fill={cab} />
      {Array.from({ length: 11 }, (_, k) => <g key={k}><rect x={-290 + k * 125} y={TOP + 36} width={115} height={220} fill="#000" opacity={0.05} /><rect x={-190 + k * 125} y={TOP + 50} width={6} height={30} rx={3} fill="#5a6068" /></g>)}
      <path d="M 520 1150 L 520 1090 Q 520 1070 545 1070 L 560 1070" stroke="#7d838a" strokeWidth={8} fill="none" />
      <rect x={880} y={TOP - 8} width={180} height={8} fill="#2a2d32" />
      <rect x={920} y={TOP - 56} width={56} height={48} rx={10} fill="#3a3f46" />
      <Steam x={946} y={TOP - 62} frame={frame} n={2} h={60} />
      {/* Pendant lights. */}
      {[380, 640].map((lx, i) => (
        <g key={lx} transform={`rotate(${sway * (i ? -1 : 1)} ${lx} -400)`}>
          <rect x={lx - 2} y={-400} width={4} height={1300} fill="#2a2d32" />
          <path d={`M ${lx - 34} 940 L ${lx - 14} 900 L ${lx + 14} 900 L ${lx + 34} 940 Z`} fill="#2a2d32" />
          <rect x={lx - 28} y={938} width={56} height={5} fill={tod === 'day' ? '#d9dcdf' : '#fff0c4'} />
          {tod !== 'day' && <Glow x={lx} y={1000} rx={160} ry={90} />}
        </g>
      ))}
      {/* The agent by the range, showing the room; the couple on the other side of the island. */}
      <Rig x={800} y={FLOOR} s={3.2} tone="#6f757e" face={-1}>
        <Arm hx={-20 - gesture * 4} hy={-66 - gesture * 6} tone="#6f757e" face={-1} />
        <rect x={6} y={-50} width={10} height={14} rx={1.5} fill={paper(tod)} />
      </Rig>
      <Rig x={270} y={FLOOR} s={3.2} tone="#8a9099" face={1} />
      <Rig x={340} y={FLOOR} s={3.2} tone="#7a8089" face={1}>
        <Arm hx={18} hy={-62 + Math.sin(frame / 25) * 2} tone="#7a8089" />
      </Rig>
      {/* The island, bar stools, the bowl of oranges, flowers. */}
      <rect x={380} y={1240} width={400} height={22} fill={counter} />
      <rect x={396} y={1262} width={368} height={FLOOR - 1262} fill={tc(tod, '#7d8a94', '#40474e', '#33383e')} />
      <path d="M 520 1240 Q 560 1270 600 1240 Z" fill="#d9d4ca" />
      {[0, 1, 2, 3].map((k) => <circle key={k} cx={534 + k * 18 - (k === 3 ? 27 : 0)} cy={k === 3 ? 1222 : 1236} r={11} fill={C.orange} />)}
      <rect x={690} y={1190} width={26} height={50} rx={6} fill="#cfd8e0" opacity={0.8} />
      {[0, 1, 2].map((k) => <circle key={k} cx={694 + k * 10} cy={1180 - (k % 2) * 12} r={10} fill={k === 1 ? '#d9d4ca' : '#b8a0b0'} />)}
      {[440, 680].map((sx) => <g key={sx}><rect x={sx} y={1310} width={70} height={14} rx={5} fill="#2f3237" /><path d={`M ${sx + 10} 1324 L ${sx} ${FLOOR} M ${sx + 60} 1324 L ${sx + 70} ${FLOOR}`} stroke="#2f3237" strokeWidth={6} /></g>)}
      {fx === 'ring' && <DeskPhone x={420} y={1180} frame={frame} ring scale={0.38} angle={-6} />}
      {/* Foreground: a doormat, a potted plant. */}
      <rect x={-100} y={1740} width={420} height={70} rx={8} fill={tc(tod, '#8a7a6a', '#4a4037', '#352e28')} />
      <path d="M 1000 1900 L 1020 1780 L 1160 1780 L 1180 1900 Z" fill="#5a6068" />
      {[0, 1, 2, 3, 4, 5].map((k) => <ellipse key={k} cx={1030 + k * 24} cy={1730 - (k % 2) * 40} rx={22} ry={64} fill={pal.tree[k % 3]} transform={`rotate(${-30 + k * 12} ${1030 + k * 24} 1780)`} />)}
      <rect x={-300} y={1960} width={1680} height={360} fill="#000" opacity={0.15} />
    </g>
  );
}

/** A street of houses with several FOR SALE signs on the lawns; a dog walker, cars going by. */
function ForSaleStreet({ frame, pal, tod }: SetProps) {
  const BASE = 1250;
  const lawn = grass(tod);
  const houses = [
    { x: -290, w: 300, h: 300, roof: 110 },
    { x: 60, w: 320, h: 330, roof: 120 },
    { x: 430, w: 290, h: 290, roof: 105 },
    { x: 770, w: 330, h: 340, roof: 125 },
    { x: 1150, w: 300, h: 300, roof: 110 },
  ];
  const walker = wrap(frame * 1.3 + 200, -300, 1500);
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={1000} />
      <Clouds pal={pal} frame={frame} y={230} />
      {/* Roofs of the next street over. */}
      {Array.from({ length: 7 }, (_, k) => <path key={k} d={`M ${-300 + k * 260} 900 L ${-170 + k * 260} 800 L ${-40 + k * 260} 900 Z`} fill={pal.far} />)}
      <rect x={-300} y={900} width={1680} height={120} fill={pal.far} />
      {houses.map((h, i) => (
        <g key={i}>
          <House x={h.x} base={BASE} w={h.w} h={h.h} roof={h.roof} pal={pal} tod={tod} frame={frame} wall={pal.wall[i % 4]} k={i + 10} />
        </g>
      ))}
      {[[395, 60], [735, 50], [1120, 56]].map(([tx, r], i) => (
        <g key={i} transform={`rotate(${Math.sin(frame / 40 + i) * 1.3} ${tx} ${BASE})`}>
          <rect x={tx - 6} y={BASE - 180} width={12} height={180} fill={pal.trunk} />
          <circle cx={tx} cy={BASE - 200} r={r} fill={pal.tree[i % 3]} />
        </g>
      ))}
      <rect x={-300} y={BASE} width={1680} height={260} fill={lawn} />
      {houses.map((h, i) => <rect key={i} x={h.x + h.w * 0.42} y={BASE} width={h.w * 0.16} height={260} fill={pal.pave} />)}
      {/* Signs on three of the lawns. */}
      <YardSign x={130} y={1340} words={['FOR', 'SALE']} tod={tod} frame={frame} w={170} h={120} />
      <YardSign x={470} y={1340} words={['FOR', 'SALE']} tod={tod} frame={frame + 30} w={170} h={120} />
      <YardSign x={820} y={1340} words={['FOR', 'SALE']} tod={tod} frame={frame + 60} w={170} h={120} />
      {Array.from({ length: 14 }, (_, k) => <path key={k} d={`M ${-200 + k * 110} 1490 q 6 -40 14 0 q 6 -30 12 0`} stroke={pal.tree[0]} strokeWidth={5} fill="none" />)}
      {/* The agent squaring up the third sign. */}
      <Rig x={760} y={1495} s={2.8} tone="#6f757e" face={1}>
        <Arm hx={20} hy={-60 + Math.sin(frame / 14) * 3} tone="#6f757e" face={1} />
        <rect x={-22} y={-50} width={12} height={16} rx={2} fill="#d9d6cf" />
      </Rig>
      {/* Sidewalk with a dog walker, the street with traffic. */}
      <rect x={-300} y={1510} width={1680} height={70} fill={pal.pave} />
      <Rig x={walker} y={1560} s={2.6} pose="walk" phase={frame / 4} tone="#7a8089" face={1}>
        <Arm hx={14} hy={-40} tone="#7a8089" />
      </Rig>
      <line x1={walker + 37} y1={1456} x2={walker + 100} y2={1530} stroke="#3a3f46" strokeWidth={2} />
      <g transform={`translate(${walker + 96} 1560)`}>
        <rect x={0} y={-34} width={50} height={20} rx={9} fill="#6b5a48" />
        <circle cx={52} cy={-36} r={10} fill="#6b5a48" />
        {[6, 40].map((lx, k) => <line key={lx} x1={lx} y1={-16} x2={lx + Math.sin(frame / 2 + k) * 5} y2={0} stroke="#6b5a48" strokeWidth={5} strokeLinecap="round" />)}
        <path d={`M 0 -30 q -12 ${-8 + Math.sin(frame / 3) * 6} -16 -14`} stroke="#6b5a48" strokeWidth={4} fill="none" />
      </g>
      <rect x={-300} y={1580} width={1680} height={14} fill={pal.kerb} />
      <rect x={-300} y={1594} width={1680} height={280} fill={pal.road} />
      {Array.from({ length: 9 }, (_, k) => <rect key={k} x={-300 + k * 200} y={1730} width={100} height={8} fill={pal.dash} opacity={0.6} />)}
      <g transform={`translate(${wrap(-frame * 3 + 700, -600, 1900)} 1700) scale(2.2)`}><Vehicle kind="car" x={0} y={0} dir={-1} frame={frame} tint="#6d7680" lights={tod !== 'day'} /></g>
      <g transform={`translate(${wrap(frame * 3.8, -600, 1900)} 1850) scale(2.4)`}><Vehicle kind="pickup" x={0} y={0} dir={1} frame={frame} tint="#9aa0a6" lights={tod !== 'day'} /></g>
      <rect x={-300} y={1874} width={1680} height={14} fill={pal.kerb} />
      <Hedges pal={pal} y={2000} />
    </g>
  );
}

// ------------------------------------------------------------------ car wash

/** A car going through a car wash tunnel: spray arch, spinning brushes, foam, the dryer, the exit light. */
function CarWashTunnel({ frame, pal, tod, kit }: SetProps) {
  const FLOOR = 1430;
  const night = tod !== 'day';
  const inside = tc(tod, '#5c6167', '#33373d', '#2a2d32');
  const cars = [0, 1, 2].map((k) => wrap(frame * 1.5 + k * 820, -900, 1560));
  const tints = ['#4c6a86', '#8a5a50', '#9aa0a6'];
  const spin = frame * 6;
  const nameSize = Math.min(48, 540 / Math.max(8, kit.brand.length * 0.66));
  const go = (frame % 40) < 28;
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={1000} />
      <Clouds pal={pal} frame={frame} y={220} />
      <rect x={-300} y={1000} width={1680} height={1320} fill={pal.pave} />
      {/* The tunnel building, cut away. */}
      <rect x={-40} y={600} width={1200} height={FLOOR - 600} fill={pal.wall[0]} />
      <rect x={-50} y={588} width={1220} height={18} fill={pal.roof} />
      <rect x={160} y={620} width={760} height={84} rx={6} fill={pal.trim} />
      <rect x={160} y={698} width={760} height={5} fill={C.orange} opacity={0.8} />
      <text x={540} y={676} textAnchor="middle" fontFamily={F} fontWeight={800} fontSize={nameSize} letterSpacing={2} fill={pal.sign}>{kit.brand}</text>
      <rect x={0} y={740} width={1120} height={FLOOR - 740} fill={inside} />
      {[200, 560, 920].map((lx) => <Glow key={lx} x={lx} y={790} rx={200} ry={90} o={night ? 1 : 0.5} />)}
      {[200, 560, 920].map((lx) => <rect key={lx} x={lx - 40} y={750} width={80} height={8} fill={night ? '#fff0c4' : '#c9ccd1'} />)}
      {Array.from({ length: 9 }, (_, k) => <rect key={k} x={20 + k * 125} y={760} width={4} height={FLOOR - 760} fill="#000" opacity={0.12} />)}
      {/* Conveyor track. */}
      <rect x={-300} y={FLOOR} width={1680} height={20} fill="#2a2d32" />
      {Array.from({ length: 30 }, (_, k) => <rect key={k} x={wrap(k * 60 + frame * 1.5, -300, 1500)} y={FLOOR + 4} width={20} height={12} fill="#4a4f57" />)}
      {/* Cars on the conveyor, wet, foamy after the arch, a driver in each. */}
      {cars.map((x, k) => {
        const foam = x + 284 > 140 && x < 760;
        return (
          <g key={k}>
            <g transform={`translate(${x} ${FLOOR}) scale(4)`}>
              <Vehicle kind="car" x={0} y={0} dir={1} frame={frame * 0.4} tint={tints[k]} lights={false} />
              <circle cx={78} cy={-50} r={6} fill="#c9ccd1" opacity={0.9} />
            </g>
            {foam && Array.from({ length: 12 }, (_, i) => {
              const fx = x + 40 + (i * 47) % 520;
              const vis = fx > 150 && fx < 760;
              return vis && <circle key={i} cx={fx} cy={FLOOR - 120 - (i % 4) * 34 - (fx > x + 180 && fx < x + 400 ? 60 : 0)} r={18 + (i % 3) * 8} fill="#eef0f2" opacity={0.85} />;
            })}
          </g>
        );
      })}
      {/* Spray arch: pipes and falling water. */}
      <rect x={120} y={760} width={20} height={FLOOR - 760} fill="#3a3f46" />
      <rect x={120} y={860} width={140} height={16} fill="#3a3f46" />
      {Array.from({ length: 16 }, (_, k) => {
        const q = ((frame / 14) + k / 16) % 1;
        return <rect key={k} x={140 + (k % 4) * 30 + q * 10} y={880 + q * (FLOOR - 900) * ((k % 3) + 2) / 4} width={4} height={26} rx={2} fill="#9fd0ff" opacity={0.7 * (1 - q * 0.6)} />;
      })}
      {Array.from({ length: 10 }, (_, k) => <path key={k} d={`M ${140} ${900 + k * 50} q 40 ${10 + Math.sin(frame / 3 + k) * 6} 80 ${30}`} stroke="#9fd0ff" strokeWidth={3} fill="none" opacity={0.5} />)}
      {/* Side brushes (spinning strips) and the top brush. */}
      {[360, 660].map((bx, i) => (
        <g key={bx}>
          <rect x={bx + 26} y={780} width={8} height={FLOOR - 780} fill="#2a2d32" />
          {Array.from({ length: 14 }, (_, k) => {
            const ph = ((spin + k * 26 + i * 40) % 360) * Math.PI / 180;
            return <rect key={k} x={bx + 30 - 50 * Math.abs(Math.cos(ph))} y={900 + k * 36} width={100 * Math.abs(Math.cos(ph)) + 6} height={22} rx={10} fill={k % 2 ? '#5d7f9c' : '#7d9ab3'} opacity={0.9} />;
          })}
        </g>
      ))}
      <g transform={`rotate(${spin} 520 1030)`}>
        {Array.from({ length: 12 }, (_, k) => <rect key={k} x={516} y={930} width={8} height={100} rx={4} fill={k % 2 ? '#5d7f9c' : '#7d9ab3'} transform={`rotate(${k * 30} 520 1030)`} />)}
      </g>
      <circle cx={520} cy={1030} r={18} fill="#2a2d32" />
      <rect x={440} y={760} width={8} height={270} fill="#2a2d32" />
      <rect x={440} y={1022} width={90} height={10} fill="#2a2d32" />
      {/* Dryer at the exit, air streaming down. */}
      <path d="M 880 760 L 960 760 L 990 920 L 850 920 Z" fill="#3a3f46" />
      {Array.from({ length: 6 }, (_, k) => {
        const q = ((frame / 8) + k / 6) % 1;
        return <path key={k} d={`M ${870 + k * 20} ${930 + q * 200} q 10 20 0 40`} stroke="#d9dcdf" strokeWidth={3} fill="none" opacity={0.5 * (1 - q)} />;
      })}
      {/* Drips from the ceiling, puddles. */}
      {Array.from({ length: 8 }, (_, k) => {
        const q = ((frame / 40) + hash(k)) % 1;
        return <circle key={k} cx={60 + k * 140} cy={760 + q * (FLOOR - 760)} r={4} fill="#9fd0ff" opacity={0.6} />;
      })}
      <rect x={0} y={740} width={1120} height={FLOOR - 740} fill="none" stroke="#6a7079" strokeWidth={6} />
      {/* Exit signal and the way out. */}
      <rect x={1150} y={960} width={60} height={150} rx={10} fill="#1d2025" />
      <circle cx={1180} cy={1000} r={18} fill={go ? '#3a3f46' : C.orange} />
      <circle cx={1180} cy={1066} r={18} fill={go ? '#6fbf8a' : '#3a3f46'} opacity={0.9} />
      <rect x={1176} y={1110} width={8} height={320} fill="#2a2d32" />
      {/* Outside: the lot with an attendant, a car waiting, a hose. */}
      <rect x={-300} y={FLOOR + 20} width={1680} height={900} fill={pal.pave} />
      {Array.from({ length: 8 }, (_, k) => <rect key={k} x={-280 + k * 220} y={1600} width={10} height={160} fill="#d9dcdf" opacity={0.3} />)}
      <Rig x={300} y={1620} s={3} tone="#6f757e" face={1}>
        <Vest />
        <Arm hx={16 + Math.sin(frame / 12) * 3} hy={-46} tone="#6f757e" />
      </Rig>
      <path d={`M 350 1480 Q 420 1560 380 1620 Q 340 1680 460 1700`} stroke="#2a2d32" strokeWidth={8} fill="none" />
      <g transform="translate(560 1720) scale(2.6)"><Vehicle kind="car" x={0} y={0} dir={1} frame={0} tint="#5c636c" lights={night} /></g>
      {[[200, 1820, 200], [820, 1860, 260]].map(([x, y, r], i) => <ellipse key={i} cx={x} cy={y} rx={r} ry={20} fill="#9fd0ff" opacity={0.12} />)}
      <Hedges pal={pal} y={2020} />
    </g>
  );
}

const close = (x: number, y: number, z: number, dx = 0.05) => ({ x, y, z, dx, dz: 0.0004 });

export const FREIGHT2_SETS: SetDef[] = [
  { id: 'courier_doorstep', tod: 'day', shots: [{ x: 560, y: 1200, z: 1.06, dx: 0.1, dz: 0.0005 }, close(530, 1150, 1.7), close(560, 1500, 1.5)], Draw: CourierDoorstep },
  { id: 'port_containers', tod: 'day', shots: [{ x: 540, y: 1150, z: 1.06, dx: 0.1, dz: 0.0005 }, close(770, 1150, 1.6, 0), close(300, 1100, 1.6, 0)], Draw: PortContainers },
  { id: 'truck_stop_night', tod: 'night', shots: [{ x: 560, y: 1200, z: 1.06, dx: 0.1, dz: 0.0005 }, { x: 780, y: 1330, z: 1.5, dx: -1.2, dz: 0.0004 }, close(560, 1300, 1.5, 0)], Draw: TruckStopNight },
  { id: 'shipping_counter', tod: 'day', shots: [{ x: 560, y: 1150, z: 1.06, dx: 0.1, dz: 0.0005 }, close(570, 1230, 1.6), close(760, 1220, 1.8, 0)], Draw: ShippingCounter },
  { id: 'key_handover', tod: 'day', shots: [{ x: 560, y: 1180, z: 1.06, dx: 0.1, dz: 0.0005 }, close(640, 1150, 1.7), close(640, 1120, 1.9, 0)], Draw: KeyHandover },
  { id: 'house_tour', tod: 'day', shots: [{ x: 560, y: 1150, z: 1.06, dx: 0.1, dz: 0.0005 }, close(535, 1160, 1.5, 0), close(700, 1080, 1.8, -0.05)], Draw: HouseTour },
  { id: 'for_sale_street', tod: 'day', shots: [{ x: 560, y: 1250, z: 1.06, dx: 0.1, dz: 0.0005 }, close(390, 1300, 1.6), close(720, 1320, 1.7, -0.05)], Draw: ForSaleStreet },
  { id: 'car_wash_tunnel', tod: 'day', shots: [{ x: 560, y: 1150, z: 1.06, dx: 0.1, dz: 0.0005 }, close(540, 1150, 1.5, 0), close(280, 1230, 1.8, 0)], Draw: CarWashTunnel },
];
