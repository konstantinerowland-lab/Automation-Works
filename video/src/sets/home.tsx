// Sets at the customer's home. Drawn in the street's look: flat shapes, muted greys from the palette,
// faceless people, one orange accent on whatever needs attention.
import { C } from '../theme';
import { Clock, Glow, Person, Wheel, hash, Win, wrap, type Tod } from '../World';
import type { SetDef, SetProps } from './types';
import { Alert, Clouds, DeskPhone, Figure, Room, Sky, Steam, StreetWindow, grass, wood } from './parts';

/** A backyard dug up for a retaining wall: trench, a half-built block wall, a mini excavator, the homeowner on the deck. */
function BackyardDig({ frame, pal, tod, t }: SetProps) {
  const lawn = grass(tod);
  const dirt = tod === 'day' ? '#6a5848' : '#3b3129';
  const dirtDark = tod === 'day' ? '#4c3f33' : '#2a231d';
  const block = tod === 'day' ? '#9a958c' : '#5d5a55';
  const arm = Math.sin(frame / 34) * 9;
  const scoop = Math.sin(frame / 34 - 0.6) * 14;
  // The worker carries a block from the pallet to the wall and back, on a loop.
  const cycle = (frame % 150) / 150;
  const carry = cycle < 0.5;
  const wx = carry ? 960 - cycle * 2 * 300 : 660 + (cycle - 0.5) * 2 * 300;
  const placed = 7 + Math.min(2, Math.floor(t / 60));
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={1000} />
      <Clouds pal={pal} frame={frame} y={260} />
      {/* Neighbours' roofs and the back fence. */}
      {[0, 1, 2, 3].map((k) => (
        <g key={k}>
          <rect x={-120 + k * 400} y={760 - (k % 2) * 50} width={300} height={260} fill={pal.far} />
          <path d={`M ${-140 + k * 400} ${760 - (k % 2) * 50} L ${30 + k * 400} ${640 - (k % 2) * 50} L ${200 + k * 400} ${760 - (k % 2) * 50} Z`} fill={pal.far} />
          <Win x={-60 + k * 400} y={820 - (k % 2) * 50} w={56} h={64} lit={hash(k + 5) < pal.lit} pal={pal} />
        </g>
      ))}
      <rect x={-300} y={940} width={1680} height={90} fill={pal.trunk} opacity={0.9} />
      {Array.from({ length: 36 }, (_, k) => <rect key={k} x={-300 + k * 48} y={930} width={40} height={100} fill={k % 2 ? pal.wall[2] : pal.wall[0]} opacity={0.55} />)}
      {/* The lawn. */}
      <rect x={-300} y={1030} width={1680} height={1300} fill={lawn} />
      {/* The back of the customer's house, with the deck where they stand. */}
      <rect x={-300} y={560} width={560} height={600} fill={pal.wall[1]} />
      <path d="M -320 560 L -20 400 L 280 560 Z" fill={pal.roof} />
      <Win x={-210} y={660} w={120} h={150} lit={pal.lamps} pal={pal} />
      <rect x={90} y={860} width={110} height={300} fill={pal.trim} />
      <rect x={100} y={870} width={90} height={150} fill={pal.glass} />
      <rect x={-300} y={1130} width={620} height={30} fill={pal.trunk} />
      {[0, 1, 2].map((k) => <rect key={k} x={300 + k * 26} y={1160 + k * 26} width={60} height={26} fill={pal.trunk} />)}
      {[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x={-280 + k * 110} y={1060} width={8} height={70} fill={pal.trunk} />)}
      <rect x={-300} y={1056} width={620} height={8} fill={pal.trunk} />
      <g transform="translate(200 1130) scale(3.1)"><Person x={0} y={0} pose="stand" phone face={1} tone="#7a8089" /></g>
      {/* The trench and the half-built retaining wall. */}
      <path d="M 380 1150 L 420 1330 L 1000 1330 L 1040 1150 Z" fill={dirtDark} />
      <path d="M 380 1150 L 420 1330 L 440 1330 L 404 1150 Z" fill="#000" opacity={0.25} />
      {Array.from({ length: 4 }, (_, r) => Array.from({ length: 6 }, (_, c) => {
        const i = r * 6 + c;
        if (i >= placed + 12) return null;
        return <rect key={i} x={432 + c * 92 + (r % 2) * 46} y={1290 - r * 40} width={88} height={36} rx={3} fill={block} stroke={dirtDark} strokeWidth={3} />;
      }))}
      {/* A string line with orange flags marks where the wall goes. */}
      <line x1={400} y1={1132} x2={1030} y2={1132} stroke={C.orange} strokeWidth={3} />
      {[420, 1010].map((x) => <rect key={x} x={x - 4} y={1100} width={8} height={60} fill="#b8ac94" />)}
      {[560, 720, 880].map((x) => <path key={x} d={`M ${x} 1132 l 16 6 l -16 8 z`} fill={C.orange} />)}
      {/* Dirt pile and the mini excavator. */}
      <path d="M 900 1160 Q 1040 980 1200 1060 Q 1300 1110 1380 1160 Z" fill={dirt} />
      <g transform="translate(900 1150)">
        <rect x={0} y={-36} width={210} height={36} rx={18} fill="#2a2d32" />
        {[30, 80, 130, 180].map((x) => <circle key={x} cx={x} cy={-18} r={11} fill="#4a4f57" />)}
        <rect x={30} y={-120} width={150} height={84} rx={10} fill="#c9a640" />
        <rect x={100} y={-190} width={86} height={76} rx={8} fill="#3a3f46" />
        <rect x={110} y={-180} width={60} height={50} fill={pal.glass} opacity={0.8} />
        <path d={`M 44 -100 L -60 ${-210 + arm} L -150 ${-70 + arm * 2}`} stroke="#c9a640" strokeWidth={22} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        <g transform={`rotate(${scoop} -150 ${-70 + arm * 2})`}><path d={`M -176 ${-80 + arm * 2} l 52 0 l -10 46 l -36 0 z`} fill="#8a7230" /></g>
      </g>
      {/* The pallet of blocks and the worker carrying one to the wall. */}
      <rect x={930} y={1270} width={150} height={16} fill={pal.trunk} />
      {[0, 1, 2].map((r) => [0, 1].map((c) => <rect key={`${r}${c}`} x={936 + c * 72} y={1232 - r * 38} width={68} height={36} rx={3} fill={block} stroke={dirtDark} strokeWidth={3} />))}
      <g transform={`translate(${wx} 1330) scale(2.7)`}>
        <Person x={0} y={0} pose="walk" phase={frame / 4} hat tone="#6f757e" face={carry ? -1 : 1} />
        {carry && <rect x={-16} y={-52} width={32} height={14} rx={2} fill={block} />}
      </g>
      {/* Wheelbarrow and a shovel stuck in the lawn. */}
      <g transform="translate(560 1420)">
        <path d="M 0 0 L 150 0 L 120 50 L 30 50 Z" fill="#5c6b73" />
        <circle cx={40} cy={66} r={18} fill="#2a2d32" />
        <path d="M 150 6 L 230 40" stroke="#3a3f46" strokeWidth={8} strokeLinecap="round" />
        <path d="M 20 0 Q 75 -40 130 0 Z" fill={dirt} />
      </g>
      <path d="M 300 1500 L 340 1330" stroke={pal.trunk} strokeWidth={8} />
      <path d="M 285 1500 l 30 0 l -6 46 l -20 0 z" fill="#5c6168" />
      {/* Foreground: spare blocks under a tarp, a garden bed and hedges close to the camera. */}
      <path d="M 700 1640 Q 820 1560 960 1600 Q 1060 1630 1100 1700 L 680 1700 Z" fill={tod === 'day' ? '#4f6f86' : '#2c3d4a'} />
      <path d="M 740 1640 l 60 10 m 40 -6 l 80 14" stroke="#3b566b" strokeWidth={5} />
      <rect x={-300} y={1700} width={1680} height={700} fill={pal.trunk} opacity={0.55} />
      {Array.from({ length: 9 }, (_, k) => <circle key={k} cx={-260 + k * 190} cy={1860 + (k % 2) * 30} r={90 + (k % 3) * 18} fill={pal.tree[k % 3]} />)}
      {Array.from({ length: 14 }, (_, k) => <path key={k} d={`M ${-200 + k * 110} 1540 q 6 -40 14 0 q 6 -30 12 0`} stroke={pal.tree[0]} strokeWidth={5} fill="none" />)}
      {tod !== 'day' && <Glow x={-150} y={740} rx={200} ry={160} o={0.6} />}
    </g>
  );
}


// ------------------------------------------------------------------ small pieces for the home sets

/** A colour for each time of day. */
const by = (tod: Tod, day: string, dusk: string, night: string) => (tod === 'day' ? day : tod === 'dusk' ? dusk : night);
const WATER = '#9db8cc';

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

/** The phone in a set-scale person's hand (x, y, s as for Figure): screen light, a scrolling feed, or a call. */
function HandPhone({ x, y, s, face = 1, frame, ring }: { x: number; y: number; s: number; face?: 1 | -1; frame: number; ring: boolean }) {
  const buzz = ring ? Math.sin(frame * 2.2) * 0.8 : 0;
  const px = x + 8 * face * s + buzz;
  const py = y - 62 * s;
  const id = `hp${Math.round(x)}_${Math.round(y)}`;
  const scroll = (frame * 0.22) % 8;
  return (
    <g>
      <circle cx={px} cy={py} r={30 * s} fill="url(#screenglow)" />
      {ring && <Rings x={px} y={py} frame={frame} r={9 * s} w={1.5 * s} />}
      <g transform={`translate(${px} ${py}) scale(${s})`}>
        <clipPath id={id}><rect x={-3.6} y={-6} width={7.2} height={12} rx={1} /></clipPath>
        <rect x={-4.5} y={-7} width={9} height={14} rx={1.8} fill="#0f1012" />
        <rect x={-3.6} y={-6} width={7.2} height={12} rx={1} fill={ring ? '#1d2430' : '#cfe6ff'} />
        {!ring && (
          <g clipPath={`url(#${id})`}>
            {[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x={-2.7} y={-6 + k * 4 - scroll} width={k % 2 ? 5.4 : 3.6} height={k % 2 ? 1.4 : 2.4} rx={0.6} fill={k % 2 ? '#8aa0b8' : '#5f7690'} />)}
          </g>
        )}
        {ring && <rect x={-2.4} y={-4} width={4.8} height={1.2} rx={0.6} fill="#c9ccd1" />}
        {ring && <rect x={-2.6} y={2.2} width={5.2} height={2.2} rx={1.1} fill={C.orange} />}
      </g>
    </g>
  );
}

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

/** A drip: it swells at (x, y0), lets go and falls to y1, and leaves a ripple there. */
function Drip({ x, y0, y1, frame, period = 46, off = 0, r = 6, ripple = 36 }: { x: number; y0: number; y1: number; frame: number; period?: number; off?: number; r?: number; ripple?: number }) {
  const q = ((frame + off) % period) / period;
  const hang = 0.5;
  const g = q / hang;
  const f = (q - hang) / (1 - hang);
  const rq = q < 0.4 ? q / 0.4 : -1;
  return (
    <g>
      {q < hang
        ? <ellipse cx={x} cy={y0 + r * g} rx={r * (0.5 + 0.5 * g)} ry={r * (0.6 + 0.7 * g)} fill={WATER} />
        : <ellipse cx={x} cy={y0 + r + (y1 - y0 - r) * f * f} rx={r * 0.75} ry={r * 1.4} fill={WATER} />}
      {rq >= 0 && ripple > 0 && <ellipse cx={x} cy={y1} rx={ripple * (0.25 + rq)} ry={ripple * 0.2 * (0.25 + rq)} fill="none" stroke={WATER} strokeWidth={3} opacity={1 - rq} />}
      {rq >= 0 && rq < 0.6 && ripple > 0 && [-1, 1].map((d) => <circle key={d} cx={x + d * rq * 26} cy={y1 - 18 * Math.sin(rq * Math.PI / 0.6)} r={3} fill={WATER} opacity={1 - rq} />)}
    </g>
  );
}

/** A plain bucket standing on the floor; x = its middle, y = the floor. The water's surface is at y - h + 4. */
function Bucket({ x, y, w = 150, h = 120, tod }: { x: number; y: number; w?: number; h?: number; tod: Tod }) {
  const c = by(tod, '#5c6b73', '#344048', '#283137');
  return (
    <g>
      <path d={`M ${x - w / 2} ${y - h} L ${x + w / 2} ${y - h} L ${x + w / 2 - 14} ${y} L ${x - w / 2 + 14} ${y} Z`} fill={c} />
      <ellipse cx={x} cy={y - h} rx={w / 2} ry={10} fill="#1d2025" />
      <ellipse cx={x} cy={y - h + 4} rx={w / 2 - 8} ry={6} fill={WATER} opacity={0.8} />
      <rect x={x - w / 2 - 2} y={y - h - 2} width={w + 4} height={8} rx={4} fill={c} />
      <path d={`M ${x - w / 2 + 4} ${y - h + 6} Q ${x} ${y - h - 70} ${x + w / 2 - 4} ${y - h + 6}`} stroke="#2a2d32" strokeWidth={4} fill="none" />
      <rect x={x - w / 2 + 10} y={y - h + 30} width={w - 20} height={5} fill="#000" opacity={0.15} />
    </g>
  );
}

/** A taped cardboard box; (x, y) = its bottom-left corner. */
function Box({ x, y, w, h, tod, label = true }: { x: number; y: number; w: number; h: number; tod: Tod; label?: boolean }) {
  const c = by(tod, '#a38a68', '#5f513f', '#463c30');
  return (
    <g>
      <rect x={x} y={y - h} width={w} height={h} fill={c} />
      <rect x={x} y={y - h} width={w} height={Math.max(6, h * 0.08)} fill="#000" opacity={0.12} />
      <rect x={x + w / 2 - 6} y={y - h} width={12} height={h * 0.45} fill="#c9b48f" opacity={0.7} />
      {label && <rect x={x + w * 0.12} y={y - h * 0.4} width={w * 0.28} height={h * 0.14} fill="#e4e1da" opacity={0.45} />}
      <rect x={x + w - 6} y={y - h} width={6} height={h} fill="#000" opacity={0.12} />
    </g>
  );
}

/** A potted plant on the floor (y), its leaves swaying a little. */
function Plant({ x, y, s = 1, frame, tod, i = 0 }: { x: number; y: number; s?: number; frame: number; tod: Tod; i?: number }) {
  const leaf = by(tod, '#5d6f62', '#2c3530', '#222926');
  const leaf2 = by(tod, '#4f6155', '#252d29', '#1c2220');
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {Array.from({ length: 7 }, (_, k) => {
        const a = -70 + k * 23 + Math.sin(frame / 45 + i + k) * 3;
        return <ellipse key={k} cx={0} cy={-120} rx={14} ry={52} fill={k % 2 ? leaf : leaf2} transform={`rotate(${a} 0 -50)`} />;
      })}
      <path d="M -36 -56 L 36 -56 L 28 0 L -28 0 Z" fill={by(tod, '#7a6a58', '#4a4037', '#352e28')} />
      <rect x={-40} y={-62} width={80} height={10} rx={3} fill={by(tod, '#6b5d4e', '#40372f', '#2e2823')} />
    </g>
  );
}

/** Floor boards running away from the camera: lines that spread out lower down. */
function Boards({ y, tod }: { y: number; tod: Tod }) {
  return (
    <g>
      {Array.from({ length: 11 }, (_, k) => <rect key={k} x={-300} y={y + 30 + k * 46 + k * k * 6} width={1680} height={3} fill="#000" opacity={tod === 'day' ? 0.1 : 0.16} />)}
    </g>
  );
}

/** The ceiling line of a room (everything above it a shade darker), with crown moulding. */
function Ceiling({ y = 560, tod }: { y?: number; tod: Tod }) {
  return (
    <g>
      <rect x={-300} y={-400} width={1680} height={y + 400} fill="#000" opacity={tod === 'day' ? 0.12 : 0.22} />
      <rect x={-300} y={y} width={1680} height={14} fill="#fff" opacity={tod === 'day' ? 0.14 : 0.06} />
      <rect x={-300} y={y + 14} width={1680} height={6} fill="#000" opacity={0.12} />
    </g>
  );
}

// ------------------------------------------------------------------ the sets

/** Someone on the couch in the living room scrolling their phone, the TV glowing. */
function CouchPhone({ frame, pal, tod, fx }: SetProps) {
  const ring = fx === 'ring';
  const F = 1400;
  const lit = tod !== 'day';
  const couch = by(tod, '#6d7682', '#3e444c', '#33383f');
  const couchDark = by(tod, '#606873', '#353a41', '#2b3035');
  const scene = Math.floor(frame / 45) % 4;
  const tvCols = ['#7f9fc4', '#8faa8c', '#b8a283', '#8790bf'];
  const flick = 0.8 + 0.2 * Math.sin(frame / 4) * Math.sin(frame / 11);
  const spill = (tod === 'day' ? 0.05 : tod === 'dusk' ? 0.1 : 0.15) * flick;
  const sway = Math.sin(frame / 50) * 6;
  return (
    <g>
      <defs>
        <radialGradient id="homeTvSpill"><stop offset="0" stopColor="#9fd0ff" stopOpacity="0.3" /><stop offset="0.6" stopColor="#9fd0ff" stopOpacity="0.12" /><stop offset="1" stopColor="#9fd0ff" stopOpacity="0" /></radialGradient>
      </defs>
      <Room pal={pal} wall={pal.wall[2]} floor={F} floorFill={wood(tod)} />
      <Boards y={F} tod={tod} />
      <Ceiling tod={tod} />
      {/* The ceiling fan, turning. */}
      <rect x={537} y={574} width={6} height={50} fill="#2a2d32" />
      <rect x={540 - 250 * Math.abs(Math.cos(frame / 6))} y={624} width={500 * Math.abs(Math.cos(frame / 6))} height={8} rx={4} fill="#3a3f46" />
      <rect x={540 - 250 * Math.abs(Math.sin(frame / 6))} y={628} width={500 * Math.abs(Math.sin(frame / 6))} height={8} rx={4} fill="#3a3f46" />
      <ellipse cx={540} cy={630} rx={34} ry={16} fill="#2a2d32" />
      {/* The window behind the couch, curtains either side. */}
      <StreetWindow x={250} y={650} w={340} h={350} pal={pal} frame={frame} tod={tod} van={{ kind: 'car', tint: '#9aa0a8' }} />
      <rect x={200} y={612} width={440} height={10} rx={5} fill="#2f3338" />
      <path d={`M 196 620 L 252 620 Q ${262 + sway} 850 ${250 + sway} 1080 L 206 1080 Z`} fill={by(tod, '#8a8378', '#4a453f', '#3a3632')} />
      <path d={`M 588 620 L 644 620 L ${634 - sway} 1080 L ${590 - sway} 1080 Q ${578 - sway} 850 588 620 Z`} fill={by(tod, '#8a8378', '#4a453f', '#3a3632')} />
      {/* A bookcase, a wall clock, a shelf over the TV. */}
      <rect x={-300} y={880} width={250} height={520} fill={by(tod, '#6b5d4e', '#3c342d', '#2c2622')} />
      {[0, 1, 2, 3].map((r) => (
        <g key={r}>
          <rect x={-290} y={1000 + r * 120} width={230} height={8} fill="#000" opacity={0.25} />
          {Array.from({ length: 7 }, (_, k) => <rect key={k} x={-284 + k * 30} y={1000 + r * 120 - 70 - (hash(r * 9 + k) * 24)} width={24} height={70 + hash(r * 9 + k) * 24} fill={['#7d6a55', '#5b6c7a', '#8b7b5e', '#4f5f6c', '#9a8d74', '#6b5a48'][(r + k) % 6]} opacity={0.85} />)}
        </g>
      ))}
      <Clock x={60} y={760} r={40} frame={frame} />
      <rect x={820} y={950} width={290} height={10} fill="#2f3338" />
      {[0, 1, 2, 3, 4].map((k) => <rect key={k} x={840 + k * 26} y={890 + (k % 2) * 8} width={22} height={60 - (k % 2) * 8} fill={['#7d6a55', '#5b6c7a', '#8b7b5e', '#4f5f6c', '#9a8d74'][k]} />)}
      <rect x={1020} y={910} width={40} height={40} rx={4} fill="#7a6a58" />
      {[0, 1, 2].map((k) => <ellipse key={k} cx={1040 + (k - 1) * 16} cy={890 - (k % 2) * 10} rx={9} ry={24} fill={pal.tree[k]} transform={`rotate(${(k - 1) * 30 + Math.sin(frame / 40 + k) * 4} 1040 910)`} />)}
      {/* Floor lamp. */}
      {lit && <Glow x={80} y={980} rx={260} ry={240} o={0.9} />}
      <rect x={77} y={1000} width={6} height={400} fill="#2a2d32" />
      <ellipse cx={80} cy={1398} rx={40} ry={8} fill="#2a2d32" />
      <path d="M 30 1004 L 130 1004 L 112 928 L 48 928 Z" fill={lit ? '#e9cf94' : '#cfc8b8'} />
      {/* The TV on its console, showing something. */}
      <rect x={780} y={1310} width={360} height={90} fill={by(tod, '#5a5048', '#3a332d', '#2c2622')} />
      {[0, 1, 2].map((k) => <rect key={k} x={790 + k * 116} y={1322} width={108} height={66} fill="#000" opacity={0.12} />)}
      <rect x={945} y={1280} width={30} height={32} fill="#16171a" />
      <rect x={800} y={1078} width={320} height={206} rx={6} fill="#16171a" />
      <clipPath id="homeTv"><rect x={812} y={1090} width={296} height={182} /></clipPath>
      <g clipPath="url(#homeTv)" opacity={flick}>
        <rect x={812} y={1090} width={296} height={182} fill={tvCols[scene]} />
        <rect x={812} y={1210 - scene * 12} width={296} height={80} fill="#000" opacity={0.22} />
        <circle cx={830 + ((frame * 1.6) % 300)} cy={1150 + scene * 14} r={26 + scene * 6} fill="#fff" opacity={0.25} />
        <rect x={812 + ((frame * 0.8) % 340) - 40} y={1170} width={60} height={60} fill="#000" opacity={0.18} />
      </g>
      <ellipse cx={960} cy={1180} rx={260} ry={200} fill="url(#screenglow)" opacity={0.6 + 0.4 * flick} />
      {/* The couch and the person on it, phone in hand. */}
      <rect x={170} y={1180} width={520} height={140} rx={22} fill={couch} />
      <rect x={190} y={1196} width={230} height={108} rx={18} fill={couchDark} />
      <rect x={440} y={1196} width={230} height={108} rx={18} fill={couchDark} />
      <rect x={180} y={1300} width={500} height={50} rx={12} fill={couchDark} />
      <rect x={150} y={1345} width={560} height={40} rx={8} fill={couch} />
      <rect x={168} y={1383} width={14} height={17} fill="#2a2d32" />
      <rect x={680} y={1383} width={14} height={17} fill="#2a2d32" />
      <rect x={130} y={1240} width={70} height={145} rx={24} fill={couch} />
      <rect x={660} y={1240} width={70} height={145} rx={24} fill={couch} />
      <rect x={585} y={1250} width={60} height={56} rx={14} fill="#9a8d74" transform="rotate(-12 615 1278)" />
      <path d="M 130 1260 Q 160 1240 200 1262 L 196 1350 Q 170 1336 136 1350 Z" fill="#8a8378" opacity={0.9} />
      <Figure x={360} y={F} s={3.4} pose="sit" tone="#7a8089" face={1} />
      <HandPhone x={360} y={F} s={3.4} face={1} frame={frame} ring={ring} />
      <rect x={60} y={F + 2} width={940} height={20} rx={8} fill={by(tod, '#6b6460', '#3d3936', '#2f2c2a')} />
      {/* The TV's light on the room. */}
      <ellipse cx={760} cy={1200} rx={700} ry={460} fill="url(#homeTvSpill)" opacity={spill * 5} />
      {/* Coffee table in front. */}
      <rect x={220} y={1530} width={500} height={18} rx={4} fill={by(tod, '#5a5048', '#3a332d', '#2c2622')} />
      <rect x={240} y={1548} width={14} height={100} fill="#2f2a25" />
      <rect x={686} y={1548} width={14} height={100} fill="#2f2a25" />
      <rect x={240} y={1610} width={460} height={8} fill="#2f2a25" />
      {[0, 1, 2].map((k) => <rect key={k} x={300 + k * 6} y={1598 - k * 6} width={150} height={6} fill={['#c9c6bd', '#8a9aa8', '#b8ac94'][k]} />)}
      <rect x={290} y={1488} width={42} height={42} rx={6} fill="#d9d4ca" />
      <path d="M 332 1496 q 18 4 0 26" stroke="#d9d4ca" strokeWidth={6} fill="none" />
      <Steam x={300} y={1484} frame={frame} n={2} h={50} />
      <path d="M 470 1530 Q 500 1490 540 1490 Q 580 1490 610 1530 Z" fill="#b8ac94" />
      {[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={495 + k * 22} cy={1494 - (k % 2) * 8} r={10} fill="#e4dcc6" />)}
      <rect x={630} y={1520} width={70} height={10} rx={4} fill="#26292e" />
      {/* Foreground: an armchair's back and a big plant. */}
      <rect x={-340} y={1660} width={600} height={760} rx={90} fill={by(tod, '#4a525c', '#262b31', '#1d2126')} />
      <rect x={-340} y={1700} width={560} height={40} rx={20} fill="#000" opacity={0.15} />
      <rect x={340} y={1690} width={620} height={30} rx={10} fill={by(tod, '#6b6460', '#3d3936', '#2f2c2a')} />
      <Plant x={960} y={2160} s={2.4} frame={frame} tod={tod} i={3} />
      <rect x={-300} y={1700} width={1680} height={620} fill="url(#shade)" opacity={0.7} />
    </g>
  );
}

/** Someone at the kitchen table with a laptop, papers and coffee. */
function KitchenTable({ frame, pal, tod, fx, t }: SetProps) {
  const ring = fx === 'ring';
  const F = 1420;
  const lit = tod !== 'day';
  const cab = by(tod, '#8a8378', '#4a453f', '#3a3632');
  const hot = Math.floor(t / 20) % 4;
  const breathe = 1 + 0.04 * Math.sin(frame / 14);
  const swing = Math.sin(frame / 55) * 2;
  return (
    <g>
      <Room pal={pal} wall={pal.wall[3]} floor={F} floorFill={wood(tod)} />
      <Boards y={F} tod={tod} />
      <Ceiling tod={tod} />
      {/* The fridge. */}
      <rect x={-240} y={1060} width={270} height={360} rx={12} fill={by(tod, '#c3c6c9', '#5d6268', '#4a4e54')} />
      <rect x={-240} y={1170} width={270} height={5} fill="#000" opacity={0.2} />
      <rect x={10} y={1080} width={8} height={70} rx={4} fill="#7a8089" />
      <rect x={10} y={1190} width={8} height={110} rx={4} fill="#7a8089" />
      {[0, 1, 2].map((k) => <rect key={k} x={-200 + k * 60} y={1210 + (k % 2) * 30} width={34} height={44} fill={['#e4e1da', '#b8ac94', '#9aa6b4'][k]} transform={`rotate(${(k - 1) * 6} ${-183 + k * 60} 1232)`} />)}
      {/* Wall clock and the pendant light over the table. */}
      <Clock x={560} y={840} r={40} frame={frame} />
      <rect x={450} y={572} width={40} height={10} rx={3} fill="#2a2d32" />
      <g transform={`rotate(${swing} 470 580)`}>
        <rect x={468} y={580} width={4} height={390} fill="#2a2d32" />
        {lit && <Glow x={470} y={1060} rx={300} ry={220} o={0.9} />}
        <path d="M 420 1010 L 520 1010 L 494 960 L 446 960 Z" fill="#2f3338" />
        <ellipse cx={470} cy={1012} rx={30} ry={7} fill={lit ? '#fff0c4' : '#8d9297'} />
      </g>
      {/* The kitchen counter, sink, window and cupboards. */}
      <StreetWindow x={820} y={800} w={240} h={260} pal={pal} frame={frame} tod={tod} van={{ kind: 'van', tint: '#d9dcdf' }} />
      <rect x={1100} y={770} width={300} height={240} fill={cab} />
      <rect x={1240} y={770} width={4} height={240} fill="#000" opacity={0.2} />
      {[1210, 1260].map((x) => <rect key={x} x={x} y={960} width={6} height={30} rx={3} fill="#2f3338" />)}
      <rect x={780} y={1100} width={600} height={170} fill={by(tod, '#a6a9a6', '#55585a', '#414446')} />
      {Array.from({ length: 4 }, (_, r) => <rect key={r} x={780} y={1100 + r * 42} width={600} height={2} fill="#000" opacity={0.15} />)}
      {Array.from({ length: 12 }, (_, c) => <rect key={c} x={780 + c * 52} y={1100} width={2} height={170} fill="#000" opacity={0.15} />)}
      <rect x={760} y={1268} width={640} height={20} fill={by(tod, '#7a756d', '#45413c', '#35322e')} />
      <rect x={780} y={1288} width={600} height={132} fill={cab} />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={786 + k * 150} y={1296} width={142} height={116} fill="#000" opacity={0.08} />)}
      {[0, 1, 2, 3].map((k) => <rect key={k} x={846 + k * 150} y={1306} width={24} height={5} rx={2.5} fill="#2f3338" />)}
      <path d="M 900 1268 L 900 1196 Q 900 1176 924 1176 L 944 1176 L 944 1188" stroke="#9aa0a6" strokeWidth={9} fill="none" strokeLinecap="round" />
      <rect x={1130} y={1210} width={70} height={58} rx={14} fill={by(tod, '#6c7a88', '#3a434c', '#2d343b')} />
      <path d="M 1200 1222 q 20 6 4 30" stroke="#2f3338" strokeWidth={6} fill="none" />
      <rect x={1250} y={1150} width={80} height={118} rx={6} fill="#2f3338" />
      <rect x={1262} y={1222} width={56} height={30} fill="#16171a" />
      {/* Chair, the person, and the table with a laptop, papers, coffee and a phone. */}
      <rect x={196} y={1160} width={14} height={260} rx={5} fill={by(tod, '#5a5048', '#3a332d', '#2c2622')} />
      <rect x={196} y={1325} width={110} height={12} rx={4} fill={by(tod, '#5a5048', '#3a332d', '#2c2622')} />
      <rect x={292} y={1337} width={12} height={83} fill={by(tod, '#5a5048', '#3a332d', '#2c2622')} />
      <Figure x={262} y={F} s={3.4} pose="sit" tone="#7a8089" face={1} />
      <ellipse cx={420} cy={1230} rx={160} ry={120} fill="url(#screenglow)" />
      <rect x={350} y={1282} width={130} height={9} rx={3} fill="#3a3f46" />
      <rect x={362} y={1188} width={112} height={96} rx={6} fill="#2a2d32" />
      <rect x={369} y={1195} width={98} height={82} rx={3} fill="#e4e8ec" />
      {[0, 1, 2, 3].map((k) => (
        <g key={k}>
          <rect x={373} y={1212 + k * 16} width={90} height={13} rx={2} fill={k === hot ? '#cfdcea' : '#f4f6f8'} />
          <rect x={377} y={1216 + k * 16} width={30 + (k % 2) * 16} height={5} rx={2} fill="#6f7f90" />
        </g>
      ))}
      <rect x={369} y={1195} width={98} height={12} fill="#cfd5dc" />
      <rect x={300} y={1290} width={460} height={14} rx={3} fill={by(tod, '#7a6a58', '#4a4037', '#352e28')} />
      <rect x={318} y={1304} width={14} height={116} fill={by(tod, '#5a4c3e', '#3a3029', '#2a231e')} />
      <rect x={728} y={1304} width={14} height={116} fill={by(tod, '#5a4c3e', '#3a3029', '#2a231e')} />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={500 + k * 3} y={1284 - k * 4} width={96} height={4} fill={k % 2 ? '#e4e1da' : '#f2eee6'} />)}
      <path d="M 612 1290 L 690 1290 L 694 1342 L 640 1336 Z" fill="#f2eee6" opacity={0.9} />
      <rect x={604} y={1284} width={50} height={6} fill="#b8ac94" />
      <FlatPhone x={510} y={1268} frame={frame} ring={ring} />
      <rect x={680} y={1246} width={36} height={44} rx={6} fill="#d9d4ca" />
      <path d="M 716 1254 q 16 4 0 26" stroke="#d9d4ca" strokeWidth={6} fill="none" />
      <Steam x={688} y={1242} frame={frame} n={2} h={56} />
      {/* The dog asleep under the counter. */}
      <g transform="translate(-150 60)">
      <ellipse cx={1000} cy={1478} rx={140} ry={24} fill={by(tod, '#6b6460', '#3d3936', '#2f2c2a')} />
      <ellipse cx={1000} cy={1454} rx={86 * breathe} ry={30 * breathe} fill={by(tod, '#8a7f72', '#4a443d', '#37322d')} />
      <circle cx={1080} cy={1450} r={24} fill={by(tod, '#8a7f72', '#4a443d', '#37322d')} />
      <ellipse cx={1092} cy={1440} rx={10} ry={18} fill={by(tod, '#6f655a', '#3b362f', '#2b2722')} transform="rotate(30 1092 1440)" />
      </g>
      {/* Foreground: the end of the island, a fruit bowl and herbs. */}
      <rect x={-300} y={1720} width={1680} height={600} fill={by(tod, '#5c5650', '#34302c', '#282522')} />
      {[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x={-290 + k * 280} y={1760} width={270} height={560} fill="#000" opacity={0.08} />)}
      <rect x={-300} y={1700} width={1680} height={30} fill={by(tod, '#7a756d', '#45413c', '#35322e')} />
      <path d="M 120 1700 Q 230 1790 340 1700 Z" fill="#c9c6bd" />
      {[0, 1, 2, 3].map((k) => <circle key={k} cx={170 + k * 40} cy={1682 - (k % 2) * 16} r={24} fill={['#a7a35c', '#9a6f5c', '#b8a06a', '#7f8f5c'][k]} />)}
      <rect x={520} y={1640} width={130} height={60} rx={6} fill="#d9d4ca" opacity={0.85} />
      <rect x={530} y={1630} width={110} height={14} rx={4} fill="#b8ac94" />
      <Plant x={880} y={1700} s={0.9} frame={frame} tod={tod} i={2} />
      <rect x={-300} y={1600} width={1680} height={720} fill="url(#shade)" opacity={0.6} />
    </g>
  );
}

/** Someone in bed at night, lit by their phone. */
function BedPhone({ frame, pal, tod, fx }: SetProps) {
  const ring = fx === 'ring';
  const F = 1420;
  const wall = by(tod, '#6c7178', '#2a2d33', '#1c1e23');
  const sway = Math.sin(frame / 50) * 8;
  const breathe = 1 + 0.05 * Math.sin(frame / 16);
  const glowO = tod === 'day' ? 0.35 : 1;
  const sheet = by(tod, '#c9ccd1', '#5c6168', '#40444a');
  const frameC = by(tod, '#6a5a4c', '#3a322b', '#2a241f');
  return (
    <g>
      <defs>
        <radialGradient id="homeBedGlow"><stop offset="0" stopColor="#9fd0ff" stopOpacity="0.34" /><stop offset="0.5" stopColor="#9fd0ff" stopOpacity="0.1" /><stop offset="1" stopColor="#9fd0ff" stopOpacity="0" /></radialGradient>
        <clipPath id="homeBedWin"><rect x={640} y={720} width={300} height={300} /></clipPath>
      </defs>
      <Room pal={pal} wall={wall} floor={F} floorFill={wood(tod)} />
      <Boards y={F} tod={tod} />
      {/* The window: night sky, stars, the moon, the rooftops across the street. */}
      <g clipPath="url(#homeBedWin)">
        <rect x={640} y={720} width={300} height={300} fill="url(#sky)" />
        {pal.stars > 0 && Array.from({ length: 14 }, (_, k) => <circle key={k} cx={650 + hash(k + 31) * 280} cy={730 + hash(k + 57) * 170} r={2} fill="#fff" opacity={pal.stars * (0.3 + 0.4 * Math.sin(frame / 10 + k))} />)}
        {tod !== 'day' && <circle cx={880} cy={780} r={26} fill="#e9e4d6" opacity={0.85} />}
        {[0, 1, 2, 3].map((k) => <rect key={k} x={630 + k * 84} y={900 - (k % 2) * 40} width={74} height={200} fill={pal.far} />)}
        {[0, 1, 2].map((k) => <rect key={k} x={650 + k * 100} y={940} width={14} height={18} fill={hash(k + 70) < pal.lit ? '#e9cf94' : pal.glass} />)}
      </g>
      <rect x={630} y={710} width={320} height={320} fill="none" stroke="#2f3338" strokeWidth={20} />
      <rect x={786} y={720} width={8} height={300} fill="#2f3338" />
      <rect x={590} y={680} width={400} height={10} rx={5} fill="#2a2d32" />
      <path d={`M 590 686 L 660 686 Q ${672 + sway} 900 ${652 + sway} 1110 L 596 1110 Z`} fill={by(tod, '#7b8794', '#353c44', '#262b31')} />
      <path d={`M 920 686 L 990 686 L ${984 - sway} 1110 L ${928 - sway} 1110 Q ${906 - sway} 900 920 686 Z`} fill={by(tod, '#7b8794', '#353c44', '#262b31')} />
      <Ceiling tod={tod} />
      <rect x={490} y={560} width={60} height={14} rx={7} fill={by(tod, '#d9d4ca', '#5c5850', '#45423c')} />
      <g transform="translate(150 0)">
      {/* A picture over the bed. */}
      <rect x={200} y={860} width={220} height={150} fill="#2f3338" />
      <rect x={212} y={872} width={196} height={126} fill={by(tod, '#8a9aa8', '#3c454e', '#2b3238')} />
      <path d="M 212 998 L 280 930 L 330 970 L 370 940 L 408 998 Z" fill={by(tod, '#6c7a88', '#2f363e', '#23292e')} />
      {/* The nightstand: a clock, a glass of water, a lamp that is off. */}
      <rect x={-160} y={1270} width={180} height={150} fill={frameC} />
      <rect x={-150} y={1300} width={160} height={4} fill="#000" opacity={0.3} />
      <rect x={-80} y={1318} width={24} height={6} rx={3} fill="#000" opacity={0.4} />
      <rect x={-140} y={1238} width={70} height={32} rx={4} fill="#16171a" />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={-134 + k * 16 + (k > 1 ? 6 : 0)} y={1246} width={10} height={16} rx={1} fill="#6f9a9a" opacity={0.55} />)}
      {Math.floor(frame / 15) % 2 === 0 && <g><circle cx={-105} cy={1250} r={1.6} fill="#6f9a9a" /><circle cx={-105} cy={1258} r={1.6} fill="#6f9a9a" /></g>}
      <rect x={-40} y={1236} width={22} height={34} rx={3} fill="#c9d2da" opacity={0.5} />
      <rect x={-10} y={1150} width={6} height={120} fill="#2a2d32" />
      <path d="M -40 1160 L 26 1160 L 14 1110 L -28 1110 Z" fill={by(tod, '#cfc8b8', '#5c5850', '#45423c')} />
      {/* The bed, the person sitting up against the pillows, the blanket over their legs. */}
      <rect x={30} y={1050} width={66} height={350} rx={24} fill={frameC} />
      <rect x={90} y={1272} width={770} height={64} rx={10} fill={sheet} />
      <rect x={100} y={1222} width={140} height={56} rx={24} fill={by(tod, '#d9dcdf', '#6e737a', '#4c5057')} />
      <rect x={96} y={1170} width={56} height={110} rx={24} fill={by(tod, '#cfd2d6', '#666b72', '#474b52')} transform="rotate(-10 124 1225)" />
      <ellipse cx={330} cy={1180} rx={380 * glowO} ry={320 * glowO} fill="url(#homeBedGlow)" />
      <Figure x={190} y={1375} s={3.4} pose="sit" tone="#7a8089" face={1} />
      <HandPhone x={190} y={1375} s={3.4} face={1} frame={frame} ring={ring} />
      <path d="M 150 1262 Q 230 1258 262 1224 Q 300 1190 350 1224 Q 384 1262 460 1262 L 870 1262 Q 884 1300 870 1350 L 150 1350 Z" fill={by(tod, '#7b8794', '#3c444d', '#2c333b')} />
      <path d="M 460 1276 L 860 1276" stroke="#000" strokeWidth={4} opacity={0.15} />
      {/* The cat asleep on the end of the bed. */}
      <g transform={`translate(720 1262) scale(1 ${breathe})`}>
        <ellipse cx={0} cy={-22} rx={56} ry={24} fill={by(tod, '#5a5f66', '#2e3237', '#212428')} />
        <circle cx={46} cy={-30} r={17} fill={by(tod, '#5a5f66', '#2e3237', '#212428')} />
        <path d="M 36 -44 l 4 -14 l 8 10 z M 52 -44 l 6 -13 l 5 12 z" fill={by(tod, '#5a5f66', '#2e3237', '#212428')} />
        <path d="M -54 -14 q -30 10 -10 22" stroke={by(tod, '#5a5f66', '#2e3237', '#212428')} strokeWidth={9} fill="none" strokeLinecap="round" />
      </g>
      <rect x={80} y={1336} width={790} height={44} rx={6} fill={frameC} />
      <rect x={96} y={1380} width={16} height={40} fill={frameC} />
      <rect x={840} y={1380} width={16} height={40} fill={frameC} />
      <rect x={850} y={1220} width={34} height={200} rx={10} fill={frameC} />
      {/* The floor: a rug, slippers, a dresser close to the camera. */}
      <rect x={60} y={F + 4} width={900} height={22} rx={8} fill={by(tod, '#6b6460', '#2f2c2a', '#242120')} />
      <ellipse cx={330} cy={F + 40} rx={34} ry={10} fill={by(tod, '#8a9aa8', '#3c454e', '#2b3238')} />
      <ellipse cx={380} cy={F + 44} rx={34} ry={10} fill={by(tod, '#8a9aa8', '#3c454e', '#2b3238')} />
      </g>
      {/* Close to the camera: a laundry basket, clothes on the floor, the top of a dresser. */}
      <path d="M 20 1560 L 280 1560 L 260 1740 L 40 1740 Z" fill={by(tod, '#8a7f72', '#3d3833', '#2c2925')} />
      {Array.from({ length: 6 }, (_, k) => <rect key={k} x={36 + k * 40} y={1590} width={20} height={130} rx={6} fill="#000" opacity={0.15} />)}
      <path d="M 20 1566 Q 80 1500 150 1540 Q 220 1490 290 1566 Z" fill={by(tod, '#9aa6b4', '#454c55', '#30363d')} />
      <path d="M 300 1760 Q 360 1700 440 1730 Q 520 1710 560 1770 Z" fill={by(tod, '#7b8794', '#353c44', '#262b31')} />
      <rect x={620} y={1700} width={800} height={700} rx={10} fill={frameC} />
      <rect x={610} y={1686} width={820} height={24} rx={4} fill={by(tod, '#7a6a58', '#3a322b', '#2a241f')} />
      {[0, 1].map((k) => <rect key={k} x={650} y={1760 + k * 200} width={760} height={6} fill="#000" opacity={0.25} />)}
      {[0, 1].map((k) => <rect key={k} x={980} y={1820 + k * 200} width={60} height={10} rx={5} fill="#000" opacity={0.35} />)}
      {[0, 1, 2].map((k) => <rect key={k} x={700 + k * 24} y={1610 - k * 10} width={20} height={76 + k * 10} fill={['#7d6a55', '#5b6c7a', '#8b7b5e'][k]} opacity={0.75} />)}
      <rect x={830} y={1600} width={90} height={86} fill="#2f3338" />
      <rect x={840} y={1610} width={70} height={66} fill={by(tod, '#8a9aa8', '#3c454e', '#2b3238')} />
      <circle cx={1040} cy={1660} r={26} fill={by(tod, '#b8ac94', '#57524a', '#433f39')} />
      <rect x={-300} y={1600} width={1680} height={720} fill="url(#shade)" opacity={0.8} />
    </g>
  );
}

/** A kitchen sink dripping into a bucket, the cabinet open underneath. */
function LeakySink({ frame, pal, tod, fx }: SetProps) {
  const ring = fx === 'ring';
  const F = 1500;
  const cab = by(tod, '#8a8378', '#4a453f', '#3a3632');
  const cabDark = by(tod, '#776f64', '#3d3934', '#2f2c29');
  const pvc = by(tod, '#d2cfc6', '#7d7b75', '#5e5c58');
  const steel = by(tod, '#9aa0a6', '#5c6168', '#464a50');
  return (
    <g>
      <rect x={-300} y={-400} width={1680} height={F + 400} fill={pal.wall[3]} />
      {/* Window over the sink with a valance; cupboards either side. */}
      <StreetWindow x={340} y={440} w={420} h={340} pal={pal} frame={frame} tod={tod} van={{ kind: 'car', tint: '#9aa0a8' }} />
      <rect x={320} y={408} width={460} height={44} rx={6} fill={by(tod, '#8a9aa8', '#3c454e', '#2b3238')} />
      <rect x={320} y={790} width={460} height={14} fill={pal.trim} />
      {[[-300, 280], [820, 1380]].map(([a, b]) => (
        <g key={a}>
          <rect x={a} y={360} width={b - a} height={400} fill={cab} />
          {Array.from({ length: Math.ceil((b - a) / 150) }, (_, k) => <rect key={k} x={a + 8 + k * 150} y={370} width={140} height={380} fill="#000" opacity={0.07} />)}
          {Array.from({ length: Math.ceil((b - a) / 150) }, (_, k) => <rect key={k} x={a + 120 + k * 150} y={700} width={6} height={36} rx={3} fill="#2f3338" />)}
        </g>
      ))}
      {/* Backsplash tiles and the counter. */}
      <rect x={-300} y={804} width={1680} height={150} fill={by(tod, '#a6a9a6', '#55585a', '#414446')} />
      {Array.from({ length: 4 }, (_, r) => <rect key={r} x={-300} y={804 + r * 40} width={1680} height={2} fill="#000" opacity={0.15} />)}
      {Array.from({ length: 34 }, (_, c) => <rect key={c} x={-300 + c * 52} y={804} width={2} height={150} fill="#000" opacity={0.15} />)}
      {/* On the counter: the phone, dish soap, a dish rack. */}
      <DeskPhone x={90} y={858} frame={frame} ring={ring} scale={0.6} angle={-6} />
      <rect x={700} y={880} width={30} height={70} rx={8} fill="#8faa8c" opacity={0.85} />
      <rect x={708} y={868} width={14} height={14} fill="#2f3338" />
      <rect x={950} y={930} width={220} height={20} rx={4} fill="#5c6168" />
      {[0, 1, 2, 3, 4].map((k) => <rect key={k} x={968 + k * 36} y={858 - (k % 2) * 10} width={14} height={86 + (k % 2) * 10} rx={7} fill={['#e4e1da', '#c9d2da', '#e4e1da', '#d9d4ca', '#c9d2da'][k]} />)}
      {/* The tap, dripping too. */}
      <rect x={500} y={936} width={40} height={14} rx={4} fill={steel} />
      <path d="M 520 940 L 520 840 Q 520 796 566 796 Q 610 796 610 836" stroke={steel} strokeWidth={14} fill="none" strokeLinecap="round" />
      <rect x={470} y={888} width={34} height={10} rx={5} fill={steel} />
      <Drip x={610} y0={846} y1={950} frame={frame} period={70} r={5} ripple={0} />
      <rect x={-300} y={950} width={1680} height={40} fill={by(tod, '#7a756d', '#45413c', '#35322e')} />
      <rect x={-300} y={986} width={1680} height={6} fill="#000" opacity={0.2} />
      {/* Dishwasher on the left, drawers on the right. */}
      <rect x={-300} y={992} width={490} height={488} fill={steel} />
      <rect x={-290} y={1010} width={470} height={10} rx={5} fill="#2f3338" />
      <rect x={-300} y={1060} width={490} height={4} fill="#000" opacity={0.15} />
      <rect x={910} y={992} width={470} height={488} fill={cab} />
      {[0, 1, 2].map((k) => <g key={k}><rect x={920} y={1002 + k * 160} width={450} height={150} fill="#000" opacity={0.07} /><rect x={1110} y={1040 + k * 160} width={70} height={8} rx={4} fill="#2f3338" /></g>)}
      {/* The sink cabinet, doors open: basin, drain, the trap leaking into a bucket. */}
      <rect x={200} y={992} width={700} height={488} fill={cab} />
      <rect x={226} y={1008} width={648} height={466} fill="#24262a" />
      <rect x={226} y={1008} width={648} height={60} fill="#000" opacity={0.25} />
      <rect x={440} y={992} width={260} height={84} rx={12} fill={steel} />
      <rect x={440} y={992} width={260} height={10} fill="#000" opacity={0.2} />
      <path d="M 840 1060 L 840 1110 Q 760 1110 700 1060" stroke={steel} strokeWidth={5} fill="none" />
      <path d="M 860 1060 L 860 1140 Q 760 1150 680 1070" stroke={steel} strokeWidth={5} fill="none" />
      {[1060, 1080].map((y) => <rect key={y} x={834 + (y - 1060)} y={y} width={18} height={12} rx={3} fill="#5a6068" />)}
      <rect x={560} y={1076} width={22} height={110} fill={pvc} />
      <path d="M 571 1186 L 571 1206 Q 571 1258 622 1258 Q 672 1258 672 1206 L 672 1182 L 874 1182" stroke={pvc} strokeWidth={22} fill="none" strokeLinejoin="round" />
      <rect x={546} y={1172} width={50} height={22} rx={4} fill={by(tod, '#bdb8ad', '#6b6862', '#504e4a')} />
      <rect x={647} y={1172} width={50} height={22} rx={4} fill={by(tod, '#bdb8ad', '#6b6862', '#504e4a')} />
      <Alert x={571} y={1190} r={90} frame={frame} />
      <path d="M 560 1196 Q 556 1230 590 1258 Q 610 1268 620 1268" stroke={WATER} strokeWidth={4} fill="none" opacity={0.8} />
      <circle cx={571} cy={1194} r={5} fill={C.orange} opacity={0.9} />
      <ellipse cx={620} cy={1474} rx={170} ry={7} fill={WATER} opacity={0.45} />
      <Bucket x={620} y={1472} w={160} h={120} tod={tod} />
      <Drip x={620} y0={1268} y1={1356} frame={frame} period={40} r={6} ripple={40} />
      <Drip x={604} y0={1264} y1={1356} frame={frame} period={40} off={22} r={4} ripple={0} />
      {/* Cleaning things pushed aside. */}
      <path d="M 260 1472 L 260 1380 Q 260 1366 274 1366 L 300 1366 L 300 1340 L 330 1340 L 330 1366 Q 344 1366 344 1380 L 344 1472 Z" fill={by(tod, '#6f8a8a', '#3b4a4a', '#2c3737')} />
      <rect x={360} y={1400} width={50} height={72} rx={8} fill={by(tod, '#8a7f9a', '#4a4452', '#37323d')} />
      <rect x={770} y={1410} width={80} height={62} fill={by(tod, '#a89f80', '#5a5444', '#433f33')} />
      {/* The doors, swung open. */}
      <path d="M 200 992 L 150 1012 L 150 1500 L 200 1480 Z" fill={cabDark} />
      <rect x={160} y={1220} width={8} height={40} rx={4} fill="#2f3338" />
      <path d="M 900 992 L 952 1012 L 952 1500 L 900 1480 Z" fill={cabDark} />
      <rect x={934} y={1220} width={8} height={40} rx={4} fill="#2f3338" />
      <rect x={-300} y={1480} width={1680} height={20} fill="#1d2025" />
      {/* The floor: tiles, a towel thrown down, a mop. */}
      <rect x={-300} y={F} width={1680} height={2320 - F} fill={by(tod, '#6f706d', '#393a38', '#2b2c2a')} />
      {Array.from({ length: 8 }, (_, k) => <rect key={k} x={-300} y={F + 40 + k * 60 + k * k * 8} width={1680} height={3} fill="#000" opacity={0.15} />)}
      {Array.from({ length: 12 }, (_, k) => <path key={k} d={`M ${-300 + k * 150} ${F} L ${-300 + k * 150 + (k - 5.5) * 60} 2320`} stroke="#000" strokeWidth={3} opacity={0.12} />)}
      <ellipse cx={680} cy={F + 30} rx={220} ry={14} fill={WATER} opacity={0.35} />
      <path d="M 760 1560 Q 800 1520 860 1540 Q 930 1530 960 1570 Q 900 1596 800 1590 Z" fill={by(tod, '#7b8794', '#3c444d', '#2c333b')} />
      <path d="M 1150 1620 L 1080 1040" stroke={by(tod, '#8a7458', '#4f4334', '#3b3228')} strokeWidth={10} strokeLinecap="round" />
      <path d="M 1110 1620 Q 1150 1580 1200 1620 L 1210 1680 L 1100 1680 Z" fill="#c9c6bd" />
      <Bucket x={1240} y={1720} w={150} h={110} tod={tod} />
      <rect x={-300} y={1640} width={1680} height={680} fill="url(#shade)" opacity={0.7} />
    </g>
  );
}

/** A basement water heater leaking onto the floor, caught in a flashlight beam. */
function WaterHeater({ frame, pal, tod, fx, t }: SetProps) {
  const ring = fx === 'ring';
  const F = 1460;
  const lit = tod !== 'day';
  const concrete = by(tod, '#6d7075', '#3c3f43', '#2c2e31');
  const tank = by(tod, '#c9ccd0', '#7a7f86', '#62666c');
  const metal = by(tod, '#8a8f95', '#4f5459', '#3e4247');
  const copper = by(tod, '#8c7360', '#544538', '#40352b');
  const spread = Math.min(260, t * 1.6);
  const tx = 520 + Math.sin(frame / 40) * 40;
  const ty = 1390 + Math.sin(frame / 28) * 26;
  const fl = { x: 252, y: 1296 };
  const dx = tx - fl.x, dy = ty - fl.y;
  const len = Math.hypot(dx, dy);
  const nx = -dy / len, ny = dx / len;
  const bulb = Math.sin(frame / 40) * 6;
  return (
    <g>
      <defs>
        <linearGradient id="homeBeam" gradientUnits="userSpaceOnUse" x1={fl.x} y1={fl.y} x2={tx} y2={ty}>
          <stop offset="0" stopColor="#fff2c8" stopOpacity="0.55" /><stop offset="1" stopColor="#fff2c8" stopOpacity="0.12" />
        </linearGradient>
      </defs>
      {/* Upstairs: the kitchen floor above, cut away. */}
      <rect x={-300} y={-400} width={1680} height={1150} fill={pal.inside} />
      <rect x={-300} y={240} width={1680} height={16} fill="#000" opacity={0.18} />
      <StreetWindow x={720} y={400} w={300} h={280} pal={pal} frame={frame} tod={tod} />
      {lit && <Glow x={300} y={560} rx={300} ry={200} o={0.8} />}
      <rect x={60} y={500} width={8} height={60} fill="#2a2d32" />
      <path d="M 30 500 L 98 500 L 84 460 L 44 460 Z" fill={lit ? '#e9cf94' : '#cfc8b8'} />
      <rect x={100} y={600} width={520} height={140} fill={by(tod, '#7a756d', '#3e3a36', '#2e2b28')} />
      <rect x={90} y={590} width={540} height={14} fill={by(tod, '#5c5650', '#34302c', '#282522')} />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={110 + k * 128} y={612} width={120} height={120} fill="#000" opacity={0.08} />)}
      <rect x={-300} y={740} width={1680} height={28} fill={wood(tod)} />
      <rect x={-300} y={768} width={1680} height={16} fill={by(tod, '#5a4f42', '#3a3229', '#2b251f')} />
      <rect x={-300} y={784} width={1680} height={66} fill="#16171a" />
      {Array.from({ length: 22 }, (_, k) => <rect key={k} x={-290 + k * 80} y={784} width={36} height={66} fill={by(tod, '#8a7458', '#4f4334', '#3b3228')} />)}
      {/* The basement: block walls, little windows at ground level, ducts. */}
      <rect x={-300} y={850} width={1680} height={F - 850} fill={concrete} />
      {Array.from({ length: 12 }, (_, r) => (
        <g key={r}>
          <rect x={-300} y={850 + r * 52} width={1680} height={3} fill="#000" opacity={0.14} />
          {Array.from({ length: 17 }, (_, c) => <rect key={c} x={-300 + c * 110 + (r % 2) * 55} y={850 + r * 52} width={3} height={52} fill="#000" opacity={0.12} />)}
        </g>
      ))}
      {[60, 880].map((x) => (
        <g key={x}>
          <rect x={x} y={866} width={200} height={76} fill="url(#sky)" />
          <rect x={x} y={916} width={200} height={26} fill={grass(tod)} />
          {[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M ${x + 20 + k * 40} 918 q 4 -18 8 0 q 4 -12 8 0`} stroke={pal.tree[0]} strokeWidth={4} fill="none" />)}
          <rect x={x - 8} y={858} width={216} height={92} fill="none" stroke="#2f3338" strokeWidth={14} />
        </g>
      ))}
      <rect x={700} y={856} width={680} height={64} fill={metal} />
      {[0, 1, 2, 3, 4].map((k) => <rect key={k} x={760 + k * 130} y={856} width={4} height={64} fill="#000" opacity={0.18} />)}
      {/* Shelves of boxes and paint cans. */}
      <g>
        {[-280, 20].map((x) => <rect key={x} x={x} y={1000} width={8} height={460} fill="#4a4f57" />)}
        {[1100, 1250, 1400].map((y) => <rect key={y} x={-280} y={y} width={308} height={8} fill="#4a4f57" />)}
        <Box x={-264} y={1100} w={120} h={80} tod={tod} />
        <Box x={-130} y={1100} w={140} h={64} tod={tod} />
        {[0, 1, 2].map((k) => <g key={k}><rect x={-260 + k * 70} y={1196} width={56} height={54} rx={4} fill={['#8a8f95', '#9a8d74', '#7d838a'][k]} /><rect x={-260 + k * 70} y={1196} width={56} height={8} fill="#000" opacity={0.2} /></g>)}
        <Box x={-250} y={1400} w={240} h={110} tod={tod} />
      </g>
      {/* A bare bulb swinging on its cord. */}
      <g transform={`rotate(${bulb} 330 850)`}>
        <rect x={329} y={850} width={2} height={110} fill="#2a2d32" />
        <rect x={322} y={958} width={16} height={12} fill="#5a6068" />
        <circle cx={330} cy={982} r={14} fill={by(tod, '#d9d4ca', '#8a867c', '#6e6b64')} />
      </g>
      {/* The furnace and the washer and dryer. */}
      <rect x={780} y={920} width={120} height={150} fill={metal} />
      <rect x={760} y={1070} width={190} height={390} rx={6} fill={by(tod, '#9aa0a6', '#555a60', '#43474c')} />
      {Array.from({ length: 6 }, (_, k) => <rect key={k} x={790} y={1280 + k * 16} width={130} height={6} rx={3} fill="#000" opacity={0.22} />)}
      <rect x={790} y={1110} width={130} height={110} rx={4} fill="#000" opacity={0.1} />
      {[1000, 1190].map((x) => (
        <g key={x}>
          <rect x={x} y={1240} width={180} height={220} rx={8} fill={by(tod, '#d9dcdf', '#6e737a', '#55595f')} />
          <rect x={x} y={1240} width={180} height={30} rx={8} fill="#000" opacity={0.08} />
          <circle cx={x + 90} cy={1360} r={56} fill="#2f3338" />
          <circle cx={x + 90} cy={1360} r={42} fill={by(tod, '#5c6b73', '#344048', '#283137')} />
        </g>
      ))}
      <FlatPhone x={1250} y={1240} frame={frame} ring={ring} />
      {/* The water heater: flue, pipes, relief valve, burner panel, drain valve. */}
      <rect x={556} y={850} width={28} height={234} fill={metal} />
      <path d="M 540 1084 L 600 1084 L 590 1064 L 550 1064 Z" fill={metal} />
      <rect x={494} y={850} width={12} height={240} fill={copper} />
      <rect x={634} y={850} width={12} height={240} fill={copper} />
      <rect x={484} y={980} width={32} height={10} rx={3} fill="#4a4f57" />
      <rect x={470} y={1086} width={200} height={358} rx={18} fill={tank} />
      <rect x={466} y={1082} width={208} height={22} rx={10} fill={by(tod, '#b4b8bc', '#686d73', '#52565c')} />
      <rect x={470} y={1104} width={22} height={340} fill="#000" opacity={0.08} />
      <rect x={522} y={1160} width={80} height={62} rx={3} fill="#e4e1da" opacity={0.6} />
      {[0, 1, 2].map((k) => <rect key={k} x={530} y={1170 + k * 16} width={60 - k * 14} height={6} fill="#7d838a" opacity={0.8} />)}
      <rect x={670} y={1112} width={22} height={18} rx={3} fill="#8a8f95" />
      <rect x={688} y={1120} width={10} height={280} fill={copper} />
      <rect x={540} y={1316} width={60} height={44} rx={4} fill="#2f3338" />
      <circle cx={570} cy={1338} r={10} fill="#5a6068" />
      <rect x={530} y={1378} width={80} height={44} rx={3} fill="#000" opacity={0.25} />
      <rect x={-300} y={1300} width={840} height={7} fill="#3a3f46" />
      <rect x={478} y={1444} width={184} height={16} fill="#2a2d32" />
      <Alert x={508} y={1418} r={90} frame={frame} />
      <rect x={494} y={1404} width={26} height={16} rx={3} fill={C.orange} />
      <path d="M 520 1300 Q 512 1360 516 1404" stroke={WATER} strokeWidth={4} fill="none" opacity={0.6} />
      {/* The floor and the puddle spreading across it. */}
      <rect x={-300} y={F} width={1680} height={2320 - F} fill={by(tod, '#5a5c5f', '#323436', '#26282a')} />
      {Array.from({ length: 6 }, (_, k) => <rect key={k} x={-300} y={F + 60 + k * 90 + k * k * 10} width={1680} height={3} fill="#000" opacity={0.14} />)}
      <ellipse cx={560 + spread * 0.3} cy={F + 10} rx={130 + spread} ry={12 + spread * 0.08} fill={WATER} opacity={0.55} />
      <ellipse cx={560 + spread * 0.3} cy={F + 8} rx={(130 + spread) * 0.6} ry={4} fill="#fff" opacity={0.18} />
      <Drip x={507} y0={1420} y1={F + 6} frame={frame} period={34} r={5} ripple={34} />
      <ellipse cx={860} cy={F + 6} rx={36} ry={6} fill="#16171a" />
      <rect x={-300} y={850} width={1680} height={1470} fill="#000" opacity={tod === 'day' ? 0.12 : tod === 'dusk' ? 0.2 : 0.26} />
      {/* The homeowner and the flashlight beam. */}
      <path d={`M ${fl.x} ${fl.y} L ${tx + nx * 90} ${ty + ny * 90} L ${tx - nx * 90} ${ty - ny * 90} Z`} fill="url(#homeBeam)" />
      <ellipse cx={tx} cy={ty} rx={96} ry={70} fill="#fff2c8" opacity={0.16} />
      <Figure x={200} y={F} s={3.5} tone="#6f757e" face={1} />
      <g transform={`rotate(${(Math.atan2(dy, dx) * 180) / Math.PI} ${fl.x} ${fl.y})`}>
        <rect x={fl.x - 34} y={fl.y - 8} width={36} height={16} rx={4} fill="#2a2d32" />
        <rect x={fl.x} y={fl.y - 10} width={8} height={20} rx={2} fill="#fff2c8" />
      </g>
      {/* Foreground: boxes, bins and a shop vac. */}
      <Box x={-100} y={1960} w={260} h={200} tod={tod} />
      <Box x={170} y={1960} w={200} h={150} tod={tod} />
      <Box x={-60} y={1760} w={180} h={120} tod={tod} />
      <rect x={820} y={1740} width={300} height={220} rx={10} fill={by(tod, '#5c6b73', '#344048', '#283137')} />
      <rect x={810} y={1730} width={320} height={26} rx={6} fill={by(tod, '#4a5560', '#2b333a', '#20262b')} />
      <rect x={860} y={1680} width={220} height={50} rx={8} fill={by(tod, '#8a8f95', '#4f5459', '#3e4247')} />
      <rect x={640} y={1640} width={110} height={130} rx={18} fill={by(tod, '#c9a640', '#6b5a2a', '#504420')} opacity={0.75} />
      <path d="M 700 1640 Q 720 1560 800 1600 Q 860 1640 840 1700" stroke="#2a2d32" strokeWidth={14} fill="none" />
      <rect x={-300} y={1660} width={1680} height={660} fill="url(#shade)" opacity={0.8} />
    </g>
  );
}

/** Rain falling across the whole picture. */
function Rain({ frame, n = 90, o = 0.32 }: { frame: number; n?: number; o?: number }) {
  return (
    <g>
      {Array.from({ length: n }, (_, k) => {
        const x = wrap(-300 + hash(k) * 1700 - frame * 5, -320, 1400);
        const y = wrap(-400 + hash(k + 13) * 2720 + frame * 34, -400, 2320);
        return <line key={k} x1={x} y1={y} x2={x - 8} y2={y + 46} stroke="#c9d2da" strokeWidth={2.5} opacity={o} />;
      })}
    </g>
  );
}

/** A ceiling stain, a bucket catching the drips, rain on the window (the roof cut away above). */
function RoofLeak({ frame, pal, tod, fx, t }: SetProps) {
  const ring = fx === 'ring';
  const F = 1420;
  const lit = tod !== 'day';
  const roofY = (x: number) => 150 + Math.abs(x - 540) * 0.714;
  const timber = by(tod, '#8a7458', '#4f4334', '#3b3228');
  const stain = Math.min(1, 0.6 + t / 300);
  return (
    <g>
      <defs>
        <clipPath id="homeRainWin"><rect x={60} y={900} width={280} height={300} /></clipPath>
      </defs>
      <Sky pal={pal} tod={tod} frame={frame} horizon={900} />
      <rect x={-300} y={500} width={1680} height={400} fill={pal.far} opacity={0.6} />
      <Rain frame={frame} n={110} />
      {/* The attic: trusses, insulation, rain getting in through a gap in the shingles. */}
      <path d="M -167 700 L 540 195 L 1247 700 Z" fill={by(tod, '#3f3a35', '#262320', '#1c1a18')} />
      {[[540, 700, 540, 195], [540, 700, 300, roofY(300) + 45], [540, 700, 780, roofY(780) + 45], [300, roofY(300) + 45, 300, 700], [780, roofY(780) + 45, 780, 700]].map(([a, b, c, d], k) => (
        <line key={k} x1={a} y1={b} x2={c} y2={d} stroke={timber} strokeWidth={14} />
      ))}
      <path d={`M -167 700 L -100 652 ${Array.from({ length: 26 }, (_, k) => `Q ${-80 + k * 50} 630 ${-55 + k * 50} 652`).join(' ')} L 1247 700 Z`} fill={by(tod, '#8f8478', '#4f4943', '#3c3833')} />
      <ellipse cx={760} cy={664} rx={70} ry={20} fill="#3a352f" opacity={0.6} />
      <Drip x={758} y0={360} y1={650} frame={frame} period={30} r={5} ripple={0} />
      <path d="M -300 750 L 540 150 L 1380 750 L 1380 795 L 540 195 L -300 795 Z" fill={pal.roof} />
      {Array.from({ length: 16 }, (_, k) => {
        const x = -250 + k * 110;
        return <line key={k} x1={x} y1={roofY(x) + 6} x2={x + 40} y2={roofY(x + 40) + 6} stroke="#000" strokeWidth={3} opacity={0.18} />;
      })}
      <path d={`M 738 ${roofY(738) - 4} L 786 ${roofY(786) - 4} L 786 ${roofY(786) + 48} L 738 ${roofY(738) + 48} Z`} fill="#0f1012" />
      <path d={`M 790 ${roofY(790) - 8} l 50 22 l -6 12 l -50 -22 z`} fill={pal.roof} transform={`rotate(-14 790 ${roofY(790)})`} />
      {/* Ceiling with the stain sagging, and the room below. */}
      <rect x={-300} y={700} width={1680} height={44} fill={by(tod, '#b9b7b1', '#5c5d5c', '#444544')} />
      <rect x={-300} y={744} width={1680} height={F - 744} fill={pal.wall[2]} />
      <rect x={-300} y={744} width={1680} height={12} fill="#000" opacity={0.12} />
      <Alert x={760} y={744} r={130} frame={frame} />
      <ellipse cx={760} cy={738} rx={120} ry={18} fill="#8a7550" opacity={0.5 * stain} />
      <ellipse cx={760} cy={744} rx={70} ry={12} fill="#6e5a3c" opacity={0.65 * stain} />
      <path d="M 700 744 Q 760 790 820 744 Z" fill={by(tod, '#a39a88', '#57524a', '#433f39')} />
      <path d="M 718 744 Q 760 778 802 744" stroke="#6e5a3c" strokeWidth={4} fill="none" opacity={0.6} />
      <path d="M 1140 756 Q 1150 860 1136 980 Q 1132 1000 1144 1010 L 1156 1000 Q 1166 880 1160 756 Z" fill="#6e5a3c" opacity={0.35} />
      {/* The window with rain running down it. */}
      <StreetWindow x={60} y={900} w={280} h={300} pal={pal} frame={frame} tod={tod} />
      <g clipPath="url(#homeRainWin)">
        <Rain frame={frame + 7} n={40} o={0.45} />
        {Array.from({ length: 10 }, (_, k) => <ellipse key={k} cx={74 + hash(k + 3) * 252} cy={wrap(900 + hash(k + 9) * 300 + frame * (0.8 + hash(k) * 1.6), 890, 1210)} rx={3} ry={5} fill="#c9d2da" opacity={0.6} />)}
      </g>
      {/* A side table and lamp, a picture. */}
      <rect x={560} y={880} width={150} height={110} fill="#2f3338" />
      <rect x={570} y={890} width={130} height={90} fill={by(tod, '#8a9aa8', '#3c454e', '#2b3238')} />
      {lit && <Glow x={1010} y={1220} rx={220} ry={180} o={0.8} />}
      <rect x={940} y={1300} width={140} height={14} fill={wood(tod)} />
      <rect x={950} y={1314} width={10} height={106} fill={wood(tod)} />
      <rect x={1060} y={1314} width={10} height={106} fill={wood(tod)} />
      <rect x={1006} y={1220} width={8} height={80} fill="#2a2d32" />
      <path d="M 970 1230 L 1050 1230 L 1036 1170 L 984 1170 Z" fill={lit ? '#e9cf94' : '#cfc8b8'} />
      {/* The floor, the bucket under the drip, towels, the homeowner. */}
      <rect x={-300} y={F} width={1680} height={2320 - F} fill={wood(tod)} />
      <Boards y={F} tod={tod} />
      <rect x={-200} y={F + 2} width={1100} height={20} rx={8} fill={by(tod, '#6b6460', '#3d3936', '#2f2c2a')} />
      <ellipse cx={770} cy={F + 6} rx={130} ry={8} fill={WATER} opacity={0.45} />
      <path d="M 600 1424 Q 620 1396 660 1404 Q 690 1396 700 1424 Z" fill={by(tod, '#7b8794', '#3c444d', '#2c333b')} />
      <Bucket x={770} y={F} w={150} h={116} tod={tod} />
      <Drip x={762} y0={776} y1={F - 112} frame={frame} period={38} r={6} ripple={40} />
      <Drip x={776} y0={772} y1={F - 112} frame={frame} period={38} off={19} r={5} ripple={0} />
      <Figure x={470} y={F} s={3.5} tone="#7a8089" face={1} />
      <HandPhone x={470} y={F} s={3.5} face={1} frame={frame} ring={ring} />
      {/* Foreground: the back of the sofa and a basket of towels. */}
      <rect x={-340} y={1680} width={760} height={760} rx={80} fill={by(tod, '#4a525c', '#262b31', '#1d2126')} />
      <path d="M 860 1760 L 1140 1760 L 1110 1960 L 890 1960 Z" fill={by(tod, '#8a7f72', '#4a443d', '#37322d')} />
      <path d="M 870 1766 Q 940 1700 1000 1750 Q 1060 1700 1130 1766 Z" fill={by(tod, '#c9d2da', '#5c6168', '#40444a')} />
      <path d="M 520 1640 Q 600 1600 700 1630 Q 760 1650 740 1680 Q 640 1700 540 1680 Z" fill={by(tod, '#9aa6b4', '#454c55', '#30363d')} />
      <rect x={-300} y={1640} width={1680} height={680} fill="url(#shade)" opacity={0.7} />
    </g>
  );
}

/** A gutted bathroom mid-renovation: bare studs, tiles going up, tools everywhere. */
function BathroomReno({ frame, pal, tod, fx, t, kit }: SetProps) {
  const ring = fx === 'ring';
  const F = 1440;
  const stud = by(tod, '#a08a6a', '#5c4f3e', '#463c30');
  const cavity = by(tod, '#3a352f', '#26221e', '#1c1917');
  const board = by(tod, '#9b9b95', '#55554f', '#41413d');
  const tile = by(tod, '#d9d6cf', '#7d7b76', '#5f5d59');
  const ply = by(tod, '#a08f74', '#5a5042', '#443d33');
  const topRow = Math.min(6, 2 + Math.floor(t / 45));
  // The tiler carries a tile from the stack to the wall and goes back for the next.
  const cycle = (frame % 170) / 170;
  const carry = cycle < 0.5;
  const wx = carry ? 880 - cycle * 2 * 360 : 520 + (cycle - 0.5) * 2 * 360;
  const swing = Math.sin(frame / 36) * 7;
  const vk = kit.vehicle === 'pickup' || kit.vehicle === 'car' ? kit.vehicle : 'van';
  return (
    <g>
      {/* Ceiling joists, the wall opened to the studs. */}
      <rect x={-300} y={-400} width={1680} height={F + 400} fill={cavity} />
      {Array.from({ length: 22 }, (_, k) => <rect key={k} x={-290 + k * 80} y={300} width={34} height={220} fill={stud} opacity={0.8} />)}
      <rect x={-300} y={280} width={1680} height={20} fill={by(tod, '#7a6a58', '#4a4037', '#352e28')} />
      <rect x={-300} y={520} width={1680} height={26} fill={stud} />
      {Array.from({ length: 17 }, (_, k) => <rect key={k} x={-290 + k * 102} y={546} width={28} height={F - 546} fill={stud} />)}
      {[0, 2, 4, 7, 9, 11, 13].map((k) => <rect key={k} x={-262 + k * 102} y={990} width={74} height={20} fill={stud} />)}
      {/* Pipes and a wire in the open wall. */}
      {[904, 944].map((x) => <rect key={x} x={x} y={546} width={10} height={700} fill={by(tod, '#8c7360', '#544538', '#40352b')} />)}
      {[904, 944].map((x) => <rect key={x} x={x - 6} y={1240} width={22} height={14} rx={3} fill="#5a6068" />)}
      <rect x={1010} y={1120} width={26} height={320} fill={by(tod, '#d2cfc6', '#7d7b75', '#5e5c58')} />
      <path d="M 1023 1124 Q 1023 1090 1060 1090 L 1080 1090" stroke={by(tod, '#d2cfc6', '#7d7b75', '#5e5c58')} strokeWidth={26} fill="none" />
      <path d="M 1100 560 L 1100 940 L 1180 960" stroke="#b8ac94" strokeWidth={4} fill="none" />
      <rect x={1160} y={950} width={40} height={56} rx={4} fill="#5c6b73" />
      {/* The window opening. */}
      <StreetWindow x={600} y={700} w={190} h={190} pal={pal} frame={frame} tod={tod} van={{ kind: vk, tint: '#e6e8eb', brand: kit.brand }} />
      {/* Cement board on the left with tile going up over the tub. */}
      <rect x={-300} y={546} width={790} height={F - 546} fill={board} />
      {Array.from({ length: 30 }, (_, k) => <circle key={k} cx={-280 + (k % 10) * 80} cy={600 + Math.floor(k / 10) * 140} r={3} fill="#000" opacity={0.25} />)}
      {Array.from({ length: 8 }, (_, r) => Array.from({ length: 9 }, (_, c) => {
        if (r === 7 && c >= topRow + 3) return null;
        if (r === 7 && c < 3) return null;
        return <rect key={`${r}-${c}`} x={-296 + c * 86} y={1176 - r * 60} width={82} height={56} fill={tile} />;
      }))}
      {/* The old tub stays, wrapped against the dust. */}
      <rect x={-20} y={1250} width={480} height={190} rx={14} fill={by(tod, '#e4e1da', '#7a7873', '#5e5c58')} />
      <rect x={-20} y={1250} width={480} height={18} rx={8} fill="#000" opacity={0.08} />
      <path d="M 0 1262 Q 200 1300 440 1262 L 440 1300 Q 200 1340 0 1300 Z" fill="#c9b48f" opacity={0.5} />
      <rect x={300} y={1210} width={70} height={42} fill={by(tod, '#8a8f95', '#4f5459', '#3e4247')} />
      <rect x={318} y={1150} width={8} height={70} fill="#2a2d32" transform="rotate(14 322 1210)" />
      {/* Hanging bulb and a work light. */}
      <g transform={`rotate(${swing} 720 520)`}>
        <rect x={719} y={520} width={2} height={130} fill="#2a2d32" />
        <Glow x={720} y={660} rx={240} ry={200} o={0.8} />
        <circle cx={720} cy={662} r={14} fill="#fff0c4" />
      </g>
      <path d="M 1215 1090 L 1180 1440 M 1215 1090 L 1250 1440 M 1215 1090 L 1215 1440" stroke="#2a2d32" strokeWidth={6} />
      <path d="M 1215 1030 L 980 1440 L 1300 1440 Z" fill="url(#cone)" />
      <Glow x={1180} y={1060} rx={180} ry={140} />
      <rect x={1170} y={1030} width={84} height={64} rx={6} fill="#c9a640" />
      <rect x={1180} y={1040} width={64} height={44} fill="#fff0c4" />
      {/* Plastic sheet over the doorway. */}
      <path d={`M 1270 546 L 1380 546 L 1380 1440 L ${1276 + Math.sin(frame / 30) * 10} 1440 Q ${1262 + Math.sin(frame / 30) * 8} 1000 1270 546 Z`} fill="#e4e8ec" opacity={0.18} />
      {/* The subfloor: plywood, with new floor tile laid by the tub. */}
      <rect x={-300} y={F} width={1680} height={2320 - F} fill={ply} />
      {Array.from({ length: 5 }, (_, k) => <rect key={k} x={-300} y={F + 120 + k * 200} width={1680} height={3} fill="#000" opacity={0.15} />)}
      {Array.from({ length: 6 }, (_, k) => <path key={k} d={`M ${-300 + k * 360} ${F} L ${-300 + k * 360 + (k - 2) * 120} 2320`} stroke="#000" strokeWidth={3} opacity={0.12} />)}
      {Array.from({ length: 3 }, (_, r) => Array.from({ length: 7 }, (_, c) => <rect key={`${r}-${c}`} x={-296 + c * 104 + r * 6} y={F + 4 + r * 56} width={98} height={50} fill={tile} />))}
      <ellipse cx={760} cy={F + 4} rx={44} ry={8} fill="#2a2d32" />
      <path d="M 744 1436 q 16 -24 32 0" fill="#c9c6bd" />
      {/* Tile boxes, thinset, the phone, a ladder. */}
      <Box x={820} y={F} w={150} h={66} tod={tod} label={false} />
      <Box x={826} y={F - 66} w={140} h={62} tod={tod} label={false} />
      <Box x={834} y={F - 128} w={126} h={58} tod={tod} label={false} />
      {[0, 1, 2].map((k) => <rect key={k} x={846 + k * 34} y={F - 214} width={8} height={30} fill={tile} />)}
      <FlatPhone x={866} y={F - 186} frame={frame} ring={ring} />
      <rect x={560} y={1360} width={90} height={80} rx={6} fill="#d9d4ca" />
      <rect x={556} y={1356} width={98} height={10} rx={4} fill="#b8b2a6" />
      <path d="M 640 1360 L 680 1300" stroke="#2a2d32" strokeWidth={6} />
      <path d="M 676 1296 l 30 -10 l 6 14 l -30 10 z" fill="#8a8f95" />
      <path d="M 1050 1440 L 1100 900 L 1150 1440 M 1062 1310 L 1138 1310 M 1074 1180 L 1126 1180 M 1086 1050 L 1114 1050" stroke="#8a8f95" strokeWidth={10} fill="none" />
      {/* The tiler. */}
      <g transform={`translate(${wx} ${F}) scale(3.3)`}>
        <Person x={0} y={0} pose="walk" phase={frame / 4} hat tone="#6f757e" face={carry ? -1 : 1} />
        {carry && <rect x={-14} y={-56} width={28} height={20} rx={1} fill={tile} />}
      </g>
      {/* Dust in the light. */}
      {Array.from({ length: 22 }, (_, k) => (
        <circle key={k} cx={100 + hash(k + 4) * 1100 + Math.sin(frame / 50 + k) * 20} cy={wrap(1400 - frame * 0.5 - hash(k + 1) * 900, 560, 1440)} r={2 + hash(k) * 2} fill="#e4e1da" opacity={0.3} />
      ))}
      {/* Foreground: a toolbox, a drill, a level, offcuts. */}
      <rect x={40} y={1660} width={320} height={130} rx={8} fill="#4a5560" />
      <rect x={40} y={1660} width={320} height={26} rx={8} fill="#3a434c" />
      <path d="M 140 1660 L 140 1630 L 260 1630 L 260 1660" stroke="#2a2d32" strokeWidth={10} fill="none" />
      <path d="M 520 1720 L 640 1720 Q 660 1720 660 1740 L 660 1756 L 590 1756 L 580 1800 L 548 1800 L 556 1756 L 520 1756 Z" fill="#3a3f46" />
      <rect x={660} y={1734} width={40} height={8} fill="#8a8f95" />
      <rect x={300} y={1880} width={600} height={30} rx={4} fill="#c9a640" opacity={0.85} />
      <rect x={580} y={1886} width={40} height={18} rx={9} fill="#9fc6a0" />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={960 + k * 70} y={1760 + (k % 2) * 30} width={56} height={38} fill={tile} transform={`rotate(${(k - 1.5) * 14} ${988 + k * 70} ${1780 + (k % 2) * 30})`} />)}
      <rect x={-300} y={1620} width={1680} height={700} fill="url(#shade)" opacity={0.7} />
    </g>
  );
}

/** Someone waiting at a front door on the porch, the porch light on. */
function FrontDoor({ frame, pal, tod, fx }: SetProps) {
  const ring = fx === 'ring';
  const P = 1250; // porch floor
  const col = by(tod, '#cfccc4', '#6a6862', '#55534e');
  const lit = tod !== 'day';
  const face: 1 | -1 = Math.floor(frame / 80) % 3 === 2 ? -1 : 1;
  const px = 380 + Math.sin(frame / 60) * 5;
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={700} />
      <Clouds pal={pal} frame={frame} y={60} />
      {/* The house front. */}
      <path d="M -340 300 L 540 -120 L 1420 300 Z" fill={pal.roof} />
      <rect x={-300} y={290} width={1680} height={1000} fill={pal.wall[1]} />
      {Array.from({ length: 34 }, (_, k) => <rect key={k} x={-300} y={300 + k * 28} width={1680} height={3} fill="#000" opacity={0.07} />)}
      {[40, 470, 900].map((x, k) => (
        <g key={x}>
          <rect x={x - 10} y={370} width={160} height={190} fill={pal.trim} />
          <Win x={x} y={380} w={140} h={170} lit={hash(k + 21) < pal.lit} pal={pal} />
        </g>
      ))}
      {/* Porch roof and columns. */}
      <rect x={60} y={640} width={960} height={44} fill={pal.roof} />
      <rect x={60} y={684} width={960} height={18} fill={pal.trim} />
      <rect x={60} y={702} width={960} height={40} fill="#000" opacity={0.12} />
      {/* Windows either side of the door. */}
      {[190, 770].map((x) => (
        <g key={x}>
          <rect x={x - 12} y={918} width={184} height={224} fill={pal.trim} />
          <Win x={x} y={930} w={160} h={200} lit={lit} pal={pal} />
          <rect x={x - 20} y={1140} width={200} height={14} fill={pal.trim} />
        </g>
      ))}
      {/* The front door, its number, the bell. */}
      <rect x={455} y={875} width={210} height={P - 875} fill={pal.trim} />
      <rect x={472} y={892} width={176} height={P - 892} fill={by(tod, '#5a6470', '#323840', '#272c32')} />
      <rect x={496} y={910} width={128} height={70} fill={lit ? '#e9cf94' : pal.glass} opacity={0.9} />
      {lit && <Glow x={560} y={945} rx={110} ry={70} o={0.6} />}
      <rect x={496} y={1000} width={56} height={96} fill="#000" opacity={0.12} />
      <rect x={568} y={1000} width={56} height={96} fill="#000" opacity={0.12} />
      <rect x={496} y={1114} width={56} height={110} fill="#000" opacity={0.12} />
      <rect x={568} y={1114} width={56} height={110} fill="#000" opacity={0.12} />
      <circle cx={628} cy={1080} r={8} fill="#b89e66" />
      <rect x={515} y={826} width={90} height={42} rx={4} fill="#2f3338" />
      <text x={560} y={859} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={32} fill="#d9d4ca">12</text>
      <rect x={680} y={1064} width={14} height={26} rx={3} fill="#2f3338" />
      <Alert x={687} y={1077} r={30} frame={frame} />
      <circle cx={687} cy={1077} r={4.5} fill={C.orange} />
      {/* The porch light, moths around it. */}
      <Glow x={712} y={980} rx={300} ry={260} o={tod === 'day' ? 0.35 : 1} />
      {lit && <path d="M 712 1010 L 560 1250 L 900 1250 Z" fill="url(#cone)" />}
      <rect x={706} y={940} width={12} height={10} fill="#2a2d32" />
      <path d="M 694 950 L 730 950 L 726 1012 L 698 1012 Z" fill="#2a2d32" />
      <rect x={700} y={956} width={24} height={50} fill={lit ? '#fff0c4' : '#e9dcae'} />
      <rect x={692} y={946} width={40} height={6} fill="#2a2d32" />
      {lit && [0, 1, 2].map((k) => <circle key={k} cx={712 + Math.cos(frame / (7 + k) + k * 2) * (30 + k * 12)} cy={980 + Math.sin(frame / (5 + k) + k) * (24 + k * 8)} r={2.5} fill="#d9d4ca" />)}
      {/* Columns, railings, the porch deck and steps. */}
      {[100, 960].map((x) => <rect key={x} x={x} y={702} width={32} height={P - 702} fill={col} />)}
      {[[132, 440], [680, 960]].map(([a, b]) => (
        <g key={a}>
          <rect x={a} y={1100} width={b - a} height={12} fill={col} />
          <rect x={a} y={1226} width={b - a} height={10} fill={col} />
          {Array.from({ length: Math.floor((b - a) / 30) }, (_, k) => <rect key={k} x={a + 12 + k * 30} y={1112} width={8} height={114} fill={col} />)}
        </g>
      ))}
      <rect x={60} y={P} width={960} height={36} fill={wood(tod)} />
      <rect x={70} y={P + 36} width={940} height={134} fill={pal.trim} />
      {Array.from({ length: 16 }, (_, k) => <path key={k} d={`M ${70 + k * 60} ${P + 36} l 60 134 M ${130 + k * 60} ${P + 36} l -60 134`} stroke="#000" strokeWidth={3} opacity={0.15} />)}
      <rect x={490} y={P - 8} width={140} height={8} rx={3} fill="#5a5048" />
      {/* The person waiting, checking their phone. */}
      <Figure x={px} y={P} s={3.5} tone="#7a8089" face={face} />
      <HandPhone x={px} y={P} s={3.5} face={face} frame={frame} ring={ring} />
      {[0, 1, 2].map((k) => <rect key={k} x={430 - k * 20} y={P + 36 + k * 45} width={260 + k * 40} height={45} fill={k % 2 ? wood(tod) : by(tod, '#6d5e4f', '#433a31', '#302a24')} />)}
      <Plant x={180} y={P} s={0.9} frame={frame} tod={tod} i={1} />
      <Plant x={880} y={P} s={0.9} frame={frame} tod={tod} i={4} />
      {/* The front lawn, the walk, a mailbox, hedges close to the camera. */}
      <rect x={-300} y={P + 170} width={1680} height={2320 - P - 170} fill={grass(tod)} />
      <rect x={390} y={P + 170} width={340} height={2320 - P - 170} fill={by(tod, '#8a8a84', '#44443f', '#33332f')} />
      {Array.from({ length: 9 }, (_, k) => <rect key={k} x={390} y={P + 230 + k * 80 + k * k * 4} width={340} height={4} fill="#000" opacity={0.15} />)}
      {[1520, 1780].map((y) => [360, 760].map((x) => (
        <g key={`${x}${y}`}>
          {lit && <Glow x={x} y={y - 30} rx={60} ry={40} />}
          <rect x={x - 4} y={y - 50} width={8} height={50} fill="#2a2d32" />
          <rect x={x - 10} y={y - 62} width={20} height={14} rx={3} fill={lit ? '#fff0c4' : '#8d9297'} />
        </g>
      )))}
      <rect x={1000} y={1560} width={10} height={160} fill={pal.trunk} />
      <rect x={960} y={1500} width={90} height={64} rx={30} fill="#3a3f46" />
      <rect x={1044} y={1508} width={6} height={30} fill="#8a5a50" />
      {Array.from({ length: 12 }, (_, k) => {
        const x = -260 + k * 150;
        if (x > 330 && x < 790) return null;
        return <circle key={k} cx={x} cy={1900 + (k % 2) * 30} r={100 + (k % 3) * 18} fill={pal.tree[k % 3]} />;
      })}
      <rect x={-300} y={1960} width={1680} height={360} fill={pal.tree[1]} />
      <rect x={-300} y={1700} width={1680} height={620} fill="url(#shade)" opacity={0.5} />
    </g>
  );
}

/** A homeowner at a desk in the spare room, searching on a laptop. */
function HomeOffice({ frame, pal, tod, fx, t }: SetProps) {
  const ring = fx === 'ring';
  const F = 1420;
  const lit = tod !== 'day';
  const desk = by(tod, '#7a6a58', '#4a4037', '#352e28');
  const deskDark = by(tod, '#5a4c3e', '#3a3029', '#2a231e');
  const typed = Math.floor(t / 5) % 16;
  const hot = Math.floor(t / 24) % 3;
  const osc = Math.cos(frame / 50);
  return (
    <g>
      <Room pal={pal} wall={pal.wall[0]} floor={F} floorFill={wood(tod)} />
      <Boards y={F} tod={tod} />
      <Ceiling tod={tod} />
      <path d="M 460 574 L 620 574 L 600 600 L 480 600 Z" fill={by(tod, '#d9d4ca', '#5c5850', '#45423c')} />
      {/* Window with the blind half down. */}
      <StreetWindow x={790} y={720} w={290} h={300} pal={pal} frame={frame} tod={tod} van={{ kind: 'car', tint: '#9aa0a8' }} />
      <rect x={780} y={716} width={310} height={90} fill={by(tod, '#cfc8b8', '#5c5850', '#45423c')} />
      {Array.from({ length: 6 }, (_, k) => <rect key={k} x={780} y={720 + k * 15} width={310} height={2} fill="#000" opacity={0.15} />)}
      {/* Shelves of books and storage boxes, notes on the wall. */}
      {[860, 1000].map((y, r) => (
        <g key={y}>
          <rect x={120} y={y} width={440} height={10} fill={deskDark} />
          {Array.from({ length: 6 }, (_, k) => <rect key={k} x={140 + k * 28} y={y - 70 - hash(r * 7 + k) * 20} width={22} height={70 + hash(r * 7 + k) * 20} fill={['#7d6a55', '#5b6c7a', '#8b7b5e', '#4f5f6c', '#9a8d74', '#6b5a48'][(k + r) % 6]} />)}
          <Box x={330 + r * 40} y={y} w={120} h={70} tod={tod} />
        </g>
      ))}
      {[0, 1, 2].map((k) => <ellipse key={k} cx={520 + k * 12} cy={820 + k * 24} rx={10} ry={20} fill={pal.tree[k]} transform={`rotate(${Math.sin(frame / 40 + k) * 6} 530 790)`} />)}
      <rect x={510} y={770} width={36} height={30} rx={4} fill="#7a6a58" />
      {[0, 1, 2].map((k) => <rect key={k} x={600 + (k % 2) * 50} y={1060 + k * 40} width={40} height={36} fill="#e9d67a" opacity={0.75} transform={`rotate(${(k - 1) * 5} ${620 + (k % 2) * 50} ${1078 + k * 40})`} />)}
      {/* The desk lamp. */}
      {lit && <Glow x={720} y={1240} rx={240} ry={160} o={0.9} />}
      <ellipse cx={740} cy={1288} rx={30} ry={6} fill="#2a2d32" />
      <path d="M 740 1288 L 700 1190 L 640 1160" stroke="#2a2d32" strokeWidth={8} fill="none" strokeLinecap="round" />
      <path d="M 620 1150 L 670 1140 L 664 1188 Z" fill="#2a2d32" />
      {lit && <path d="M 646 1180 L 580 1290 L 700 1290 Z" fill="url(#cone)" />}
      {/* The desk with the laptop searching, a mug, the phone. */}
      <rect x={280} y={1290} width={490} height={16} rx={3} fill={desk} />
      <rect x={290} y={1306} width={14} height={114} fill={deskDark} />
      <rect x={620} y={1306} width={150} height={114} fill={deskDark} />
      {[0, 1, 2].map((k) => <g key={k}><rect x={628} y={1312 + k * 36} width={134} height={32} fill="#000" opacity={0.1} /><rect x={680} y={1324 + k * 36} width={30} height={5} rx={2.5} fill="#2a2d32" /></g>)}
      <ellipse cx={520} cy={1220} rx={220} ry={150} fill="url(#screenglow)" />
      <rect x={410} y={1280} width={230} height={10} rx={3} fill="#3a3f46" />
      <rect x={420} y={1130} width={210} height={152} rx={6} fill="#2a2d32" />
      <rect x={430} y={1140} width={190} height={132} rx={3} fill="#eef0f2" />
      <rect x={430} y={1140} width={190} height={10} fill="#d9dde1" />
      <rect x={450} y={1160} width={150} height={20} rx={10} fill="#fff" stroke="#b9c0c8" strokeWidth={2} />
      {Array.from({ length: typed }, (_, k) => <rect key={k} x={462 + k * 7} y={1167} width={5} height={6} rx={1} fill="#5a6068" />)}
      {Math.floor(frame / 12) % 2 === 0 && <rect x={463 + typed * 7} y={1165} width={2} height={10} fill="#2a2d32" />}
      {[0, 1, 2].map((k) => (
        <g key={k}>
          <rect x={440} y={1190 + k * 27} width={170} height={24} rx={3} fill={k === hot ? '#dbe6f0' : '#fff'} />
          <rect x={448} y={1195 + k * 27} width={70 + (k % 2) * 20} height={6} rx={2} fill="#6f8fb0" />
          <rect x={448} y={1205 + k * 27} width={130 - k * 16} height={4} rx={2} fill="#b9c0c8" />
        </g>
      ))}
      <FlatPhone x={310} y={1290} frame={frame} ring={ring} />
      <rect x={656} y={1248} width={34} height={42} rx={6} fill="#d9d4ca" />
      <path d="M 690 1256 q 16 4 0 26" stroke="#d9d4ca" strokeWidth={6} fill="none" />
      <Steam x={664} y={1244} frame={frame} n={2} h={50} />
      {/* The office chair and the person. */}
      <rect x={140} y={1150} width={34} height={180} rx={12} fill="#2f3338" />
      <rect x={150} y={1322} width={116} height={16} rx={6} fill="#2f3338" />
      <rect x={200} y={1338} width={10} height={52} fill="#5a6068" />
      <rect x={140} y={1390} width={130} height={8} rx={4} fill="#3a3f46" />
      {[150, 205, 260].map((x) => <circle key={x} cx={x} cy={1408} r={10} fill="#16171a" />)}
      <Figure x={205} y={F} s={3.4} pose="sit" tone="#7a8089" face={1} />
      {/* Spare-room things: moving boxes, a fan turning side to side. */}
      <Box x={820} y={F} w={200} h={130} tod={tod} />
      <Box x={840} y={F - 130} w={160} h={100} tod={tod} />
      <Box x={1030} y={F} w={130} h={90} tod={tod} />
      <ellipse cx={1250} cy={F - 4} rx={50} ry={8} fill="#2a2d32" />
      <rect x={1246} y={1180} width={8} height={236} fill="#3a3f46" />
      <g transform={`translate(1250 1150) scale(${0.35 + 0.65 * Math.abs(osc)} 1)`}>
        <circle cx={0} cy={0} r={62} fill="#3a3f46" opacity={0.35} />
        {[0, 1, 2].map((k) => <ellipse key={k} cx={0} cy={-28} rx={14} ry={30} fill="#8a8f95" opacity={0.6} transform={`rotate(${frame * 38 + k * 120})`} />)}
        <circle cx={0} cy={0} r={62} fill="none" stroke="#2a2d32" strokeWidth={5} />
        <circle cx={0} cy={0} r={10} fill="#2a2d32" />
      </g>
      {/* Foreground: a waste basket and an open box. */}
      <path d="M 80 1700 L 240 1700 L 222 1860 L 98 1860 Z" fill={by(tod, '#5c6b73', '#344048', '#283137')} />
      {[0, 1, 2].map((k) => <circle key={k} cx={120 + k * 40} cy={1690 - (k % 2) * 14} r={20} fill="#e4e1da" />)}
      <Box x={820} y={2020} w={420} h={300} tod={tod} label={false} />
      <path d="M 820 1720 L 760 1650 L 860 1670 Z M 1240 1720 L 1310 1640 L 1200 1670 Z" fill={by(tod, '#8f7858', '#544636', '#3e342a')} />
      {[0, 1, 2].map((k) => <rect key={k} x={880 + k * 90} y={1690 - (k % 2) * 30} width={70} height={60} fill={['#5b6c7a', '#9a8d74', '#6b5a48'][k]} />)}
      <rect x={-300} y={1600} width={1680} height={24} rx={8} fill={by(tod, '#6b6460', '#3d3936', '#2f2c2a')} opacity={0.6} />
      <rect x={-300} y={1640} width={1680} height={680} fill="url(#shade)" opacity={0.7} />
    </g>
  );
}

/** A moving truck in the driveway, boxes and a couch out on the lawn. */
function MovingDay({ frame, pal, tod, fx }: SetProps) {
  const ring = fx === 'ring';
  const G = 1262; // the driveway under the truck's wheels
  const truck = by(tod, '#e2e4e6', '#7a7e83', '#5c6065');
  const cab = by(tod, '#c9ccd0', '#6a6e73', '#50545a');
  const couch = by(tod, '#7d7468', '#463f37', '#36302a');
  const cycle = (frame % 160) / 160;
  const carry = cycle < 0.5;
  const mx = carry ? 640 - cycle * 2 * 290 : 350 + (cycle - 0.5) * 2 * 290;
  const dolly = wrap(1420 - frame * 1.3, -220, 1560);
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={1190} />
      <Clouds pal={pal} frame={frame} y={240} />
      {/* The street behind: neighbours' houses and trees. */}
      {[0, 1, 2].map((k) => (
        <g key={k}>
          <rect x={460 + k * 330} y={820 - (k % 2) * 40} width={280} height={380} fill={pal.far} />
          <path d={`M ${440 + k * 330} ${820 - (k % 2) * 40} L ${600 + k * 330} ${700 - (k % 2) * 40} L ${760 + k * 330} ${820 - (k % 2) * 40} Z`} fill={pal.far} />
          <Win x={500 + k * 330} y={880 - (k % 2) * 40} w={60} h={70} lit={hash(k + 11) < pal.lit} pal={pal} />
        </g>
      ))}
      {[420, 1300].map((x, k) => (
        <g key={x} transform={`rotate(${Math.sin(frame / 40 + k) * 1.2} ${x} 1190)`}>
          <rect x={x - 8} y={1000} width={16} height={190} fill={pal.trunk} />
          <circle cx={x} cy={940} r={90} fill={pal.tree[0]} />
          <circle cx={x - 60} cy={990} r={64} fill={pal.tree[1]} />
          <circle cx={x + 60} cy={985} r={60} fill={pal.tree[2]} />
        </g>
      ))}
      {/* The lawn and the driveway. */}
      <rect x={-300} y={1190} width={1680} height={1130} fill={grass(tod)} />
      <rect x={360} y={1190} width={1020} height={100} fill={by(tod, '#5d6166', '#2e3236', '#22252a')} />
      {/* The house they're leaving: door wide open. */}
      <rect x={-300} y={640} width={720} height={560} fill={pal.wall[1]} />
      <path d="M -330 650 L 60 400 L 450 650 Z" fill={pal.roof} />
      <Win x={-220} y={720} w={120} h={140} lit={tod !== 'day'} pal={pal} />
      <Win x={60} y={720} w={120} h={140} lit={tod === 'night'} pal={pal} />
      <Win x={-220} y={950} w={120} h={140} lit={tod !== 'day'} pal={pal} />
      <rect x={236} y={930} width={128} height={262} fill={pal.trim} />
      <rect x={250} y={944} width={100} height={248} fill="#1d2025" />
      {tod !== 'day' && <Glow x={300} y={1080} rx={120} ry={140} />}
      <path d="M 350 944 L 386 956 L 386 1196 L 350 1192 Z" fill={by(tod, '#5a6470', '#323840', '#272c32')} />
      <rect x={220} y={1192} width={170} height={14} fill={pal.trim} />
      {/* The moving truck, ramp down. */}
      <rect x={470} y={860} width={490} height={352} rx={6} fill={truck} />
      {[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x={540 + k * 70} y={872} width={3} height={330} fill="#000" opacity={0.06} />)}
      <rect x={470} y={1120} width={490} height={22} fill="#6c7a88" />
      <path d="M 962 1212 L 962 960 Q 962 950 972 950 L 1080 950 Q 1100 950 1110 968 L 1158 1058 Q 1180 1068 1180 1090 L 1180 1212 Z" fill={cab} />
      <path d="M 1000 970 L 1078 970 L 1120 1058 L 1000 1058 Z" fill="#2b3038" />
      <rect x={1170} y={1110} width={12} height={14} rx={3} fill="#fff4cf" />
      <rect x={984} y={1080} width={30} height={6} rx={3} fill="#3a3f46" />
      <rect x={470} y={1210} width={712} height={20} fill="#26292e" />
      <Wheel x={570} y={1228} r={34} spin={0} />
      <Wheel x={660} y={1228} r={34} spin={0} />
      <Wheel x={1090} y={1228} r={34} spin={0} />
      <path d={`M 472 1188 L 472 1214 L 300 ${G} L 284 ${G - 8} Z`} fill="#9aa0a6" />
      {[0, 1, 2, 3, 4].map((k) => <line key={k} x1={300 + k * 34} y1={G - 6 - k * 13} x2={306 + k * 34} y2={G - 2 - k * 13} stroke="#6c7178" strokeWidth={3} />)}
      {/* A mattress leaning on the truck. */}
      <rect x={880} y={1080} width={60} height={210} rx={16} fill={by(tod, '#d9dcdf', '#6e737a', '#4c5057')} transform="rotate(-6 910 1290)" />
      {/* The SOLD sign in the front yard. */}
      <rect x={210} y={1170} width={10} height={300} fill="#3a3f46" />
      <rect x={110} y={1186} width={110} height={8} fill="#3a3f46" />
      <rect x={116} y={1204} width={96} height={70} fill="#e4e1da" />
      <rect x={124} y={1216} width={80} height={10} fill="#5a6068" opacity={0.6} />
      <rect x={120} y={1164} width={88} height={26} fill={C.orange} />
      <text x={164} y={1184} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={20} letterSpacing={1} fill="#fff">SOLD</text>
      {/* A mover wheeling boxes across on a dolly (behind the couch). */}
      <g transform={`translate(${dolly} 1400) scale(3.1)`}>
        <Person x={0} y={0} pose="walk" phase={frame / 4} tone="#6f757e" face={-1} />
        <path d="M -12 -50 L -26 0 L -40 0" stroke="#3a3f46" strokeWidth={2.5} fill="none" />
        <circle cx={-26} cy={-3} r={4} fill="#16171a" />
        {[0, 1].map((k) => <rect key={k} x={-46 + k * 2} y={-26 - k * 22} width={24} height={22} fill={by(tod, '#a38a68', '#5f513f', '#463c30')} stroke="#7a6548" strokeWidth={1} />)}
      </g>
      {/* The other mover carrying a box from the lawn to the ramp. */}
      <g transform={`translate(${mx} ${G + 40}) scale(3.1)`}>
        <Person x={0} y={0} pose="walk" phase={frame / 4} tone="#6f757e" face={carry ? -1 : 1} />
        {carry && <rect x={-15} y={-56} width={30} height={24} fill={by(tod, '#a38a68', '#5f513f', '#463c30')} stroke="#7a6548" strokeWidth={1} />}
      </g>
      {/* Out on the lawn: the couch, a floor lamp, a plant, a stack of boxes. */}
      <rect x={410} y={1290} width={6} height={180} fill="#2a2d32" />
      <ellipse cx={413} cy={1470} rx={26} ry={6} fill="#2a2d32" />
      <path d="M 380 1300 L 446 1300 L 434 1250 L 392 1250 Z" fill="#cfc8b8" />
      <rect x={480} y={1370} width={320} height={60} rx={14} fill={couch} />
      <rect x={470} y={1420} width={340} height={40} rx={8} fill={couch} />
      <rect x={450} y={1390} width={50} height={78} rx={18} fill={couch} />
      <rect x={780} y={1390} width={50} height={78} rx={18} fill={couch} />
      <rect x={490} y={1460} width={12} height={12} fill="#2a2d32" />
      <rect x={790} y={1460} width={12} height={12} fill="#2a2d32" />
      <rect x={520} y={1384} width={110} height={36} rx={10} fill="#000" opacity={0.08} />
      <rect x={650} y={1384} width={110} height={36} rx={10} fill="#000" opacity={0.08} />
      <Plant x={880} y={1480} s={0.85} frame={frame} tod={tod} i={2} />
      <Box x={930} y={1500} w={130} h={100} tod={tod} />
      <Box x={1066} y={1500} w={110} h={80} tod={tod} />
      <Box x={946} y={1400} w={100} h={80} tod={tod} />
      <Box x={1080} y={1420} w={84} h={60} tod={tod} />
      <Box x={600} y={1560} w={120} h={70} tod={tod} label={false} />
      {/* The homeowner on the phone. */}
      <Figure x={300} y={1560} s={3.2} tone="#7a8089" face={1} />
      <HandPhone x={300} y={1560} s={3.2} face={1} frame={frame} ring={ring} />
      {/* Foreground: hedge, sidewalk, the road. */}
      {Array.from({ length: 10 }, (_, k) => <circle key={k} cx={-260 + k * 180} cy={1720 + (k % 2) * 20} r={90 + (k % 3) * 16} fill={pal.tree[k % 3]} />)}
      <rect x={-300} y={1760} width={1680} height={80} fill={pal.pave} />
      <rect x={-300} y={1840} width={1680} height={16} fill={pal.kerb} />
      <rect x={-300} y={1856} width={1680} height={470} fill={pal.road} />
      {Array.from({ length: 8 }, (_, k) => <rect key={k} x={-260 + k * 220} y={2060} width={110} height={10} fill={pal.dash} opacity={0.5} />)}
      <rect x={-300} y={1700} width={1680} height={620} fill="url(#shade)" opacity={0.5} />
    </g>
  );
}

export const HOME_SETS: SetDef[] = [
  { id: 'backyard_dig', tod: 'day', shots: [{ x: 560, y: 1150, z: 1.08 }, { x: 700, y: 1220, z: 1.8, dx: 0.8 }, { x: 240, y: 1040, z: 2.1, dx: -0.5 }], Draw: BackyardDig },
  { id: 'couch_phone', shots: [{ x: 520, y: 1160, z: 1.06 }, { x: 380, y: 1200, z: 2.2, dx: 0.4 }, { x: 640, y: 1220, z: 1.6, dx: -0.5 }], Draw: CouchPhone },
  { id: 'kitchen_table', shots: [{ x: 520, y: 1180, z: 1.06 }, { x: 380, y: 1240, z: 2.2, dx: 0.4 }, { x: 600, y: 1300, z: 1.7, dx: -0.4 }], Draw: KitchenTable },
  { id: 'bed_phone', tod: 'night', shots: [{ x: 520, y: 1180, z: 1.06 }, { x: 400, y: 1200, z: 2.3, dx: 0.3 }, { x: 580, y: 1220, z: 1.6, dx: -0.3 }], Draw: BedPhone },
  { id: 'leaky_sink', shots: [{ x: 540, y: 1080, z: 1.04 }, { x: 600, y: 1300, z: 2.2, dx: 0.3 }, { x: 520, y: 900, z: 1.8, dx: -0.4 }], Draw: LeakySink },
  { id: 'water_heater', shots: [{ x: 540, y: 1160, z: 1.05 }, { x: 560, y: 1340, z: 2.2, dx: 0.3 }, { x: 380, y: 1300, z: 1.7, dx: 0.5 }], Draw: WaterHeater },
  { id: 'roof_leak', shots: [{ x: 540, y: 1020, z: 1.05 }, { x: 680, y: 1080, z: 1.7, dx: 0.1 }, { x: 620, y: 1300, z: 2.2, dx: 0.2 }], Draw: RoofLeak },
  { id: 'bathroom_reno', shots: [{ x: 540, y: 1120, z: 1.05 }, { x: 620, y: 1220, z: 1.9, dx: 0.5 }, { x: 860, y: 1340, z: 2.2, dx: -0.4 }], Draw: BathroomReno },
  { id: 'front_door', tod: 'dusk', shots: [{ x: 540, y: 1080, z: 1.05 }, { x: 500, y: 1100, z: 2.1, dx: 0.3 }, { x: 560, y: 1160, z: 1.6, dx: -0.4 }], Draw: FrontDoor },
  { id: 'home_office', shots: [{ x: 560, y: 1160, z: 1.06 }, { x: 470, y: 1220, z: 2.3, dx: 0.3 }, { x: 380, y: 1230, z: 1.7, dx: 0.4 }], Draw: HomeOffice },
  { id: 'moving_day', tod: 'day', shots: [{ x: 540, y: 1150, z: 1.05 }, { x: 520, y: 1300, z: 1.7, dx: 0.4 }, { x: 300, y: 1380, z: 2.2, dx: 0.2 }], Draw: MovingDay },
];
