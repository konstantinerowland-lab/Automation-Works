// Second batch of sets for the "trades" group (see lib/marketing/story-sets.js for what each one shows):
// roofs, pours, site trailers, vans, windows, wiring, kitchens, fences, the morning crew. Same flat,
// muted look as the street; one orange accent on whatever needs attention.
import { C } from '../theme';
import { Clock, Glow, Smoke, Vehicle, Win, ease, hash, wrap } from '../World';
import type { SetDef, SetProps } from './types';
import { Clouds, DeskPhone, Sky, Steam, StreetWindow, grass } from './parts';
import { KitVeh, Ladder, Sawhorse, Toolbox, Worker, fit, tc, tri, vehTint } from './trades';

type Tod = SetProps['tod'];
const lumber = (tod: Tod) => tc(tod, '#b9a27c', '#6e604b', '#4f463a');
const lumberD = (tod: Tod) => tc(tod, '#9c8664', '#584c3c', '#40382f');
const metal = (tod: Tod) => tc(tod, '#a9adb2', '#61666c', '#4c5056');
const cardboard = (tod: Tod) => tc(tod, '#a48a66', '#5d4f3c', '#463c2f');

/** An A-frame step ladder standing on `floor`, `h` tall, centred on x. Returns the drawing; steps are every 80 up the front legs. */
function StepLadder({ x, floor, h, c }: { x: number; floor: number; h: number; c: string }) {
  const steps = Array.from({ length: Math.floor(h / 80) }, (_, k) => floor - 80 * (k + 1));
  return (
    <g>
      <path d={`M ${x + 70} ${floor} L ${x + 16} ${floor - h} M ${x + 40} ${floor} L ${x + 8} ${floor - h}`} stroke={c} strokeWidth={10} opacity={0.8} />
      <path d={`M ${x - 70} ${floor} L ${x - 16} ${floor - h} M ${x - 40} ${floor} L ${x - 8} ${floor - h}`} stroke={c} strokeWidth={12} />
      {steps.map((y) => {
        const f = (floor - y) / h;
        return <rect key={y} x={x - 70 + 54 * f - 4} y={y} width={40 - 24 * f + 30} height={10} fill={c} />;
      })}
      <rect x={x - 26} y={floor - h - 12} width={52} height={14} rx={3} fill="#5c6168" />
    </g>
  );
}

/** A hammer in a hand at (0, 0) of a Worker's units, swung by `hit` (0..1). */
function Hammer({ x, y, hit, dir = 1 }: { x: number; y: number; hit: number; dir?: 1 | -1 }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${dir * (40 + hit * 50)})`}>
      <line x1={0} y1={4} x2={0} y2={-16} stroke="#5a4e3e" strokeWidth={3} />
      <rect x={-6} y={-20} width={12} height={5} fill="#3a3f46" />
    </g>
  );
}

/** Houses behind a fence or a yard, with a lit window here and there. */
function FarHouses({ pal, y = 1000, n = 4 }: { pal: SetProps['pal']; y?: number; n?: number }) {
  return (
    <g>
      {Array.from({ length: n }, (_, k) => (
        <g key={k}>
          <rect x={-200 + k * 420} y={y - 220 - (k % 2) * 50} width={300} height={260 + (k % 2) * 50} fill={pal.far} />
          <path d={`M ${-220 + k * 420} ${y - 220 - (k % 2) * 50} L ${-50 + k * 420} ${y - 340 - (k % 2) * 50} L ${120 + k * 420} ${y - 220 - (k % 2) * 50} Z`} fill={pal.far} />
          <Win x={-140 + k * 420} y={y - 170 - (k % 2) * 50} w={56} h={64} lit={hash(k + 31) < pal.lit} pal={pal} />
        </g>
      ))}
    </g>
  );
}

// ------------------------------------------------------------------ 1. roofers on a pitched roof

function RoofersOnRoof({ frame, pal, tod, t, kit }: SetProps) {
  const lawn = grass(tod);
  const shingle = tc(tod, '#4f545b', '#2e3136', '#24262a');
  const shingleL = tc(tod, '#5c6168', '#373a40', '#2b2e32');
  const deck = tc(tod, '#a08a6a', '#5b4f3d', '#433a2e');
  const felt = tc(tod, '#6a6863', '#3c3b38', '#2e2d2b');
  const bundle = tc(tod, '#3e4248', '#25282c', '#1c1e21');
  const rows = 6 + Math.min(3, Math.floor(t / 80));
  const top = 1040 - rows * 36;
  const hit = Math.abs(Math.sin(frame / 6));
  // Hoist platform goes up with a bundle and comes back down empty.
  const hp = tri(frame / 360);
  const up = ((frame / 360) % 1) < 0.5;
  const hx = 110 + 100 * hp, hy = 1560 - 530 * hp;
  // A roofer walks the roof with a bundle on his shoulder.
  const wc = (frame % 320) / 320;
  const wx = 560 + 200 * tri(wc);
  // Old shingles tossed into the dumpster.
  const tp = (frame % 56) / 56;
  const toss = { x: 960 - 60 * tp, y: 960 - 120 * tp + 820 * tp * tp };
  const brand = fit(kit.brand, 22);
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={1300} />
      <Clouds pal={pal} frame={frame} y={150} />
      {[0, 1, 2, 3].map((k) => <circle key={k} cx={-200 + k * 520} cy={1180 - (k % 2) * 60} r={170} fill={pal.tree[k % 3]} />)}
      <rect x={-300} y={1260} width={1680} height={1100} fill={lawn} />
      {/* The house front below the eave. */}
      <rect x={40} y={1040} width={1000} height={560} fill={pal.wall[1]} />
      {Array.from({ length: 18 }, (_, k) => <line key={k} x1={40} y1={1070 + k * 30} x2={1040} y2={1070 + k * 30} stroke="#000" strokeOpacity={0.09} strokeWidth={3} />)}
      {[200, 760].map((x, k) => <Win key={x} x={x} y={1180} w={150} h={180} lit={tod !== 'day' && k === 0} pal={pal} />)}
      <rect x={470} y={1320} width={130} height={280} fill="#30343a" />
      {/* The roof: deck, felt, shingles laid from the eave up. */}
      <clipPath id="tr2-rf"><path d="M 0 1040 L 1080 1040 L 840 560 L 240 560 Z" /></clipPath>
      <g clipPath="url(#tr2-rf)">
        <rect x={0} y={540} width={1080} height={520} fill={deck} />
        {Array.from({ length: 6 }, (_, k) => <line key={k} x1={0} y1={600 + k * 80} x2={1080} y2={600 + k * 80} stroke="#000" strokeOpacity={0.12} strokeWidth={3} />)}
        <rect x={0} y={700} width={1080} height={340} fill={felt} />
        {Array.from({ length: rows }, (_, r) => (
          <g key={r}>
            <rect x={0} y={1040 - 36 * (r + 1)} width={1080} height={36} fill={r % 2 ? shingle : shingleL} />
            {Array.from({ length: 20 }, (_, c) => <rect key={c} x={c * 60 + (r % 2) * 30} y={1040 - 36 * (r + 1) + 14} width={3} height={22} fill="#000" opacity={0.3} />)}
            <rect x={0} y={1040 - 36 * (r + 1)} width={1080} height={3} fill="#000" opacity={0.25} />
          </g>
        ))}
        {/* Bundles waiting on the roof. */}
        {[300, 380].map((x) => <rect key={x} x={x} y={top - 30} width={70} height={26} rx={4} fill={bundle} />)}
      </g>
      <path d="M 240 560 L 840 560" stroke={pal.roof} strokeWidth={14} />
      <rect x={690} y={470} width={80} height={160} fill={tc(tod, '#7a5e52', '#463a35', '#352d29')} />
      <rect x={682} y={462} width={96} height={16} fill="#3a3f46" />
      <rect x={-10} y={1030} width={1100} height={26} fill={pal.trim} />
      <rect x={-10} y={1052} width={1100} height={14} rx={6} fill={tc(tod, '#8d9197', '#4f5359', '#3d4146')} />
      {/* Bundle hoist up the left side. */}
      <Ladder bx={110} by={1580} tx={210} ty={1020} w={50} tw={44} c={metal(tod)} step={40} rail={7} />
      <rect x={74} y={1530} width={60} height={50} rx={6} fill="#3a3f46" />
      <g transform={`translate(${hx} ${hy})`}>
        <rect x={-34} y={-6} width={68} height={10} fill="#5c6168" />
        {up && <rect x={-30} y={-30} width={60} height={24} rx={4} fill={bundle} />}
      </g>
      {/* The roofers. */}
      <Worker x={420} y={top + 6} s={2.9} pose="sit" hat tone="#6f757e" arms={[[14, -36, 26, -30 - hit * 14], [-6, -34, 10, -22]]}>
        <Hammer x={26} y={-30 - hit * 14} hit={hit} />
      </Worker>
      <Worker x={wx} y={top - 34} s={2.9} pose="walk" phase={frame / 5} hat face={wc < 0.5 ? 1 : -1} tone="#8a9099" arms={[[-10, -64], [10, -64]]}>
        <rect x={-18} y={-74} width={36} height={12} rx={3} fill={bundle} />
      </Worker>
      <Worker x={270} y={1010} s={2.9} hat face={-1} tone="#7a8089" arms={[[-14, -36, -20, -24], [6, -34, -8, -22]]} />
      <Worker x={940} y={1000} s={2.9} hat tone="#7d838c" arms={[[12, -40, 22, -58 + 30 * tp], [-6, -34]]} />
      <rect x={toss.x - 16} y={toss.y - 6} width={32} height={12} fill={shingle} transform={`rotate(${tp * 300} ${toss.x} ${toss.y})`} />
      {/* A ladder up the right side. */}
      <Ladder bx={1060} by={1620} tx={1050} ty={1020} w={60} tw={50} c={metal(tod)} />
      {/* The dumpster in front, half full of old shingles. */}
      <path d={`M 640 1640 L 1340 1640 L 1300 1860 L 680 1860 Z`} fill={tc(tod, '#4f6f86', '#2c3d4a', '#22303a')} />
      {[0, 1, 2, 3, 4, 5, 6].map((k) => <rect key={k} x={680 + k * 90} y={1650} width={10} height={200} fill="#000" opacity={0.15} />)}
      {Array.from({ length: 12 }, (_, k) => <rect key={k} x={660 + hash(k) * 640} y={1610 + hash(k + 4) * 30} width={50} height={14} fill={k % 2 ? shingle : shingleL} transform={`rotate(${hash(k + 9) * 60 - 30} ${680 + hash(k) * 640} ${1620 + hash(k + 4) * 30})`} />)}
      <rect x={630} y={1628} width={720} height={18} fill={tc(tod, '#3f5a6e', '#22313c', '#1b272f')} />
      {/* The roofer's yard sign. */}
      <rect x={236} y={1690} width={10} height={140} fill={pal.trunk} />
      <rect x={536} y={1690} width={10} height={140} fill={pal.trunk} />
      <rect x={190} y={1680} width={400} height={84} fill={tc(tod, '#e4e1da', '#8a8f96', '#6d7279')} />
      <rect x={190} y={1752} width={400} height={8} fill={pal.trim} />
      <text x={390} y={1734} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={Math.min(32, 370 / Math.max(6, brand.length * 0.64))} letterSpacing={1.5} fill="#3a3f46">{brand}</text>
      {/* Foreground hedges. */}
      {Array.from({ length: 9 }, (_, k) => <circle key={k} cx={-260 + k * 190} cy={1990 + (k % 2) * 30} r={110 + (k % 3) * 18} fill={pal.tree[k % 3]} />)}
      <rect x={-300} y={2060} width={1680} height={300} fill={pal.tree[1]} />
      {tod !== 'day' && <Glow x={275} y={1270} rx={180} ry={140} />}
    </g>
  );
}

// ------------------------------------------------------------------ 2. a concrete pour

function ConcretePour({ frame, pal, tod, t, kit }: SetProps) {
  const dirt = tc(tod, '#6a5848', '#3b3129', '#30281f');
  const dirtD = tc(tod, '#4c3f33', '#2a231d', '#211b16');
  const gravel = tc(tod, '#857e70', '#4a463f', '#3a3731');
  const wet = tc(tod, '#9a9c98', '#5a5c5a', '#464847');
  const wetD = tc(tod, '#80827e', '#4a4c4a', '#3a3c3b');
  const truck = tc(tod, '#d9dcdf', '#8f949a', '#6f747a');
  const drum = tc(tod, '#c9ccd0', '#7f848a', '#63686e');
  const lum = lumber(tod), lumD = lumberD(tod);
  const fill = 566 + Math.min(700, 300 + t * 1.4);
  const rake = (k: number) => 26 * Math.sin(frame / 14 + k * 2);
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={1000} />
      <Clouds pal={pal} frame={frame} y={220} />
      <FarHouses pal={pal} y={1000} />
      <rect x={-300} y={990} width={1680} height={1330} fill={dirt} />
      {/* The business's own vehicle, parked behind the forms. */}
      <KitVeh kit={kit} x={980} y={1350} w={380} frame={frame} tod={tod} dir={-1} plain />
      {/* The mixer truck: cab on the left, the drum turning, the chute into the forms. */}
      <g>
        <rect x={-270} y={1270} width={800} height={40} fill="#2a2d32" />
        <path d="M -270 1290 L -270 1080 Q -270 1040 -230 1040 L -100 1040 Q -70 1040 -70 1070 L -70 1290 Z" fill={truck} />
        <rect x={-250} y={1064} width={130} height={90} rx={8} fill={pal.glass} />
        <rect x={-60} y={1170} width={30} height={100} fill="#3a3f46" />
        <clipPath id="tr2-cp-drum"><ellipse cx={240} cy={1130} rx={250} ry={120} transform="rotate(-12 240 1130)" /></clipPath>
        <ellipse cx={240} cy={1130} rx={250} ry={120} transform="rotate(-12 240 1130)" fill={drum} />
        <g clipPath="url(#tr2-cp-drum)">
          {Array.from({ length: 7 }, (_, k) => {
            const x = wrap(k * 90 - frame * 2.4, -40, 590);
            return <path key={k} d={`M ${x} 960 q 60 170 -10 340`} stroke="#9aa0a8" strokeWidth={16} fill="none" opacity={0.7} />;
          })}
        </g>
        <path d="M -20 1270 L 60 1170 L 120 1270 M 360 1270 L 420 1150 L 470 1270" stroke="#3a3f46" strokeWidth={10} fill="none" />
        <path d="M 470 1060 L 540 1040 L 530 1110 L 480 1110 Z" fill="#5c6168" />
        <path d="M 500 1110 L 640 1390" stroke="#5c6168" strokeWidth={30} strokeLinecap="round" />
        <path d="M 500 1110 L 640 1390" stroke={wetD} strokeWidth={16} strokeLinecap="round" />
        {[-190, 250, 380].map((x) => (
          <g key={x}>
            <circle cx={x} cy={1320} r={44} fill="#111214" />
            <circle cx={x} cy={1320} r={18} fill="#6c7178" />
          </g>
        ))}
        {tod !== 'day' && <path d="M -270 1160 L -470 1120 L -470 1200 L -270 1190 Z" fill="url(#beam)" />}
      </g>
      {/* The forms: boards and stakes around gravel and rebar; the concrete spreads from the chute. */}
      <rect x={566} y={1400} width={774} height={290} fill={gravel} />
      {Array.from({ length: 13 }, (_, k) => <line key={k} x1={600 + k * 58} y1={1406} x2={600 + k * 58} y2={1684} stroke="#5a4e44" strokeWidth={4} />)}
      {Array.from({ length: 5 }, (_, k) => <line key={k} x1={566} y1={1440 + k * 56} x2={1340} y2={1440 + k * 56} stroke="#5a4e44" strokeWidth={4} />)}
      <path d={`M 566 1400 L ${fill} 1400 Q ${fill + 50} 1545 ${fill} 1690 L 566 1690 Z`} fill={wet} />
      {Array.from({ length: 6 }, (_, k) => <path key={k} d={`M ${600 + k * 100} ${1450 + (k % 3) * 70} q 40 -10 80 0`} stroke="#fff" strokeOpacity={0.12} strokeWidth={5} fill="none" />)}
      <rect x={548} y={1386} width={810} height={18} fill={lum} />
      <rect x={548} y={1688} width={810} height={22} fill={lum} />
      <rect x={548} y={1386} width={18} height={324} fill={lumD} />
      <rect x={1340} y={1386} width={18} height={324} fill={lumD} />
      {[600, 900, 1200].map((x) => <rect key={x} x={x} y={1706} width={12} height={30} fill={lumD} />)}
      {/* Concrete pouring out of the chute. */}
      <path d="M 640 1390 L 652 1470" stroke={wet} strokeWidth={22} strokeLinecap="round" />
      <path d="M 640 1390 L 652 1470" stroke={wetD} strokeWidth={6} strokeDasharray="10 14" strokeDashoffset={-frame * 3} />
      <ellipse cx={660} cy={1474} rx={50} ry={14} fill={wetD} />
      {/* The crew: one guiding the chute, two raking, one with a bull float. */}
      <Worker x={560} y={1410} s={2.9} hat face={1} tone="#7a8089" arms={[[12, -40, 22, -50], [8, -30, 20, -44]]} />
      {[{ x: 760, y: 1590, k: 0 }, { x: 980, y: 1650, k: 1 }].map(({ x, y, k }) => {
        const hx = 14 + rake(k) / 2.9;
        return (
          <g key={k}>
            <Worker x={x} y={y} s={2.9} hat face={1} tone={k ? '#8a9099' : '#6f757e'} arms={[[8, -40, hx - 6, -40], [12, -36, hx + 6, -34]]} />
            <line x1={x + hx * 2.9} y1={y - 38 * 2.9} x2={x + 150 + rake(k)} y2={y - 10} stroke="#5a4e3e" strokeWidth={6} />
            <rect x={x + 130 + rake(k)} y={y - 16} width={46} height={12} fill="#3a3f46" />
          </g>
        );
      })}
      <Worker x={1220} y={1760} s={2.9} hat face={-1} tone="#7d838c" arms={[[-10, -46, -20, -52], [-4, -40, -14, -46]]} />
      <line x1={1220 - 20 * 2.9} y1={1760 - 52 * 2.9} x2={1000 + 30 * Math.sin(frame / 20)} y2={1500} stroke="#9aa0a8" strokeWidth={6} />
      <rect x={950 + 30 * Math.sin(frame / 20)} y={1494} width={110} height={12} rx={4} fill="#9aa0a8" />
      {/* Foreground: wheelbarrow, cement bags, rebar, dirt mounds. */}
      <g transform="translate(200 1800)">
        <path d="M 0 0 L 150 0 L 120 50 L 30 50 Z" fill="#5c6b73" />
        <path d="M 10 0 Q 75 -30 140 0 Z" fill={wet} />
        <circle cx={40} cy={66} r={18} fill="#2a2d32" />
        <path d="M 150 6 L 230 40" stroke="#3a3f46" strokeWidth={8} strokeLinecap="round" />
      </g>
      {[0, 1, 2].map((k) => <rect key={k} x={-120 + k * 12} y={1780 - k * 34} width={150} height={34} rx={8} fill={tc(tod, '#c9c4b8', '#6d685f', '#524e48')} />)}
      {Array.from({ length: 6 }, (_, k) => <line key={k} x1={560} y1={1800 + k * 8} x2={980} y2={1790 + k * 8} stroke="#5a4e44" strokeWidth={5} />)}
      {Array.from({ length: 9 }, (_, k) => <circle key={k} cx={-260 + k * 190} cy={2000 + (k % 2) * 30} r={110 + (k % 3) * 20} fill={dirtD} />)}
      <rect x={-300} y={2060} width={1680} height={300} fill={dirtD} />
    </g>
  );
}

// ------------------------------------------------------------------ 3. inside the site trailer

function SiteTrailer({ frame, pal, tod, fx, hour }: SetProps) {
  const panel = tc(tod, '#8a7e6c', '#4c463c', '#3a352e');
  const ceil = tc(tod, '#7a7f84', '#3f4347', '#303336');
  const floor = tc(tod, '#6f7370', '#3c3e3d', '#2d2f2e');
  const plan = tc(tod, '#5f7c99', '#3a4b5c', '#2e3b48');
  const desk = tc(tod, '#6c6f72', '#3a3d40', '#2c2e31');
  const F = 1440;
  const lit = tod !== 'day';
  const ring = fx === 'ring';
  const jib = 240 * Math.cos(frame / 160);
  const point = 30 * Math.sin(frame / 40);
  const fan = Math.abs(Math.cos(frame / 2));
  return (
    <g>
      <rect x={-300} y={-400} width={1680} height={860} fill={ceil} />
      <rect x={-300} y={460} width={1680} height={F - 460} fill={panel} />
      {Array.from({ length: 28 }, (_, k) => <line key={k} x1={-300 + k * 60} y1={460} x2={-300 + k * 60} y2={F} stroke="#000" strokeOpacity={0.1} strokeWidth={3} />)}
      <rect x={-300} y={452} width={1680} height={16} fill="#3a3f46" />
      <rect x={180} y={430} width={300} height={18} rx={6} fill="#e9eef2" />
      <Glow x={330} y={520} rx={340} ry={240} o={lit ? 0.9 : 0.5} />
      {/* The site through the window: a frame going up, a crane, a worker walking. */}
      <clipPath id="tr2-st-win"><rect x={560} y={600} width={440} height={380} /></clipPath>
      <g clipPath="url(#tr2-st-win)">
        <rect x={560} y={600} width={440} height={380} fill="url(#sky)" />
        <rect x={560} y={900} width={440} height={80} fill={tc(tod, '#6a5848', '#3b3129', '#30281f')} />
        {Array.from({ length: 9 }, (_, k) => <rect key={k} x={620 + k * 26} y={790} width={6} height={110} fill={lumber(tod)} />)}
        <rect x={616} y={784} width={220} height={8} fill={lumber(tod)} />
        <rect x={930} y={640} width={12} height={260} fill={tc(tod, '#c9a640', '#6e5c2c', '#52451f')} />
        <rect x={936 - Math.max(0, jib)} y={644} width={Math.abs(jib) + 40} height={8} fill={tc(tod, '#c9a640', '#6e5c2c', '#52451f')} />
        <g transform={`translate(${wrap(600 + frame * 0.8, 540, 1020)} 900)`}><Worker x={0} y={0} s={0.9} pose="walk" phase={frame / 4} hat tone="#7a8089" /></g>
      </g>
      <rect x={550} y={590} width={460} height={400} fill="none" stroke="#2f3338" strokeWidth={20} />
      <rect x={776} y={600} width={8} height={380} fill="#2f3338" />
      {/* Plans pinned on the wall, the super pointing at one. */}
      {[{ x: -70, a: -2 }, { x: 230, a: 2 }].map(({ x, a }, k) => (
        <g key={k} transform={`rotate(${a + (k ? Math.sin(frame / 30) * 0.6 : 0)} ${x + 140} 820)`}>
          <rect x={x} y={820} width={280} height={420} fill={plan} />
          <rect x={x + 24} y={850} width={232} height={220} fill="none" stroke="#e4e1da" strokeWidth={3} opacity={0.7} />
          <path d={`M ${x + 24} ${960} L ${x + 140} ${960} L ${x + 140} ${1070} M ${x + 140} ${900} L ${x + 256} ${900}`} stroke="#e4e1da" strokeWidth={3} opacity={0.7} fill="none" />
          <rect x={x + 30} y={1100} width={220} height={6} fill="#e4e1da" opacity={0.5} />
          <rect x={x + 30} y={1120} width={150} height={6} fill="#e4e1da" opacity={0.5} />
          <rect x={x + 180} y={1180} width={80} height={44} fill="none" stroke="#e4e1da" strokeWidth={3} opacity={0.6} />
          {[[x + 8, 828], [x + 264, 828], [x + 8, 1224], [x + 264, 1224]].map(([px, py], j) => <circle key={j} cx={px} cy={py} r={5} fill="#c9ccd1" />)}
        </g>
      ))}
      {/* The hi-vis vest on its hook and a clock. */}
      <rect x={1160} y={760} width={10} height={20} fill="#3a3f46" />
      <path d="M 1120 780 L 1210 780 L 1230 960 L 1100 960 Z" fill={C.orange} opacity={0.9} />
      <rect x={1104} y={880} width={122} height={12} fill="#e4e1da" opacity={0.7} />
      <path d="M 1150 780 L 1165 840 L 1180 780" fill={panel} />
      <Clock x={1170} y={600} r={42} hour={hour ?? 7.5} frame={frame} />
      {/* Filing cabinet with a coffee maker and a desk fan. */}
      <rect x={1040} y={1140} width={150} height={300} fill={desk} />
      {[0, 1, 2].map((k) => <rect key={k} x={1090} y={1170 + k * 90} width={50} height={10} rx={4} fill="#9aa0a8" />)}
      <rect x={1060} y={1060} width={60} height={80} rx={6} fill="#2a2d32" />
      <rect x={1070} y={1100} width={40} height={36} rx={6} fill={pal.glass} />
      <rect x={1150} y={1120} width={10} height={20} fill="#3a3f46" />
      <ellipse cx={1155} cy={1090} rx={34 * fan + 4} ry={34} fill="#9aa0a8" opacity={0.7} />
      <circle cx={1155} cy={1090} r={8} fill="#3a3f46" />
      {/* The desk: monitor, papers, a hard hat, a coffee, the phone. */}
      <rect x={300} y={1300} width={660} height={22} fill={desk} />
      <rect x={320} y={1322} width={16} height={118} fill="#3a3f46" />
      <rect x={800} y={1322} width={140} height={118} fill={desk} />
      {[0, 1].map((k) => <rect key={k} x={840} y={1344 + k * 48} width={60} height={8} rx={3} fill="#9aa0a8" />)}
      <rect x={600} y={1190} width={150} height={100} rx={6} fill={lit ? '#9fb6cc' : '#7f95aa'} />
      <rect x={666} y={1290} width={14} height={12} fill="#3a3f46" />
      {lit && <Glow x={675} y={1240} rx={140} ry={100} />}
      <rect x={760} y={1280} width={90} height={20} fill="#e4e1da" transform="rotate(-3 805 1290)" />
      <rect x={766} y={1268} width={80} height={14} fill="#d9d4ca" transform="rotate(4 806 1275)" />
      <path d="M 860 1300 a 40 34 0 0 1 80 0 z" fill="#e4e1da" />
      <rect x={852} y={1294} width={96} height={8} rx={4} fill="#c9c4b8" />
      <rect x={560} y={1262} width={34} height={38} rx={5} fill="#e4e1da" />
      <Steam x={568} y={1256} frame={frame} n={2} h={50} />
      <DeskPhone x={500} y={1210} frame={frame} ring={ring} scale={0.55} angle={-12} />
      {/* The super at the desk, and a foreman pointing at the plans. */}
      <rect x={320} y={1360} width={150} height={20} rx={6} fill="#2a2d32" />
      <rect x={388} y={1380} width={12} height={60} fill="#2a2d32" />
      <rect x={300} y={1240} width={20} height={130} rx={8} fill="#2a2d32" />
      <Worker x={380} y={1450} s={3} pose="sit" tone="#6f757e" arms={[[16, -40, 36, -50], [12, -36, 30, -46]]} />
      <Worker x={150} y={1480} s={3} tone="#8a9099" arms={[[16, -66, 34 + point / 3, -90], [-6, -30]]}>
        <rect x={-14} y={-92} width={28} height={5} rx={2} fill="#e4e1da" opacity={0} />
      </Worker>
      {/* Floor, a mud mat, rolled plans in a bin. */}
      <rect x={-300} y={F} width={1680} height={2320 - F} fill={floor} />
      {Array.from({ length: 22 }, (_, k) => <line key={k} x1={-300 + k * 80} y1={F} x2={-300 + k * 80} y2={2320} stroke="#000" strokeOpacity={0.08} strokeWidth={3} />)}
      {Array.from({ length: 11 }, (_, r) => <line key={r} x1={-300} y1={F + 80 * (r + 1)} x2={1380} y2={F + 80 * (r + 1)} stroke="#000" strokeOpacity={0.08} strokeWidth={3} />)}
      <rect x={-300} y={F} width={1680} height={130} fill="url(#shade)" opacity={0.4} />
      <rect x={960} y={1380} width={70} height={70} rx={6} fill="#3a3f46" />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={968 + k * 15} y={1300 + (k % 2) * 14} width={12} height={90} rx={5} fill={k % 2 ? '#c9c4b8' : plan} />)}
      <rect x={40} y={1720} width={600} height={140} rx={10} fill="#2a2d32" opacity={0.85} />
      {[0, 1].map((k) => <path key={k} d={`M ${120 + k * 180} 1800 q 30 -40 60 -10 q 20 30 60 0`} stroke={tc(tod, '#5e4d3c', '#3b3027', '#2c241d')} strokeWidth={14} fill="none" />)}
      <Toolbox x={820} y={1880} w={220} h={90} brand={undefined} />
      <rect x={-300} y={2080} width={1680} height={300} fill="#000" opacity={0.2} />
    </g>
  );
}

// ------------------------------------------------------------------ 4. the van's back doors open

function VanDoorsOpen({ frame, pal, tod, kit }: SetProps) {
  const body = vehTint(tod);
  const bodyD = tc(tod, '#b9bec3', '#767b81', '#5b6066');
  const inner = tc(tod, '#2a2d32', '#1f2226', '#18191c');
  const shelf = tc(tod, '#8d9197', '#53575d', '#41454a');
  const bins = [tc(tod, '#5c6b73', '#3a454b', '#2e373c'), tc(tod, '#7d838c', '#4a4f56', '#3a3e44'), tc(tod, '#9aa0a8', '#5d6168', '#484c51')];
  const reach = tri(frame / 120);
  const pull = 40 * reach;
  const brand = fit(kit.brand, 22);
  const cx = wrap(frame * 3, -400, 1600);
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={1200} />
      <Clouds pal={pal} frame={frame} y={180} />
      <FarHouses pal={pal} y={1110} />
      {[0, 1].map((k) => <circle key={k} cx={180 + k * 760} cy={760} r={150} fill={pal.tree[k]} />)}
      {/* The street behind, cars going by. */}
      <rect x={-300} y={1100} width={1680} height={30} fill={pal.kerb} />
      <rect x={-300} y={1130} width={1680} height={120} fill={pal.road} />
      <g transform={`translate(${cx - 300} 1240) scale(2)`}><Vehicle kind="car" x={0} y={0} dir={1} frame={frame} tint={tc(tod, '#7d8a96', '#4a525b', '#3a4048')} lights={tod !== 'day'} /></g>
      <rect x={-300} y={1250} width={1680} height={1100} fill={pal.pave} />
      {Array.from({ length: 6 }, (_, k) => <line key={k} x1={-300} y1={1400 + k * 140} x2={1380} y2={1400 + k * 140} stroke="#000" strokeOpacity={0.08} strokeWidth={3} />)}
      {/* The van from behind: roof rack and ladder, the open back with shelves of parts. */}
      <rect x={300} y={664} width={480} height={14} fill="#3a3f46" />
      <rect x={330} y={644} width={420} height={20} rx={4} fill={metal(tod)} />
      <ellipse cx={540} cy={1600} rx={360} ry={30} fill="#000" opacity={0.25} />
      {[290, 730].map((x) => <rect key={x} x={x} y={1460} width={70} height={120} rx={14} fill="#111214" />)}
      <path d="M 260 1460 L 260 760 Q 260 690 330 690 L 750 690 Q 820 690 820 760 L 820 1460 Z" fill={body} />
      <rect x={280} y={704} width={520} height={44} fill={bodyD} />
      <text x={540} y={736} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={Math.min(30, 480 / Math.max(6, brand.length * 0.64))} letterSpacing={2} fill="#5c6168">{brand}</text>
      <rect x={300} y={760} width={480} height={620} fill={inner} />
      {/* Shelves of bins on both sides, spools and pipe on the floor. */}
      {[300, 630].map((sx, side) => (
        <g key={sx}>
          <rect x={sx} y={760} width={150} height={620} fill={tc(tod, '#33373c', '#24272b', '#1c1e21')} />
          {[880, 1000, 1120, 1240, 1370].map((y, r) => (
            <g key={y}>
              <rect x={sx} y={y} width={150} height={8} fill={shelf} />
              {(r < 4 || side === 1) && [0, 1, 2].map((c) => {
                const out = side === 1 && r === 4 && c === 1;
                return <rect key={c} x={sx + 6 + c * 48 - (out ? pull : 0)} y={y - 54} width={42} height={54} rx={4} fill={out ? C.orange : bins[(r + c + side) % 3]} />;
              })}
            </g>
          ))}
        </g>
      ))}
      {[0, 1].map((k) => <circle key={k} cx={500 + k * 80} cy={1320} r={44} fill={tc(tod, '#7d6a54', '#4a3f33', '#383028')} stroke="#2a2d32" strokeWidth={6} />)}
      {Array.from({ length: 5 }, (_, k) => <rect key={k} x={460} y={1360 + k * 4} width={170} height={3} fill="#9aa0a8" opacity={0.6} />)}
      <rect x={455} y={790} width={170} height={10} fill={metal(tod)} />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={470 + k * 40} y={800} width={6} height={60 + (k % 2) * 30} fill="#9aa0a8" />)}
      {/* The open doors, inner faces out. */}
      {[{ x: 120, w: 140 }, { x: 820, w: 140 }].map(({ x, w }, k) => (
        <g key={k}>
          <rect x={x} y={700} width={w} height={760} rx={10} fill={bodyD} />
          <rect x={x + 18} y={730} width={w - 36} height={230} rx={6} fill={pal.glass} />
          <rect x={x + 18} y={1000} width={w - 36} height={420} rx={6} fill="#000" opacity={0.12} />
          <rect x={x + (k ? 20 : w - 44)} y={1180} width={24} height={50} rx={4} fill="#3a3f46" />
        </g>
      ))}
      <rect x={240} y={1440} width={600} height={40} rx={6} fill="#2a2d32" />
      <rect x={480} y={1400} width={120} height={40} fill="#c9ccd1" />
      {[264, 800].map((x) => <rect key={x} x={x} y={1100} width={16} height={130} fill="#b0463c" opacity={0.8} />)}
      {/* The worker pulling a bin of parts. */}
      <Worker x={800} y={1570} s={3.1} face={-1} tone="#6f757e" arms={[[-16, -50, (726 - pull - 800) / 3.1, -70], [-6, -36, (726 - pull - 800) / 3.1 + 4, -64]]}>
      </Worker>
      {/* Ground: a toolbox, a box of parts, a cone of cable. */}
      <Toolbox x={-40} y={1720} w={200} h={90} />
      <rect x={1020} y={1610} width={150} height={110} fill={cardboard(tod)} />
      <rect x={1020} y={1610} width={150} height={18} fill="#000" opacity={0.12} />
      {Array.from({ length: 9 }, (_, k) => <circle key={k} cx={-260 + k * 190} cy={2010 + (k % 2) * 30} r={110 + (k % 3) * 18} fill={pal.tree[k % 3]} />)}
      <rect x={-300} y={2080} width={1680} height={300} fill={pal.tree[1]} />
    </g>
  );
}

// ------------------------------------------------------------------ 5. fitting a new window

function WindowInstall({ frame, pal, tod, t, kit }: SetProps) {
  const lawn = grass(tod);
  const wall = pal.wall[1];
  const frameC = tc(tod, '#e4e1da', '#8f8d88', '#6f6d69');
  const lift = 70 * (1 - ease(t, 10, 90)) + (t > 90 ? Math.max(0, Math.sin(frame / 3)) * (frame % 60 < 12 ? 2 : 0) : 0);
  const wy = 1060 - lift;
  const s = 3.0;
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={1300} />
      <Clouds pal={pal} frame={frame} y={160} />
      {[0, 1, 2].map((k) => <circle key={k} cx={1200 + k * 70} cy={880 - k * 60} r={150} fill={pal.tree[k]} transform={`rotate(${Math.sin(frame / 40 + k) * 1.2} 1250 1600)`} />)}
      <rect x={-300} y={1500} width={1680} height={900} fill={lawn} />
      {/* The house wall with the old window out. */}
      <path d="M -340 640 L 360 220 L 1140 640 Z" fill={pal.roof} />
      <rect x={-300} y={640} width={1400} height={980} fill={wall} />
      {Array.from({ length: 32 }, (_, k) => <line key={k} x1={-300} y1={670 + k * 30} x2={1100} y2={670 + k * 30} stroke="#000" strokeOpacity={0.09} strokeWidth={3} />)}
      <rect x={-320} y={610} width={1440} height={36} fill={pal.trim} />
      {[[60, 740], [660, 740]].map(([x, y], k) => (
        <g key={k}>
          <Win x={x} y={y} w={170} h={190} lit={tod !== 'day' && k === 1} pal={pal} />
          <rect x={x - 14} y={y + 190} width={198} height={14} fill={pal.trim} />
        </g>
      ))}
      <rect x={360} y={1040} width={380} height={360} fill={tc(tod, '#c9c8c2', '#6e6d68', '#55544f')} opacity={0.6} />
      <rect x={380} y={1060} width={340} height={320} fill={tc(tod, '#2a2d32', '#1f2125', '#18191c')} />
      {tod !== 'day' && <Glow x={550} y={1220} rx={160} ry={140} />}
      <rect x={430} y={1170} width={90} height={70} fill="#5c6168" opacity={0.6} />
      {/* The new window going in. */}
      <g>
        <rect x={380} y={wy} width={340} height={320} fill={frameC} />
        <rect x={400} y={wy + 20} width={300} height={136} fill={pal.glass} />
        <rect x={400} y={wy + 168} width={300} height={132} fill={pal.glass} />
        <path d={`M 420 ${wy + 150} L 480 ${wy + 26} L 520 ${wy + 26} L 460 ${wy + 150} Z`} fill="#fff" opacity={0.1} />
        <rect x={600} y={wy + 196} width={70} height={46} fill={C.orange} />
        <rect x={610} y={wy + 208} width={40} height={6} fill="#fff" opacity={0.8} />
      </g>
      <Worker x={330} y={1640} s={s} face={1} tone="#6f757e" arms={[[10, -46, 18, (wy + 318 - 1640) / s], [14, -60, 18, (wy + 220 - 1640) / s]]} />
      <Worker x={770} y={1640} s={s} face={-1} tone="#7d838c" arms={[[-10, -46, -18, (wy + 318 - 1640) / s], [-14, -60, -18, (wy + 220 - 1640) / s]]} />
      {/* Shrubs, the old window leaning on a sawhorse, packaging, a caulk gun. */}
      {[-200, 1000].map((x) => <circle key={x} cx={x} cy={1580} r={90} fill={pal.tree[1]} />)}
      <Sawhorse x={140} y={1640} h={110} c={lumberD(tod)} />
      <g transform="rotate(-14 120 1800)">
        <rect x={0} y={1500} width={250} height={300} fill={tc(tod, '#a9a49a', '#6a665f', '#524f4a')} />
        <rect x={16} y={1516} width={218} height={268} fill={pal.glass} opacity={0.8} />
        <path d="M 16 1516 L 234 1784 M 234 1516 L 16 1784" stroke="#d9d4ca" strokeWidth={8} opacity={0.6} />
        <path d="M 60 1560 l 40 60 l -10 40" stroke="#fff" strokeWidth={2} opacity={0.4} fill="none" />
      </g>
      <rect x={560} y={1700} width={220} height={40} fill={cardboard(tod)} transform="rotate(4 670 1720)" />
      <path d="M 840 1760 l 110 0 l 0 24 l -110 0 z M 950 1766 l 40 0 M 840 1784 l -14 30" stroke="#3a3f46" strokeWidth={8} fill="none" />
      <KitVeh kit={kit} x={980} y={1720} w={420} frame={frame} tod={tod} dir={-1} plain />
      {Array.from({ length: 9 }, (_, k) => <circle key={k} cx={-260 + k * 190} cy={2020 + (k % 2) * 30} r={110 + (k % 3) * 18} fill={pal.tree[k % 3]} />)}
      <rect x={-300} y={2090} width={1680} height={300} fill={pal.tree[1]} />
    </g>
  );
}

// ------------------------------------------------------------------ 6. an electrician wiring a ceiling light

function ElectricianWiring({ frame, pal, tod }: SetProps) {
  const lum = lumber(tod), lumD = lumberD(tod);
  const ins = tc(tod, '#b9a678', '#6a5f45', '#4d4534');
  const ply = tc(tod, '#9a8462', '#57493a', '#41372c');
  const cable = tc(tod, '#d2bd78', '#7d7048', '#5e5436');
  const F = 1560, CEIL = 940;
  const twist = Math.sin(frame / 7) * 6;
  const sway = Math.sin(frame / 30) * 3;
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={1000} />
      <Clouds pal={pal} frame={frame} y={120} />
      {/* The open storey above: studs against the sky. */}
      {Array.from({ length: 27 }, (_, k) => <rect key={k} x={-300 + k * 64} y={420} width={16} height={450} fill={lum} />)}
      <rect x={-300} y={404} width={1680} height={18} fill={lumD} />
      <rect x={-300} y={854} width={1680} height={16} fill={lumD} />
      {/* The floor above in section: subfloor and joist ends; the ceiling box. */}
      <rect x={-300} y={870} width={1680} height={16} fill={ply} />
      <rect x={-300} y={886} width={1680} height={CEIL - 886} fill={tc(tod, '#3a3d40', '#24272a', '#1c1e20')} />
      {Array.from({ length: 27 }, (_, k) => <rect key={k} x={-290 + k * 64} y={886} width={18} height={CEIL - 886} fill={lumD} />)}
      {/* The room: bare stud walls, insulation on the left, a window. */}
      <rect x={-300} y={CEIL} width={1680} height={F - CEIL} fill={tc(tod, '#4e5156', '#2a2c30', '#202226')} />
      {Array.from({ length: 27 }, (_, k) => {
        const x = -300 + k * 64;
        return (
          <g key={k}>
            {x < 500 && x > -260 && <rect x={x + 16} y={CEIL + 10} width={48} height={F - CEIL - 20} fill={ins} />}
            <rect x={x} y={CEIL} width={16} height={F - CEIL} fill={lum} />
          </g>
        );
      })}
      <rect x={-300} y={CEIL} width={1680} height={16} fill={lumD} />
      <rect x={-300} y={F - 16} width={1680} height={16} fill={lumD} />
      <StreetWindow x={740} y={1060} w={280} h={260} pal={pal} frame={frame} tod={tod} />
      {/* Cables stapled along the studs to boxes. */}
      <path d={`M -300 1240 L 1380 1240`} stroke={cable} strokeWidth={6} />
      {[180, 1180].map((x) => (
        <g key={x}>
          <path d={`M ${x + 8} 1240 L ${x + 8} 1300`} stroke={cable} strokeWidth={6} />
          <rect x={x} y={1300} width={30} height={46} rx={3} fill="#5f7486" />
        </g>
      ))}
      <rect x={420} y={1460} width={30} height={40} rx={3} fill="#5f7486" />
      <path d="M 435 1460 L 435 1240" stroke={cable} strokeWidth={6} />
      {/* Ceiling box, wires down to the fixture he's holding: orange wire nuts. */}
      <rect x={640} y={CEIL} width={44} height={22} fill="#5f7486" />
      <path d={`M 652 962 q -10 30 ${4 + twist / 2} 50 M 672 962 q 12 30 ${2 - twist / 2} 50`} stroke={cable} strokeWidth={5} fill="none" />
      <g transform={`rotate(${twist} 662 1014)`}>
        <path d="M 650 1006 l 8 -12 l 8 12 z" fill={C.orange} />
        <path d="M 664 1010 l 8 -12 l 8 12 z" fill={C.orange} />
      </g>
      <g transform={`rotate(${sway} 662 1020)`}>
        <rect x={622} y={1020} width={80} height={10} rx={4} fill="#9aa0a8" />
        <path d="M 612 1030 Q 662 1090 712 1030 Z" fill="#e4e1da" opacity={0.9} />
      </g>
      {/* The step ladder and the electrician on it. */}
      <StepLadder x={600} floor={F} h={420} c={metal(tod)} />
      <Worker x={604} y={1240} s={3} apron tone="#6f757e" arms={[[6, -62, 12 + twist / 8, -74], [16, -60, 26 - twist / 8, -74]]} />
      {/* Work light, a reel of cable, a box of fixtures, offcuts on the subfloor. */}
      <rect x={-300} y={F} width={1680} height={2320 - F} fill={ply} />
      {Array.from({ length: 4 }, (_, k) => <line key={k} x1={-300 + k * 480} y1={F} x2={-300 + k * 480} y2={2320} stroke="#000" strokeOpacity={0.12} strokeWidth={3} />)}
      <line x1={-300} y1={1900} x2={1380} y2={1900} stroke="#000" strokeOpacity={0.12} strokeWidth={3} />
      <rect x={-300} y={F} width={1680} height={130} fill="url(#shade)" opacity={0.4} />
      <path d={`M 1080 ${F} L 1100 1200 L 1120 ${F} M 1100 1200 L 1100 ${F}`} stroke="#3a3f46" strokeWidth={5} />
      <rect x={1070} y={1160} width={60} height={44} rx={5} fill="#3a3f46" />
      <rect x={1076} y={1166} width={12} height={32} fill="#fff0c4" />
      <Glow x={1060} y={1180} rx={340} ry={260} o={tod === 'day' ? 0.4 : 0.9} />
      <circle cx={900} cy={1560} r={70} fill={lumD} />
      <circle cx={900} cy={1560} r={50} fill={cable} />
      <circle cx={900} cy={1560} r={16} fill={lumD} />
      <path d="M 920 1510 C 980 1400 960 1300 1000 1240" stroke={cable} strokeWidth={5} fill="none" />
      <rect x={120} y={1500} width={160} height={110} fill={cardboard(tod)} />
      <rect x={120} y={1500} width={160} height={18} fill="#000" opacity={0.12} />
      <Toolbox x={300} y={1700} w={200} h={90} open />
      {Array.from({ length: 8 }, (_, k) => <rect key={k} x={-200 + hash(k + 4) * 1400} y={1760 + hash(k + 8) * 160} width={50 + hash(k) * 50} height={14} fill={lum} transform={`rotate(${hash(k + 2) * 60 - 30} ${-180 + hash(k + 4) * 1400} ${1767 + hash(k + 8) * 160})`} />)}
      <rect x={-300} y={2080} width={1680} height={300} fill="#000" opacity={0.18} />
    </g>
  );
}

// ------------------------------------------------------------------ 7. a kitchen mid-renovation

function KitchenReno({ frame, pal, tod, t }: SetProps) {
  const wall = tc(tod, '#a5a7a2', '#5a5c5a', '#454746');
  const ghost = tc(tod, '#b8bab4', '#656763', '#4f514f');
  const cab = tc(tod, '#d9d6cf', '#7c7a75', '#5f5d59');
  const stone = tc(tod, '#6f747b', '#41454b', '#33363b');
  const floor = tc(tod, '#7d7468', '#47423b', '#36322d');
  const F = 1440;
  const lift = 60 * (1 - ease(t, 10, 100));
  const cy = 1276 - lift;
  const jig = Math.sin(frame * 1.9) * 1.5;
  const cut = 760 + 60 * tri(frame / 200);
  return (
    <g>
      <rect x={-300} y={-400} width={1680} height={F + 400} fill={wall} />
      <rect x={-300} y={400} width={1680} height={18} fill={tc(tod, '#c9c8c2', '#6e6d68', '#55544f')} />
      {/* Where the old cabinets were: clean outlines and screw holes; an old backsplash patch. */}
      {[[-100, 560, 440], [740, 560, 440]].map(([x, y, w], k) => (
        <g key={k}>
          <rect x={x} y={y} width={w} height={340} fill={ghost} />
          {[0, 1].map((r) => [0, 1, 2].map((c) => <circle key={`${r}${c}`} cx={x + 30 + c * (w - 60) / 2} cy={y + 30 + r * 280} r={5} fill="#3a3f46" />))}
        </g>
      ))}
      <rect x={-100} y={1060} width={1240} height={140} fill={tc(tod, '#8f8b82', '#504d48', '#3e3c38')} />
      {Array.from({ length: 30 }, (_, k) => <rect key={k} x={-90 + hash(k) * 1200} y={1066 + hash(k + 3) * 120} width={40} height={20} fill={ghost} opacity={0.6} />)}
      <StreetWindow x={420} y={600} w={260} h={300} pal={pal} frame={frame} tod={tod} />
      {/* Stub-outs where the sink was, a dangling box. */}
      {[530, 580].map((x) => <g key={x}><rect x={x} y={1260} width={14} height={40} fill="#b8b7b1" /><rect x={x - 6} y={1256} width={26} height={12} rx={3} fill="#8d9197" /></g>)}
      <rect x={640} y={980} width={30} height={40} rx={3} fill="#5f7486" />
      <path d="M 648 1020 q -10 40 6 60 M 662 1020 q 14 40 0 64" stroke="#c9ccd1" strokeWidth={4} fill="none" />
      {/* New base cabinets in, no doors yet; the countertop being lowered on. */}
      <rect x={260} y={1316} width={360} height={124} fill={cab} />
      {[0, 1, 2].map((k) => <rect key={k} x={268 + k * 118} y={1326} width={110} height={94} fill="#2a2d32" opacity={0.75} />)}
      <rect x={260} y={1420} width={360} height={20} fill="#1f2226" />
      <rect x={240} y={cy} width={400} height={40} rx={4} fill={stone} />
      <rect x={240} y={cy} width={400} height={8} fill="#fff" opacity={0.08} />
      <Worker x={200} y={1490} s={3} face={1} tone="#6f757e" arms={[[12, -40, 22, (cy + 40 - 1490) / 3], [8, -34, 18, (cy + 30 - 1490) / 3]]} />
      <Worker x={680} y={1490} s={3} face={-1} tone="#8a9099" arms={[[-12, -40, -22, (cy + 40 - 1490) / 3], [-8, -34, -18, (cy + 30 - 1490) / 3]]} />
      {/* The old cabinets stacked on the right, a fridge wrapped in plastic. */}
      <rect x={840} y={1260} width={300} height={180} fill={tc(tod, '#8a7a66', '#4e4439', '#3a332c')} />
      <rect x={860} y={1100} width={260} height={160} fill={tc(tod, '#8a7a66', '#4e4439', '#3a332c')} />
      {[0, 1].map((k) => <rect key={k} x={880 + k * 120} y={1120} width={100} height={120} fill="#000" opacity={0.15} />)}
      <rect x={1160} y={980} width={260} height={460} rx={14} fill={tc(tod, '#c9ccd0', '#7f848a', '#63686e')} />
      <rect x={1152} y={970} width={276} height={480} rx={18} fill="#fff" opacity={0.12} />
      <rect x={1180} y={1140} width={220} height={6} fill="#000" opacity={0.15} />
      {/* Floor with a drop cloth and sawdust. */}
      <rect x={-300} y={F} width={1680} height={2320 - F} fill={floor} />
      <rect x={-300} y={F} width={1680} height={130} fill="url(#shade)" opacity={0.4} />
      <path d="M -200 1500 L 700 1490 Q 740 1540 700 1580 L -220 1590 Z" fill={tc(tod, '#c4bdb0', '#6d685f', '#524e48')} />
      {Array.from({ length: 40 }, (_, k) => <circle key={k} cx={500 + hash(k + 1) * 700} cy={1640 + hash(k + 7) * 260} r={3 + hash(k) * 3} fill={lumber(tod)} opacity={0.55} />)}
      {/* Cutting a filler strip at the sawhorses near the camera. */}
      <Worker x={880} y={1880} s={3.1} face={-1} tone="#7d838c" arms={[[-10, -36, (cut - 880) / 3.1 + 4, -42], [-4, -30, (cut - 880) / 3.1 + 12, -36]]} />
      <Sawhorse x={640} y={1770} h={110} c={lumberD(tod)} />
      <Sawhorse x={1060} y={1770} h={110} c={lumberD(tod)} />
      <rect x={560} y={1748} width={580} height={22} fill={lumber(tod)} />
      <rect x={cut - 18} y={1716 + jig} width={44} height={30} rx={6} fill={C.orange} />
      <rect x={cut - 2} y={1746} width={4} height={34} fill="#9aa0a8" />
      {Array.from({ length: 6 }, (_, k) => {
        const p = (frame / 8 + k / 6) % 1;
        return <rect key={k} x={cut - 2 + (k % 2 ? 1 : -1) * p * 40} y={1780 + p * 70} width={4} height={4} fill={lumber(tod)} opacity={1 - p} />;
      })}
      <rect x={-200} y={1760} width={110} height={130} rx={24} fill="#3a3f46" />
      <path d="M -150 1760 C -100 1680 0 1700 60 1660" stroke="#3a3f46" strokeWidth={8} fill="none" />
      <Toolbox x={80} y={1900} w={210} h={90} open />
      {[0, 1].map((k) => <rect key={k} x={-280 + k * 30} y={2020 - k * 90} width={300} height={90} fill={cardboard(tod)} stroke="#000" strokeOpacity={0.15} strokeWidth={3} />)}
      <rect x={-300} y={2120} width={1680} height={300} fill="#000" opacity={0.2} />
    </g>
  );
}

// ------------------------------------------------------------------ 8. building a fence

function FenceBuild({ frame, pal, tod }: SetProps) {
  const lawn = grass(tod);
  const lum = lumber(tod), lumD = lumberD(tod);
  const dirt = tc(tod, '#6a5848', '#3b3129', '#30281f');
  const dirtD = tc(tod, '#4c3f33', '#2a231d', '#211b16');
  const G = 1420;
  const tamp = Math.abs(Math.sin(frame / 8));
  const dig = Math.abs(Math.sin(frame / 14));
  const plumb = Math.sin(frame / 50) * 1.5;
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={1000} />
      <Clouds pal={pal} frame={frame} y={220} />
      <FarHouses pal={pal} y={1040} />
      {[0, 1, 2].map((k) => <circle key={k} cx={200 + k * 500} cy={900} r={130} fill={pal.tree[k]} />)}
      <rect x={-300} y={1000} width={1680} height={1400} fill={lawn} />
      {/* The dug strip along the fence line. */}
      <rect x={-300} y={G - 20} width={1680} height={50} fill={dirt} opacity={0.8} />
      {/* Finished run on the left: posts, rails, pickets. */}
      {Array.from({ length: 13 }, (_, k) => {
        const x = -300 + k * 44;
        return <path key={k} d={`M ${x} ${G} L ${x} 1110 L ${x + 18} 1090 L ${x + 36} 1110 L ${x + 36} ${G} Z`} fill={k % 2 ? lum : tc(tod, '#ad977a', '#675a48', '#4a4136')} />;
      })}
      {/* Posts with rails, no pickets yet; then posts only; then open holes. */}
      {[280, 480, 680].map((x) => <rect key={x} x={x} y={1080} width={28} height={G - 1080} fill={lumD} />)}
      <rect x={260} y={1150} width={440} height={18} fill={lum} />
      <rect x={260} y={1330} width={440} height={18} fill={lum} />
      <rect x={-300} y={1150} width={600} height={18} fill={lumD} opacity={0.6} />
      {/* String line with orange flags along the line. */}
      <line x1={-300} y1={1090} x2={1380} y2={1090} stroke={C.orange} strokeWidth={3} />
      {[760, 960, 1160, 1320].map((x) => <path key={x} d={`M ${x} 1090 l 16 6 l -16 8 z`} fill={C.orange} />)}
      {/* The post being set, held plumb with a level, and tamped. */}
      <g transform={`rotate(${plumb} 894 ${G})`}>
        <rect x={880} y={1080} width={28} height={G - 1080 + 20} fill={lumD} />
        <rect x={906} y={1180} width={10} height={110} fill={tc(tod, '#5c6b73', '#3a454b', '#2e373c')} />
        <rect x={907} y={1230} width={8} height={12} fill="#9fd0aa" opacity={0.8} />
      </g>
      <ellipse cx={894} cy={G + 6} rx={50} ry={14} fill={dirtD} />
      <Worker x={830} y={G + 40} s={2.9} hat tone="#6f757e" arms={[[14, -54, 20, -64], [12, -40, 18, -46]]} />
      <Worker x={990} y={G + 50} s={2.9} hat face={-1} tone="#8a9099" arms={[[-12, -40, -20, -40 + tamp * 14], [-6, -30, -20, -30 + tamp * 14]]} />
      <line x1={990 - 20 * 2.9} y1={G + 50 - (46 - tamp * 14) * 2.9} x2={928} y2={G + 10 - (1 - tamp) * 40} stroke="#5c6168" strokeWidth={7} />
      {/* Holes dug ahead, one being dug with a post-hole digger. */}
      {[1060, 1240].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={G + 6} rx={42} ry={12} fill="#1f1a16" />
          <path d={`M ${x + 40} ${G + 10} q 40 -50 80 0 z`} fill={dirt} />
        </g>
      ))}
      <Worker x={1150} y={G + 60} s={2.9} hat face={-1} tone="#7d838c" arms={[[-8, -50, -14, -54 + dig * 14], [-16, -48, -22, -52 + dig * 14]]} />
      <path d={`M ${1150 - 14 * 2.9} ${G + 60 - (54 - dig * 14) * 2.9} L 1064 ${G - 10 + dig * 30} M ${1150 - 22 * 2.9} ${G + 60 - (52 - dig * 14) * 2.9} L 1056 ${G - 10 + dig * 30}`} stroke={lumD} strokeWidth={7} />
      {/* Foreground: pallet of pickets, bags of concrete, a wheelbarrow, hedges. */}
      <rect x={60} y={1700} width={420} height={20} fill={lumD} />
      {[0, 1, 2, 3].map((r) => <rect key={r} x={70 + (r % 2) * 8} y={1680 - r * 18} width={400} height={16} fill={r % 2 ? lum : lumD} />)}
      {[0, 1, 2].map((k) => <rect key={k} x={560 + k * 12} y={1690 - k * 30} width={140} height={30} rx={8} fill={tc(tod, '#c9c4b8', '#6d685f', '#524e48')} />)}
      <g transform="translate(780 1660)">
        <path d="M 0 0 L 150 0 L 120 50 L 30 50 Z" fill="#5c6b73" />
        <path d="M 10 0 Q 75 -30 140 0 Z" fill={tc(tod, '#9a9c98', '#5a5c5a', '#464847')} />
        <circle cx={40} cy={66} r={18} fill="#2a2d32" />
        <path d="M 150 6 L 230 40" stroke="#3a3f46" strokeWidth={8} strokeLinecap="round" />
      </g>
      <path d="M 1120 1760 L 1180 1560" stroke={lumD} strokeWidth={7} />
      <path d="M 1104 1760 l 30 0 l -6 46 l -20 0 z" fill="#5c6168" />
      {Array.from({ length: 9 }, (_, k) => <circle key={k} cx={-260 + k * 190} cy={2000 + (k % 2) * 30} r={110 + (k % 3) * 18} fill={pal.tree[k % 3]} />)}
      <rect x={-300} y={2070} width={1680} height={300} fill={pal.tree[1]} />
    </g>
  );
}

// ------------------------------------------------------------------ 9. the crew at 7 a.m.

function CrewMorning({ frame, pal, tod, kit, hour }: SetProps) {
  const yard = tc(tod, '#6a6f75', '#2c3036', '#24272b');
  const shop = pal.wall[2];
  const point = Math.sin(frame / 26);
  const wc = Math.min(1, (frame % 400) / 260);
  const wx = 1360 - 300 * wc;
  const brand = fit(kit.brand, 22);
  const cups = [{ x: 200, f: 1 as const, tone: '#7a8089' }, { x: 330, f: 1 as const, tone: '#6f757e' }, { x: 760, f: -1 as const, tone: '#8a9099' }, { x: 890, f: -1 as const, tone: '#7d838c' }];
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={1120} />
      {tod === 'day' && <circle cx={180} cy={980} r={70} fill="#e9dcc0" opacity={0.6} />}
      <Clouds pal={pal} frame={frame} y={200} />
      {/* The business's yard building with its sign and a clock. */}
      <rect x={-300} y={640} width={1680} height={500} fill={shop} />
      <rect x={-300} y={620} width={1680} height={24} fill={pal.roof} />
      <rect x={260} y={680} width={560} height={70} rx={6} fill={pal.trim} />
      <rect x={260} y={744} width={560} height={6} fill={C.orange} opacity={0.8} />
      <text x={540} y={728} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={Math.min(36, 520 / Math.max(6, brand.length * 0.64))} letterSpacing={2} fill={pal.sign}>{brand}</text>
      {[-220, 900].map((x) => (
        <g key={x}>
          <rect x={x} y={800} width={300} height={340} fill={tc(tod, '#8d9197', '#4f5359', '#3d4146')} />
          {Array.from({ length: 10 }, (_, k) => <rect key={k} x={x} y={810 + k * 33} width={300} height={4} fill="#000" opacity={0.15} />)}
        </g>
      ))}
      <Clock x={540} y={880} r={46} hour={hour ?? 7} frame={frame} />
      <Win x={380} y={960} w={110} h={110} lit={pal.lamps} pal={pal} />
      <Win x={590} y={960} w={110} h={110} lit={pal.lamps} pal={pal} />
      <rect x={-300} y={1140} width={1680} height={1200} fill={yard} />
      {Array.from({ length: 60 }, (_, k) => <circle key={k} cx={-300 + hash(k + 3) * 1680} cy={1160 + hash(k + 70) * 1100} r={3 + hash(k) * 4} fill={k % 2 ? pal.kerb : pal.under} />)}
      {/* The trucks, idling. */}
      <KitVeh kit={kit} x={270} y={1400} w={520} frame={frame} tod={tod} />
      <g transform="translate(790 1400) scale(3.4)"><Vehicle kind="pickup" x={0} y={0} dir={-1} frame={0} tint={tc(tod, '#6f7a86', '#3e454d', '#30353b')} lights={tod !== 'day'} /></g>
      <Smoke x={260} y={1370} frame={frame} i={0} />
      {/* The crew with coffees, the boss with the clipboard handing out the day. */}
      {cups.map((c, k) => (
        <g key={k}>
          <Worker x={c.x} y={1590 + (k % 2) * 30} s={3.1} hat face={c.f} tone={c.tone} arms={[[c.f * 10, -36, c.f * 14, -46]]}>
            <rect x={c.f * 14 - 5} y={-52} width={10} height={12} rx={2} fill="#e4e1da" />
          </Worker>
          <Steam x={c.x + c.f * 14 * 3.1 - 6} y={1590 + (k % 2) * 30 - 54 * 3.1} frame={frame + k * 9} n={2} h={44} />
        </g>
      ))}
      <Worker x={545} y={1640} s={3.2} tone="#5f656d" arms={[[-10, -40, -14, -50], [12, -56 + point * 6, 30, -70 + point * 10]]}>
        <rect x={-24} y={-62} width={18} height={24} rx={2} fill="#e9e6df" />
        <rect x={-19} y={-64} width={8} height={4} fill="#5c6168" />
      </Worker>
      {/* One more arriving with the coffee tray. */}
      <Worker x={wx} y={1700} s={3.1} pose={wc < 1 ? 'walk' : 'stand'} phase={frame / 4} hat face={-1} tone="#8a9099" arms={[[-12, -36], [8, -36, -12, -38]]}>
        <rect x={-24} y={-44} width={30} height={8} rx={2} fill={cardboard(tod)} />
        {[0, 1, 2].map((k) => <rect key={k} x={-22 + k * 9} y={-54} width={7} height={10} rx={1.5} fill="#e4e1da" />)}
      </Worker>
      {/* Foreground: a cooler, a gang box, the yard's gravel. */}
      <rect x={-120} y={1800} width={260} height={140} rx={10} fill={tc(tod, '#5c6b73', '#3a454b', '#2e373c')} />
      <rect x={-120} y={1800} width={260} height={24} fill="#000" opacity={0.15} />
      <rect x={760} y={1830} width={360} height={160} rx={8} fill="#3a3f46" />
      <rect x={760} y={1830} width={360} height={26} fill="#000" opacity={0.2} />
      <rect x={-300} y={2080} width={1680} height={300} fill="#000" opacity={0.25} />
      {tod !== 'day' && <Glow x={540} y={1000} rx={300} ry={160} />}
    </g>
  );
}

export const TRADES2_SETS: SetDef[] = [
  { id: 'roofers_on_roof', tod: 'day', shots: [{ x: 560, y: 1120, z: 1.05, dx: 0.15, dz: 0.001 }, { x: 460, y: 860, z: 1.8, dx: 0.1 }, { x: 900, y: 1250, z: 1.5, dx: 0, dz: 0.0006 }], Draw: RoofersOnRoof },
  { id: 'concrete_pour', tod: 'day', shots: [{ x: 560, y: 1260, z: 1.05, dx: 0.15, dz: 0.001 }, { x: 820, y: 1460, z: 1.8, dx: -0.15 }, { x: 440, y: 1260, z: 1.6, dx: 0.15 }], Draw: ConcretePour },
  { id: 'site_trailer', tod: 'day', shots: [{ x: 560, y: 1140, z: 1.05, dx: 0.15, dz: 0.001 }, { x: 470, y: 1250, z: 1.8, dx: 0.1 }, { x: 200, y: 1120, z: 1.7, dx: 0.1 }], Draw: SiteTrailer },
  { id: 'van_doors_open', tod: 'day', shots: [{ x: 560, y: 1160, z: 1.05, dx: 0.15, dz: 0.001 }, { x: 720, y: 1330, z: 1.8, dx: -0.1 }, { x: 540, y: 1100, z: 1.5, dx: 0, dz: 0.0012 }], Draw: VanDoorsOpen },
  { id: 'window_install', tod: 'day', shots: [{ x: 560, y: 1200, z: 1.05, dx: 0.15, dz: 0.001 }, { x: 550, y: 1330, z: 1.6, dx: 0.1 }, { x: 450, y: 1350, z: 1.5, dx: -0.1 }], Draw: WindowInstall },
  { id: 'electrician_wiring', tod: 'day', shots: [{ x: 560, y: 1180, z: 1.05, dx: 0.15, dz: 0.001 }, { x: 640, y: 1130, z: 1.8, dx: -0.1 }, { x: 760, y: 1300, z: 1.5, dx: 0.1 }], Draw: ElectricianWiring },
  { id: 'kitchen_reno', tod: 'day', shots: [{ x: 560, y: 1220, z: 1.05, dx: 0.15, dz: 0.001 }, { x: 440, y: 1300, z: 1.5, dx: 0, dz: 0.0004 }, { x: 860, y: 1700, z: 1.7, dx: -0.1 }], Draw: KitchenReno },
  { id: 'fence_build', tod: 'day', shots: [{ x: 560, y: 1180, z: 1.05, dx: 0.15, dz: 0.001 }, { x: 920, y: 1320, z: 1.8, dx: 0.1 }, { x: 1060, y: 1340, z: 1.6, dx: -0.1 }], Draw: FenceBuild },
  { id: 'crew_morning', tod: 'day', shots: [{ x: 560, y: 1200, z: 1.05, dx: 0.15, dz: 0.001 }, { x: 560, y: 1420, z: 1.8, dx: 0, dz: 0.0006 }, { x: 420, y: 1440, z: 1.6, dx: 0, dz: 0.0006 }], Draw: CrewMorning },
];

