// The illustrated world behind every story scene (Dec 2026, after the owner picked this look from a
// 10-second proof): one long side-on street drawn in code, in muted greys with one orange accent.
// The business (its front opens up like a dollhouse to show the staff inside), a row of houses with
// the customer's home (also opens up), a job site or parking lot, and a road with traffic, people,
// birds, smoke and street lights. Every scene cuts to a framing of this world ("shots"), and longer
// scenes cut again partway through. Nothing here is paid for: it is all drawn for each video.
// The business is fictional (its name comes from the script); nothing copies any real company.
import type React from 'react';
import { AbsoluteFill, Easing, interpolate } from 'remotion';
import { C } from './theme';

export const SW = 1080, SH = 1920;
export const GROUND = 820;               // top of the pavement, in world units
const ROAD_TOP = 850, ROAD_BOTTOM = 1010, LANE_FAR = 905, LANE_NEAR = 990;
const WORLD_MIN = -600, WORLD_MAX = 4800;
export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
export const ease = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
export const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const wrap = (v: number, min: number, max: number) => { const r = max - min; return ((((v - min) % r) + r) % r) + min; };

// ------------------------------------------------------------------ time of day

export type Tod = 'day' | 'dusk' | 'night';
export interface Pal {
  sky: [string, string, string]; far: string; wall: string[]; roof: string; trim: string; inside: string;
  pave: string; kerb: string; road: string; under: string; tree: string[]; trunk: string; glass: string;
  lit: number; stars: number; lamps: boolean; dash: string; sign: string; cloud: string; cloudOpacity: number;
}
export const PAL: Record<Tod, Pal> = {
  day: {
    sky: ['#454e58', '#69737c', '#8b9399'], far: '#5f676f', wall: ['#8a9097', '#979da3', '#7d838a', '#a0a5aa'], roof: '#555b62', trim: '#666c73', inside: '#5c6167',
    pave: '#6a6f75', kerb: '#7b8086', road: '#43474c', under: '#34373b', tree: ['#56625b', '#4e5a54', '#5d6a63'], trunk: '#4a4540', glass: '#5a6a78',
    lit: 0.12, stars: 0, lamps: false, dash: '#c9ccd0', sign: '#eceef0', cloud: '#c2c7cb', cloudOpacity: 0.55,
  },
  dusk: {
    sky: ['#12141a', '#262a33', '#3c3d46'], far: '#22262c', wall: ['#4a4f57', '#545a62', '#41464d', '#5a6068'], roof: '#2c3036', trim: '#33373d', inside: '#2d3036',
    pave: '#2c3036', kerb: '#3a3f46', road: '#17191c', under: '#0f1012', tree: ['#232a2b', '#1f2526', '#262d2e'], trunk: '#1a1d1f', glass: '#262a30',
    lit: 0.72, stars: 0.45, lamps: true, dash: '#8f949b', sign: '#b6bbc2', cloud: '#3a3d46', cloudOpacity: 0.6,
  },
  night: {
    sky: ['#07080a', '#111318', '#1b1e24'], far: '#17191d', wall: ['#3a3e45', '#42474e', '#34383e', '#474c53'], roof: '#22252a', trim: '#2a2d32', inside: '#24272c',
    pave: '#24272b', kerb: '#2f3338', road: '#121315', under: '#0a0b0c', tree: ['#1a1f20', '#171b1c', '#1d2223'], trunk: '#141618', glass: '#1d2025',
    lit: 0.5, stars: 1, lamps: true, dash: '#6f747b', sign: '#9a9fa6', cloud: '#000', cloudOpacity: 0,
  },
};

/** The time of day a scene happens, from its card ("Thursday · 7:50 PM") or its description. */
export function timeOf(text: string): { tod?: Tod; hour?: number } {
  const m = /\b(\d{1,2})(?::(\d\d))?\s*([AaPp])\.?\s*[Mm]\b/.exec(text);
  if (m) {
    const h = (Number(m[1]) % 12) + (/p/i.test(m[3]) ? 12 : 0) + Number(m[2] || 0) / 60;
    return { hour: h, tod: h >= 19 || h < 6 ? 'night' : h >= 17 ? 'dusk' : 'day' };
  }
  if (/\b(night|midnight|late|dark|after close|after hours|bedtime)\b/i.test(text)) return { tod: 'night' };
  if (/\b(evening|dusk|sunset|dinner)\b/i.test(text)) return { tod: 'dusk' };
  if (/\b(morning|afternoon|noon|lunch|daytime|grey day|sunny)\b/i.test(text)) return { tod: 'day' };
  return {};
}

// ------------------------------------------------------------------ industry kits

export interface Kit {
  brand: string;
  annex: 'bays' | 'docks' | 'lot' | 'shopfront';
  downstairs: 'front_desk' | 'kitchen' | 'salon' | 'gym' | 'bay';
  upstairs: 'desks' | 'drafting';
  vehicle: 'van' | 'pickup' | 'car' | 'semi' | 'delivery';
  site: 'dig' | 'lot';
  signs: boolean; // "for sale" signs on the houses (real estate)
}

/** How each industry's corner of the world looks (anything else gets a plain office). */
export function kitFor(industry: string, business: string): Kit {
  const brand = String(business || 'Local business').toUpperCase().slice(0, 26);
  const base: Kit = { brand, annex: 'lot', downstairs: 'front_desk', upstairs: 'desks', vehicle: 'car', site: 'lot', signs: false };
  const by: Record<string, Partial<Kit>> = {
    'Construction and contracting': { annex: 'bays', vehicle: 'van', site: 'dig' },
    'Home services': { annex: 'bays', vehicle: 'van', site: 'dig' },
    Engineering: { upstairs: 'drafting', vehicle: 'pickup', site: 'dig' },
    'Restaurants and takeout': { annex: 'shopfront', downstairs: 'kitchen', vehicle: 'delivery' },
    'Real estate': { signs: true },
    'Shipping and logistics': { annex: 'docks', vehicle: 'semi' },
    'Property management': { vehicle: 'van', site: 'dig' },
    'Salons and beauty': { annex: 'shopfront', downstairs: 'salon' },
    'Fitness studios': { annex: 'shopfront', downstairs: 'gym' },
    'Auto detailing': { annex: 'bays', downstairs: 'bay' },
  };
  return { ...base, ...(by[industry] || {}) };
}

// ------------------------------------------------------------------ where each scene happens

export type Loc = 'biz' | 'home' | 'site' | 'street';
export type ShotName = 'street_wide' | 'biz_ext' | 'biz_cut' | 'biz_up' | 'biz_annex' | 'desk' | 'home_ext' | 'home_cut' | 'home_close' | 'houses' | 'site' | 'site_close' | 'site_crane' | 'road';
export type Fx = 'ring' | 'pins' | 'mail' | 'glow' | '';

const SITE_WORDS = /\b(job ?site|building site|construction site|trench|tarp|excavat\w*|lumber|concrete|crane|forms?|loading dock|yard full|freight yard|parking lot|truck stop)\b/i;
const HOME_WORDS = /\b(home|house|living room|couch|sofa|kitchen table|bedroom|apartment|condo|backyard|yard|porch|driveway|tenant|family|bed|dining table|homeowner)\b/i;
const STREET_WORDS = /\b(street|sidewalk|out front|outside the|curb|kerb|neighbou?rhood|across town|main street|road)\b/i;

/** Where a scene happens: the kind decides some; otherwise the backdrop sentence the writer gave. */
export function locOf(kind: string, backdrop: string): Loc {
  if (kind === 'street') return 'street';
  if (kind === 'place' || kind === 'fix' || kind === 'printout') return 'biz';
  if (kind === 'share') return 'home';
  const b = String(backdrop || '');
  if (b) {
    if (SITE_WORDS.test(b)) return 'site';
    if (HOME_WORDS.test(b)) return 'home';
    if (STREET_WORDS.test(b)) return 'street';
    return 'biz';
  }
  if (['search', 'call', 'texts', 'checkout'].includes(kind)) return 'home';
  if (kind === 'number' || kind === 'split') return 'street';
  return 'biz';
}

/** The framings each place cuts between, in order (so two scenes in one place never look alike). */
const ROTATION: Record<Loc, ShotName[]> = {
  biz: ['biz_cut', 'desk', 'biz_ext', 'biz_up', 'biz_annex'],
  home: ['home_cut', 'home_close', 'home_ext'],
  site: ['site', 'site_close', 'site_crane'],
  street: ['street_wide', 'road', 'houses'],
};

export interface PlannedShot { name: ShotName; from: number; open: boolean; set?: string; k?: number }
export interface ScenePlan { loc: Loc; tod: Tod; hour?: number; fx: Fx; shots: PlannedShot[]; lead: number }

/** The street's own places, for the world_* set ids the writer can pick. */
const WORLD_SETS: Record<string, Loc> = { world_business: 'biz', world_home: 'home', world_street: 'street', world_site: 'site' };

/**
 * The shot list for a story: each scene's place, time of day and framings. A scene plays in front of
 * the drawn set the writer picked for it (a backyard dig, a kitchen ticket rail; `drawn` says which
 * ids exist), or else on the street; it cuts again every ~3 seconds (at most three framings), so
 * there is always something new on screen.
 */
export function planStory(
  scenes: { kind: string; label: string; voiceover: string; frames: number; backdrop?: string | null; set?: string | null; sets?: string[] | null; lines?: { flag: string }[] }[],
  drawn: (id: string) => boolean = () => false,
): ScenePlan[] {
  const used: Record<string, number> = { biz: 0, home: 0, site: 0, street: 0 };
  let tod: Tod = 'dusk';
  let lastPlace: string | null = null;
  return scenes.map((s) => {
    const backdrop = s.backdrop || '';
    const ids = [...(s.sets || []), s.set || ''].filter((id, i, a) => id && a.indexOf(id) === i);
    const setId = ids[0] || '';
    const onStreet = ['street', 'fix', 'share'].includes(s.kind);
    // The drawn sets this scene cuts between (the main one first).
    const own = onStreet ? [] : ids.filter(drawn).slice(0, 3);
    const ownSet = own[0] || '';
    const loc: Loc = WORLD_SETS[setId] && !onStreet ? WORLD_SETS[setId] : locOf(s.kind, backdrop);
    const place = ownSet ? `set:${ownSet}` : loc;
    const when = timeOf(`${s.label} ${backdrop}`);
    if (when.tod) tod = when.tod;
    const fx: Fx = s.kind === 'street' ? 'pins'
      : ['call', 'call_log'].includes(s.kind) ? 'ring'
      : s.kind === 'pile' ? 'mail'
      : ['fix', 'printout'].includes(s.kind) || (s.kind === 'calendar' && (s.lines || []).some((l) => l.flag === 'good')) ? 'glow' : '';
    // A new framing about every 2 seconds (at most four per scene), and at least one per drawn set.
    const count = Math.min(4, Math.max(1, own.length, Math.round(s.frames / 60)));
    let shots: PlannedShot[];
    if (own.length) {
      // Cut between the sets in turn, each carrying on through its own framings across scenes.
      shots = Array.from({ length: count }, (_, k) => {
        const id = own[k % own.length];
        const key = `set:${id}`;
        const n = used[key] || 0;
        used[key] = n + 1;
        return { name: 'street_wide' as ShotName, set: id, k: n, from: Math.round((s.frames * k) / count), open: false };
      });
    } else {
      const offset = !['street', 'place', 'fix'].includes(s.kind) ? used[place] || 0 : 0;
      used[place] = offset + count;
      const list = s.kind === 'street' ? ['street_wide', 'houses'] as ShotName[]
        : s.kind === 'place' ? ['biz_cut', 'biz_up'] as ShotName[]
        : s.kind === 'fix' ? ['biz_ext', 'biz_cut', 'street_wide'] as ShotName[]
        : ROTATION[loc];
      shots = Array.from({ length: count }, (_, k) => ({
        name: list[(offset + k) % list.length],
        from: Math.round((s.frames * k) / count),
        open: k === 0 && place !== lastPlace,
      }));
    }
    // The picture gets a beat on its own before the scene's phone or paper comes in: most of a
    // second in front of a drawn set (it's what the line is about), a moment at a new street place.
    const lead = ['moment', 'street', 'place'].includes(s.kind) ? 0 : own.length ? 24 : place !== lastPlace ? 8 : 0;
    lastPlace = place;
    return { loc, tod, hour: when.hour, fx, shots, lead };
  });
}

// ------------------------------------------------------------------ the camera

interface Cam { x: number; y: number; z: number }
const SHOTS: Record<Exclude<ShotName, 'desk' | 'road'>, Cam & { dx: number; dz: number; cut?: 'biz' | 'home' }> = {
  street_wide: { x: 1250, y: 590, z: 0.6, dx: 5, dz: 0 },
  biz_ext: { x: 700, y: 650, z: 1.02, dx: 2.6, dz: 0.0015 },
  biz_cut: { x: 390, y: 640, z: 2.05, dx: 0.8, dz: 0.0025, cut: 'biz' },
  biz_up: { x: 385, y: 560, z: 2.9, dx: 1, dz: 0.003, cut: 'biz' },
  biz_annex: { x: 960, y: 690, z: 1.45, dx: 2.4, dz: 0.001 },
  home_ext: { x: 2270, y: 650, z: 1.35, dx: -2, dz: 0.0015 },
  home_cut: { x: 2250, y: 650, z: 2.2, dx: 0.8, dz: 0.0025, cut: 'home' },
  home_close: { x: 2180, y: 735, z: 3.4, dx: 0.5, dz: 0.003, cut: 'home' },
  houses: { x: 2250, y: 630, z: 0.82, dx: -4, dz: 0 },
  site: { x: 3420, y: 650, z: 1.1, dx: 2.6, dz: 0.001 },
  site_close: { x: 3260, y: 770, z: 2.3, dx: 1.1, dz: 0.0025 },
  site_crane: { x: 3760, y: 520, z: 1.3, dx: -1.6, dz: 0.0015 },
};

// The road's traffic: each mover loops along the street at its own speed, so it keeps going across cuts.
const TRAFFIC: { kind: 'own' | 'van' | 'car' | 'pickup' | 'bike'; lane: number; speed: number; offset: number; tint?: string }[] = [
  { kind: 'own', lane: LANE_NEAR, speed: 7.5, offset: 300 },
  { kind: 'car', lane: LANE_FAR, speed: -10, offset: 1800, tint: '#2f343b' },
  { kind: 'van', lane: LANE_NEAR, speed: 9, offset: 2900, tint: '#cfd2d6' },
  { kind: 'pickup', lane: LANE_FAR, speed: -7, offset: 4200, tint: '#59606a' },
  { kind: 'car', lane: LANE_NEAR, speed: 11, offset: 4900, tint: '#8a3f2e' },
  { kind: 'bike', lane: LANE_NEAR - 22, speed: 3.4, offset: 1200 },
  { kind: 'own', lane: LANE_FAR, speed: -6, offset: 3600 },
];
const moverX = (m: typeof TRAFFIC[number], frame: number) => wrap(m.offset + m.speed * frame, WORLD_MIN - 400, WORLD_MAX + 400);

function shotCamera(name: ShotName, t: number, frame: number): Cam {
  if (name === 'road') {
    // Track the business's own vehicle along the road, low and close.
    const x = moverX(TRAFFIC[0], frame) + 90;
    return { x: Math.max(200, Math.min(4300, x)), y: 830, z: 1.75 };
  }
  const s = SHOTS[name as keyof typeof SHOTS];
  return { x: s.x + s.dx * t, y: s.y, z: s.z * (1 + s.dz * t) };
}

// ------------------------------------------------------------------ small pieces

export const Glow = ({ x, y, rx, ry, o = 1 }: { x: number; y: number; rx: number; ry: number; o?: number }) => <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="url(#glow)" opacity={o} />;

export function Win({ x, y, w, h, lit, pal }: { x: number; y: number; w: number; h: number; lit: boolean; pal: Pal }) {
  return (
    <g>
      {lit && <Glow x={x + w / 2} y={y + h / 2} rx={w * 1.5} ry={h * 1.2} />}
      <rect x={x} y={y} width={w} height={h} fill={lit ? '#e9cf94' : pal.glass} />
      {!lit && <path d={`M ${x + w * 0.12} ${y + h} L ${x + w * 0.5} ${y} L ${x + w * 0.7} ${y} L ${x + w * 0.32} ${y + h} Z`} fill="#fff" opacity={0.07} />}
      <rect x={x + w / 2 - 1.5} y={y} width={3} height={h} fill={lit ? '#b89e66' : pal.trim} />
    </g>
  );
}

interface PersonProps { x: number; y: number; pose?: 'stand' | 'walk' | 'sit'; phase?: number; hat?: boolean; tone?: string; phone?: boolean; apron?: boolean; face?: 1 | -1 }
/** A tiny faceless person; (x, y) is where they meet the floor. */
export function Person({ x, y, pose = 'stand', phase = 0, hat = false, tone = '#8a9099', phone = false, apron = false, face = 1 }: PersonProps) {
  const sit = pose === 'sit';
  const swing = pose === 'walk' ? Math.sin(phase) * 7 : 0;
  const hip = sit ? y - 28 : y - 26;
  const top = sit ? hip - 32 : y - 60;
  const head = top - 10;
  return (
    <g>
      {sit ? (
        <path d={`M ${x} ${hip} L ${x + 18 * face} ${hip} L ${x + 18 * face} ${y}`} stroke={tone} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <>
          <line x1={x - 4} y1={hip} x2={x - 4 + swing} y2={y} stroke={tone} strokeWidth={6} strokeLinecap="round" />
          <line x1={x + 4} y1={hip} x2={x + 4 - swing} y2={y} stroke={tone} strokeWidth={6} strokeLinecap="round" />
        </>
      )}
      <rect x={x - 11} y={top} width={22} height={hip - top + 4} rx={9} fill={tone} />
      {apron && <rect x={x - 8} y={top + 12} width={16} height={hip - top - 6} rx={3} fill="#d9d4ca" opacity={0.9} />}
      <circle cx={x} cy={head} r={9.5} fill="#c9ccd1" />
      {hat && <path d={`M ${x - 11} ${head - 1} a 11 10 0 0 1 22 0 z`} fill={C.orange} />}
      {phone && (
        <g>
          <circle cx={x + 9 * face} cy={head + 6} r={16} fill="#9fd0ff" opacity={0.22} />
          <rect x={x + 6 * face - 3} y={head + 1} width={7} height={11} rx={1.5} fill="#cfe6ff" />
        </g>
      )}
    </g>
  );
}

export function Wheel({ x, y, r, spin }: { x: number; y: number; r: number; spin: number }) {
  return (
    <g transform={`rotate(${spin} ${x} ${y})`}>
      <circle cx={x} cy={y} r={r} fill="#111214" />
      <circle cx={x} cy={y} r={r * 0.42} fill="#6c7178" />
      <rect x={x - 1.5} y={y - r + 2} width={3} height={r * 0.45} fill="#6c7178" />
    </g>
  );
}

export type VKind = 'van' | 'pickup' | 'car' | 'semi' | 'delivery' | 'bike';
const V_LEN: Record<VKind, number> = { van: 158, pickup: 170, car: 142, semi: 330, delivery: 142, bike: 64 };

/** A vehicle on the road; (x, y) is its back end at road level, `dir` the way it drives. */
export function Vehicle({ kind, x, y, dir, frame, tint, brand, lights }: { kind: VKind; x: number; y: number; dir: 1 | -1; frame: number; tint: string; brand?: string; lights: boolean }) {
  const len = V_LEN[kind];
  const spin = (frame * 14) % 360;
  const tf = dir === 1 ? `translate(${x} ${y})` : `translate(${x + len} ${y}) scale(-1 1)`;
  const beam = lights && kind !== 'bike' ? <path d={`M ${len} -42 L ${len + 190} -66 L ${len + 190} -14 L ${len} -20 Z`} fill="url(#beam)" /> : null;
  const tail = <rect x={0} y={-40} width={4} height={8} fill="#e0473a" />;
  const head = <rect x={len - 6} y={-40} width={6} height={6} rx={2} fill="#fff4cf" />;
  let body: React.ReactNode = null;
  if (kind === 'van') {
    body = (
      <>
        <path d="M 0 -20 L 0 -82 Q 0 -88 6 -88 L 112 -88 Q 122 -88 128 -80 L 150 -52 Q 158 -46 158 -38 L 158 -20 Z" fill={tint} />
        <path d="M 114 -82 L 126 -82 L 146 -54 L 114 -54 Z" fill="#2b3038" />
        {brand && <rect x={0} y={-46} width={158} height={7} fill={C.orange} />}
        {brand && <text x={12} y={-58} fontFamily="DM Sans" fontWeight={800} fontSize={10} letterSpacing={0.5} fill="#5c6168">{brand.slice(0, 16)}</text>}
        <Wheel x={30} y={-14} r={15} spin={spin} /><Wheel x={126} y={-14} r={15} spin={spin} />
      </>
    );
  } else if (kind === 'pickup') {
    body = (
      <>
        <path d="M 0 -22 L 0 -56 L 96 -56 L 100 -88 Q 102 -92 108 -92 L 140 -92 L 160 -62 Q 170 -58 170 -48 L 170 -22 Z" fill={tint} />
        <path d="M 108 -86 L 136 -86 L 152 -62 L 108 -62 Z" fill="#2b3038" />
        <rect x={0} y={-62} width={96} height={5} fill="#3a3f46" />
        {brand && <rect x={100} y={-44} width={70} height={5} fill={C.orange} />}
        <Wheel x={32} y={-14} r={15} spin={spin} /><Wheel x={138} y={-14} r={15} spin={spin} />
      </>
    );
  } else if (kind === 'car' || kind === 'delivery') {
    body = (
      <>
        {kind === 'delivery' && <rect x={46} y={-82} width={50} height={20} rx={3} fill={C.orange} />}
        <path d="M 0 -16 L 0 -32 Q 0 -38 6 -40 L 24 -44 L 44 -62 L 96 -62 L 116 -44 L 134 -40 Q 142 -38 142 -30 L 142 -16 Z" fill={tint} />
        <path d="M 50 -58 L 92 -58 L 106 -44 L 38 -44 Z" fill="#41474f" />
        <Wheel x={30} y={-12} r={11} spin={spin} /><Wheel x={112} y={-12} r={11} spin={spin} />
      </>
    );
  } else if (kind === 'semi') {
    body = (
      <>
        <rect x={0} y={-130} width={236} height={104} fill={tint} />
        <rect x={0} y={-60} width={236} height={6} fill={C.orange} />
        {brand && <text x={16} y={-80} fontFamily="DM Sans" fontWeight={800} fontSize={20} letterSpacing={1.5} fill="#5c6168">{brand.slice(0, 20)}</text>}
        <path d="M 244 -22 L 244 -110 Q 244 -116 250 -116 L 294 -116 L 310 -84 L 324 -80 Q 330 -78 330 -70 L 330 -22 Z" fill="#c9ccd0" />
        <path d="M 288 -110 L 296 -110 L 308 -86 L 288 -86 Z" fill="#2b3038" />
        {[30, 64, 200].map((wx) => <Wheel key={wx} x={wx} y={-15} r={15} spin={spin} />)}
        {[266, 310].map((wx) => <Wheel key={wx} x={wx} y={-15} r={15} spin={spin} />)}
      </>
    );
  } else {
    const leg = Math.sin(frame / 3) * 8;
    body = (
      <>
        <Wheel x={14} y={-16} r={16} spin={spin} /><Wheel x={52} y={-16} r={16} spin={spin} />
        <path d="M 14 -16 L 30 -34 L 52 -16 M 30 -34 L 48 -38" stroke="#7c828a" strokeWidth={3} fill="none" />
        <line x1={28} y1={-40} x2={30 + leg} y2={-20} stroke="#7d838c" strokeWidth={6} strokeLinecap="round" />
        <line x1={28} y1={-40} x2={42} y2={-66} stroke="#7d838c" strokeWidth={11} strokeLinecap="round" />
        <circle cx={46} cy={-76} r={8} fill="#c9ccd1" />
      </>
    );
  }
  return <g transform={tf}>{beam}{body}{kind !== 'bike' && tail}{kind !== 'bike' && head}</g>;
}

export function Tree({ x, r, frame, pal, i }: { x: number; r: number; frame: number; pal: Pal; i: number }) {
  const sway = Math.sin(frame / 40 + i) * 1.4;
  return (
    <g transform={`rotate(${sway} ${x} ${GROUND})`}>
      <rect x={x - 5} y={GROUND - r * 1.2} width={10} height={r * 1.2} fill={pal.trunk} />
      <circle cx={x} cy={GROUND - r * 1.55} r={r} fill={pal.tree[0]} />
      <circle cx={x - r * 0.55} cy={GROUND - r * 1.25} r={r * 0.7} fill={pal.tree[1]} />
      <circle cx={x + r * 0.6} cy={GROUND - r * 1.3} r={r * 0.65} fill={pal.tree[2]} />
    </g>
  );
}

export function Lamp({ x, pal }: { x: number; pal: Pal }) {
  return (
    <g>
      {pal.lamps && <path d={`M ${x + 22} ${GROUND - 168} L ${x - 40} ${GROUND} L ${x + 84} ${GROUND} Z`} fill="url(#cone)" />}
      <rect x={x - 2.5} y={GROUND - 175} width={5} height={175} fill="#24272c" />
      <rect x={x - 2} y={GROUND - 175} width={30} height={4} fill="#24272c" />
      <rect x={x + 16} y={GROUND - 172} width={14} height={5} rx={2} fill={pal.lamps ? '#fff0c4' : '#8d9297'} />
    </g>
  );
}

export function Smoke({ x, y, frame, i }: { x: number; y: number; frame: number; i: number }) {
  return (
    <g>
      {[0, 1, 2, 3].map((k) => {
        const p = (frame / 70 + k / 4 + i * 0.13) % 1;
        return <circle key={k} cx={x + p * 34} cy={y - p * 120} r={7 + p * 18} fill="#9aa0a8" opacity={(1 - p) * 0.3} />;
      })}
    </g>
  );
}

export function Clock({ x, y, r, hour, frame }: { x: number; y: number; r: number; hour?: number; frame: number }) {
  const h = hour ?? 14 + frame / 900;
  const mAngle = (h % 1) * 360 + frame * 0.4;
  const hAngle = ((h % 12) / 12) * 360 + frame * 0.03;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#e4e1da" stroke="#3a3f46" strokeWidth={r * 0.14} />
      <line x1={x} y1={y} x2={x + Math.sin((hAngle * Math.PI) / 180) * r * 0.5} y2={y - Math.cos((hAngle * Math.PI) / 180) * r * 0.5} stroke="#26292e" strokeWidth={r * 0.14} strokeLinecap="round" />
      <line x1={x} y1={y} x2={x + Math.sin((mAngle * Math.PI) / 180) * r * 0.78} y2={y - Math.cos((mAngle * Math.PI) / 180) * r * 0.78} stroke="#26292e" strokeWidth={r * 0.08} strokeLinecap="round" />
    </g>
  );
}

export const Desk = ({ x, y, w = 86 }: { x: number; y: number; w?: number }) => (
  <g>
    <rect x={x} y={y} width={w} height={6} fill="#5a6068" />
    <rect x={x + 4} y={y + 6} width={4} height={GROUND - y > 0 ? 34 : 34} fill="#454a52" />
    <rect x={x + w - 8} y={y + 6} width={4} height={34} fill="#454a52" />
  </g>
);
export const Monitor = ({ x, y, on = true }: { x: number; y: number; on?: boolean }) => (
  <g>
    {on && <circle cx={x + 20} cy={y + 14} r={30} fill="#9fc6e8" opacity={0.12} />}
    <rect x={x} y={y} width={40} height={28} rx={3} fill={on ? '#9fb6cc' : '#30343a'} />
    <rect x={x + 18} y={y + 28} width={4} height={8} fill="#454a52" />
  </g>
);

// ------------------------------------------------------------------ the business

/** The office that opens up (x 200 to 580): upstairs and downstairs depend on the industry. */
function BusinessCore({ kit, frame, pal, tod, cut, hour, ring }: { kit: Kit; frame: number; pal: Pal; tod: Tod; cut: number; hour?: number; ring: boolean }) {
  const L = 200, R = 580, TOP = GROUND - 380, MID = GROUND - 196;
  const late = tod === 'night';
  const walker = 250 + ((frame * 1.3) % 240);
  const ringP = (frame % 24) / 24;
  const nameSize = Math.min(24, 372 / Math.max(8, kit.brand.length * 0.66));
  const up = kit.upstairs === 'drafting' ? (
    <>
      {[0, 1].map((i) => (
        <g key={i}>
          <path d={`M ${232 + i * 120} ${MID - 50} L ${312 + i * 120} ${MID - 70} L ${316 + i * 120} ${MID - 62} L ${236 + i * 120} ${MID - 42} Z`} fill="#dfe6ec" />
          <path d={`M ${246 + i * 120} ${MID - 50} l 40 -10 m -34 4 l 26 -6`} stroke="#7d9ab3" strokeWidth={2} />
          <rect x={270 + i * 120} y={MID - 44} width={4} height={44} fill="#454a52" />
          {!(late && i === 1) && <Person x={252 + i * 120} y={MID} pose="stand" tone={['#7d838c', '#6f757e'][i]} />}
        </g>
      ))}
      <Desk x={470} y={MID - 40} w={80} />
      <Monitor x={480} y={MID - 78} on={!late} />
      <circle cx={540} cy={MID - 50} r={7} fill="#e3d6b8" />
      {[0, 1, 2].map((k) => <rect key={k} x={474 + k * 9} y={MID - 26} width={7} height={26} rx={3} fill={['#cfc8b8', '#b7c4cf', '#d8d1c0'][k]} transform={`rotate(-8 ${478 + k * 9} ${MID})`} />)}
    </>
  ) : (
    <>
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <Desk x={212 + i * 112} y={MID - 40} />
          <Monitor x={236 + i * 112} y={MID - 78} on={!late || i === 0} />
          {(!late || i === 0) && <Person x={226 + i * 112} y={MID} pose="sit" tone={['#7d838c', '#8e949c', '#6f757e'][i]} />}
        </g>
      ))}
    </>
  );
  let down: React.ReactNode;
  if (kit.downstairs === 'kitchen') {
    const cook = 300 + Math.sin(frame / 22) * 60;
    down = (
      <>
        <rect x={214} y={GROUND - 62} width={150} height={62} fill="#5f656d" />
        {[0, 1, 2].map((k) => (
          <g key={k}>
            <rect x={226 + k * 46} y={GROUND - 72} width={30} height={10} rx={3} fill="#2a2d32" />
            <path d={`M ${232 + k * 46} ${GROUND - 62} q 9 ${-10 - 6 * Math.sin(frame / 3 + k)} 18 0`} fill={C.orange} opacity={0.85} />
          </g>
        ))}
        <rect x={392} y={GROUND - 150} width={150} height={4} fill="#80868e" />
        {[0, 1, 2, 3, 4].map((k) => <rect key={k} x={398 + k * 28} y={GROUND - 146} width={20} height={26 + (k % 2) * 6} fill="#f2eee6" transform={`rotate(${Math.sin(frame / 12 + k) * 3} ${408 + k * 28} ${GROUND - 146})`} />)}
        <Person x={cook} y={GROUND} pose="walk" phase={frame / 3} apron tone="#6f757e" />
        <Person x={470} y={GROUND} pose="stand" apron tone="#7d838c" face={-1} />
      </>
    );
  } else if (kit.downstairs === 'salon') {
    down = (
      <>
        {[0, 1].map((k) => (
          <g key={k}>
            <rect x={240 + k * 150} y={GROUND - 150} width={60} height={80} rx={8} fill="#b9c4cc" opacity={0.7} />
            <rect x={250 + k * 150} y={GROUND - 54} width={46} height={10} rx={4} fill="#2a2d32" />
            <rect x={270 + k * 150} y={GROUND - 44} width={6} height={44} fill="#454a52" />
            <Person x={262 + k * 150} y={GROUND - 20} pose="sit" tone="#8e949c" />
          </g>
        ))}
        <Person x={310 + Math.sin(frame / 30) * 20} y={GROUND} pose="stand" tone="#6f757e" />
      </>
    );
  } else if (kit.downstairs === 'gym') {
    down = (
      <>
        <path d={`M 220 ${GROUND - 6} L 340 ${GROUND - 6} L 350 ${GROUND - 60} L 340 ${GROUND - 60}`} stroke="#5a6068" strokeWidth={6} fill="none" />
        <Person x={290} y={GROUND - 10} pose="walk" phase={frame / 1.6} tone="#7d838c" />
        <rect x={400} y={GROUND - 90} width={120} height={6} fill="#5a6068" />
        {[0, 1, 2, 3].map((k) => <circle key={k} cx={414 + k * 30} cy={GROUND - 70} r={10} fill="#2a2d32" />)}
        <Person x={470} y={GROUND} pose="stand" tone="#6f757e" />
      </>
    );
  } else if (kit.downstairs === 'bay') {
    down = (
      <>
        <Vehicle kind="car" x={230} y={GROUND} dir={1} frame={0} tint="#4c6a86" lights={false} />
        {[0, 1, 2, 3, 4].map((k) => {
          const p = (frame / 14 + k / 5) % 1;
          return <circle key={k} cx={420 - p * 60} cy={GROUND - 60 + p * 30} r={3} fill="#9fd0ff" opacity={1 - p} />;
        })}
        <Person x={440} y={GROUND} pose="stand" tone="#7d838c" face={-1} />
      </>
    );
  } else {
    down = (
      <>
        <Desk x={210} y={GROUND - 52} w={120} />
        <rect x={230} y={GROUND - 66} width={30} height={14} rx={3} fill="#1b1d21" />
        {ring && [0, 1].map((k) => {
          const p = (ringP + k * 0.5) % 1;
          return <circle key={k} cx={245} cy={GROUND - 64} r={10 + 46 * p} fill="none" stroke={C.orange} strokeWidth={3} opacity={(1 - p) * 0.9} />;
        })}
        <Person x={300} y={GROUND} pose="sit" tone="#6f757e" />
        <rect x={500} y={GROUND - 120} width={40} height={120} fill="#4d535b" />
        {[0, 1, 2].map((k) => <rect key={k} x={504} y={GROUND - 112 + k * 38} width={32} height={2} fill="#2a2d32" />)}
        {!late && <Person x={walker} y={GROUND} pose="walk" phase={frame / 3.2} hat={kit.annex === 'bays'} tone="#7d838c" />}
        {!late && <rect x={walker - 4} y={GROUND - 66} width={30} height={22} fill="#a88a5c" />}
      </>
    );
  }
  return (
    <g>
      {/* Inside: back wall, warm ceiling lights, the two floors. */}
      <rect x={L} y={TOP} width={R - L} height={380} fill={pal.inside} />
      {(!late ? [290, 470] : [250]).map((lx) => <Glow key={lx} x={lx} y={MID - 140} rx={90} ry={70} o={0.7} />)}
      {[290, 470].map((lx) => <Glow key={lx} x={lx} y={GROUND - 150} rx={90} ry={70} o={0.6} />)}
      <rect x={L} y={MID} width={R - L} height={12} fill="#3b4047" />
      <Clock x={540} y={TOP + 40} r={14} hour={hour} frame={frame} />
      {up}
      {down}
      {/* The front wall, which fades away for the cutaway. */}
      <g opacity={1 - cut}>
        <rect x={L} y={TOP} width={R - L} height={380} fill={pal.wall[1]} />
        {[0, 1, 2].map((i) => <Win key={i} x={234 + i * 112} y={TOP + 50} w={74} h={96} lit={hash(i + 3) < pal.lit + (late ? 0.15 : 0)} pal={pal} />)}
        <Win x={226} y={GROUND - 150} w={170} h={110} lit={hash(9) < pal.lit + 0.2} pal={pal} />
        <rect x={430} y={GROUND - 130} width={62} height={130} fill="#30343a" />
        <rect x={482} y={GROUND - 70} width={5} height={5} fill="#c9ccd1" />
      </g>
      <rect x={L - 8} y={TOP - 12} width={R - L + 16} height={14} fill={pal.roof} />
      {/* The sign on the roof. */}
      <rect x={L + 10} y={TOP - 56} width={R - L - 20} height={40} rx={4} fill={pal.trim} />
      <rect x={L + 10} y={TOP - 18} width={R - L - 20} height={3} fill={C.orange} opacity={0.8} />
      <text x={(L + R) / 2} y={TOP - 29} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={nameSize} letterSpacing={2} fill={pal.sign}>{kit.brand}</text>
      <rect x={L} y={TOP} width={R - L} height={380} fill="none" stroke="#6a7079" strokeWidth={6} opacity={cut} />
    </g>
  );
}

/** The rest of the business (x 580 to 1320): bays, loading docks, a parking lot or a shopfront. */
function Annex({ kit, frame, pal }: { kit: Kit; frame: number; pal: Pal }) {
  if (kit.annex === 'bays') {
    return (
      <g>
        <rect x={580} y={GROUND - 250} width={720} height={250} fill={pal.wall[0]} />
        <rect x={572} y={GROUND - 262} width={736} height={14} fill={pal.roof} />
        <rect x={580} y={GROUND - 249} width={720} height={3} fill={C.orange} opacity={0.55} />
        {Array.from({ length: 5 }, (_, i) => {
          const bx = 610 + i * 136;
          const open = i === 1 ? 0.35 + 0.3 * (0.5 + 0.5 * Math.sin(frame / 90)) : i === 3 ? 0.3 : 1;
          return (
            <g key={i}>
              <rect x={bx} y={GROUND - 182} width={112} height={182} fill="#1a1c20" />
              {open < 1 && <rect x={bx + 6} y={GROUND - 40} width={100} height={40} fill="#e9cf94" opacity={0.25} />}
              {i === 3 && <rect x={bx + 14} y={GROUND - 56} width={84} height={50} rx={6} fill="#cfd2d6" />}
              <rect x={bx} y={GROUND - 182} width={112} height={182 * open} fill="url(#slats)" />
              {Array.from({ length: Math.floor(10 * open) }, (_, k) => <rect key={k} x={bx} y={GROUND - 182 + 9 + k * 18} width={112} height={2} fill="#878c93" />)}
              <rect x={bx - 4} y={GROUND - 188} width={120} height={6} fill={pal.roof} />
              <text x={bx + 56} y={GROUND + 24} textAnchor="middle" fontFamily="DM Sans" fontWeight={700} fontSize={22} fill="#d6d9dd" opacity={0.75}>{i + 1}</text>
            </g>
          );
        })}
      </g>
    );
  }
  if (kit.annex === 'docks') {
    const fork = 700 + ((frame * 1.6) % 520);
    return (
      <g>
        <rect x={580} y={GROUND - 290} width={740} height={290} fill={pal.wall[2]} />
        <rect x={572} y={GROUND - 302} width={756} height={14} fill={pal.roof} />
        {Array.from({ length: 4 }, (_, i) => {
          const bx = 620 + i * 172;
          const open = i === 2 ? 0.3 : 1;
          return (
            <g key={i}>
              <rect x={bx} y={GROUND - 200} width={130} height={150} fill="#1a1c20" />
              {i === 2 && [0, 1, 2].map((k) => <rect key={k} x={bx + 10 + k * 40} y={GROUND - 92} width={34} height={36} fill="#a88a5c" />)}
              <rect x={bx} y={GROUND - 200} width={130} height={150 * open} fill="url(#slats)" />
              <rect x={bx - 10} y={GROUND - 50} width={150} height={50} fill={pal.trim} />
              <text x={bx + 65} y={GROUND - 212} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={18} fill="#d6d9dd" opacity={0.7}>DOCK {i + 1}</text>
            </g>
          );
        })}
        <g transform={`translate(${fork} 0)`}>
          <rect x={0} y={GROUND - 44} width={50} height={30} fill={C.orange} />
          <rect x={10} y={GROUND - 74} width={4} height={30} fill="#2a2d32" />
          <rect x={50} y={GROUND - 64} width={4} height={50} fill="#2a2d32" />
          <rect x={54} y={GROUND - 18} width={26} height={4} fill="#2a2d32" />
          <rect x={56} y={GROUND - 46} width={30} height={28} fill="#a88a5c" />
          <circle cx={12} cy={GROUND - 10} r={8} fill="#111214" /><circle cx={40} cy={GROUND - 10} r={8} fill="#111214" />
        </g>
      </g>
    );
  }
  if (kit.annex === 'shopfront') {
    const tables = kit.downstairs === 'kitchen';
    return (
      <g>
        <rect x={580} y={GROUND - 230} width={520} height={230} fill={pal.wall[3]} />
        <rect x={600} y={GROUND - 170} width={360} height={150} fill={pal.inside} />
        <Glow x={780} y={GROUND - 120} rx={200} ry={90} o={0.8} />
        {tables ? [0, 1, 2].map((k) => (
          <g key={k}>
            <rect x={620 + k * 110} y={GROUND - 64} width={60} height={5} fill="#5a6068" />
            <Person x={624 + k * 110} y={GROUND - 20} pose="sit" tone="#7d838c" />
            {k !== 1 && <Person x={688 + k * 110} y={GROUND - 20} pose="sit" face={-1} tone="#8e949c" />}
          </g>
        )) : [0, 1, 2].map((k) => <Person key={k} x={640 + k * 110} y={GROUND - 20} pose={kit.downstairs === 'gym' ? 'walk' : 'sit'} phase={frame / 2 + k} tone="#7d838c" />)}
        <rect x={600} y={GROUND - 170} width={360} height={150} fill="#fff" opacity={0.05} />
        <rect x={980} y={GROUND - 140} width={70} height={140} fill="#30343a" />
        <path d={`M 586 ${GROUND - 200} L 1094 ${GROUND - 200} L 1070 ${GROUND - 176} L 610 ${GROUND - 176} Z`} fill={C.orange} opacity={0.85} />
        {Array.from({ length: 12 }, (_, k) => <rect key={k} x={600 + k * 40} y={GROUND - 200} width={18} height={24} fill="#000" opacity={0.18} />)}
        {pal.lamps && <g opacity={0.6 + 0.4 * (Math.floor(frame / 20) % 2)}><rect x={890} y={GROUND - 160} width={54} height={20} rx={4} fill="none" stroke={C.orange} strokeWidth={3} /><text x={917} y={GROUND - 145} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={13} fill={C.orange}>OPEN</text></g>}
        <rect x={1130} y={GROUND - 26} width={60} height={26} fill={pal.trim} />
        <circle cx={1160} cy={GROUND - 40} r={20} fill={pal.tree[0]} />
      </g>
    );
  }
  // A parking lot with the company's vehicle and a sign.
  return (
    <g>
      <rect x={600} y={GROUND - 22} width={700} height={22} fill={pal.trim} />
      <Vehicle kind={kit.vehicle === 'semi' ? 'van' : kit.vehicle} x={640} y={GROUND} dir={1} frame={0} tint="#d9dcdf" brand={kit.brand} lights={false} />
      <Vehicle kind="car" x={860} y={GROUND} dir={-1} frame={0} tint="#5c636c" lights={false} />
      <Vehicle kind="car" x={1040} y={GROUND} dir={1} frame={0} tint="#3d434b" lights={false} />
      <rect x={1240} y={GROUND - 230} width={8} height={230} fill="#2a2d32" />
      <rect x={1180} y={GROUND - 300} width={128} height={74} rx={6} fill={pal.trim} />
      <rect x={1188} y={GROUND - 292} width={20} height={20} rx={3} fill={C.orange} />
      <text x={1214} y={GROUND - 276} fontFamily="DM Sans" fontWeight={800} fontSize={13} fill={pal.sign}>{kit.brand.split(' ')[0].slice(0, 10)}</text>
      <text x={1188} y={GROUND - 246} fontFamily="DM Sans" fontWeight={600} fontSize={11} fill={pal.sign} opacity={0.7}>{(kit.brand.split(' ').slice(1).join(' ') || 'OFFICE').slice(0, 16)}</text>
    </g>
  );
}

// ------------------------------------------------------------------ the houses and the customer's home

const HOUSES = [
  { x: 1520, w: 230, h: 170, roof: 70 },
  { x: 1790, w: 240, h: 190, roof: 80 },
  { x: 2480, w: 250, h: 180, roof: 74 },
  { x: 2780, w: 210, h: 165, roof: 66 },
];
const HOME = { x: 2080, w: 360, h: 300 };
/** Window centres where a booking, a message or a call comes from, in world units. */
export const PINGS = [
  { x: 1520 + 80, y: GROUND - 105 },
  { x: 1790 + 170, y: GROUND - 120 },
  { x: 2480 + 70, y: GROUND - 110 },
  { x: 2780 + 140, y: GROUND - 100 },
];

function CustomerHome({ frame, pal, tod, cut, hour }: { frame: number; pal: Pal; tod: Tod; cut: number; hour?: number }) {
  const { x, w, h } = HOME;
  const MID = GROUND - 150;
  const tv = 0.25 + 0.2 * Math.sin(frame / 5) * Math.sin(frame / 13);
  return (
    <g>
      <rect x={x} y={GROUND - h} width={w} height={h} fill={pal.inside} />
      <Glow x={x + 90} y={GROUND - 110} rx={110} ry={80} o={0.8} />
      <Glow x={x + 120} y={MID - 90} rx={90} ry={60} o={tod === 'day' ? 0.3 : 0.6} />
      <rect x={x} y={MID} width={w} height={10} fill="#3b4047" />
      {/* Upstairs: a bedroom. */}
      <rect x={x + 30} y={MID - 34} width={130} height={34} rx={6} fill="#8d97a3" />
      <rect x={x + 30} y={MID - 50} width={16} height={50} fill="#5a6068" />
      <rect x={x + 210} y={MID - 70} width={60} height={70} fill="#5a6068" />
      <rect x={x + 222} y={MID - 120} width={36} height={28} fill="#b7aa8c" opacity={0.8} />
      <rect x={x + 290} y={MID - 110} width={44} height={60} fill={tod === 'day' ? '#8e9aa6' : '#1d2230'} />
      {tod === 'night' && <Person x={x + 110} y={MID - 34} pose="sit" phone tone="#7d838c" face={-1} />}
      {/* Downstairs: the kitchen table (the customer with a phone) and the living room. */}
      <Clock x={x + 60} y={GROUND - 120} r={12} hour={hour} frame={frame} />
      <path d={`M ${x + 110} ${GROUND - 150} l 0 30`} stroke="#5a6068" strokeWidth={2} />
      <path d={`M ${x + 98} ${GROUND - 120} l 24 0 l -6 -8 l -12 0 z`} fill="#e9cf94" />
      <rect x={x + 70} y={GROUND - 48} width={80} height={6} fill="#6b5d4e" />
      <rect x={x + 80} y={GROUND - 42} width={4} height={42} fill="#4d443a" />
      <rect x={x + 136} y={GROUND - 42} width={4} height={42} fill="#4d443a" />
      <rect x={x + 128} y={GROUND - 58} width={12} height={10} rx={2} fill="#d9d4ca" />
      <Person x={x + 62} y={GROUND} pose="sit" phone tone="#7d838c" />
      <rect x={x + 20} y={GROUND - 110} width={30} height={110} fill="#c9ccd0" opacity={0.85} />
      <rect x={x + 210} y={GROUND - 40} width={110} height={30} rx={8} fill="#6a5a6e" />
      <rect x={x + 210} y={GROUND - 62} width={22} height={52} rx={6} fill="#6a5a6e" />
      <Person x={x + 260} y={GROUND - 8} pose="sit" tone="#8e949c" face={1} />
      <rect x={x + 334} y={GROUND - 96} width={8} height={54} fill="#1d2025" />
      <ellipse cx={x + 320} cy={GROUND - 70} rx={50} ry={40} fill="#8fb3e0" opacity={tv} />
      {/* The front wall. */}
      <g opacity={1 - cut}>
        <rect x={x} y={GROUND - h} width={w} height={h} fill={pal.wall[3]} />
        <Win x={x + 40} y={GROUND - h + 40} w={70} h={80} lit={tod !== 'day'} pal={pal} />
        <Win x={x + 250} y={GROUND - h + 40} w={70} h={80} lit={tod === 'night'} pal={pal} />
        <Win x={x + 40} y={GROUND - 120} w={110} h={80} lit={tod !== 'day'} pal={pal} />
        <rect x={x + 220} y={GROUND - 100} width={46} height={100} fill="#30343a" />
        <Win x={x + 284} y={GROUND - 110} w={52} h={64} lit={tod !== 'day'} pal={pal} />
      </g>
      <path d={`M ${x - 18} ${GROUND - h} L ${x + w / 2} ${GROUND - h - 100} L ${x + w + 18} ${GROUND - h} Z`} fill={pal.roof} />
      <rect x={x + w - 90} y={GROUND - h - 90} width={26} height={60} fill={pal.trim} />
      <Smoke x={x + w - 77} y={GROUND - h - 92} frame={frame} i={9} />
      <rect x={x} y={GROUND - h} width={w} height={h} fill="none" stroke="#6a7079" strokeWidth={6} opacity={cut} />
      <rect x={x + w + 20} y={GROUND - 46} width={8} height={46} fill="#30343a" />
      <rect x={x + w + 10} y={GROUND - 62} width={28} height={18} rx={3} fill="#5a6068" />
    </g>
  );
}

// ------------------------------------------------------------------ the job site or the lot

function Site({ kit, frame, pal }: { kit: Kit; frame: number; pal: Pal }) {
  if (kit.site === 'lot') {
    return (
      <g>
        <rect x={3040} y={GROUND - 260} width={420} height={260} fill={pal.wall[2]} />
        <rect x={3032} y={GROUND - 272} width={436} height={14} fill={pal.roof} />
        {[0, 1, 2].map((i) => <Win key={i} x={3070 + i * 130} y={GROUND - 210} w={90} h={110} lit={hash(i + 40) < pal.lit} pal={pal} />)}
        <rect x={3520} y={GROUND - 130} width={260} height={130} fill="#5c6b73" />
        {Array.from({ length: 12 }, (_, k) => <rect key={k} x={3526 + k * 21} y={GROUND - 124} width={10} height={118} fill="#000" opacity={0.12} />)}
        <Vehicle kind="car" x={3800} y={GROUND} dir={-1} frame={0} tint="#6d7680" lights={false} />
        <rect x={3980} y={GROUND - 200} width={6} height={200} fill="#2a2d32" />
        <rect x={3966} y={GROUND - 204} width={34} height={6} fill={pal.lamps ? '#fff0c4' : '#8d9297'} />
      </g>
    );
  }
  const arm = Math.sin(frame / 40) * 10;
  const hook = Math.sin(frame / 50) * 6;
  const worker = 3560 + Math.sin(frame / 60) * 40;
  return (
    <g>
      {/* The crane behind the fence. */}
      <g opacity={0.92}>
        {Array.from({ length: 14 }, (_, k) => <path key={k} d={`M 3880 ${GROUND - k * 50} l 22 -50 M 3902 ${GROUND - k * 50} l -22 -50`} stroke="#5c6168" strokeWidth={2} />)}
        <rect x={3876} y={GROUND - 720} width={4} height={720} fill="#6a7079" />
        <rect x={3900} y={GROUND - 720} width={4} height={720} fill="#6a7079" />
        <rect x={3560} y={GROUND - 730} width={520} height={10} fill={C.orange} opacity={0.85} />
        <rect x={4020} y={GROUND - 742} width={50} height={30} fill="#3a3f46" />
        <line x1={3640} y1={GROUND - 720} x2={3640 + hook} y2={GROUND - 420} stroke="#2a2d32" strokeWidth={2} />
        <rect x={3620 + hook} y={GROUND - 420} width={40} height={24} fill="#a88a5c" />
      </g>
      {/* Site trailer. */}
      <rect x={3640} y={GROUND - 120} width={190} height={110} fill={pal.wall[0]} />
      <Win x={3670} y={GROUND - 96} w={50} h={40} lit={pal.lamps} pal={pal} />
      <rect x={3770} y={GROUND - 100} width={36} height={90} fill="#30343a" />
      <rect x={3630} y={GROUND - 12} width={210} height={12} fill={pal.trim} />
      {/* Excavator. */}
      <g>
        <rect x={3360} y={GROUND - 26} width={150} height={26} rx={12} fill="#2a2d32" />
        <rect x={3380} y={GROUND - 86} width={110} height={60} fill="#c9a640" />
        <rect x={3450} y={GROUND - 120} width={50} height={40} fill="#3a3f46" />
        <path d={`M 3385 ${GROUND - 76} L 3300 ${GROUND - 150 + arm} L 3250 ${GROUND - 70 + arm * 2}`} stroke="#c9a640" strokeWidth={12} fill="none" strokeLinejoin="round" />
        <path d={`M 3236 ${GROUND - 78 + arm * 2} l 30 0 l -6 26 l -22 0 z`} fill="#8a7230" />
      </g>
      {/* Porta-potty and the chain-link fence in front. */}
      <rect x={3560} y={GROUND - 96} width={44} height={96} rx={4} fill="#4f7aa0" opacity={0.85} />
      {Array.from({ length: 20 }, (_, k) => <rect key={k} x={3010 + k * 48} y={GROUND - 110} width={3} height={110} fill="#4d535b" />)}
      <rect x={3010} y={GROUND - 110} width={960} height={110} fill="url(#mesh)" opacity={0.5} />
      <Person x={worker} y={GROUND} pose="walk" phase={frame / 4} hat tone="#7d838c" />
      <Vehicle kind={kit.vehicle === 'semi' || kit.vehicle === 'delivery' ? 'pickup' : kit.vehicle === 'car' ? 'pickup' : kit.vehicle} x={4040} y={GROUND} dir={-1} frame={0} tint="#d9dcdf" brand={kit.brand} lights={false} />
    </g>
  );
}

/** The trench in the ground at the site, with a tarp and blocks waiting (drawn over the pavement). */
function Trench({ kit, pal }: { kit: Kit; pal: Pal }) {
  if (kit.site !== 'dig') return null;
  return (
    <g>
      <path d={`M 3100 ${GROUND} L 3120 ${GROUND + 26} L 3330 ${GROUND + 26} L 3350 ${GROUND} Z`} fill="#141517" />
      <path d={`M 3080 ${GROUND - 4} Q 3150 ${GROUND - 18} 3210 ${GROUND + 8} Q 3260 ${GROUND + 22} 3300 ${GROUND - 2} L 3300 ${GROUND + 4} L 3080 ${GROUND + 4} Z`} fill="#4f6f86" />
      <path d={`M 3100 ${GROUND - 8} l 40 6 m 30 -4 l 50 10`} stroke="#3b566b" strokeWidth={3} />
      {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => <rect key={`${r}-${c}`} x={2990 + c * 22 + (r % 2) * 11} y={GROUND - 14 - r * 14} width={20} height={12} fill={pal.wall[3]} stroke={pal.trim} strokeWidth={1} />))}
    </g>
  );
}

// ------------------------------------------------------------------ the whole street

/** Power poles, kept clear of the two buildings that open up. */
const POLES = [-640, -120, 600, 1320, 2010, 2960, 3600, 4400];

function TrafficLight({ x, frame }: { x: number; frame: number }) {
  const p = frame % 300;
  const on = p < 190 ? 2 : p < 225 ? 1 : 0;
  return (
    <g>
      <rect x={x - 3} y={GROUND - 210} width={6} height={210} fill="#24272c" />
      <rect x={x - 14} y={GROUND - 262} width={28} height={64} rx={6} fill="#1b1d21" />
      {['#e5483a', '#f2b33d', '#5cc489'].map((c, i) => <circle key={c} cx={x} cy={GROUND - 250 + i * 20} r={7} fill={c} opacity={on === i ? 1 : 0.15} />)}
    </g>
  );
}

interface WorldProps { frame: number; pal: Pal; tod: Tod; kit: Kit; camX: number; cutBiz: number; cutHome: number; hour?: number; fx: Fx; fxT: number }

function WorldSvg({ frame, pal, tod, kit, camX, cutBiz, cutHome, hour, fx, fxT }: WorldProps) {
  const walkers = [
    { speed: 1.5, offset: 400, tone: '#7d838c', dog: true },
    { speed: -1.2, offset: 1700, tone: '#8e949c', phone: true },
    { speed: 1.1, offset: 2700, tone: '#6f757e' },
    { speed: -1.7, offset: 3900, tone: '#858b93', hat: true },
    { speed: 1.3, offset: 4300, tone: '#7d838c' },
  ];
  const lights = tod !== 'day';
  return (
    <svg width={WORLD_MAX - WORLD_MIN} height={2400} viewBox={`${WORLD_MIN} -700 ${WORLD_MAX - WORLD_MIN} 2400`} style={{ position: 'absolute', left: WORLD_MIN, top: -700, overflow: 'visible' }}>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={pal.sky[0]} /><stop offset="0.72" stopColor={pal.sky[1]} /><stop offset="1" stopColor={pal.sky[2]} />
        </linearGradient>
        <radialGradient id="glow"><stop offset="0" stopColor="#f2c66d" stopOpacity="0.32" /><stop offset="1" stopColor="#f2c66d" stopOpacity="0" /></radialGradient>
        <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe6a8" stopOpacity="0.16" /><stop offset="1" stopColor="#ffe6a8" stopOpacity="0.02" /></linearGradient>
        <linearGradient id="beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff2c8" stopOpacity="0.35" /><stop offset="1" stopColor="#fff2c8" stopOpacity="0" /></linearGradient>
        <linearGradient id="slats" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c5c9ce" /><stop offset="1" stopColor="#9da2a9" /></linearGradient>
        <pattern id="mesh" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M 0 0 L 14 14 M 14 0 L 0 14" stroke="#8a9099" strokeWidth="1" /></pattern>
      </defs>

      <rect x={WORLD_MIN - 2000} y={-700} width={WORLD_MAX - WORLD_MIN + 4000} height={GROUND + 700} fill="url(#sky)" />
      {/* The sky moves with the camera (almost), so the moon and clouds stay in view. */}
      <g transform={`translate(${(camX - 2100) * 0.85} 0)`}>
        {pal.stars > 0 && Array.from({ length: 40 }, (_, i) => <circle key={i} cx={hash(i) * 4400 - 200} cy={-500 + hash(i + 99) * 700} r={1.4 + hash(i + 7) * 1.2} fill="#9aa0a8" opacity={pal.stars * (0.25 + 0.25 * Math.sin(frame / 18 + i))} />)}
        {tod === 'night' && <g><circle cx={2500} cy={60} r={46} fill="#e9e4d6" opacity={0.85} /><circle cx={2520} cy={50} r={42} fill={pal.sky[0]} opacity={0.4} /></g>}
        {pal.cloudOpacity > 0 && [0, 1, 2, 3, 4].map((i) => {
          const cx = wrap(hash(i + 20) * 4400 + frame * (0.25 + i * 0.06), -600, 4800);
          const cy = -300 + hash(i + 30) * 500;
          return <g key={i} opacity={pal.cloudOpacity}><ellipse cx={cx} cy={cy} rx={150} ry={36} fill={pal.cloud} /><ellipse cx={cx + 70} cy={cy - 22} rx={90} ry={34} fill={pal.cloud} /></g>;
        })}
        {tod !== 'night' && [0, 1, 2].map((i) => {
          const bx = wrap(frame * 2.4 + i * 70 + 600, -400, 4600);
          const by = 120 + i * 26 + Math.sin(frame / 10 + i) * 8;
          const flap = Math.sin(frame / 2.5 + i * 2) * 6;
          return <path key={i} d={`M ${bx - 12} ${by - flap} Q ${bx - 5} ${by - 3} ${bx} ${by} Q ${bx + 5} ${by - 3} ${bx + 12} ${by - flap}`} stroke="#2b2e33" strokeWidth={2.4} fill="none" />;
        })}
      </g>

      {/* Far layer, moving slower than the street for depth. */}
      <g transform={`translate(${(camX - 2100) * 0.4} 0)`}>
        {Array.from({ length: 18 }, (_, i) => {
          const fx2 = -500 + i * 290;
          const fh = 240 + (i % 3) * 60 + hash(i) * 60;
          return (
            <g key={i}>
              <rect x={fx2} y={GROUND - fh} width={210 + (i % 2) * 90} height={fh} fill={pal.far} />
              {Array.from({ length: 4 }, (_, row) => Array.from({ length: 4 + (i % 2) * 2 }, (_, k) => {
                const on = tod !== 'day' && hash(i * 31 + row * 7 + k) < 0.3;
                return <rect key={`${row}-${k}`} x={fx2 + 24 + k * 44} y={GROUND - fh + 30 + row * 52} width={16} height={22} fill={on ? '#e9cf94' : '#000'} opacity={on ? 0.35 : 0.1} />;
              }))}
              {i % 3 === 0 && <rect x={fx2 + 40} y={GROUND - fh - 26} width={50} height={26} fill={pal.far} />}
              {i % 4 === 1 && <g><rect x={fx2 + 150} y={GROUND - fh - 80} width={3} height={80} fill={pal.far} /><circle cx={fx2 + 151} cy={GROUND - fh - 82} r={3} fill={tod === 'day' ? pal.far : '#e5483a'} opacity={0.4 + 0.6 * (Math.floor(frame / 15 + i) % 2)} /></g>}
              {i % 5 === 2 && <g><rect x={fx2 + 90} y={GROUND - fh - 70} width={46} height={40} rx={4} fill={pal.far} /><rect x={fx2 + 96} y={GROUND - fh - 30} width={4} height={30} fill={pal.far} /><rect x={fx2 + 126} y={GROUND - fh - 30} width={4} height={30} fill={pal.far} /></g>}
            </g>
          );
        })}
      </g>

      <BusinessCore kit={kit} frame={frame} pal={pal} tod={tod} cut={cutBiz} hour={hour} ring={fx === 'ring'} />
      <Annex kit={kit} frame={frame} pal={pal} />

      {/* Between the business and the houses: a bus stop, a tree, the lights at the crossing. */}
      <rect x={1340} y={GROUND - 150} width={110} height={6} fill="#4d535b" />
      <rect x={1342} y={GROUND - 150} width={4} height={150} fill="#4d535b" />
      <rect x={1444} y={GROUND - 150} width={4} height={150} fill="#4d535b" />
      <rect x={1348} y={GROUND - 144} width={94} height={100} fill="#9fb6cc" opacity={0.12} />
      <rect x={1360} y={GROUND - 40} width={70} height={6} fill="#5a6068" />
      <Person x={1400} y={GROUND} pose="stand" phone tone="#8e949c" />
      <TrafficLight x={1480} frame={frame} />

      {HOUSES.map((h, i) => (
        <g key={i}>
          <rect x={h.x} y={GROUND - h.h} width={h.w} height={h.h} fill={pal.wall[i % 4]} />
          <rect x={h.x + h.w * 0.7} y={GROUND - h.h - h.roof + 10} width={22} height={50} fill={pal.trim} />
          <Smoke x={h.x + h.w * 0.7 + 11} y={GROUND - h.h - h.roof + 8} frame={frame} i={i} />
          <path d={`M ${h.x - 14} ${GROUND - h.h} L ${h.x + h.w / 2} ${GROUND - h.h - h.roof} L ${h.x + h.w + 14} ${GROUND - h.h} Z`} fill={pal.roof} />
          <Win x={h.x + h.w * 0.12} y={GROUND - h.h + 34} w={52} h={60} lit={hash(i + 50) < pal.lit} pal={pal} />
          <Win x={h.x + h.w * 0.62} y={GROUND - h.h + 34} w={52} h={60} lit={hash(i + 60) < pal.lit} pal={pal} />
          <rect x={h.x + h.w * 0.42} y={GROUND - 74} width={34} height={74} fill="#25282d" />
          {kit.signs && i % 2 === 0 && (
            <g>
              <rect x={h.x + h.w + 4} y={GROUND - 70} width={4} height={70} fill="#3a3f46" />
              <rect x={h.x + h.w - 30} y={GROUND - 70} width={60} height={34} fill="#f2eee6" />
              <rect x={h.x + h.w - 30} y={GROUND - 70} width={60} height={8} fill={C.orange} />
              <text x={h.x + h.w} y={GROUND - 44} textAnchor="middle" fontFamily="DM Sans" fontWeight={800} fontSize={10} fill="#26292e">{i === 0 ? 'SOLD' : 'FOR SALE'}</text>
            </g>
          )}
        </g>
      ))}
      <CustomerHome frame={frame} pal={pal} tod={tod} cut={cutHome} hour={hour} />
      <Site kit={kit} frame={frame} pal={pal} />

      {[[1300, 54], [2050, 46], [2460, 40], [2995, 60], [4300, 62], [-160, 56]].map(([tx, r], i) => <Tree key={i} x={tx} r={r} frame={frame} pal={pal} i={i} />)}
      {[110, 1530, 2010, 2750, 3000, 4200].map((lx) => <Lamp key={lx} x={lx} pal={pal} />)}

      {/* Power poles and sagging wires along the street. */}
      {POLES.map((px, i) => {
        const nx = POLES[i + 1];
        return (
          <g key={i}>
            <rect x={px - 4} y={GROUND - 330} width={8} height={330} fill="#2a2d32" />
            <rect x={px - 26} y={GROUND - 318} width={52} height={5} fill="#2a2d32" />
            {nx !== undefined && [-22, 22].map((dx, k) => <path key={k} d={`M ${px + dx} ${GROUND - 318} Q ${(px + nx) / 2 + dx} ${GROUND - 318 + (nx - px) * 0.07 + k * 8} ${nx + dx} ${GROUND - 318}`} stroke="#1f2226" strokeWidth={2} fill="none" />)}
          </g>
        );
      })}

      {/* Pavement, kerb and road, with a crossing at the lights. */}
      <rect x={WORLD_MIN - 2000} y={GROUND} width={WORLD_MAX - WORLD_MIN + 4000} height={ROAD_TOP - GROUND} fill={pal.pave} />
      <Trench kit={kit} pal={pal} />
      <rect x={WORLD_MIN - 2000} y={ROAD_TOP - 6} width={WORLD_MAX - WORLD_MIN + 4000} height={6} fill={pal.kerb} />
      <rect x={WORLD_MIN - 2000} y={ROAD_TOP} width={WORLD_MAX - WORLD_MIN + 4000} height={ROAD_BOTTOM - ROAD_TOP} fill={pal.road} />
      {Array.from({ length: 90 }, (_, i) => <rect key={i} x={WORLD_MIN - 1000 + i * 76} y={(LANE_FAR + LANE_NEAR) / 2 - 18} width={38} height={4} fill={pal.dash} opacity={0.6} />)}
      {Array.from({ length: 7 }, (_, i) => <rect key={i} x={1500 + i * 22} y={ROAD_TOP + 6} width={12} height={ROAD_BOTTOM - ROAD_TOP - 12} fill={pal.dash} opacity={0.35} />)}
      <rect x={WORLD_MIN - 2000} y={ROAD_BOTTOM} width={WORLD_MAX - WORLD_MIN + 4000} height={6} fill={pal.kerb} />
      <rect x={WORLD_MIN - 2000} y={ROAD_BOTTOM + 6} width={WORLD_MAX - WORLD_MIN + 4000} height={44} fill={pal.pave} />
      <rect x={WORLD_MIN - 2000} y={ROAD_BOTTOM + 50} width={WORLD_MAX - WORLD_MIN + 4000} height={1000} fill={pal.under} />

      {walkers.map((wk, i) => {
        const wx = wrap(wk.offset + wk.speed * frame, WORLD_MIN, WORLD_MAX);
        const face = wk.speed > 0 ? 1 : -1;
        return (
          <g key={i}>
            <Person x={wx} y={GROUND + 22} pose="walk" phase={frame / 3.4 + i} tone={wk.tone} phone={wk.phone} hat={wk.hat} face={face} />
            {wk.dog && <g><ellipse cx={wx + 34 * face} cy={GROUND + 10} rx={14} ry={7} fill="#5a5048" /><circle cx={wx + 48 * face} cy={GROUND + 2} r={6} fill="#5a5048" /><line x1={wx + 6 * face} y1={GROUND - 20} x2={wx + 44 * face} y2={GROUND + 2} stroke="#3a3f46" strokeWidth={1.5} /></g>}
          </g>
        );
      })}
      {TRAFFIC.map((m, i) => {
        const kind: VKind = m.kind === 'own' ? kit.vehicle : m.kind;
        const tint = m.kind === 'own' ? '#e6e8eb' : m.tint || '#cfd2d6';
        return <Vehicle key={i} kind={kind} x={moverX(m, frame)} y={m.lane} dir={m.speed > 0 ? 1 : -1} frame={frame} tint={tint} brand={m.kind === 'own' ? kit.brand : undefined} lights={lights} />;
      })}

      {/* The near side of the street, in silhouette: hedges, a low fence, a mailbox, a bench. */}
      <g transform={`translate(${(camX - 2100) * -0.12} 0)`}>
        {Array.from({ length: 26 }, (_, i) => {
          const hx = -700 + i * 230 + hash(i + 70) * 80;
          const kind = Math.floor(hash(i + 80) * 3);
          if (kind === 0) return <g key={i}>{[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={hx + k * 34} cy={ROAD_BOTTOM + 96 - (k % 2) * 14 - hash(i * 5 + k) * 12} r={30 + hash(i + k) * 14} fill="#0e0f11" />)}<rect x={hx - 20} y={ROAD_BOTTOM + 96} width={176} height={60} fill="#0e0f11" /></g>;
          if (kind === 1) return <g key={i}>{[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x={hx + k * 22} y={ROAD_BOTTOM + 62} width={8} height={70} rx={3} fill="#0e0f11" />)}<rect x={hx} y={ROAD_BOTTOM + 74} width={118} height={6} fill="#0e0f11" /></g>;
          return <g key={i}><rect x={hx} y={ROAD_BOTTOM + 40} width={6} height={90} fill="#0e0f11" /><rect x={hx - 14} y={ROAD_BOTTOM + 30} width={34} height={22} rx={4} fill="#0e0f11" /></g>;
        })}
      </g>

      <WorldFx fx={fx} t={fxT} frame={frame} />
    </svg>
  );
}

/** The story's own marks on the world: pins on the houses, messages flying in, the business lit up. */
function WorldFx({ fx, t, frame }: { fx: Fx; t: number; frame: number }) {
  const office = { x: 390, y: GROUND - 300 };
  if (fx === 'pins') {
    return (
      <g>
        {[...PINGS, { x: 390, y: GROUND - 430 }].map((p, i) => {
          const k = ease(t, 8 + i * 5, 18 + i * 5);
          return k > 0 ? <g key={i}><circle cx={p.x} cy={p.y} r={34 * k} fill={C.orange} opacity={0.22} /><circle cx={p.x} cy={p.y} r={13 * k} fill={C.orange} /></g> : null;
        })}
      </g>
    );
  }
  if (fx === 'mail') {
    return (
      <g>
        {Array.from({ length: 8 }, (_, i) => {
          const p = ((t - i * 9) / 46);
          if (p <= 0 || p >= 1) return null;
          const from = PINGS[i % PINGS.length];
          const cx = (from.x + office.x) / 2, cy = Math.min(from.y, office.y) - 360;
          const x = (1 - p) * (1 - p) * from.x + 2 * (1 - p) * p * cx + p * p * office.x;
          const y = (1 - p) * (1 - p) * from.y + 2 * (1 - p) * p * cy + p * p * office.y;
          return (
            <g key={i} transform={`translate(${x} ${y}) rotate(${Math.sin(frame / 6 + i) * 12})`}>
              <rect x={-18} y={-12} width={36} height={24} rx={3} fill="#f2eee6" />
              <path d="M -18 -12 L 0 2 L 18 -12" stroke={C.orange} strokeWidth={2.5} fill="none" />
            </g>
          );
        })}
      </g>
    );
  }
  if (fx === 'glow') {
    const pulse = 0.6 + 0.4 * Math.sin(frame / 6);
    return (
      <g>
        <rect x={200} y={GROUND - 380} width={380} height={380} fill="none" stroke={C.orange} strokeWidth={16} opacity={0.18 * ease(t, 0, 12)} />
        <rect x={200} y={GROUND - 380} width={380} height={380} fill="none" stroke={C.orange} strokeWidth={4} opacity={pulse * ease(t, 0, 12)} />
        {PINGS.map((p, i) => {
          const k = ease(t, 10 + i * 6, 34 + i * 6);
          if (k <= 0) return null;
          const len = Math.hypot(p.x - office.x, p.y - office.y);
          return (
            <g key={i}>
              <line x1={office.x} y1={office.y} x2={p.x} y2={p.y} stroke={C.orange} strokeWidth={4} strokeDasharray={len} strokeDashoffset={len * (1 - k)} opacity={0.85} />
              <circle cx={p.x} cy={p.y} r={9 + 3 * Math.sin(frame / 4 + i)} fill={C.orange} />
            </g>
          );
        })}
      </g>
    );
  }
  return null;
}

// ------------------------------------------------------------------ the desk close-up

/** A close-up insert of the desk at the business: monitor, phone, coffee, lamp, a window onto the street. */
function DeskInsert({ t, frame, tod, kit, hour, ring }: { t: number; frame: number; tod: Tod; kit: Kit; hour?: number; ring: boolean }) {
  const pal = PAL[tod];
  const push = 1 + 0.0016 * t;
  const buzz = ring ? Math.sin(frame * 2.2) * 2 : 0;
  const ringP = (frame % 24) / 24;
  const van = wrap(frame * 3, -200, 700);
  const screen = kit.upstairs === 'drafting' ? (
    <g>
      <rect x={306} y={826} width={508} height={320} fill="#1c2a38" />
      {Array.from({ length: 12 }, (_, k) => <line key={k} x1={306} y1={846 + k * 26} x2={814} y2={846 + k * 26} stroke="#2a3d50" strokeWidth={1} />)}
      <path d="M 360 1100 L 360 900 L 560 900 L 560 1000 L 700 1000 L 700 1100 Z" stroke="#9fc3e0" strokeWidth={3} fill="none" />
      <path d="M 360 1060 L 700 1060 M 460 900 L 460 1100" stroke="#9fc3e0" strokeWidth={1.5} strokeDasharray="8 6" fill="none" />
      <circle cx={420 + (t * 3) % 280} cy={950 + Math.sin(t / 10) * 30} r={5} fill={C.orange} />
    </g>
  ) : (
    <g>
      <rect x={306} y={826} width={508} height={320} fill="#eef0f2" />
      <rect x={306} y={826} width={508} height={36} fill="#d9dde1" />
      {Array.from({ length: 6 }, (_, k) => {
        const hot = k === Math.floor(t / 16) % 6;
        return (
          <g key={k}>
            <rect x={320} y={876 + k * 44} width={480} height={36} rx={4} fill={hot ? 'rgba(255,91,31,0.18)' : '#fff'} />
            <rect x={334} y={888 + k * 44} width={120} height={10} rx={3} fill="#3a3f46" />
            <rect x={470} y={888 + k * 44} width={220 - (k % 3) * 40} height={10} rx={3} fill="#a3a8ae" />
          </g>
        );
      })}
    </g>
  );
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: pal.inside }}>
      <svg width={SW} height={SH} viewBox={`0 0 ${SW} ${SH}`} style={{ transform: `scale(${push})`, transformOrigin: '50% 60%' }}>
        <defs>
          <radialGradient id="dglow"><stop offset="0" stopColor="#f2c66d" stopOpacity="0.35" /><stop offset="1" stopColor="#f2c66d" stopOpacity="0" /></radialGradient>
          <linearGradient id="dsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={pal.sky[0]} /><stop offset="1" stopColor={pal.sky[2]} /></linearGradient>
        </defs>
        <rect x={0} y={0} width={SW} height={SH} fill={pal.inside} />
        {/* The window onto the street, with the company's van going past. */}
        <rect x={110} y={520} width={420} height={300} fill="url(#dsky)" />
        {Array.from({ length: 5 }, (_, k) => <rect key={k} x={110 + k * 90} y={700 - (k % 3) * 40} width={70} height={120 + (k % 3) * 40} fill={pal.far} />)}
        <g transform={`translate(${110 + van} 812) scale(0.55)`}><Vehicle kind={kit.vehicle === 'semi' ? 'van' : kit.vehicle} x={0} y={0} dir={1} frame={frame} tint="#e6e8eb" brand={kit.brand} lights={tod !== 'day'} /></g>
        <rect x={100} y={510} width={440} height={320} fill="none" stroke="#3b4047" strokeWidth={20} />
        <rect x={316} y={520} width={8} height={300} fill="#3b4047" />
        <rect x={0} y={1240} width={SW} height={SH - 1240} fill="#4f453b" />
        <rect x={0} y={1240} width={SW} height={14} fill="#62574b" />
        <Clock x={820} y={620} r={62} hour={hour} frame={frame} />
        <rect x={660} y={760} width={360} height={10} fill="#3b4047" />
        {[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x={680 + k * 34} y={690 - (k % 2) * 10} width={26} height={70 + (k % 2) * 10} fill={['#7d6a55', '#5b6c7a', '#8b7b5e', '#4f5f6c', '#9a8d74', '#6b5a48'][k]} />)}
        {/* Lamp. */}
        {tod !== 'day' && <ellipse cx={210} cy={1250} rx={240} ry={120} fill="url(#dglow)" />}
        <path d="M 120 1240 L 150 1000 L 250 960" stroke="#2a2d32" strokeWidth={12} fill="none" strokeLinecap="round" />
        <path d="M 230 930 L 320 970 L 290 1010 Z" fill="#2a2d32" />
        {/* Monitor. */}
        <rect x={290} y={810} width={540} height={352} rx={12} fill="#16171a" />
        {screen}
        {[0, 1].map((k) => <rect key={k} x={760 + k * 30} y={790 + k * 8} width={44} height={40} fill="#f2d675" transform={`rotate(${6 - k * 9} ${782 + k * 30} ${810})`} />)}
        <rect x={530} y={1162} width={60} height={70} fill="#2a2d32" />
        <rect x={470} y={1228} width={180} height={14} rx={4} fill="#2a2d32" />
        <rect x={340} y={1290} width={380} height={44} rx={8} fill="#2f3237" />
        {/* Coffee. */}
        <rect x={860} y={1180} width={70} height={84} rx={8} fill="#d9d4ca" />
        <path d="M 930 1196 q 26 4 0 40" stroke="#d9d4ca" strokeWidth={9} fill="none" />
        {[0, 1].map((k) => <path key={k} d={`M ${880 + k * 26} 1170 q ${-12 + 6 * Math.sin(frame / 9 + k)} -30 0 -60 q 12 -26 0 -54`} stroke="#c9ccd1" strokeWidth={4} fill="none" opacity={0.25 + 0.1 * Math.sin(frame / 7 + k)} />)}
        {/* Plans or papers. */}
        {kit.upstairs === 'drafting'
          ? [0, 1, 2].map((k) => <rect key={k} x={40} y={1180 - k * 16} width={240} height={22} rx={11} fill={['#dfd8c6', '#cfd8e0', '#e6e0d2'][k]} />)
          : [0, 1, 2].map((k) => <rect key={k} x={60 + k * 4} y={1210 - k * 8} width={200} height={30} fill="#f2eee6" stroke="#cfc8b8" />)}
        {/* The phone on the desk. */}
        <g transform={`translate(${760 + buzz} 1300) rotate(-10)`}>
          {ring && [0, 1].map((k) => {
            const p = (ringP + k * 0.5) % 1;
            return <circle key={k} cx={60} cy={110} r={60 + 120 * p} fill="none" stroke={C.orange} strokeWidth={5} opacity={(1 - p) * 0.8} />;
          })}
          <rect x={0} y={0} width={120} height={220} rx={18} fill="#0f1012" />
          <rect x={8} y={10} width={104} height={200} rx={12} fill={ring ? '#1d2430' : '#16181c'} />
          {ring && <rect x={18} y={150} width={84} height={30} rx={15} fill={C.orange} />}
          {ring && <rect x={30} y={40} width={60} height={10} rx={5} fill="#c9ccd1" />}
        </g>
        <path d="M 980 1240 l 30 -120 l 30 120 z" fill={pal.tree[0]} />
      </svg>
    </AbsoluteFill>
  );
}

// ------------------------------------------------------------------ one framing of the world

export interface WorldViewProps {
  shot: ShotName; t: number; frame: number; tod: Tod; hour?: number; kit: Kit; fx: Fx; fxT: number; open: boolean;
  /** A card covers the middle of the screen: frame the world lower and a little wider, so it shows below the card. */
  low?: number;
}

/** The world as one shot sees it at this moment: the camera eases in for a few frames after each cut. */
export function WorldView({ shot, t, frame, tod, hour, kit, fx, fxT, open, low = 0 }: WorldViewProps) {
  // A small snap-zoom on every cut, so cuts land with a little energy.
  const snap = 1 + 0.05 * (1 - ease(t, 0, 8));
  if (shot === 'desk') {
    return (
      <AbsoluteFill style={{ transform: `translateY(${low * 280}px) scale(${snap})` }}>
        <DeskInsert t={t} frame={frame} tod={tod} kit={kit} hour={hour} ring={fx === 'ring'} />
      </AbsoluteFill>
    );
  }
  const pal = PAL[tod];
  const cam = shotCamera(shot, t, frame);
  const target = shot === 'road' ? undefined : SHOTS[shot as keyof typeof SHOTS].cut;
  const cut = open ? ease(t, 4, 24) : 1;
  const z = cam.z * snap * (1 - 0.2 * low);
  const anchor = SH / 2 + low * SH * 0.16;
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: pal.sky[0] }}>
      <div style={{ position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', transform: `translate(${SW / 2 - cam.x * z}px, ${anchor - cam.y * z}px) scale(${z})` }}>
        <WorldSvg frame={frame} pal={pal} tod={tod} kit={kit} camX={cam.x} cutBiz={target === 'biz' ? cut : 0} cutHome={target === 'home' ? cut : 0} hour={hour} fx={fx} fxT={fxT} />
      </div>
    </AbsoluteFill>
  );
}
