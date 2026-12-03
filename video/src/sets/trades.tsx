// Sets for the "trades" group (see lib/marketing/story-sets.js for what each one shows): job sites,
// contractors, property management. Same look as the street: flat muted shapes, faceless people,
// one orange accent on whatever needs attention.
import type React from 'react';
import { C } from '../theme';
import { Glow, Person, Vehicle, Win, hash, wrap, type Kit, type Pal, type Tod } from '../World';
import type { SetDef, SetProps } from './types';
import { Clouds, DeskPhone, Sky, Steam, StreetWindow, wood } from './parts';

// ------------------------------------------------------------------ small helpers

export const tc = (tod: Tod, d: string, k: string, n: string) => (tod === 'day' ? d : tod === 'dusk' ? k : n);
/** 0 → 1 → 0 over one period. */
export const tri = (v: number) => { const f = ((v % 1) + 1) % 1; return f < 0.5 ? f * 2 : 2 - f * 2; };
export const SKIN = '#c9ccd1';
/** The brand cut to at most n characters at a word break ("STONECREST BUILDERS", 16 → "STONECREST"). */
export const fit = (b: string, n: number) => (b.length <= n ? b : b.slice(0, n + 1).replace(/\s+\S*$/, '') || b.slice(0, n));

type PersonArgs = Omit<Parameters<typeof Person>[0], 'x' | 'y'>;
/**
 * A person at set scale with arms. Each arm is [hx, hy] or [ex, ey, hx, hy] in the little person's own
 * units (shoulder at 0, -52; the head is at about 0, -70). `children` draw in the same units.
 */
export function Worker({ x, y, s = 3, arms = [], children, back, ...rest }: { x: number; y: number; s?: number; arms?: number[][]; children?: React.ReactNode; back?: React.ReactNode } & PersonArgs) {
  const tone = rest.tone || '#8a9099';
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {back}
      <Person x={0} y={0} {...rest} />
      {arms.map((a, k) => {
        const sx = (k ? 4 : -4) * (rest.face || 1);
        const d = a.length === 4 ? `M ${sx} -52 L ${a[0]} ${a[1]} L ${a[2]} ${a[3]}` : `M ${sx} -52 L ${a[0]} ${a[1]}`;
        const hx = a.length === 4 ? a[2] : a[0];
        const hy = a.length === 4 ? a[3] : a[1];
        return (
          <g key={k}>
            <path d={d} stroke={tone} strokeWidth={5.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={hx} cy={hy} r={3.4} fill={SKIN} />
          </g>
        );
      })}
      {children}
    </g>
  );
}

/** A straight ladder from a bottom centre to a top centre (rails taper a little). */
export function Ladder({ bx, by, tx, ty, w = 64, tw = 48, c = '#a9adb2', step = 46, rail = 8 }: { bx: number; by: number; tx: number; ty: number; w?: number; tw?: number; c?: string; step?: number; rail?: number }) {
  const n = Math.floor((by - ty) / step);
  return (
    <g>
      <line x1={bx - w / 2} y1={by} x2={tx - tw / 2} y2={ty} stroke={c} strokeWidth={rail} strokeLinecap="round" />
      <line x1={bx + w / 2} y1={by} x2={tx + tw / 2} y2={ty} stroke={c} strokeWidth={rail} strokeLinecap="round" />
      {Array.from({ length: n }, (_, k) => {
        const f = (k + 0.6) / (n + 0.2);
        const y = by + (ty - by) * f;
        const cx = bx + (tx - bx) * f;
        const hw = (w + (tw - w) * f) / 2;
        return <line key={k} x1={cx - hw} y1={y} x2={cx + hw} y2={y} stroke={c} strokeWidth={rail * 0.7} />;
      })}
    </g>
  );
}

const V_LEN: Record<Kit['vehicle'], number> = { van: 158, pickup: 170, car: 142, semi: 330, delivery: 142 };
export const vehTint = (tod: Tod) => tc(tod, '#d9dcdf', '#8f949a', '#6f747a');
/**
 * The business's own vehicle, scaled so it is `w` long; (x, y) is its left end at ground level.
 * Facing left (dir -1) the brand is redrawn so it doesn't read mirrored; `plain` leaves the brand off
 * (for a vehicle at the edge of the frame, where its lettering would be cut).
 */
export function KitVeh({ kit, x, y, w, frame, tod, dir = 1, still = true, plain = false }: { kit: Kit; x: number; y: number; w: number; frame: number; tod: Tod; dir?: 1 | -1; still?: boolean; plain?: boolean }) {
  const s = w / V_LEN[kit.vehicle];
  const lettered = kit.vehicle === 'van' || kit.vehicle === 'semi';
  const redraw = !plain && dir === -1 && lettered;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <Vehicle kind={kit.vehicle} x={0} y={0} dir={dir} frame={still ? 0 : frame} tint={vehTint(tod)} brand={plain || redraw ? undefined : fit(kit.brand, kit.vehicle === 'semi' ? 20 : 16)} lights={false} />
      {redraw && kit.vehicle === 'van' && (
        <>
          <rect x={0} y={-46} width={158} height={7} fill={C.orange} />
          <text x={146} y={-58} textAnchor="end" fontFamily="DM Sans" fontWeight={800} fontSize={10} letterSpacing={0.5} fill="#5c6168">{fit(kit.brand, 16)}</text>
        </>
      )}
      {redraw && kit.vehicle === 'semi' && (
        <>
          <rect x={94} y={-60} width={236} height={6} fill={C.orange} />
          <text x={314} y={-80} textAnchor="end" fontFamily="DM Sans" fontWeight={800} fontSize={20} letterSpacing={1.5} fill="#5c6168">{fit(kit.brand, 20)}</text>
        </>
      )}
    </g>
  );
}

/** A view out of a window: sky, the buildings across the street (lit at night), a car going by. */
export function Outside({ id, x, y, w, h, pal, frame, tod, kit, parked, car = true }: { id: string; x: number; y: number; w: number; h: number; pal: Pal; frame: number; tod: Tod; kit?: Kit; parked?: boolean; car?: boolean }) {
  const road = y + h * 0.86;
  const s = h / 420;
  const cx = wrap(frame * 2.6, -200, w + 200);
  return (
    <g>
      <clipPath id={id}><rect x={x} y={y} width={w} height={h} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x={x} y={y} width={w} height={h} fill="url(#sky)" />
        {Array.from({ length: Math.ceil(w / 90) + 1 }, (_, k) => {
          const top = y + h * (0.3 + hash(k + 3) * 0.22);
          return (
            <g key={k}>
              <rect x={x + k * 90 - 10} y={top} width={78} height={h} fill={pal.far} />
              {[0, 1].map((r) => [0, 1].map((c) => (
                <rect key={`${r}${c}`} x={x + k * 90 + 4 + c * 30} y={top + 16 + r * 40} width={18} height={24} fill={hash(k * 7 + r * 3 + c) < pal.lit ? '#e9cf94' : pal.glass} opacity={0.9} />
              )))}
            </g>
          );
        })}
        <rect x={x} y={road} width={w} height={h} fill={pal.road} />
        {parked && kit && <KitVeh kit={kit} x={x + w * 0.12} y={road + 8 * s} w={170 * s * 1.6} frame={frame} tod={tod} />}
        {car && <g transform={`translate(${x + cx - 100} ${road + 14 * s}) scale(${s * 1.2})`}><Vehicle kind="car" x={0} y={0} dir={1} frame={frame} tint={tc(tod, '#7d8a96', '#4a525b', '#3a4048')} lights={tod !== 'day'} /></g>}
      </g>
    </g>
  );
}

/** A plain toolbox; (x, y) is its bottom-left. */
export function Toolbox({ x, y, w = 170, h = 80, open = false, brand }: { x: number; y: number; w?: number; h?: number; open?: boolean; brand?: string }) {
  return (
    <g>
      {open && <path d={`M ${x + 6} ${y - h} L ${x - 30} ${y - h - 56} L ${x + w - 40} ${y - h - 70} L ${x + w - 6} ${y - h}`} fill="#4b5860" />}
      {open && [0, 1, 2, 3].map((k) => <rect key={k} x={x + 20 + k * 34} y={y - h - 30 - (k % 2) * 10} width={10} height={40} rx={3} fill={['#9aa0a8', '#3a3f46', '#c9ccd1', '#6f757e'][k]} />)}
      <rect x={x} y={y - h} width={w} height={h} rx={6} fill="#5c6b73" />
      <rect x={x} y={y - h} width={w} height={14} fill="#4b5860" />
      {!open && <rect x={x + w / 2 - 34} y={y - h - 16} width={68} height={16} rx={6} fill="none" stroke="#3a3f46" strokeWidth={6} />}
      {brand && <text x={x + w / 2} y={y - h / 2 + 12} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={Math.min(18, (w - 16) / Math.max(4, brand.length * 0.66))} letterSpacing={1} fill="#c9ccd1">{brand}</text>}
    </g>
  );
}

/** A sawhorse, (x, y) = middle of its top bar, standing on y + h. */
export function Sawhorse({ x, y, h = 90, c }: { x: number; y: number; h?: number; c: string }) {
  return (
    <g>
      <path d={`M ${x - 40} ${y} L ${x - 60} ${y + h} M ${x - 20} ${y} L ${x - 6} ${y + h} M ${x + 40} ${y} L ${x + 60} ${y + h} M ${x + 20} ${y} L ${x + 6} ${y + h}`} stroke={c} strokeWidth={9} />
      <rect x={x - 60} y={y - 6} width={120} height={14} fill={c} />
    </g>
  );
}

// ------------------------------------------------------------------ 1. a house being framed

function JobSiteFraming({ frame, pal, tod, kit }: SetProps) {
  const lum = tc(tod, '#b9a27c', '#6e604b', '#4f463a');
  const lumD = tc(tod, '#9c8664', '#584c3c', '#40382f');
  const dirt = tc(tod, '#6a5848', '#3b3129', '#30281f');
  const dirtD = tc(tod, '#4c3f33', '#2a231d', '#211b16');
  const conc = tc(tod, '#8f918e', '#4d4f4f', '#3a3c3c');
  const osb = tc(tod, '#a68f67', '#5f5240', '#463d31');
  const lad = tc(tod, '#a9adb2', '#61666c', '#4c5056');
  const lit = tod !== 'day';
  const studs1 = Array.from({ length: 19 }, (_, k) => 100 + k * 48);
  const cripples1 = new Set([340, 388, 436]);
  const door1 = new Set([676, 724]);
  const studs2 = Array.from({ length: 12 }, (_, k) => 100 + k * 48);
  // Worker on the deck hammering the brace.
  const hit = Math.abs(Math.sin(frame / 6));
  // Worker carrying a stud back and forth.
  const cyc = (frame % 300) / 300;
  const cx = 760 + 420 * tri(cyc);
  const cFace: 1 | -1 = cyc < 0.5 ? 1 : -1;
  // The circular saw moving on the board.
  const sawX = 300 + 26 * Math.sin(frame / 14);
  const kick = frame % 40 < 4 ? 2 : 0;
  const brand = fit(kit.brand, 18);
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={1000} />
      <Clouds pal={pal} frame={frame} y={240} />
      {[0, 1, 2, 3].map((k) => (
        <g key={k}>
          <rect x={-200 + k * 420} y={780 - (k % 2) * 50} width={300} height={240} fill={pal.far} />
          <path d={`M ${-220 + k * 420} ${780 - (k % 2) * 50} L ${-50 + k * 420} ${660 - (k % 2) * 50} L ${120 + k * 420} ${780 - (k % 2) * 50} Z`} fill={pal.far} />
          <Win x={-140 + k * 420} y={830 - (k % 2) * 50} w={56} h={64} lit={hash(k + 11) < pal.lit} pal={pal} />
        </g>
      ))}
      <rect x={-300} y={990} width={1680} height={1330} fill={dirt} />
      <rect x={-300} y={990} width={1680} height={30} fill={dirtD} opacity={0.5} />
      {/* Concrete slab. */}
      <rect x={80} y={1180} width={920} height={70} fill={conc} />
      <rect x={80} y={1236} width={920} height={14} fill="#000" opacity={0.18} />
      {/* Ground floor walls: studs, plates, a window and a door opening. */}
      {studs1.map((x) => {
        if (door1.has(x)) return <rect key={x} x={x} y={868} width={12} height={48} fill={lum} />;
        if (cripples1.has(x)) return <g key={x}><rect x={x} y={868} width={12} height={32} fill={lum} /><rect x={x} y={1052} width={12} height={112} fill={lum} /></g>;
        return <rect key={x} x={x} y={868} width={12} height={296} fill={lum} />;
      })}
      <rect x={968} y={868} width={12} height={296} fill={lum} />
      <rect x={292} y={900} width={204} height={34} fill={lumD} />
      <rect x={304} y={1040} width={180} height={12} fill={lumD} />
      <rect x={628} y={916} width={156} height={32} fill={lumD} />
      <rect x={100} y={1164} width={540} height={16} fill={lumD} />
      <rect x={772} y={1164} width={208} height={16} fill={lumD} />
      <rect x={100} y={836} width={880} height={16} fill={lum} />
      <rect x={100} y={852} width={880} height={16} fill={lumD} />
      {/* One wall already sheathed. */}
      <rect x={100} y={852} width={192} height={328} fill={osb} />
      {[148, 196, 244].map((x) => <line key={x} x1={x + 6} y1={860} x2={x + 6} y2={1176} stroke="#000" strokeOpacity={0.15} strokeWidth={2} strokeDasharray="4 14" />)}
      {Array.from({ length: 14 }, (_, k) => <rect key={k} x={110 + hash(k) * 170} y={870 + hash(k + 40) * 290} width={8} height={3} fill="#000" opacity={0.12} />)}
      {/* Floor system and the second storey, half built. */}
      <rect x={92} y={796} width={896} height={40} fill={lumD} />
      <rect x={92} y={788} width={896} height={8} fill={lum} />
      {studs2.map((x) => {
        if (x === 292 || x === 340) return <g key={x}><rect x={x} y={532} width={12} height={48} fill={lum} /><rect x={x} y={690} width={12} height={82} fill={lum} /></g>;
        return <rect key={x} x={x} y={532} width={12} height={240} fill={lum} />;
      })}
      <rect x={244} y={580} width={156} height={30} fill={lumD} />
      <rect x={256} y={680} width={132} height={10} fill={lumD} />
      <rect x={100} y={772} width={540} height={16} fill={lumD} />
      <rect x={100} y={500} width={540} height={16} fill={lum} />
      <rect x={100} y={516} width={540} height={16} fill={lumD} />
      {/* The gable truss and a temporary brace. */}
      <path d="M 88 504 L 370 330 L 652 504" stroke={lum} strokeWidth={16} fill="none" strokeLinejoin="round" />
      <path d="M 370 336 L 370 500 M 370 500 L 229 420 M 370 500 L 511 420" stroke={lumD} strokeWidth={10} />
      <line x1={640} y1={530} x2={830} y2={786} stroke={lum} strokeWidth={10} />
      {/* Ladders: one to the deck, one on the left. */}
      <Ladder bx={44} by={1250} tx={60} ty={760} w={60} tw={50} c={lad} />
      <Ladder bx={890} by={1250} tx={890} ty={812} w={64} tw={48} c={lad} />
      {/* On the ladder with a nail gun at the top plate. */}
      <path d={`M 900 ${1112 - 96 * 2.8} C 980 900 960 1200 1000 1250`} stroke="#2a2d32" strokeWidth={4} fill="none" />
      <Worker x={890} y={1112} s={2.8} hat tone="#7a8089" arms={[[-10, -84], [10, -86]]}>
        <rect x={-15} y={-98 - kick} width={30} height={11} rx={3} fill="#3a3f46" />
      </Worker>
      {/* On the deck, nailing the brace. */}
      <Worker x={706} y={788} s={2.8} hat face={-1} tone="#6f757e" arms={[[-12, -34, -26, -42 - hit * 16], [8, -30]]}>
        <g transform={`translate(-26 ${-42 - hit * 16}) rotate(${-40 - hit * 50})`}>
          <line x1={0} y1={4} x2={0} y2={-16} stroke="#5a4e3e" strokeWidth={3} />
          <rect x={-6} y={-20} width={12} height={5} fill="#3a3f46" />
        </g>
      </Worker>
      {/* The pickup or van behind the lumber pile. */}
      <KitVeh kit={kit} x={1000} y={1262} w={370} frame={frame} tod={tod} dir={-1} plain />
      {/* Lumber pile on bunks. */}
      {[1050, 1200, 1340].map((x) => <rect key={x} x={x} y={1330} width={30} height={22} fill={dirtD} />)}
      {[0, 1, 2, 3, 4, 5].map((r) => (
        <g key={r}>
          <rect x={1030 + (r % 2) * 10} y={1316 - r * 15} width={360} height={14} fill={r % 2 ? lumD : lum} />
          {Array.from({ length: 9 }, (_, c) => <rect key={c} x={1032 + (r % 2) * 10} y={1316 - r * 15} width={3} height={14} fill="#000" opacity={0.15} transform={`translate(${c * 0} 0)`} />)}
        </g>
      ))}
      {[1110, 1290].map((x) => <rect key={x} x={x} y={1238} width={5} height={94} fill="#2a2d32" />)}
      {/* Walking a stud over. */}
      <Worker x={cx} y={1340} s={2.8} pose="walk" phase={frame / 4} hat face={cFace} tone="#8a9099" arms={[[-12, -66], [10, -66]]}>
        <rect x={-64} y={-72} width={128} height={6} fill={lum} />
      </Worker>
      {/* The site sign. */}
      <rect x={646} y={1380} width={10} height={180} fill={dirtD} />
      <rect x={846} y={1380} width={10} height={180} fill={dirtD} />
      <rect x={606} y={1376} width={290} height={96} fill={tc(tod, '#e4e1da', '#8a8f96', '#6d7279')} />
      <rect x={606} y={1456} width={290} height={8} fill={pal.trim} />
      <text x={751} y={1434} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={Math.min(34, 262 / Math.max(6, brand.length * 0.64))} letterSpacing={1.5} fill="#3a3f46">{brand}</text>
      {/* Cutting at the sawhorses. */}
      <Worker x={350} y={1470} s={2.8} hat face={-1} tone="#7d838c" arms={[[-8, -34, (sawX - 350) / 2.8 + 6, -22], [(sawX - 350) / 2.8 - 6, -24]]} />
      <Sawhorse x={210} y={1432} h={96} c={lumD} />
      <Sawhorse x={480} y={1432} h={96} c={lumD} />
      <rect x={120} y={1418} width={440} height={16} fill={lum} />
      <circle cx={sawX} cy={1440} r={24} fill="#8d9197" />
      <line x1={sawX} y1={1440} x2={sawX + 22 * Math.cos(frame)} y2={1440 + 22 * Math.sin(frame)} stroke="#3a3f46" strokeWidth={3} />
      <rect x={sawX - 34} y={1390} width={62} height={28} rx={8} fill="#3a3f46" />
      {Array.from({ length: 7 }, (_, k) => {
        const p = (frame / 9 + k / 7) % 1;
        return <rect key={k} x={sawX + 30 + p * 90} y={1434 - p * 30 + p * p * 90} width={5} height={5} fill={lum} opacity={1 - p} />;
      })}
      <path d={`M ${sawX - 30} 1394 C 600 1380 600 1560 760 1600 S 1100 1580 1380 1620`} stroke="#2a2d32" strokeWidth={5} fill="none" />
      {/* Work light, on at dusk and night. */}
      <path d="M 1000 1250 L 980 1000 L 1020 1250 M 980 1000 L 960 1250" stroke="#3a3f46" strokeWidth={5} />
      <rect x={952} y={968} width={52} height={38} rx={4} fill="#3a3f46" />
      <rect x={952} y={974} width={10} height={26} fill={lit ? '#fff0c4' : '#8d9297'} />
      {lit && <Glow x={700} y={980} rx={460} ry={340} o={0.9} />}
      {/* Foreground: tyre tracks, gravel, offcuts, dirt mounds. */}
      <path d="M -300 1720 C 200 1640 700 1700 1380 1600" stroke={dirtD} strokeWidth={22} fill="none" opacity={0.5} />
      <path d="M -300 1800 C 200 1720 700 1780 1380 1680" stroke={dirtD} strokeWidth={22} fill="none" opacity={0.5} />
      <path d="M 960 1660 Q 1140 1520 1380 1600 L 1380 1700 L 940 1700 Z" fill={tc(tod, '#7d7f7c', '#454746', '#363837')} />
      {Array.from({ length: 10 }, (_, k) => <rect key={k} x={-200 + hash(k + 21) * 1300} y={1560 + hash(k + 50) * 220} width={40 + hash(k) * 50} height={10} fill={k % 2 ? lum : lumD} transform={`rotate(${hash(k + 9) * 60 - 30} ${-180 + hash(k + 21) * 1300} ${1565 + hash(k + 50) * 220})`} />)}
      <rect x={560} y={1500} width={54} height={60} rx={6} fill="#5c6b73" />
      {Array.from({ length: 9 }, (_, k) => <circle key={k} cx={-260 + k * 190} cy={1980 + (k % 2) * 30} r={110 + (k % 3) * 20} fill={dirtD} />)}
      <rect x={-300} y={2040} width={1680} height={300} fill={dirtD} />
    </g>
  );
}

// ------------------------------------------------------------------ 2. a room half drywalled

function DrywallRoom({ frame, pal, tod, t }: SetProps) {
  const dw = tc(tod, '#b3b2ab', '#64635e', '#4d4c48');
  const mud = tc(tod, '#cfcbc0', '#76736b', '#5c5a54');
  const lum = tc(tod, '#b9a27c', '#6e604b', '#4f463a');
  const lumD = tc(tod, '#9c8664', '#584c3c', '#40382f');
  const ins = tc(tod, '#b9a678', '#6a5f45', '#4d4534');
  const ceil = tc(tod, '#9a9a94', '#4e4e4a', '#3c3c39');
  const floor = tc(tod, '#6f6a60', '#3f3c37', '#302e2a');
  const F = 1380;
  // Taping the seam: the mud climbs the seam as the scene goes on, the knife strokes up and down.
  const top = Math.max(940, 1230 - t * 1.6);
  const kn = 960 + 70 * tri(frame / 60);
  const ky = Math.max(kn, top - 10);
  // Someone carrying a sheet across.
  const cyc = (frame % 360) / 360;
  const wx = 1120 - 460 * tri(cyc);
  const wFace: 1 | -1 = cyc < 0.5 ? -1 : 1;
  const sway = Math.sin(frame / 40) * 3;
  return (
    <g>
      <rect x={-300} y={-400} width={1680} height={810} fill={ceil} />
      <rect x={-300} y={396} width={1680} height={14} fill="#000" opacity={0.15} />
      {/* Finished drywall on the left, with a window. */}
      <rect x={-300} y={410} width={760} height={F - 410} fill={dw} />
      {[-120, 370].map((x) => <rect key={x} x={x - 22} y={410} width={44} height={F - 410} fill={mud} opacity={0.35} />)}
      <rect x={-130} y={410} width={20} height={F - 410} fill={mud} />
      <rect x={360} y={top} width={20} height={F - top} fill={mud} />
      <rect x={356} y={top - 6} width={28} height={10} rx={5} fill={mud} opacity={0.7} />
      {Array.from({ length: 5 }, (_, r) => [-40, 120, 250].map((x) => <circle key={`${r}${x}`} cx={x} cy={1000 + r * 76} r={7} fill={mud} />))}
      <StreetWindow x={20} y={560} w={260} h={300} pal={pal} frame={frame} tod={tod} />
      <rect x={4} y={870} width={292} height={14} fill={tc(tod, '#c9c8c2', '#6e6d68', '#55544f')} />
      {/* Bare studs with insulation on the right. */}
      <rect x={460} y={410} width={920} height={F - 410} fill={tc(tod, '#4e5156', '#2a2c30', '#202226')} />
      {Array.from({ length: 15 }, (_, k) => {
        const x = 470 + k * 64;
        return (
          <g key={k}>
            {k < 14 && <rect x={x + 18} y={420} width={42} height={F - 440} fill={ins} />}
            {k < 14 && Array.from({ length: 12 }, (_, r) => <path key={r} d={`M ${x + 20} ${470 + r * 76} q 20 16 40 0`} stroke="#000" strokeOpacity={0.12} strokeWidth={3} fill="none" />)}
            <rect x={x} y={410} width={18} height={F - 410} fill={lum} />
          </g>
        );
      })}
      <rect x={460} y={410} width={920} height={18} fill={lumD} />
      <rect x={460} y={F - 18} width={920} height={18} fill={lumD} />
      <rect x={700} y={1080} width={30} height={44} rx={3} fill="#5f7486" />
      <path d="M 715 1080 C 715 900 760 800 760 420" stroke="#2a2d32" strokeWidth={4} fill="none" />
      {/* One sheet already up on the right. */}
      <rect x={1150} y={410} width={240} height={F - 410} fill={dw} />
      {Array.from({ length: 6 }, (_, r) => <circle key={r} cx={1170} cy={500 + r * 150} r={4} fill="#6f6a60" />)}
      {/* Sheets leaning on the studs. */}
      {[0, 1, 2, 3].map((k) => <path key={k} d={`M ${720 + k * 12} ${F} L ${780 + k * 12} 880 L ${960 + k * 12} 880 L ${900 + k * 12} ${F} Z`} fill={k % 2 ? dw : mud} stroke="#000" strokeOpacity={0.15} strokeWidth={3} />)}
      {/* Hanging work bulb. */}
      <g transform={`rotate(${sway} 620 -400)`}>
        <line x1={620} y1={-400} x2={620} y2={480} stroke="#2a2d32" strokeWidth={3} />
        <circle cx={620} cy={492} r={16} fill="#fff0c4" />
      </g>
      <Glow x={620 + sway * 14} y={500} rx={380} ry={300} o={0.75} />
      {/* Floor and drop cloth. */}
      <rect x={-300} y={F} width={1680} height={2320 - F} fill={floor} />
      <rect x={-300} y={F} width={1680} height={140} fill="url(#shade)" opacity={0.4} />
      <path d="M -140 1410 L 560 1404 Q 600 1430 580 1480 L -160 1490 Z" fill={tc(tod, '#c4bdb0', '#6d685f', '#524e48')} />
      <path d="M -60 1420 l 80 50 M 200 1414 l 60 60 M 420 1410 l 40 60" stroke="#000" strokeOpacity={0.12} strokeWidth={4} />
      {/* The step ladder and the taper. */}
      <path d={`M 380 ${F} L 440 1060 M 520 ${F} L 470 1060`} stroke={tc(tod, '#a9adb2', '#61666c', '#4c5056')} strokeWidth={12} />
      {[1140, 1220, 1300].map((y) => <rect key={y} x={380 + ((F - y) / 320) * 60 - 6} y={y} width={60} height={10} fill={tc(tod, '#a9adb2', '#61666c', '#4c5056')} />)}
      <rect x={426} y={1050} width={52} height={14} fill="#5c6168" />
      <Worker x={432} y={1220} s={3} face={-1} tone="#6f757e" arms={[[-12, -40, -18, (ky - 1220) / 3], [10, -34, 16, -44]]}>
        <g transform={`translate(-18 ${(ky - 1220) / 3})`}><rect x={-7} y={-2} width={4} height={10} fill="#3a3f46" /><rect x={-12} y={-6} width={10} height={3} fill="#c9ccd1" /></g>
        <rect x={8} y={-48} width={22} height={6} rx={2} fill="#9aa0a8" />
      </Worker>
      {/* Mud bucket, T-square, screw gun. */}
      <path d="M 560 1300 L 640 1300 L 632 1384 L 568 1384 Z" fill="#d9d6cf" opacity={tod === 'day' ? 1 : 0.6} />
      <rect x={556} y={1296} width={88} height={10} rx={4} fill="#b9b6af" opacity={tod === 'day' ? 1 : 0.6} />
      <line x1={600} y1={1300} x2={620} y2={1240} stroke="#3a3f46" strokeWidth={6} />
      <path d="M 660 1380 L 680 900 L 700 900" stroke="#8d9197" strokeWidth={8} fill="none" />
      <path d="M 660 1376 l 0 -20 l 46 0 l 0 -24 l 18 0 l 0 44 z" fill={C.orange} />
      {/* Carrying a sheet. */}
      <Worker x={wx} y={1460} s={3} pose="walk" phase={frame / 4} face={wFace} tone="#8a9099" arms={[[-22, -22], [22, -22]]}>
        <rect x={-62} y={-60} width={124} height={42} fill={dw} stroke="#000" strokeOpacity={0.15} strokeWidth={1.5} />
      </Worker>
      {/* Foreground: sawhorses with an offcut, scraps, a cord. */}
      <Sawhorse x={180} y={1760} h={110} c={lumD} />
      <Sawhorse x={760} y={1760} h={110} c={lumD} />
      <rect x={60} y={1730} width={840} height={26} fill={dw} />
      <path d="M -300 1960 C 100 1900 400 2000 1380 1920" stroke="#2a2d32" strokeWidth={6} fill="none" />
      {Array.from({ length: 8 }, (_, k) => <rect key={k} x={-200 + hash(k + 4) * 1400} y={1600 + hash(k + 8) * 120} width={50 + hash(k) * 60} height={30} fill={dw} transform={`rotate(${hash(k + 2) * 40 - 20} ${-180 + hash(k + 4) * 1400} ${1610 + hash(k + 8) * 120})`} />)}
      {Array.from({ length: 16 }, (_, k) => {
        const p = (frame / 200 + hash(k)) % 1;
        return <circle key={k} cx={300 + hash(k + 30) * 700 + Math.sin(frame / 30 + k) * 20} cy={1300 - p * 800} r={3} fill="#fff" opacity={0.18 * (1 - p)} />;
      })}
    </g>
  );
}

// ------------------------------------------------------------------ 3. measuring a wall at the customer's house

function EstimateVisit({ frame, pal, tod, kit }: SetProps) {
  const wall = pal.wall[3];
  const F = 1380;
  const lit = tod !== 'day';
  const pull = 0.5 + 0.5 * Math.sin(frame / 45);
  const caseX = 400 + 80 * pull;
  const s = 3.2;
  const px = caseX + 30 * s;
  const tapeY = 1150;
  const fl = wood(tod);
  const sofa = tc(tod, '#6c7480', '#3a4048', '#2e3339');
  const brand = fit(kit.brand, 14);
  return (
    <g>
      <rect x={-300} y={-400} width={1680} height={F + 400} fill={wall} />
      <rect x={-300} y={400} width={1680} height={16} fill={pal.trim} />
      {/* Window with the van parked outside. */}
      <Outside id="tr-ev-win" x={640} y={520} w={340} h={380} pal={pal} frame={frame} tod={tod} kit={kit} parked />
      <rect x={630} y={510} width={360} height={400} fill="none" stroke={tc(tod, '#c9c8c2', '#6e6d68', '#55544f')} strokeWidth={20} />
      <rect x={806} y={520} width={8} height={380} fill={tc(tod, '#c9c8c2', '#6e6d68', '#55544f')} />
      <rect x={610} y={904} width={400} height={18} fill={tc(tod, '#c9c8c2', '#6e6d68', '#55544f')} />
      <path d="M 590 480 L 650 480 L 640 960 L 580 960 Z" fill={tc(tod, '#7b7f86', '#41454b', '#34373c')} />
      <path d="M 970 480 L 1030 480 L 1040 960 L 980 960 Z" fill={tc(tod, '#7b7f86', '#41454b', '#34373c')} />
      <rect x={570} y={470} width={480} height={10} fill="#3a3f46" />
      {/* The wall being measured, marked out with painter's tape, and a clock. */}
      <rect x={80} y={640} width={440} height={580} fill="none" stroke={tc(tod, '#7f9db3', '#4a5c6a', '#3b4954')} strokeWidth={7} />
      {[200, 320, 440].map((x) => <line key={x} x1={x} y1={1130} x2={x} y2={1150} stroke="#3a3f46" strokeWidth={3} />)}
      <circle cx={300} cy={520} r={40} fill="#e4e1da" stroke="#3a3f46" strokeWidth={6} />
      <line x1={300} y1={520} x2={300} y2={492} stroke="#26292e" strokeWidth={5} />
      <line x1={300} y1={520} x2={300 + 22 * Math.sin(frame / 80)} y2={520 - 22 * Math.cos(frame / 80)} stroke="#26292e" strokeWidth={3} />
      {/* Floor, rug, skirting. */}
      <rect x={-300} y={F} width={1680} height={2320 - F} fill={fl} />
      {Array.from({ length: 24 }, (_, r) => <line key={r} x1={-300} y1={F + 40 + r * 40} x2={1380} y2={F + 40 + r * 40} stroke="#000" strokeOpacity={0.12} strokeWidth={2} />)}
      {Array.from({ length: 60 }, (_, k) => <line key={k} x1={-300 + hash(k) * 1680} y1={F + (k % 24) * 40} x2={-300 + hash(k) * 1680} y2={F + (k % 24) * 40 + 40} stroke="#000" strokeOpacity={0.12} strokeWidth={2} />)}
      <rect x={-300} y={F - 20} width={1680} height={20} fill={pal.trim} />
      <rect x={-300} y={F} width={1680} height={120} fill="url(#shade)" opacity={0.4} />
      <rect x={40} y={1430} width={1040} height={120} fill={tc(tod, '#7d756c', '#45403b', '#35312d')} />
      <rect x={64} y={1446} width={992} height={88} fill="none" stroke="#000" strokeOpacity={0.15} strokeWidth={5} />
      {Array.from({ length: 52 }, (_, k) => <rect key={k} x={44 + k * 20} y={1550} width={4} height={14} fill={tc(tod, '#7d756c', '#45403b', '#35312d')} />)}
      {/* Sofa under the window, floor lamp, side table with a plant. */}
      <rect x={620} y={1150} width={420} height={140} rx={18} fill={sofa} />
      <rect x={600} y={1230} width={460} height={130} rx={16} fill={sofa} />
      <rect x={590} y={1200} width={50} height={170} rx={16} fill={sofa} />
      <rect x={1020} y={1200} width={50} height={170} rx={16} fill={sofa} />
      <rect x={650} y={1214} width={170} height={40} rx={12} fill="#000" opacity={0.1} />
      <rect x={840} y={1214} width={170} height={40} rx={12} fill="#000" opacity={0.1} />
      <rect x={1160} y={760} width={8} height={620} fill="#3a3f46" />
      <path d="M 1110 760 L 1218 760 L 1196 680 L 1132 680 Z" fill={lit ? '#e9cf94' : '#c9c4b8'} />
      {lit && <Glow x={1164} y={760} rx={260} ry={220} />}
      <rect x={-240} y={1160} width={180} height={18} fill="#3a3f46" />
      <rect x={-224} y={1178} width={10} height={200} fill="#3a3f46" /><rect x={-86} y={1178} width={10} height={200} fill="#3a3f46" />
      <path d="M -186 1160 L -114 1160 L -122 1100 L -178 1100 Z" fill="#8a7e72" />
      {[-40, -10, 20, 45].map((a, k) => <ellipse key={k} cx={-150 + Math.sin((a * Math.PI) / 180) * 50} cy={1060 - Math.cos((a * Math.PI) / 180) * 30} rx={16} ry={40} fill={pal.tree[k % 3]} transform={`rotate(${a + Math.sin(frame / 50 + k) * 2} -150 1100)`} />)}
      {/* The tape, hooked on the corner of the taped-out area and pulled to the case. */}
      <rect x={74} y={tapeY - 8} width={10} height={16} fill="#9aa0a8" />
      <line x1={80} y1={tapeY} x2={caseX} y2={tapeY} stroke={tc(tod, '#d8c27a', '#8c7e50', '#6c6140')} strokeWidth={8} />
      {Array.from({ length: Math.floor((caseX - 80) / 24) }, (_, k) => <line key={k} x1={92 + k * 24} y1={tapeY - 4} x2={92 + k * 24} y2={tapeY + 1} stroke="#3a3f46" strokeWidth={2} />)}
      {/* The tradesperson: tape in one hand, clipboard in the other. */}
      <Worker x={px} y={F + 40} s={s} face={-1} tone="#6f757e" arms={[[-16, -40, -28, (tapeY - F - 40) / s + 2], [6, -36, -4, -42]]}>
        <rect x={-14} y={-62} width={20} height={26} rx={2} fill="#e9e6df" transform="rotate(-8 -4 -49)" />
        <rect x={-8} y={-64} width={8} height={4} fill="#5c6168" transform="rotate(-8 -4 -49)" />
      </Worker>
      <rect x={caseX - 8} y={tapeY - 16} width={34} height={32} rx={8} fill={C.orange} />
      <rect x={caseX + 2} y={tapeY - 6} width={14} height={12} rx={3} fill="#3a3f46" />
      {/* The homeowner watching with a coffee. */}
      <Worker x={960} y={F + 70} s={3.1} face={-1} tone="#8a9099" arms={[[-8, -36, -14, -46]]}>
        <rect x={-19} y={-52} width={10} height={12} rx={2} fill="#e4e1da" />
      </Worker>
      <Steam x={960 - 14 * 3.1} y={F + 70 - 56 * 3.1} frame={frame} n={2} h={50} />
      {/* The tool bag on the floor. */}
      <path d="M 250 1400 L 460 1400 L 446 1310 L 264 1310 Z" fill="#3a3f46" />
      <path d="M 300 1310 Q 355 1250 410 1310" stroke="#2a2d32" strokeWidth={8} fill="none" />
      <text x={355} y={1366} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={Math.min(20, 170 / Math.max(4, brand.length * 0.66))} letterSpacing={1} fill="#9aa0a8">{brand}</text>
      {/* Foreground: coffee table with a mug and a magazine, a chair arm, a big plant. */}
      <rect x={260} y={1760} width={560} height={30} rx={6} fill={tc(tod, '#5a4b3d', '#3a3029', '#2c2520')} />
      <rect x={290} y={1790} width={20} height={200} fill={tc(tod, '#4a3d31', '#2e2620', '#221c18')} />
      <rect x={770} y={1790} width={20} height={200} fill={tc(tod, '#4a3d31', '#2e2620', '#221c18')} />
      <rect x={380} y={1736} width={150} height={24} fill="#c9c4b8" transform="rotate(-4 450 1748)" />
      <rect x={640} y={1710} width={46} height={50} rx={6} fill="#e4e1da" />
      <Steam x={652} y={1706} frame={frame} n={2} h={46} />
      <rect x={-300} y={1700} width={360} height={700} rx={60} fill={sofa} />
      <rect x={-300} y={1660} width={420} height={120} rx={60} fill={sofa} />
      {[0, 1, 2, 3, 4].map((k) => <ellipse key={k} cx={1260 + Math.sin(k * 1.3) * 60} cy={1820 - k * 50} rx={40} ry={130} fill={pal.tree[k % 3]} transform={`rotate(${-50 + k * 25 + Math.sin(frame / 60 + k) * 2} 1260 2000)`} />)}
      <path d="M 1180 2000 L 1340 2000 L 1320 2320 L 1200 2320 Z" fill="#5c6168" />
    </g>
  );
}

// ------------------------------------------------------------------ 4. in the pickup cab, phone buzzing on the dash

function TruckCab({ frame, pal, tod, kit }: SetProps) {
  const body = tc(tod, '#b9bec3', '#6a6f76', '#50555c');
  const bodyD = tc(tod, '#9da2a8', '#575c63', '#41454b');
  const inner = tc(tod, '#3f4349', '#2a2d32', '#1f2226');
  const seat = tc(tod, '#5b5f66', '#383c42', '#2c2f34');
  const lit = tod !== 'day';
  const G = 1540;
  const bite = (frame % 120) / 120;
  const lift = bite < 0.3 ? bite / 0.3 : bite < 0.5 ? 1 : Math.max(0, 1 - (bite - 0.5) / 0.3);
  const swing = Math.sin(frame / 18) * 12;
  const brand = fit(kit.brand, 20);
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={G} />
      <Clouds pal={pal} frame={frame} y={200} />
      {/* Across the lot: buildings, trees and a house being framed. */}
      {Array.from({ length: 8 }, (_, k) => {
        const h = 260 + hash(k + 1) * 300;
        return (
          <g key={k}>
            <rect x={-300 + k * 220} y={G - h} width={190} height={h} fill={pal.far} />
            {[0, 1, 2].map((r) => <rect key={r} x={-270 + k * 220} y={G - h + 40 + r * 70} width={40} height={40} fill={hash(k * 5 + r) < pal.lit ? '#e9cf94' : pal.glass} />)}
          </g>
        );
      })}
      {[0, 1, 2, 3, 4, 5].map((k) => <circle key={k} cx={-200 + k * 300} cy={G - 120} r={110} fill={pal.tree[k % 3]} />)}
      <rect x={-300} y={G - 40} width={1680} height={2320 - G + 40} fill={pal.road} />
      {/* The cab, cut open on our side. */}
      <path d="M 140 560 Q 140 540 160 540 L 700 540 Q 720 540 730 556 L 920 1000 L 920 1300 L 140 1300 Z" fill={inner} />
      {/* Far window, showing the lot behind. */}
      <path d="M 200 610 L 690 610 L 860 1040 L 200 1040 Z" fill={pal.glass} opacity={0.3} />
      <path d="M 200 610 L 690 610 L 860 1040 L 200 1040 Z" fill="none" stroke={inner} strokeWidth={8} />
      {lit && <Glow x={420} y={600} rx={260} ry={200} o={0.7} />}
      {lit && <circle cx={420} cy={570} r={12} fill="#fff0c4" />}
      {/* Door panel details below the far window. */}
      <rect x={220} y={1090} width={260} height={14} rx={6} fill="#000" opacity={0.25} />
      {[0, 1, 2].map((k) => <circle key={k} cx={720 + k * 22} cy={1200} r={6} fill="#000" opacity={0.25} />)}
      {/* Dash, mirror and air freshener. */}
      <path d="M 900 1030 L 600 1040 Q 560 1060 580 1100 L 930 1110 Z" fill="#2a2d32" />
      {lit && [640, 690].map((x) => <circle key={x} cx={x} cy={1066} r={9} fill="#9fd0ff" opacity={0.6} />)}
      <rect x={770} y={1016} width={90} height={18} fill="#d9d4ca" transform="rotate(-6 800 1024)" />
      <line x1={690} y1={544} x2={690} y2={590} stroke="#2a2d32" strokeWidth={6} />
      <rect x={640} y={588} width={90} height={24} rx={6} fill="#2a2d32" />
      <g transform={`rotate(${swing} 680 612)`}>
        <line x1={680} y1={612} x2={680} y2={660} stroke="#c9ccd1" strokeWidth={2} />
        <path d="M 680 656 L 700 700 L 690 700 L 704 730 L 656 730 L 670 700 L 660 700 Z" fill={tc(tod, '#6f8a74', '#3d4d40', '#2f3b31')} />
      </g>
      {/* The phone on its dash mount: buzzing. */}
      <rect x={705} y={990} width={12} height={46} fill="#2a2d32" />
      <DeskPhone x={672} y={880} frame={frame} ring scale={0.75} angle={0} />
      <Glow x={702} y={930} rx={60} ry={60} o={lit ? 0.6 : 0.2} />
      {/* Bench seat and the driver on a lunch break. */}
      <path d="M 180 1200 L 214 820 Q 220 790 250 790 L 300 790 Q 330 790 326 820 L 300 1200 Z" fill={seat} />
      <rect x={170} y={1180} width={420} height={70} rx={22} fill={seat} />
      <Worker x={300} y={1280} s={3.3} pose="sit" tone="#6f757e" arms={[[24, -50, 44, -66], [10, -40, 14 - lift * 2, -50 - lift * 16]]}>
        <rect x={9 - lift * 2} y={-60 - lift * 16} width={14} height={8} rx={2} fill="#d9c9a4" />
      </Worker>
      <g transform="rotate(24 450 1080)">
        <ellipse cx={450} cy={1080} rx={14} ry={82} fill="none" stroke="#1c1e22" strokeWidth={14} />
      </g>
      <line x1={460} y1={1090} x2={610} y2={1074} stroke="#1c1e22" strokeWidth={16} />
      {/* Lunch on the seat: a paper bag, a sandwich, a coffee. */}
      <path d="M 420 1190 L 500 1190 L 494 1100 L 426 1100 Z" fill="#a08a6a" />
      <path d="M 426 1100 l 10 -12 l 10 12 l 10 -12 l 10 12 l 10 -12 l 10 12 l 8 -12" fill="#a08a6a" />
      <path d="M 340 1190 Q 360 1160 400 1166 L 410 1190 Z" fill="#e4e1da" />
      <rect x={345} y={1172} width={56} height={10} rx={4} fill="#c9a870" />
      <path d="M 520 1190 L 560 1190 L 566 1126 L 514 1126 Z" fill="#e4e1da" />
      <rect x={510} y={1116} width={60} height={12} rx={4} fill="#5c6168" />
      <Steam x={530} y={1112} frame={frame} n={2} h={56} />
      {/* The near side: roof edge, pillars, lower door with the brand. */}
      <rect x={130} y={520} width={610} height={34} rx={14} fill={body} />
      <path d="M 720 530 L 950 1040 L 912 1048 L 690 552 Z" fill={body} />
      <rect x={120} y={540} width={40} height={760} fill={body} />
      <path d="M 912 1040 Q 900 1000 940 990 L 1380 1040 L 1380 1460 L 912 1460 Z" fill={body} />
      <rect x={940} y={1040} width={440} height={14} fill={bodyD} />
      <path d="M -300 1080 L 120 1080 L 120 1460 L -300 1460 Z" fill={body} />
      <rect x={-300} y={1080} width={420} height={22} fill={bodyD} />
      <rect x={120} y={1230} width={800} height={230} fill={body} />
      <rect x={120} y={1230} width={800} height={14} fill={bodyD} />
      <rect x={120} y={1384} width={800} height={12} fill={C.orange} />
      <rect x={780} y={1270} width={70} height={14} rx={6} fill={bodyD} />
      <text x={200} y={1350} fontFamily="DM Sans" fontWeight={800} fontSize={Math.min(46, 440 / Math.max(6, brand.length * 0.64))} letterSpacing={2} fill="#5c6168">{brand}</text>
      <path d="M 930 1000 L 980 990 L 990 1060 L 940 1060 Z" fill="#2a2d32" />
      {/* Wheels in their arches. */}
      {[0, 1080].map((x) => (
        <g key={x}>
          <circle cx={x} cy={1450} r={126} fill={pal.road} />
          <path d={`M ${x - 130} 1460 A 130 130 0 0 1 ${x + 130} 1460`} fill="#1c1e22" />
          <circle cx={x} cy={1450} r={100} fill="#111214" />
          <circle cx={x} cy={1450} r={46} fill="#6c7178" />
          <circle cx={x} cy={1450} r={12} fill="#3a3f46" />
        </g>
      ))}
      <rect x={-300} y={1560} width={1680} height={40} fill="#000" opacity={0.25} />
      {/* Foreground: parking line, gravel, weeds. */}
      <rect x={-300} y={1700} width={1680} height={14} fill={pal.dash} opacity={0.5} />
      {Array.from({ length: 50 }, (_, k) => <circle key={k} cx={-300 + hash(k + 3) * 1680} cy={1620 + hash(k + 70) * 650} r={3 + hash(k) * 5} fill={k % 2 ? pal.kerb : pal.under} />)}
      {Array.from({ length: 16 }, (_, k) => <path key={k} d={`M ${-260 + k * 110} 2000 q 8 -60 18 0 q 8 -46 16 0`} stroke={pal.tree[k % 3]} strokeWidth={6} fill="none" />)}
      <rect x={-300} y={2040} width={1680} height={300} fill={pal.under} />
    </g>
  );
}

// ------------------------------------------------------------------ 5. up a ladder, hands full, phone ringing in a pocket

function LadderPhone({ frame, pal, tod, kit }: SetProps) {
  const G = 1540;
  const wall = pal.wall[1];
  const lad = tc(tod, '#a9adb2', '#6a6e74', '#55595f');
  const lit = tod !== 'day';
  const s = 3.3;
  const wx = 640, wy = 880;
  const jig = Math.sin(frame * 1.7) * 1.2;
  const ringP = (frame % 26) / 26;
  const pocket = { x: wx + 9 * s, y: wy - 30 * s };
  const buzz = Math.sin(frame * 2.4) * 2;
  return (
    <g>
      <Sky pal={pal} tod={tod} frame={frame} horizon={1300} />
      <Clouds pal={pal} frame={frame} y={160} />
      {/* Neighbour's tree on the right. */}
      {[0, 1, 2].map((k) => <circle key={k} cx={1240 + k * 70} cy={820 - k * 60} r={150} fill={pal.tree[k]} />)}
      <rect x={1270} y={900} width={20} height={640} fill={pal.trunk} />
      <rect x={-300} y={1300} width={1680} height={1100} fill={tc(tod, '#5f6b60', '#2a312c', '#1c211e')} />
      {/* The house: siding, roof, windows, door. */}
      <path d="M -340 600 L 380 140 L 1160 600 Z" fill={pal.roof} />
      <rect x={-300} y={600} width={1420} height={G - 600} fill={wall} />
      {Array.from({ length: 31 }, (_, k) => <line key={k} x1={-300} y1={630 + k * 30} x2={1120} y2={630 + k * 30} stroke="#000" strokeOpacity={0.09} strokeWidth={3} />)}
      <rect x={-320} y={560} width={1460} height={42} fill={pal.trim} />
      <rect x={720} y={598} width={420} height={26} rx={6} fill={tc(tod, '#8d9197', '#4f5359', '#3d4146')} />
      <rect x={1100} y={610} width={22} height={930} fill={tc(tod, '#8d9197', '#4f5359', '#3d4146')} />
      {[[0, 720], [880, 720], [0, 1130], [880, 1130]].map(([x, y], k) => (
        <g key={k}>
          <rect x={x - 46} y={y - 10} width={36} height={220} fill={pal.trim} />
          <rect x={x + 170} y={y - 10} width={36} height={220} fill={pal.trim} />
          <Win x={x - 6} y={y} w={172} h={200} lit={lit && hash(k + 2) < 0.8} pal={pal} />
          <rect x={x - 20} y={y + 200} width={212} height={16} fill={pal.trim} />
        </g>
      ))}
      <rect x={320} y={1170} width={150} height={370} fill="#30343a" />
      <circle cx={450} cy={1360} r={6} fill="#c9ccd1" />
      {lit && <Glow x={500} y={1140} rx={140} ry={110} />}
      <rect x={494} y={1120} width={14} height={20} rx={4} fill={lit ? '#fff0c4' : '#8d9297'} />
      {/* The van in the driveway. */}
      <rect x={1000} y={G} width={380} height={800} fill={pal.pave} />
      <KitVeh kit={kit} x={1040} y={G + 30} w={440} frame={frame} tod={tod} dir={-1} plain />
      {/* The new gutter he is holding up, and the ladder. */}
      <Ladder bx={640} by={G + 20} tx={640} ty={580} w={110} tw={70} c={lad} step={58} rail={10} />
      <rect x={370} y={590 + jig} width={340} height={26} rx={6} fill={tc(tod, '#c9ccd0', '#7a7e84', '#5f6369')} />
      <Worker x={wx} y={wy} s={s} tone="#6f757e" arms={[[-12, -70, -24, -86], [14, -70, 22, -84]]}>
        <rect x={16} y={-92 + jig / s} width={16} height={11} rx={2} fill="#3a3f46" />
        <rect x={18} y={-82} width={8} height={10} fill="#3a3f46" />
        <rect x={6} y={-34} width={7} height={11} rx={1.5} fill="#16181c" transform={`translate(${buzz / s} 0)`} />
        <rect x={7} y={-33} width={5} height={7} fill="#1d2430" transform={`translate(${buzz / s} 0)`} />
      </Worker>
      {Array.from({ length: 5 }, (_, k) => {
        const p = (frame / 8 + k / 5) % 1;
        return <rect key={k} x={wx + 22 * s + 6 + p * 30} y={wy - 88 * s + p * 60} width={4} height={4} fill="#c9ccd1" opacity={1 - p} />;
      })}
      {/* The phone in the back pocket, ringing. */}
      <Glow x={pocket.x + 10} y={pocket.y} rx={70} ry={70} o={0.6} />
      {[0, 1, 2].map((k) => {
        const q = (ringP + k / 3) % 1;
        return <circle key={k} cx={pocket.x + 10} cy={pocket.y} r={24 + 110 * q} fill="none" stroke={C.orange} strokeWidth={6} opacity={(1 - q) * 0.85} />;
      })}
      {[-1, 1].map((d) => <path key={d} d={`M ${pocket.x + 10 + d * 34} ${pocket.y - 14} q ${d * 8} 14 0 28`} stroke={C.orange} strokeWidth={4} fill="none" />)}
      {/* Ground: shrubs by the wall, toolbox and gutter parts by the ladder, hose. */}
      {Array.from({ length: 8 }, (_, k) => k === 3 || k === 4 ? null : <circle key={k} cx={-260 + k * 150} cy={G - 30} r={70 + (k % 2) * 16} fill={pal.tree[k % 3]} />)}
      <Toolbox x={400} y={G + 60} w={180} h={84} />
      <rect x={720} y={G + 20} width={220} height={40} fill={tc(tod, '#c9ccd0', '#7a7e84', '#5f6369')} />
      <rect x={730} y={G - 6} width={200} height={26} fill={tc(tod, '#b8bcc0', '#6e7278', '#55595f')} />
      <path d="M -300 1760 C 0 1700 200 1820 460 1760 S 760 1700 900 1800" stroke={tc(tod, '#4f6f60', '#2c3d34', '#22302a')} strokeWidth={10} fill="none" />
      {Array.from({ length: 9 }, (_, k) => <circle key={k} cx={-260 + k * 190} cy={1980 + (k % 2) * 30} r={110 + (k % 3) * 18} fill={pal.tree[k % 3]} />)}
      <rect x={-300} y={2040} width={1680} height={300} fill={pal.tree[1]} />
    </g>
  );
}

// ------------------------------------------------------------------ 6. an empty apartment with a FOR RENT sign

function EmptyApartment({ frame, pal, tod }: SetProps) {
  const wall = tc(tod, '#a3a5a4', '#55585b', '#404347');
  const ceil = tc(tod, '#b1b2b0', '#5d6063', '#46494d');
  const trim = tc(tod, '#c9cac6', '#6e7074', '#55575b');
  const fl = tc(tod, '#8a7a66', '#4e4439', '#3a332c');
  const F = 1400;
  const light = tc(tod, '#fff6dc', '#ffcf8a', '#cfe0ff');
  const lo = tod === 'day' ? 0.34 : tod === 'dusk' ? 0.26 : 0.12;
  const shift = Math.sin(frame / 200) * 10;
  const cord = Math.sin(frame / 30) * 6;
  return (
    <g>
      <rect x={-300} y={-400} width={1680} height={780} fill={ceil} />
      <rect x={-300} y={380} width={1680} height={F - 380} fill={wall} />
      <rect x={-300} y={372} width={1680} height={18} fill={trim} />
      {/* Window: outside, blinds half down, the FOR RENT sign in the lower pane. */}
      <Outside id="tr-ea-win" x={300} y={500} w={540} h={620} pal={pal} frame={frame} tod={tod} car={false} />
      {Array.from({ length: 16 }, (_, k) => <rect key={k} x={300} y={506 + k * 22} width={540} height={14} fill={tc(tod, '#d9d8d2', '#7a7b7c', '#5a5c5f')} />)}
      <rect x={300} y={858} width={540} height={12} fill={tc(tod, '#c9c8c2', '#6e6d68', '#55544f')} />
      <g transform={`rotate(${cord} 820 500)`}>
        <line x1={820} y1={500} x2={820} y2={1000} stroke={trim} strokeWidth={3} />
        <rect x={814} y={996} width={12} height={22} rx={5} fill={trim} />
      </g>
      <rect x={290} y={490} width={560} height={640} fill="none" stroke={trim} strokeWidth={22} />
      <rect x={300} y={880} width={540} height={10} fill={trim} />
      <rect x={270} y={1126} width={600} height={22} fill={trim} />
      <rect x={450} y={940} width={240} height={110} fill={C.orange} />
      {[[446, 936], [680, 936], [446, 1040], [680, 1040]].map(([x, y], k) => <rect key={k} x={x} y={y} width={14} height={14} fill="#e4e1da" opacity={0.8} transform={`rotate(45 ${x + 7} ${y + 7})`} />)}
      <text x={570} y={1010} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={44} letterSpacing={2} fill="#fff">FOR RENT</text>
      {/* Light through the window onto the wall below and the floor: slats up top, the sign's shadow below. */}
      <g opacity={lo}>
        <path d={`M 300 1148 L 840 1148 L ${980 + shift} ${F} L ${440 + shift} ${F} Z`} fill={light} />
        {Array.from({ length: 6 }, (_, k) => {
          const y0 = F + 20 + k * 46;
          const dx = 220 + k * 70 + shift;
          return <path key={k} d={`M ${300 + dx} ${y0} L ${840 + dx} ${y0} L ${870 + dx} ${y0 + 30} L ${330 + dx} ${y0 + 30} Z`} fill={light} />;
        })}
        <path d={`M ${660 + shift} 1700 L ${1260 + shift} 1700 L ${1380 + shift} 2050 L ${780 + shift} 2050 Z`} fill={light} />
      </g>
      <path d={`M ${880 + shift} 1780 L ${1100 + shift} 1780 L ${1130 + shift} 1880 L ${910 + shift} 1880 Z`} fill="#000" opacity={lo * 0.6} />
      {/* Dust floating in the light. */}
      {Array.from({ length: 22 }, (_, k) => {
        const p = (frame / 300 + hash(k)) % 1;
        return <circle key={k} cx={420 + hash(k + 9) * 600 + Math.sin(frame / 40 + k) * 30} cy={1200 + hash(k + 3) * 500 - p * 300} r={2.5} fill={light} opacity={0.5 * Math.sin(p * Math.PI)} />;
      })}
      {/* Radiator, outlet, switch. */}
      <rect x={380} y={1200} width={380} height={170} rx={8} fill={trim} />
      {Array.from({ length: 12 }, (_, k) => <rect key={k} x={392 + k * 30} y={1212} width={18} height={146} rx={6} fill="#000" opacity={0.12} />)}
      <rect x={140} y={1280} width={26} height={40} rx={4} fill={trim} />
      <rect x={1010} y={1000} width={26} height={44} rx={4} fill={trim} />
      {/* The open door to the hall, and an empty closet on the left. */}
      <rect x={1070} y={840} width={250} height={F - 840} fill={tc(tod, '#c9c4b4', '#7a7466', '#5f5a4f')} />
      <Glow x={1195} y={1000} rx={160} ry={200} o={tod === 'day' ? 0.3 : 0.8} />
      <rect x={1060} y={830} width={270} height={F - 830} fill="none" stroke={trim} strokeWidth={20} />
      <path d={`M 1320 840 L 1380 820 L 1380 ${F + 20} L 1320 ${F} Z`} fill={tc(tod, '#8a8c8e', '#4a4c4f', '#393b3e')} />
      <rect x={-290} y={760} width={250} height={F - 760} fill={tc(tod, '#6c6f72', '#34373b', '#27292c')} />
      <rect x={-300} y={750} width={270} height={F - 750} fill="none" stroke={trim} strokeWidth={20} />
      <rect x={-290} y={820} width={250} height={8} fill="#9aa0a8" />
      {[-240, -180, -110].map((x, k) => <path key={x} d={`M ${x} 828 l 0 8 l -26 22 l 52 0 l -26 -22`} stroke="#9aa0a8" strokeWidth={3} fill="none" transform={`rotate(${Math.sin(frame / 50 + k) * 3} ${x} 828)`} />)}
      {/* The bare ceiling bulb, unlit in an empty unit. */}
      <line x1={600} y1={-400} x2={600} y2={240} stroke="#3a3f46" strokeWidth={3} />
      <circle cx={600} cy={252} r={15} fill={tod === 'day' ? '#d9d8d2' : '#6e7074'} />
      {/* Floor: planks, skirting. */}
      <rect x={-300} y={F} width={1680} height={2320 - F} fill={fl} />
      {Array.from({ length: 24 }, (_, r) => <line key={r} x1={-300} y1={F + 38 + r * 38} x2={1380} y2={F + 38 + r * 38} stroke="#000" strokeOpacity={0.12} strokeWidth={2} />)}
      {Array.from({ length: 70 }, (_, k) => <line key={k} x1={-300 + hash(k + 1) * 1680} y1={F + (k % 24) * 38} x2={-300 + hash(k + 1) * 1680} y2={F + (k % 24) * 38 + 38} stroke="#000" strokeOpacity={0.12} strokeWidth={2} />)}
      <rect x={-300} y={F - 22} width={1680} height={22} fill={trim} />
      <rect x={-300} y={F} width={1680} height={140} fill="url(#shade)" opacity={0.35} />
      {/* The only things left: a box, a paint can and roller tray, a set of keys. */}
      <rect x={40} y={1290} width={190} height={130} fill={tc(tod, '#a48a66', '#5d4f3c', '#463c2f')} />
      <rect x={40} y={1290} width={190} height={18} fill="#000" opacity={0.12} />
      <rect x={124} y={1290} width={22} height={130} fill="#d9d4ca" opacity={0.5} />
      <rect x={880} y={1350} width={64} height={74} rx={6} fill="#9aa0a8" />
      <rect x={876} y={1346} width={72} height={10} rx={4} fill="#6f757e" />
      <path d="M 960 1420 L 1060 1420 L 1040 1394 L 970 1394 Z" fill="#6f757e" />
      <g transform="translate(560 1620)">
        <circle cx={0} cy={0} r={12} fill="none" stroke="#9aa0a8" strokeWidth={4} />
        <rect x={6} y={-4} width={30} height={10} rx={3} fill="#9aa0a8" />
        <rect x={-30} y={4} width={22} height={9} rx={3} fill="#8d9197" />
      </g>
      <rect x={160} y={1860} width={160} height={50} rx={4} fill="#000" opacity={0.2} />
      {Array.from({ length: 6 }, (_, k) => <rect key={k} x={172 + k * 24} y={1868} width={10} height={34} fill="#000" opacity={0.25} />)}
    </g>
  );
}

// ------------------------------------------------------------------ 7. a hallway: a tenant knocking at the super's door

function ApartmentHallway({ frame, pal, tod, kit }: SetProps) {
  const wall = tc(tod, '#9b9a92', '#57574f', '#44443e');
  const wain = tc(tod, '#7d7c74', '#45453f', '#363631');
  const ceil = tc(tod, '#8c8b84', '#4b4b45', '#3a3a35');
  const trim = tc(tod, '#c9c6bc', '#706e67', '#57554f');
  const door = tc(tod, '#6b5f55', '#40382f', '#322b25');
  const fl = wood(tod);
  const run = tc(tod, '#6e5656', '#3f3232', '#302727');
  const F = 1400;
  const doors = [{ x: -160, n: '21' }, { x: 200, n: '22' }, { x: 560, n: '1' }, { x: 920, n: '23' }, { x: 1280, n: '24' }];
  // Three knocks, then a pause.
  const kp = frame % 54;
  const knock = kp < 24 ? Math.abs(Math.sin((kp / 8) * Math.PI)) : 0;
  const hitNow = kp < 24 && kp % 8 < 3;
  const flick = hash(Math.floor(frame / 3)) < 0.12 ? 0.35 : 1;
  const cyc = (frame % 420) / 420;
  const wx = 1340 - 500 * tri(cyc);
  const wFace: 1 | -1 = cyc < 0.5 ? -1 : 1;
  const brand = fit(kit.brand, 18);
  return (
    <g>
      <rect x={-300} y={-400} width={1680} height={830} fill={ceil} />
      <rect x={-300} y={430} width={1680} height={F - 430} fill={wall} />
      <rect x={-300} y={420} width={1680} height={22} fill={trim} />
      <rect x={-300} y={1070} width={1680} height={F - 1070} fill={wain} />
      <rect x={-300} y={1060} width={1680} height={16} fill={trim} />
      {Array.from({ length: 12 }, (_, k) => <rect key={k} x={-280 + k * 150} y={1110} width={110} height={230} fill="none" stroke="#000" strokeOpacity={0.12} strokeWidth={4} />)}
      {/* Sconces between the doors (one flickers). */}
      {[20, 380, 740, 1100].map((x, k) => {
        const o = k === 3 ? flick : 1;
        return (
          <g key={x}>
            <Glow x={x} y={760} rx={150} ry={170} o={(tod === 'day' ? 0.5 : 0.9) * o} />
            <path d={`M ${x - 22} 790 L ${x + 22} 790 L ${x + 14} 740 L ${x - 14} 740 Z`} fill={o < 1 ? '#a89a7c' : '#e9cf94'} />
            <rect x={x - 6} y={790} width={12} height={22} fill="#3a3f46" />
          </g>
        );
      })}
      {/* Doors with numbers; the super's door has the management company's plaque and light under it. */}
      {doors.map((d, k) => (
        <g key={k}>
          <rect x={d.x - 120} y={966} width={240} height={F - 966} fill={trim} />
          <rect x={d.x - 100} y={986} width={200} height={F - 986} fill={door} />
          <rect x={d.x - 80} y={1010} width={160} height={150} fill="#000" opacity={0.1} />
          <rect x={d.x - 80} y={1190} width={160} height={180} fill="#000" opacity={0.1} />
          <circle cx={d.x + 70} cy={1200} r={9} fill="#b8ac94" />
          <circle cx={d.x} cy={1080} r={5} fill="#1c1e22" />
          <rect x={d.x - 30} y={1026} width={60} height={34} rx={4} fill="#2a2d32" />
          <text x={d.x} y={1053} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={26} fill="#e4e1da">{d.n}</text>
          <rect x={d.x - 110} y={F} width={220} height={16} fill="#3a3f46" opacity={0.6} />
        </g>
      ))}
      <rect x={400} y={900} width={320} height={50} rx={6} fill="#2a2d32" />
      <text x={560} y={934} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={Math.min(26, 290 / Math.max(6, brand.length * 0.64))} letterSpacing={1.5} fill="#e4e1da">{brand}</text>
      <rect x={462} y={F - 6} width={196} height={6} fill="#ffe6a8" opacity={0.8} />
      <Glow x={560} y={F} rx={140} ry={30} />
      {/* Things by the other doors: a bike, a parcel, a bag. */}
      <g transform="translate(1100 1420) scale(3)"><Vehicle kind="bike" x={0} y={0} dir={1} frame={0} tint="#7c828a" lights={false} /></g>
      <rect x={830} y={1350} width={80} height={60} fill={tc(tod, '#a48a66', '#5d4f3c', '#463c2f')} />
      <path d="M -40 1410 Q -60 1330 -10 1320 Q 40 1330 20 1410 Z" fill="#2a2d32" />
      {/* Floor and runner. */}
      <rect x={-300} y={F} width={1680} height={2320 - F} fill={fl} />
      <rect x={-300} y={F + 16} width={1680} height={140} fill="url(#shade)" opacity={0.4} />
      <rect x={-300} y={1470} width={1680} height={330} fill={run} />
      <rect x={-300} y={1490} width={1680} height={8} fill={trim} opacity={0.35} />
      <rect x={-300} y={1772} width={1680} height={8} fill={trim} opacity={0.35} />
      {Array.from({ length: 22 }, (_, k) => <path key={k} d={`M ${-280 + k * 80} 1635 l 20 -20 l 20 20 l -20 20 z`} fill={trim} opacity={0.18} />)}
      {/* A neighbour going by with laundry. */}
      <Worker x={wx} y={1450} s={3.1} pose="walk" phase={frame / 4} face={wFace} tone="#8a9099" arms={[[-16, -30], [16, -30]]}>
        <rect x={-22} y={-42} width={44} height={22} rx={4} fill="#c9c4b8" />
        <rect x={-18} y={-48} width={36} height={8} rx={3} fill="#e4e1da" />
      </Worker>
      {/* The tenant knocking at the super's door. */}
      <Worker x={440} y={1470} s={3.3} tone="#6f757e" arms={[[14, -66, 20 + knock * 4, -80], [6, -30]]} />
      {hitNow && [0, 1].map((k) => <path key={k} d={`M ${520 + k * 24} ${1190 - 30 - k * 14} q 18 ${30 + k * 14} 0 ${60 + k * 28}`} stroke={C.orange} strokeWidth={5} fill="none" />)}
      {/* Foreground: the near door frame on the left edge, the floor. */}
      <rect x={-300} y={-400} width={140} height={2720} fill={tc(tod, '#5a5952', '#2f2f2b', '#242421')} />
      <rect x={-170} y={-400} width={20} height={2720} fill={trim} opacity={0.5} />
      {Array.from({ length: 12 }, (_, r) => <line key={r} x1={-300} y1={1840 + r * 40} x2={1380} y2={1840 + r * 40} stroke="#000" strokeOpacity={0.12} strokeWidth={2} />)}
    </g>
  );
}

// ------------------------------------------------------------------ 8. a lobby: mailboxes and a notice board

const FLYERS: { x: number; y: number; w: number; h: number; c: string; a: number; tabs?: boolean }[] = [
  { x: 850, y: 830, w: 90, h: 120, c: '#d9d4ca', a: -3 },
  { x: 950, y: 820, w: 110, h: 80, c: '#b7c4cf', a: 2 },
  { x: 1070, y: 836, w: 70, h: 100, c: '#d8d1c0', a: 4, tabs: true },
  { x: 846, y: 966, w: 120, h: 90, c: '#c9ccd1', a: 2 },
  { x: 1080, y: 950, w: 64, h: 90, c: '#cfc8b8', a: -4 },
  { x: 860, y: 1070, w: 80, h: 100, c: '#d8d1c0', a: 3, tabs: true },
  { x: 950, y: 1090, w: 90, h: 80, c: '#b9c4cc', a: -2 },
  { x: 1050, y: 1050, w: 96, h: 120, c: '#d9d4ca', a: 2 },
];

function LobbyMailboxes({ frame, pal, tod, kit }: SetProps) {
  const wall = tc(tod, '#9c9b95', '#56564f', '#43433e');
  const ceil = tc(tod, '#8c8b84', '#4b4b45', '#3a3a35');
  const trim = tc(tod, '#c9c6bc', '#706e67', '#57554f');
  const metal = tc(tod, '#8d9197', '#53575d', '#41454a');
  const tileA = tc(tod, '#7a7c7c', '#424444', '#333535');
  const tileB = tc(tod, '#8f9191', '#4e5050', '#3d3f3f');
  const F = 1400;
  const brand = fit(kit.brand, 20);
  const cyc = (frame % 360) / 360;
  const wx = 100 + 1000 * cyc;
  const reach = Math.sin(frame / 20) * 2;
  return (
    <g>
      <rect x={-300} y={-400} width={1680} height={800} fill={ceil} />
      <rect x={-300} y={400} width={1680} height={F - 400} fill={wall} />
      {Array.from({ length: 8 }, (_, r) => <line key={r} x1={-300} y1={400 + r * 125} x2={1380} y2={400 + r * 125} stroke="#000" strokeOpacity={0.08} strokeWidth={3} />)}
      {Array.from({ length: 12 }, (_, k) => <line key={k} x1={-300 + k * 160} y1={400} x2={-300 + k * 160} y2={F} stroke="#000" strokeOpacity={0.06} strokeWidth={3} />)}
      <rect x={-300} y={392} width={1680} height={18} fill={trim} />
      {/* Pendant lights. */}
      {[200, 760].map((x) => (
        <g key={x}>
          <line x1={x} y1={-400} x2={x} y2={500} stroke="#3a3f46" strokeWidth={3} />
          <circle cx={x} cy={520} r={30} fill="#e9cf94" />
          <Glow x={x} y={540} rx={260} ry={220} o={tod === 'day' ? 0.4 : 0.85} />
        </g>
      ))}
      {/* Entrance: glass doors on the left. */}
      <Outside id="tr-lm-door" x={-260} y={760} w={380} h={640} pal={pal} frame={frame} tod={tod} />
      <rect x={-270} y={750} width={400} height={660} fill="none" stroke="#2f3338" strokeWidth={20} />
      <rect x={-75} y={760} width={10} height={640} fill="#2f3338" />
      <rect x={-110} y={1060} width={30} height={8} fill="#9aa0a8" /><rect x={-60} y={1060} width={30} height={8} fill="#9aa0a8" />
      {/* The mailbox wall: rows of small doors, one open, one with mail sticking out, parcel lockers below. */}
      <rect x={220} y={740} width={500} height={40} rx={4} fill="#2a2d32" />
      <text x={470} y={768} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={Math.min(24, 470 / Math.max(6, brand.length * 0.64))} letterSpacing={2} fill="#e4e1da">{brand}</text>
      <rect x={220} y={790} width={500} height={F - 790} fill={metal} />
      {Array.from({ length: 7 }, (_, r) => Array.from({ length: 7 }, (_, c) => {
        const x = 230 + c * 69.5, y = 800 + r * 62;
        const open = r === 4 && c === 2;
        return (
          <g key={`${r}${c}`}>
            <rect x={x} y={y} width={63} height={56} rx={3} fill={open ? '#2a2d32' : tc(tod, '#a2a6ab', '#62666c', '#4d5156')} />
            {open && <rect x={x + 8} y={y + 22} width={46} height={30} fill="#e4e1da" />}
            {!open && <circle cx={x + 50} cy={y + 28} r={4} fill="#3a3f46" />}
            {!open && <rect x={x + 8} y={y + 8} width={26} height={6} fill="#000" opacity={0.15} />}
            {r === 2 && c === 5 && <rect x={x + 10} y={y + 40} width={42} height={22} fill="#e4e1da" transform={`rotate(-6 ${x + 30} ${y + 50})`} />}
          </g>
        );
      }))}
      {[0, 1, 2].map((k) => <rect key={k} x={230 + k * 162} y={1240} width={156} height={150} rx={3} fill={tc(tod, '#a2a6ab', '#62666c', '#4d5156')} />)}
      {/* The opened door, swung out. */}
      <path d={`M ${369} ${1048} L ${330 + reach} ${1040} L ${330 + reach} ${1112} L ${369} ${1104} Z`} fill={tc(tod, '#b6babf', '#71757b', '#5a5e63')} />
      {/* The notice board, full of flyers; one orange notice. */}
      <rect x={810} y={790} width={360} height={410} fill={tc(tod, '#4a3d31', '#2e2620', '#221c18')} />
      <rect x={826} y={806} width={328} height={378} fill={tc(tod, '#8c7458', '#4e4131', '#3b3125')} />
      {FLYERS.map((f, k) => {
        const a = f.a + Math.sin(frame / 22 + k * 1.7) * 1.2;
        return (
          <g key={k} transform={`rotate(${a} ${f.x + f.w / 2} ${f.y})`}>
            <rect x={f.x} y={f.y} width={f.w} height={f.h} fill={f.c} opacity={tod === 'day' ? 1 : 0.7} />
            {[0, 1, 2].map((l) => <rect key={l} x={f.x + 10} y={f.y + 18 + l * 16} width={f.w * (l === 0 ? 0.7 : 0.5)} height={l === 0 ? 9 : 5} fill="#3a3f46" opacity={0.35} />)}
            {f.tabs && Array.from({ length: Math.floor(f.w / 12) }, (_, t) => <rect key={t} x={f.x + 3 + t * 12} y={f.y + f.h} width={9} height={24} fill={f.c} opacity={tod === 'day' ? 1 : 0.7} transform={`rotate(${Math.sin(frame / 9 + t) * 4} ${f.x + 7 + t * 12} ${f.y + f.h})`} />)}
            <circle cx={f.x + f.w / 2} cy={f.y + 6} r={5} fill="#5c6168" />
          </g>
        );
      })}
      <g transform={`rotate(${-2 + Math.sin(frame / 18) * 1.5} 990 930)`}>
        <rect x={940} y={930} width={110} height={140} fill={C.orange} />
        <rect x={952} y={950} width={86} height={14} fill="#fff" opacity={0.85} />
        {[0, 1, 2].map((l) => <rect key={l} x={952} y={980 + l * 16} width={70} height={6} fill="#fff" opacity={0.6} />)}
        <circle cx={995} cy={936} r={6} fill="#2a2d32" />
      </g>
      {/* Bench under the board, a plant. */}
      <rect x={840} y={1270} width={300} height={22} rx={4} fill={tc(tod, '#5a4b3d', '#3a3029', '#2c2520')} />
      <rect x={860} y={1292} width={14} height={108} fill="#3a3f46" /><rect x={1106} y={1292} width={14} height={108} fill="#3a3f46" />
      <path d="M 1220 1400 L 1320 1400 L 1306 1300 L 1234 1300 Z" fill="#5c6168" />
      {[-40, -15, 10, 35].map((a, k) => <ellipse key={k} cx={1270} cy={1190} rx={24} ry={90} fill={pal.tree[k % 3]} transform={`rotate(${a + Math.sin(frame / 50 + k) * 2} 1270 1300)`} />)}
      {/* Floor tiles. */}
      {Array.from({ length: 12 }, (_, r) => Array.from({ length: 21 }, (_, c) => <rect key={`${r}${c}`} x={-300 + c * 80} y={F + r * 80} width={80} height={80} fill={(r + c) % 2 ? tileA : tileB} />))}
      <rect x={-300} y={F} width={1680} height={160} fill="url(#shade)" opacity={0.4} />
      <rect x={-260} y={1410} width={380} height={50} fill="#2a2d32" opacity={0.8} />
      {/* Parcels on the floor. */}
      <rect x={250} y={1340} width={90} height={70} fill={tc(tod, '#a48a66', '#5d4f3c', '#463c2f')} />
      <rect x={270} y={1300} width={60} height={42} fill={tc(tod, '#b39a74', '#6a5a44', '#504536')} />
      {/* Someone coming in, and a tenant at their mailbox. */}
      <Worker x={wx} y={1500} s={3.2} pose="walk" phase={frame / 4} tone="#8a9099" arms={[[10, -28]]}>
        <rect x={8} y={-30} width={14} height={18} rx={3} fill="#3a3f46" />
      </Worker>
      <Worker x={440} y={1450} s={3.4} face={-1} tone="#6f757e" arms={[[-12, -66, -22 + reach / 3, -94], [6, -32]]} />
      {/* Foreground: big leaves in the corner, a bench end. */}
      {[0, 1, 2, 3].map((k) => <ellipse key={k} cx={-160} cy={1900} rx={60} ry={220} fill={pal.tree[k % 3]} transform={`rotate(${-20 + k * 22 + Math.sin(frame / 60 + k) * 2} -160 2200)`} />)}
      <rect x={-260} y={2160} width={260} height={200} fill="#4a4f57" />
    </g>
  );
}

// ------------------------------------------------------------------ 9. a handyman under a sink

function HandymanRepair({ frame, pal, tod, kit }: SetProps) {
  const wall = tc(tod, '#9a9c98', '#54575a', '#414447');
  const cab = tc(tod, '#7f8a8f', '#454c51', '#383e42');
  const cabD = tc(tod, '#6c767b', '#3a4044', '#2e3337');
  const counter = tc(tod, '#c3c1bb', '#6c6b67', '#55544f');
  const tile = tc(tod, '#b4b5b0', '#626460', '#4c4e4b');
  const pipe = tc(tod, '#d9d8d2', '#8a8984', '#6e6d69');
  const tA = tc(tod, '#7a7c7c', '#424444', '#333535');
  const tB = tc(tod, '#8f9191', '#4e5050', '#3d3f3f');
  const F = 1380;
  const lit = tod !== 'day';
  const th = ((28 + 18 * Math.sin(frame / 10)) * Math.PI) / 180;
  const nut = { x: 424, y: 1116 };
  const hand = { x: nut.x + 64 * Math.cos(th), y: nut.y + 64 * Math.sin(th) };
  const tone = '#6f757e';
  return (
    <g>
      <rect x={-300} y={-400} width={1680} height={F + 400} fill={wall} />
      {/* Upper cabinets and the window over the sink. */}
      <rect x={-300} y={360} width={520} height={360} fill={cab} />
      <rect x={640} y={360} width={740} height={360} fill={cab} />
      {[-290, -40, 650, 900, 1150].map((x) => <rect key={x} x={x + 10} y={376} width={220} height={328} fill="none" stroke="#000" strokeOpacity={0.15} strokeWidth={4} />)}
      {[200, 660, 1110].map((x) => <rect key={x} x={x - 30} y={650} width={8} height={40} rx={3} fill="#3a3f46" />)}
      <StreetWindow x={250} y={420} w={360} h={320} pal={pal} frame={frame} tod={tod} />
      {lit && <Glow x={-40} y={740} rx={260} ry={60} o={0.8} />}
      {lit && <Glow x={1000} y={740} rx={300} ry={60} o={0.8} />}
      {/* Backsplash, counter, faucet. */}
      <rect x={-300} y={760} width={1680} height={180} fill={tile} />
      {Array.from({ length: 4 }, (_, r) => <line key={r} x1={-300} y1={760 + r * 45} x2={1380} y2={760 + r * 45} stroke="#000" strokeOpacity={0.1} strokeWidth={3} />)}
      {Array.from({ length: 19 }, (_, k) => <line key={k} x1={-300 + k * 90} y1={760} x2={-300 + k * 90} y2={940} stroke="#000" strokeOpacity={0.1} strokeWidth={3} />)}
      <rect x={-300} y={936} width={1680} height={32} fill={counter} />
      <path d="M 410 936 L 410 850 Q 410 820 440 820 L 480 820 Q 500 820 500 840 L 500 860" stroke="#9aa0a8" strokeWidth={14} fill="none" />
      <rect x={396} y={920} width={30} height={16} fill="#9aa0a8" />
      <rect x={540} y={874} width={30} height={62} rx={8} fill={tc(tod, '#7f9db3', '#4a5c6a', '#3b4954')} />
      <rect x={-200} y={880} width={150} height={56} fill="none" stroke="#9aa0a8" strokeWidth={4} />
      {[0, 1, 2].map((k) => <ellipse key={k} cx={-170 + k * 40} cy={884} rx={14} ry={40} fill="#d9d8d2" opacity={0.8} />)}
      {/* Base cabinets, the sink cabinet wide open. */}
      <rect x={-300} y={968} width={1680} height={332} fill={cab} />
      <rect x={-300} y={1300} width={1680} height={80} fill="#1f2226" />
      {[-290, -40].map((x) => <rect key={x} x={x + 10} y={984} width={220} height={300} fill="none" stroke="#000" strokeOpacity={0.15} strokeWidth={4} />)}
      {[650, 900, 1150].map((x) => [0, 1, 2].map((r) => <g key={`${x}${r}`}><rect x={x + 10} y={984 + r * 102} width={220} height={92} fill="none" stroke="#000" strokeOpacity={0.15} strokeWidth={4} /><rect x={x + 90} y={1024 + r * 102} width={60} height={8} rx={3} fill="#3a3f46" /></g>))}
      <rect x={196} y={976} width={408} height={324} fill="#24272b" />
      <rect x={196} y={1290} width={408} height={14} fill={cabD} />
      <path d="M 150 972 L 196 980 L 196 1300 L 150 1310 Z" fill={cabD} />
      <path d="M 650 972 L 604 980 L 604 1300 L 650 1310 Z" fill={cabD} />
      {/* Under the sink: basin, tailpiece, P-trap, supply lines. */}
      <rect x={300} y={968} width={240} height={72} rx={20} fill="#6c7178" />
      <rect x={414} y={1040} width={20} height={70} fill={pipe} />
      <path d="M 424 1110 L 424 1150 A 30 30 0 0 0 484 1150 L 484 1130 L 604 1130" stroke={pipe} strokeWidth={18} fill="none" />
      <rect x={410} y={1106} width={28} height={16} rx={4} fill={tc(tod, '#b8b7b1', '#6e6d69', '#585753')} />
      <path d="M 250 1200 C 260 1100 380 1100 400 1040 M 580 1200 C 570 1100 470 1100 450 1040" stroke="#9aa0a8" strokeWidth={5} fill="none" />
      {[250, 580].map((x) => <rect key={x} x={x - 10} y={1196} width={20} height={14} rx={3} fill="#8d9197" />)}
      {/* The leak: drips from the trap nut into a bucket. */}
      <circle cx={nut.x} cy={nut.y} r={40 * (1 + 0.08 * Math.sin(frame / 5))} fill="url(#alert)" />
      {[0, 1, 2].map((k) => {
        const p = (frame / 22 + k / 3) % 1;
        return <ellipse key={k} cx={nut.x - 2} cy={nut.y + 12 + p * 150} rx={4.5} ry={6.5} fill={C.orange} opacity={p < 0.95 ? 1 : 0} />;
      })}
      <path d="M 380 1290 L 466 1290 L 458 1230 L 388 1230 Z" fill="#9aa0a8" />
      <ellipse cx={423} cy={1232} rx={36} ry={6} fill="#5c6168" />
      {/* The handyman on his back: head in the cabinet, knees up, wrench on the nut. */}
      <path d="M 572 1348 L 676 1236 L 736 1372" stroke={tone} strokeWidth={22} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M 572 1352 L 650 1246 L 772 1374" stroke="#626870" strokeWidth={22} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx={744} cy={1376} rx={26} ry={10} fill="#2a2d32" /><ellipse cx={782} cy={1378} rx={26} ry={10} fill="#2a2d32" />
      <line x1={372} y1={1286} x2={566} y2={1346} stroke={tone} strokeWidth={62} strokeLinecap="round" />
      <line x1={540} y1={1338} x2={566} y2={1346} stroke="#626870" strokeWidth={62} strokeLinecap="round" />
      <circle cx={334} cy={1270} r={29} fill={SKIN} />
      <path d={`M 382 1284 L 420 1226 L ${hand.x} ${hand.y}`} stroke={tone} strokeWidth={17} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <g transform={`rotate(${(th * 180) / Math.PI} ${nut.x} ${nut.y})`}>
        <rect x={nut.x + 6} y={nut.y - 6} width={74} height={12} rx={5} fill="#8d9197" />
        <path d={`M ${nut.x - 14} ${nut.y - 16} L ${nut.x + 12} ${nut.y - 12} L ${nut.x + 12} ${nut.y + 12} L ${nut.x - 14} ${nut.y + 16} L ${nut.x - 4} ${nut.y}`} fill="#8d9197" />
      </g>
      <circle cx={hand.x} cy={hand.y} r={11} fill={SKIN} />
      <path d="M 420 1300 L 470 1326 L 520 1318" stroke="#5f656d" strokeWidth={17} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={522} cy={1318} r={11} fill={SKIN} />
      {/* Flashlight on the floor aimed into the cabinet. */}
      <rect x={850} y={1338} width={70} height={24} rx={8} fill="#3a3f46" transform="rotate(-30 850 1350)" />
      {/* Floor tiles; toolbox, rags, the old trap. */}
      {Array.from({ length: 12 }, (_, r) => Array.from({ length: 21 }, (_, c) => <rect key={`${r}${c}`} x={-300 + c * 80} y={F + r * 80} width={80} height={80} fill={(r + c) % 2 ? tA : tB} />))}
      <rect x={-300} y={F} width={1680} height={130} fill="url(#shade)" opacity={0.4} />
      <Toolbox x={920} y={1420} w={220} h={100} open brand={fit(kit.brand, 14)} />
      <path d="M 120 1400 Q 180 1370 240 1396 Q 260 1420 200 1424 Q 140 1430 120 1400 Z" fill="#c9c4b8" />
      <path d="M 560 1520 l 0 30 a 24 24 0 0 0 48 0 l 0 -16 l 60 0" stroke={pipe} strokeWidth={14} fill="none" opacity={0.8} />
      {[0, 1, 2].map((k) => <rect key={k} x={680 + k * 50} y={1580 - k * 10} width={36} height={8} rx={3} fill="#5c6168" transform={`rotate(${k * 25 - 20} ${700 + k * 50} 1584)`} />)}
      {/* Foreground: a chair and table legs near the camera. */}
      <rect x={1060} y={1700} width={360} height={36} rx={8} fill={tc(tod, '#5a4b3d', '#3a3029', '#2c2520')} />
      <rect x={1100} y={1736} width={26} height={600} fill={tc(tod, '#4a3d31', '#2e2620', '#221c18')} />
      <rect x={-300} y={1820} width={300} height={30} rx={6} fill={tc(tod, '#5a4b3d', '#3a3029', '#2c2520')} />
      <rect x={-60} y={1850} width={24} height={500} fill={tc(tod, '#4a3d31', '#2e2620', '#221c18')} />
    </g>
  );
}

// ------------------------------------------------------------------ 10. a contractor shop with the van loaded

function ToolShop({ frame, pal, tod, kit }: SetProps) {
  const ply = tc(tod, '#857a69', '#4a443b', '#37322c');
  const peg = tc(tod, '#9a8a70', '#544b3e', '#403a30');
  const ceil = tc(tod, '#4f5258', '#2c2e32', '#222427');
  const conc = tc(tod, '#6a6c6b', '#3a3c3c', '#2c2e2e');
  const lum = tc(tod, '#b9a27c', '#6e604b', '#4f463a');
  const lumD = tc(tod, '#9c8664', '#584c3c', '#40382f');
  const tool = tc(tod, '#3a3f46', '#24272b', '#1c1e22');
  const tool2 = tc(tod, '#5c6b73', '#3a454b', '#2e373c');
  const box = tc(tod, '#a48a66', '#5d4f3c', '#463c2f');
  const F = 1400;
  const lit = tod !== 'day';
  const plane = Math.sin(frame / 9) * 14;
  // Carrying boxes from the stack on the right to the van's side door, and back.
  const cyc = (frame % 240) / 240;
  const carry = cyc < 0.5;
  const wx = 940 - 300 * tri(cyc);
  const tint = vehTint(tod);
  const isVan = kit.vehicle === 'van';
  const vanBrand = fit(kit.brand, 18);
  const led = frame % 40 < 20;
  return (
    <g>
      <defs>
        <pattern id="tr-ts-peg" width={24} height={24} patternUnits="userSpaceOnUse">
          <circle cx={12} cy={12} r={3} fill="#000" opacity={0.28} />
        </pattern>
      </defs>
      <rect x={-300} y={-400} width={1680} height={760} fill={ceil} />
      <rect x={-300} y={360} width={1680} height={F - 360} fill={ply} />
      {Array.from({ length: 8 }, (_, k) => <line key={k} x1={-300 + k * 240} y1={360} x2={-300 + k * 240} y2={F} stroke="#000" strokeOpacity={0.12} strokeWidth={3} />)}
      <line x1={-300} y1={880} x2={1380} y2={880} stroke="#000" strokeOpacity={0.1} strokeWidth={3} />
      {/* Shop lights. */}
      {[160, 600, 1040].map((x) => (
        <g key={x}>
          <rect x={x - 120} y={340} width={240} height={16} rx={6} fill="#e9eef2" opacity={tod === 'day' ? 0.8 : 1} />
          <Glow x={x} y={420} rx={300} ry={200} o={lit ? 0.9 : 0.45} />
        </g>
      ))}
      {/* The roll-up door on the left, open, with the outside beyond. */}
      <Outside id="tr-ts-door" x={-300} y={560} w={460} h={860} pal={pal} frame={frame} tod={tod} />
      <rect x={-300} y={1290} width={460} height={130} fill={pal.pave} />
      <rect x={-300} y={500} width={480} height={90} fill={tc(tod, '#9aa0a6', '#585d63', '#45494e')} />
      {Array.from({ length: 5 }, (_, k) => <rect key={k} x={-300} y={508 + k * 16} width={480} height={4} fill="#000" opacity={0.15} />)}
      <rect x={156} y={560} width={28} height={840} fill={tc(tod, '#6c6f72', '#3a3d40', '#2c2e31')} />
      <g transform="translate(440 0)">
      {/* Lumber rack above the pegboard. */}
      {[-200, 100, 400].map((x) => <rect key={x} x={x} y={600} width={14} height={60} fill={tool} />)}
      {[0, 1, 2].map((r) => <rect key={r} x={-260} y={590 - r * 14} width={800} height={12} fill={r % 2 ? lumD : lum} />)}
      {/* Pegboard with tools hanging. */}
      <rect x={-240} y={700} width={800} height={420} fill={peg} />
      <rect x={-240} y={700} width={800} height={420} fill="url(#tr-ts-peg)" />
      <rect x={-240} y={700} width={800} height={420} fill="none" stroke={lumD} strokeWidth={10} />
      {/* hammer */}<rect x={-196} y={740} width={10} height={110} rx={4} fill={lumD} /><rect x={-216} y={734} width={50} height={20} rx={4} fill={tool} />
      {/* handsaw */}<path d="M -130 760 L -20 760 L -30 830 L -130 800 Z" fill="#9aa0a8" /><rect x={-150} y={752} width={30} height={52} rx={8} fill={lumD} />
      {/* wrenches */}{[0, 1, 2, 3, 4].map((k) => <rect key={k} x={20 + k * 24} y={740} width={10} height={130 - k * 16} rx={4} fill="#8d9197" />)}
      {/* level */}<rect x={-200} y={900} width={300} height={28} rx={4} fill={tool2} /><rect x={-60} y={906} width={30} height={16} rx={6} fill="#9fd0aa" opacity={0.7} />
      {/* square */}<path d="M 180 740 L 196 740 L 196 900 L 300 900 L 300 916 L 180 916 Z" fill="#8d9197" />
      {/* screwdrivers */}{[0, 1, 2, 3, 4, 5].map((k) => <g key={k}><rect x={340 + k * 28} y={744} width={14} height={40} rx={5} fill={[tool, tool2][k % 2]} /><rect x={345 + k * 28} y={784} width={4} height={50} fill="#9aa0a8" /></g>)}
      {/* pliers */}<path d="M 340 880 L 360 990 M 380 880 L 360 990" stroke={tool} strokeWidth={10} />
      {/* tape */}<circle cx={460} cy={940} r={30} fill={tool} /><circle cx={460} cy={940} r={12} fill="#9aa0a8" />
      {/* clamps */}{[0, 1].map((k) => <path key={k} d={`M ${-180 + k * 60} 980 l 0 110 m 0 -110 l 30 0 m -30 90 l 30 0`} stroke={tool2} strokeWidth={9} fill="none" />)}
      {[0, 1, 2].map((k) => <rect key={k} x={140 + k * 60} y={980} width={44} height={90} rx={6} fill={tool} />)}
      {/* The carpenter behind the bench, planing a board. */}
      <Worker x={300} y={1398} s={3.6} apron tone="#6f757e" arms={[[-10, -36, (plane - 26) / 3.6 - 4, -42], [8, -36, (plane - 26) / 3.6 + 8, -43]]} />
      {/* Workbench with a mitre saw, a vise, a charger blinking, bins below. */}
      <rect x={-260} y={1270} width={840} height={30} fill={lum} />
      <rect x={-260} y={1296} width={840} height={8} fill={lumD} />
      {[-240, 540].map((x) => <rect key={x} x={x} y={1300} width={20} height={100} fill={lumD} />)}
      <rect x={-240} y={1360} width={800} height={12} fill={lumD} />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={-220 + k * 190} y={1322} width={150} height={40} rx={4} fill={['#5c6b73', '#6f757e', '#5c6b73', '#4b5860'][k]} />)}
      <rect x={-200} y={1230} width={170} height={40} rx={4} fill={tool2} />
      <circle cx={-120} cy={1200} r={44} fill="#9aa0a8" opacity={0.8} />
      <path d="M -120 1200 L -60 1160 L -40 1180" stroke={tool} strokeWidth={14} fill="none" />
      <rect x={500} y={1236} width={70} height={34} fill={tool} /><rect x={490} y={1222} width={90} height={16} fill={tool} />
      <rect x={20} y={1244} width={60} height={26} rx={4} fill={tool} />
      <circle cx={68} cy={1252} r={5} fill={led ? C.orange : '#3a3f46'} />
      <rect x={140} y={1252} width={300} height={18} fill={lum} />
      <rect x={300 + plane - 46} y={1226} width={50} height={26} rx={6} fill={tool2} />
      {Array.from({ length: 4 }, (_, k) => {
        const p = (frame / 12 + k / 4) % 1;
        return <path key={k} d={`M ${300 + plane + 4 + p * 40} ${1240 - p * 40} a 8 8 0 1 1 8 8`} stroke={lum} strokeWidth={4} fill="none" opacity={1 - p} />;
      })}
      </g>
      <rect x={-300} y={F} width={1680} height={2320 - F} fill={conc} />
      <rect x={-300} y={F} width={1680} height={14} fill="#000" opacity={0.2} />
      <line x1={-300} y1={1600} x2={1380} y2={1600} stroke="#000" strokeOpacity={0.18} strokeWidth={4} />
      <line x1={980} y1={F} x2={1100} y2={2320} stroke="#000" strokeOpacity={0.18} strokeWidth={4} />
      <ellipse cx={560} cy={1800} rx={360} ry={30} fill="#000" opacity={0.22} />
      {/* The van, backed in with its side door open: shelves, bins, a ladder on the roof. */}
      {isVan ? (
        <g transform="translate(250 1790) scale(3.8)">
          <rect x={6} y={-98} width={96} height={6} fill={tool} />
          <rect x={12} y={-104} width={86} height={4} fill="#9aa0a8" />
          <path d="M 0 -20 L 0 -82 Q 0 -88 6 -88 L 112 -88 Q 122 -88 128 -80 L 150 -52 Q 158 -46 158 -38 L 158 -20 Z" fill={tint} />
          <path d="M 114 -82 L 126 -82 L 146 -54 L 114 -54 Z" fill="#2b3038" />
          <rect x={44} y={-86} width={36} height={64} fill={tc(tod, '#c9ccd0', '#7f848a', '#63686e')} />
          <rect x={78} y={-84} width={34} height={62} fill="#1f2226" />
          {[0, 1, 2].map((r) => <g key={r}><rect x={79} y={-70 + r * 16} width={32} height={2} fill="#6f757e" />{[0, 1, 2].map((c) => <rect key={c} x={81 + c * 10} y={-78 + r * 16} width={8} height={7} fill={['#6f757e', '#9aa0a8', '#5c6b73'][(r + c) % 3]} />)}</g>)}
          <rect x={0} y={-46} width={78} height={5} fill={C.orange} />
          <text x={10} y={-56} fontFamily="DM Sans" fontWeight={800} fontSize={Math.min(9, 64 / Math.max(6, vanBrand.length * 0.64))} fill="#5c6168">{vanBrand}</text>
          <path d="M 0 -84 L -16 -90 L -16 -18 L 0 -22 Z" fill={tc(tod, '#b8bcc0', '#72767c', '#5a5e63')} />
          <rect x={-14} y={-82} width={10} height={26} fill="#2b3038" />
          <circle cx={30} cy={-14} r={15} fill="#111214" /><circle cx={30} cy={-14} r={6} fill="#6c7178" />
          <circle cx={126} cy={-14} r={15} fill="#111214" /><circle cx={126} cy={-14} r={6} fill="#6c7178" />
        </g>
      ) : (
        <KitVeh kit={kit} x={250} y={1790} w={600} frame={frame} tod={tod} />
      )}
      {/* A stack of boxes to load, and the worker carrying them to the side door. */}
      {[0, 1, 2].map((r) => <rect key={r} x={890 + (r % 2) * 10} y={1730 - r * 60} width={110} height={58} fill={box} stroke="#000" strokeOpacity={0.15} strokeWidth={3} />)}
      <Worker x={wx} y={1830} s={3.3} pose="walk" phase={frame / 4} face={carry ? -1 : 1} tone="#8a9099" arms={carry ? [[-14, -40, -18, -48], [8, -40, -4, -50]] : [[6, -30], [-6, -30]]}>
        {carry && <rect x={-26} y={-62} width={30} height={26} fill={box} />}
      </Worker>
      {/* Floor: shop vac, sawdust, sawhorses and a cord reel near the camera. */}
      <rect x={70} y={1720} width={100} height={124} rx={24} fill={tool} />
      <rect x={80} y={1700} width={80} height={28} rx={10} fill={tool2} />
      <path d="M 120 1720 C 160 1640 200 1700 240 1660" stroke={tool} strokeWidth={8} fill="none" />
      {Array.from({ length: 14 }, (_, k) => <circle key={k} cx={300 + hash(k + 2) * 700} cy={1430 + hash(k + 5) * 80} r={3} fill={lum} opacity={0.6} />)}
      <Sawhorse x={260} y={2010} h={130} c={lumD} />
      <Sawhorse x={720} y={2010} h={130} c={lumD} />
      <rect x={140} y={1976} width={700} height={34} fill={lum} />
      <rect x={880} y={2010} width={180} height={120} rx={12} fill={tool} />
      <circle cx={970} cy={2070} r={44} fill={tool2} />
      <path d="M 970 2070 C 1100 2090 1200 2180 1380 2160" stroke={tool} strokeWidth={6} fill="none" />
    </g>
  );
}

export const TRADES_SETS: SetDef[] = [
  { id: 'job_site_framing', tod: 'day', shots: [{ x: 540, y: 1060, z: 1.05 }, { x: 740, y: 900, z: 1.8, dx: -0.3, dz: 0.0008 }, { x: 300, y: 1400, z: 1.8, dx: 0, dz: 0.0008 }], Draw: JobSiteFraming },
  { id: 'drywall_room', tod: 'day', shots: [{ x: 540, y: 1100, z: 1.05 }, { x: 400, y: 1080, z: 1.8, dx: 0.1 }, { x: 890, y: 1200, z: 1.7, dx: -0.2 }], Draw: DrywallRoom },
  { id: 'estimate_visit', tod: 'day', shots: [{ x: 560, y: 1100, z: 1.05, dx: 0.15, dz: 0.001 }, { x: 420, y: 1310, z: 1.8, dx: 0.05, dz: 0.0008 }, { x: 930, y: 1060, z: 1.7, dx: 0, dz: 0.0003 }], Draw: EstimateVisit },
  { id: 'truck_cab', tod: 'day', shots: [{ x: 560, y: 1040, z: 1.05, dx: -0.4 }, { x: 480, y: 1080, z: 1.6, dx: 0, dz: 0.0008 }, { x: 420, y: 1150, z: 1.9, dx: 0, dz: 0.0008 }], Draw: TruckCab },
  { id: 'ladder_phone', tod: 'day', shots: [{ x: 560, y: 1060, z: 1.05 }, { x: 640, y: 820, z: 1.8, dx: -0.15 }, { x: 640, y: 720, z: 1.7, dx: 0.15 }], Draw: LadderPhone },
  { id: 'empty_apartment', tod: 'day', shots: [{ x: 540, y: 1100, z: 1.05 }, { x: 570, y: 900, z: 1.8, dx: 0.2 }, { x: 600, y: 1200, z: 1.5, dx: -0.3 }], Draw: EmptyApartment },
  { id: 'apartment_hallway', tod: 'night', shots: [{ x: 540, y: 1120, z: 1.05 }, { x: 520, y: 1150, z: 1.8, dx: 0.1, dz: 0.0008 }, { x: 1040, y: 1200, z: 1.6, dx: 0, dz: 0.0008 }], Draw: ApartmentHallway },
  { id: 'lobby_mailboxes', tod: 'day', shots: [{ x: 560, y: 1100, z: 1.05 }, { x: 1020, y: 990, z: 1.8, dx: 0, dz: 0.0008 }, { x: 440, y: 1080, z: 1.8, dx: 0.1, dz: 0.0008 }], Draw: LobbyMailboxes },
  { id: 'handyman_repair', tod: 'day', shots: [{ x: 540, y: 1120, z: 1.05 }, { x: 440, y: 1150, z: 1.8, dx: 0.1 }, { x: 540, y: 1260, z: 1.5, dx: 0.1 }], Draw: HandymanRepair },
  { id: 'tool_shop', tod: 'day', shots: [{ x: 590, y: 1180, z: 1.05, dx: 0.15, dz: 0.001 }, { x: 740, y: 990, z: 1.8, dx: 0, dz: 0.0006 }, { x: 625, y: 1600, z: 1.35, dx: 0, dz: 0.0002 }], Draw: ToolShop },
];
