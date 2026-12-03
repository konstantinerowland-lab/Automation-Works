// Shared pieces for the sets: sky, clouds, rooms, windows, a phone that rings, people at set scale.
import { C } from '../theme';
import { Person, Vehicle, hash, wrap, type Pal, type Tod } from '../World';

/** Lawn colour for the time of day. */
export const grass = (tod: Tod) => (tod === 'day' ? '#5f6b60' : tod === 'dusk' ? '#2a312c' : '#1c211e');
/** Wood (floors, desks, fences) for the time of day. */
export const wood = (tod: Tod) => (tod === 'day' ? '#7a6a58' : tod === 'dusk' ? '#4a4037' : '#352e28');

/** The sky behind an outdoor set, down to `horizon`, with stars and a moon at night. */
export function Sky({ pal, tod, frame, horizon = 1000 }: { pal: Pal; tod: Tod; frame: number; horizon?: number }) {
  return (
    <g>
      <rect x={-300} y={-400} width={1680} height={horizon + 400} fill="url(#sky)" />
      {pal.stars > 0 && Array.from({ length: 40 }, (_, k) => (
        <circle key={k} cx={-300 + hash(k) * 1680} cy={-380 + hash(k + 99) * (horizon * 0.6)} r={1.5 + hash(k + 7) * 1.5} fill="#fff" opacity={pal.stars * (0.35 + 0.35 * Math.sin(frame / 12 + k))} />
      ))}
      {tod !== 'day' && <circle cx={880} cy={120} r={46} fill="#e9e4d6" opacity={0.85} />}
    </g>
  );
}

/** A few slow clouds. */
export function Clouds({ pal, frame, y = 200 }: { pal: Pal; frame: number; y?: number }) {
  if (!pal.cloudOpacity) return null;
  return (
    <g opacity={pal.cloudOpacity}>
      {[0, 1, 2].map((k) => {
        const x = wrap(-200 + k * 560 + frame * (0.4 + k * 0.15), -500, 1500);
        return (
          <g key={k}>
            <ellipse cx={x} cy={y + k * 90} rx={130} ry={34} fill={pal.cloud} />
            <ellipse cx={x + 60} cy={y + k * 90 - 22} rx={80} ry={34} fill={pal.cloud} />
          </g>
        );
      })}
    </g>
  );
}

/** An indoor room: back wall down to `floor`, a floor below, a skirting board. */
export function Room({ pal, wall, floor = 1300, floorFill }: { pal: Pal; wall?: string; floor?: number; floorFill?: string }) {
  return (
    <g>
      <rect x={-300} y={-400} width={1680} height={floor + 400} fill={wall || pal.inside} />
      <rect x={-300} y={floor} width={1680} height={2320 - floor} fill={floorFill || '#3a3530'} />
      <rect x={-300} y={floor - 16} width={1680} height={16} fill="#000" opacity={0.18} />
      <rect x={-300} y={floor} width={1680} height={140} fill="url(#shade)" opacity={0.5} />
    </g>
  );
}

/** A window onto the street: sky, far buildings, and now and then a car or van passing. */
export function StreetWindow({ x, y, w, h, pal, frame, tod, van }: { x: number; y: number; w: number; h: number; pal: Pal; frame: number; tod: Tod; van?: { tint?: string; brand?: string; kind?: 'van' | 'pickup' | 'car' } }) {
  const id = `win${x}${y}`;
  const vx = wrap(frame * 3.2 + x, -260, w + 260);
  return (
    <g>
      <clipPath id={id}><rect x={x} y={y} width={w} height={h} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x={x} y={y} width={w} height={h} fill="url(#sky)" />
        {Array.from({ length: Math.ceil(w / 80) }, (_, k) => <rect key={k} x={x + k * 80} y={y + h * 0.45 - (k % 3) * 24} width={64} height={h} fill={pal.far} />)}
        <rect x={x} y={y + h * 0.86} width={w} height={h * 0.14} fill={pal.road} />
        {van && <g transform={`translate(${x + vx - 160} ${y + h * 0.95}) scale(${Math.min(0.9, h / 360)})`}><Vehicle kind={van.kind || 'van'} x={0} y={0} dir={1} frame={frame} tint={van.tint || '#d9dcdf'} brand={van.brand} lights={tod !== 'day'} /></g>}
      </g>
      <rect x={x - 10} y={y - 10} width={w + 20} height={h + 20} fill="none" stroke="#2f3338" strokeWidth={20} />
      <rect x={x + w / 2 - 4} y={y} width={8} height={h} fill="#2f3338" />
    </g>
  );
}

/** A phone lying on a surface (x, y = its top-left), buzzing and throwing orange rings when `ring`. */
export function DeskPhone({ x, y, frame, ring, scale = 1, angle = -8 }: { x: number; y: number; frame: number; ring: boolean; scale?: number; angle?: number }) {
  const buzz = ring ? Math.sin(frame * 2.2) * 2.5 : 0;
  const p = (frame % 24) / 24;
  return (
    <g transform={`translate(${x + buzz} ${y}) rotate(${angle}) scale(${scale})`}>
      {ring && [0, 1].map((k) => {
        const q = (p + k * 0.5) % 1;
        return <circle key={k} cx={40} cy={70} r={40 + 90 * q} fill="none" stroke={C.orange} strokeWidth={5} opacity={(1 - q) * 0.8} />;
      })}
      <rect x={0} y={0} width={80} height={150} rx={14} fill="#0f1012" />
      <rect x={6} y={8} width={68} height={134} rx={9} fill={ring ? '#1d2430' : '#16181c'} />
      {ring && <rect x={14} y={104} width={52} height={20} rx={10} fill={C.orange} />}
      {ring && <rect x={22} y={30} width={36} height={7} rx={3.5} fill="#c9ccd1" />}
    </g>
  );
}

/** A person at set scale (the street's tiny figure scaled up); (x, y) is where they meet the floor. */
export function Figure({ x, y, s = 3, ...rest }: { x: number; y: number; s?: number } & Omit<Parameters<typeof Person>[0], 'x' | 'y'>) {
  return <g transform={`translate(${x} ${y}) scale(${s})`}><Person x={0} y={0} {...rest} /></g>;
}

/** Steam or smoke curling up from (x, y). */
export function Steam({ x, y, frame, n = 2, h = 60 }: { x: number; y: number; frame: number; n?: number; h?: number }) {
  return (
    <g>
      {Array.from({ length: n }, (_, k) => (
        <path key={k} d={`M ${x + k * 22} ${y} q ${-10 + 6 * Math.sin(frame / 9 + k)} ${-h / 2} 0 ${-h} q 10 ${-h / 2.2} 0 ${-h * 0.9}`} stroke="#c9ccd1" strokeWidth={4} fill="none" opacity={0.22 + 0.1 * Math.sin(frame / 7 + k)} />
      ))}
    </g>
  );
}

/** A soft orange pulse behind something that needs attention. */
export function Alert({ x, y, r, frame }: { x: number; y: number; r: number; frame: number }) {
  return <circle cx={x} cy={y} r={r * (1 + 0.08 * Math.sin(frame / 5))} fill="url(#alert)" />;
}
