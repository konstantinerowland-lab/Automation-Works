// Proof of the "illustrated world" look (Dec 2, 2026): one side-on street drawn in code, a camera
// that glides along it and into a building that opens up like a dollhouse, vans that drive, tiny
// staff, and the app floating over the street with glowing lines from the houses. 10 seconds, no
// narration. Everything here is made up for the proof (a fictional contractor, sample bookings).
import type React from 'react';
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame } from 'remotion';
import './ServiceDemo'; // loads the brand fonts
import { C } from './theme';

const W = 1080, H = 1920;
const GROUND = 820;          // top of the pavement in world units
const ROAD_TOP = 850, ROAD_BOTTOM = 1010, LANE_NEAR = 990, LANE_FAR = 905;
const BUSINESS = 'NORTHLINE RENOVATIONS';

// ------------------------------------------------------------------ camera
type Cam = { f: number; x: number; y: number; z: number };
const KEYS: Cam[] = [
  { f: 0, x: 690, y: 700, z: 1.0 },
  { f: 112, x: 1040, y: 700, z: 1.0 },
  { f: 150, x: 370, y: 640, z: 2.05 },
  { f: 222, x: 385, y: 640, z: 2.12 },
  { f: 258, x: 2130, y: 560, z: 0.72 },
  { f: 300, x: 2150, y: 560, z: 0.7 },
];
function camera(frame: number) {
  let i = 0;
  while (i < KEYS.length - 2 && frame > KEYS[i + 1].f) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = interpolate(frame, [a.f, b.f], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
}
const toScreen = (cam: { x: number; y: number; z: number }, wx: number, wy: number) => ({ x: W / 2 + (wx - cam.x) * cam.z, y: H / 2 + (wy - cam.y) * cam.z });

// ------------------------------------------------------------------ pieces of the world
const Window = ({ x, y, w, h, lit = true }: { x: number; y: number; w: number; h: number; lit?: boolean }) => (
  <g>
    {lit && <ellipse cx={x + w / 2} cy={y + h / 2} rx={w * 1.6} ry={h * 1.3} fill="url(#glow)" />}
    <rect x={x} y={y} width={w} height={h} fill={lit ? '#e9cf94' : '#262a30'} />
    <rect x={x + w / 2 - 1.5} y={y} width={3} height={h} fill={lit ? '#b89e66' : '#1d2025'} />
  </g>
);

const Person = ({ x, y, sit = false, walk = 0, hat = false, tone = '#8a9099' }: { x: number; y: number; sit?: boolean; walk?: number; hat?: boolean; tone?: string }) => {
  // (x, y) is where the feet meet the floor.
  const legA = Math.sin(walk) * 7, legB = -legA;
  return (
    <g>
      {sit ? (
        <>
          <rect x={x - 9} y={y - 26} width={22} height={6} fill="#3a3f46" />
          <rect x={x + 9} y={y - 26} width={5} height={26} fill={tone} opacity={0.8} />
        </>
      ) : (
        <>
          <line x1={x - 4} y1={y - 24} x2={x - 4 + legA} y2={y} stroke={tone} strokeWidth={6} strokeLinecap="round" />
          <line x1={x + 4} y1={y - 24} x2={x + 4 + legB} y2={y} stroke={tone} strokeWidth={6} strokeLinecap="round" />
        </>
      )}
      <rect x={x - 11} y={y - (sit ? 58 : 58)} width={22} height={34} rx={9} fill={tone} />
      <circle cx={x} cy={y - 68} r={9.5} fill="#c9ccd1" />
      {hat && <path d={`M ${x - 11} ${y - 69} a 11 10 0 0 1 22 0 z`} fill={C.orange} />}
    </g>
  );
};

const Van = ({ x, y, dir = 1, frame, tint = '#e6e8eb' }: { x: number; y: number; dir?: 1 | -1; frame: number; tint?: string }) => {
  // (x, y): back of the van at road level, driving in `dir`.
  const spin = (frame * 14 * dir) % 360;
  const wheel = (wx: number) => (
    <g transform={`rotate(${spin} ${wx} ${y - 14})`}>
      <circle cx={wx} cy={y - 14} r={15} fill="#121315" />
      <circle cx={wx} cy={y - 14} r={6} fill="#6c7178" />
      <rect x={wx - 1.5} y={y - 26} width={3} height={7} fill="#6c7178" />
    </g>
  );
  return (
    <g transform={dir === -1 ? `translate(${2 * x + 160} 0) scale(-1 1)` : undefined}>
      <path d={`M ${x + 158} ${y - 46} L ${x + 330} ${y - 70} L ${x + 330} ${y - 18} L ${x + 158} ${y - 22} Z`} fill="url(#beam)" />
      <path d={`M ${x} ${y - 20} L ${x} ${y - 82} Q ${x} ${y - 88} ${x + 6} ${y - 88} L ${x + 112} ${y - 88} Q ${x + 122} ${y - 88} ${x + 128} ${y - 80} L ${x + 150} ${y - 52} Q ${x + 158} ${y - 46} ${x + 158} ${y - 38} L ${x + 158} ${y - 20} Z`} fill={tint} />
      <path d={`M ${x + 114} ${y - 82} L ${x + 126} ${y - 82} L ${x + 146} ${y - 54} L ${x + 114} ${y - 54} Z`} fill="#2b3038" />
      <rect x={x} y={y - 46} width={158} height={7} fill={C.orange} />
      <text x={x + 14} y={y - 58} fontFamily="DM Sans" fontWeight={800} fontSize={11} letterSpacing={1} fill="#5c6168">NORTHLINE</text>
      <rect x={x + 152} y={y - 40} width={6} height={6} rx={2} fill="#fff4cf" />
      <rect x={x} y={y - 40} width={4} height={8} fill="#e0473a" />
      {wheel(x + 30)}
      {wheel(x + 126)}
    </g>
  );
};

const Car = ({ x, y, frame }: { x: number; y: number; frame: number }) => (
  // A dark sedan driving left (front on the left), tail lights glowing.
  <g>
    <path d={`M ${x + 4} ${y - 30} L ${x - 170} ${y - 48} L ${x - 170} ${y - 14} L ${x + 4} ${y - 16} Z`} fill="url(#beamLeft)" />
    <path d={`M ${x} ${y - 16} L ${x} ${y - 34} Q ${x} ${y - 40} ${x + 8} ${y - 41} L ${x + 30} ${y - 44} L ${x + 48} ${y - 62} L ${x + 98} ${y - 62} L ${x + 118} ${y - 44} L ${x + 136} ${y - 40} Q ${x + 142} ${y - 38} ${x + 142} ${y - 30} L ${x + 142} ${y - 16} Z`} fill="#2a2e35" />
    <path d={`M ${x + 52} ${y - 58} L ${x + 96} ${y - 58} L ${x + 110} ${y - 44} L ${x + 40} ${y - 44} Z`} fill="#41474f" />
    <rect x={x + 136} y={y - 36} width={6} height={6} fill="#ff3b2f" />
    <circle cx={x + 30} cy={y - 12} r={11} fill="#0e0f11" />
    <circle cx={x + 112} cy={y - 12} r={11} fill="#0e0f11" />
    <rect x={x} y={y - 34} width={5} height={5} fill="#fff4cf" opacity={0.9 + 0.1 * Math.sin(frame)} />
  </g>
);

const HOUSES = [
  { x: 1520, w: 230, h: 170, roof: 70, body: '#3b4047' },
  { x: 1790, w: 260, h: 190, roof: 80, body: '#454a52' },
  { x: 2100, w: 210, h: 160, roof: 64, body: '#363b42' },
  { x: 2360, w: 270, h: 200, roof: 84, body: '#40454d' },
  { x: 2680, w: 220, h: 170, roof: 70, body: '#3a3f46' },
];
/** Points on the houses where a booking comes from (window centres), in world units. */
const HOUSE_PINGS = [
  { x: 1520 + 115, y: GROUND - 95 },
  { x: 1790 + 80, y: GROUND - 110 },
  { x: 2360 + 190, y: GROUND - 115 },
  { x: 2680 + 110, y: GROUND - 95 },
];

const Tree = ({ x, r }: { x: number; r: number }) => (
  <g>
    <rect x={x - 5} y={GROUND - r * 1.2} width={10} height={r * 1.2} fill="#1a1d1f" />
    <circle cx={x} cy={GROUND - r * 1.55} r={r} fill="#22292a" />
    <circle cx={x - r * 0.55} cy={GROUND - r * 1.25} r={r * 0.7} fill="#1f2526" />
    <circle cx={x + r * 0.6} cy={GROUND - r * 1.3} r={r * 0.65} fill="#252c2d" />
  </g>
);

const Lamp = ({ x }: { x: number }) => (
  <g>
    <path d={`M ${x + 22} ${GROUND - 168} L ${x - 40} ${GROUND} L ${x + 84} ${GROUND} Z`} fill="url(#cone)" />
    <rect x={x - 2.5} y={GROUND - 175} width={5} height={175} fill="#24272c" />
    <rect x={x - 2} y={GROUND - 175} width={30} height={4} fill="#24272c" />
    <rect x={x + 16} y={GROUND - 172} width={14} height={5} rx={2} fill="#fff0c4" />
  </g>
);

// ------------------------------------------------------------------ the whole street
function World({ frame, cutaway, camX }: { frame: number; cutaway: number; camX: number }) {
  const ring = (frame % 24) / 24;
  const walker = interpolate(frame, [140, 230], [250, 470], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const vanX = interpolate(frame, [0, 150], [-260, 1560], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const van2X = interpolate(frame, [96, 300], [-260, 1300]);
  const carX = interpolate(frame, [150, 300], [3100, 1250]);
  return (
    <svg width={3200} height={2000} viewBox="0 -500 3200 2000" style={{ position: 'absolute', left: 0, top: -500, overflow: 'visible' }}>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b0c0e" />
          <stop offset="0.72" stopColor="#181b20" />
          <stop offset="1" stopColor="#23272d" />
        </linearGradient>
        <radialGradient id="glow">
          <stop offset="0" stopColor="#f2c66d" stopOpacity="0.32" />
          <stop offset="1" stopColor="#f2c66d" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe6a8" stopOpacity="0.16" />
          <stop offset="1" stopColor="#ffe6a8" stopOpacity="0.02" />
        </linearGradient>
        <linearGradient id="beam" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff2c8" stopOpacity="0.35" />
          <stop offset="1" stopColor="#fff2c8" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="beamLeft" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#fff2c8" stopOpacity="0.3" />
          <stop offset="1" stopColor="#fff2c8" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="slats" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c5c9ce" />
          <stop offset="1" stopColor="#9da2a9" />
        </linearGradient>
      </defs>

      <rect x={-1000} y={-500} width={5200} height={GROUND + 500} fill="url(#sky)" />
      {[[120, 80], [480, 30], [900, 120], [1300, 60], [1750, 20], [2150, 100], [2600, 50], [3000, 140], [700, 200], [2400, 230]].map(([sx, sy], i) => (
        <circle key={i} cx={sx} cy={sy} r={1.8} fill="#9aa0a8" opacity={0.25 + 0.2 * Math.sin(frame / 18 + i)} />
      ))}

      {/* Far layer, moving slower than the street for depth. */}
      <g transform={`translate(${(camX - 1200) * 0.4} 0)`} opacity={0.9}>
        {[0, 260, 430, 700, 980, 1240, 1500, 1820, 2050, 2330, 2600, 2900].map((fx, i) => (
          <rect key={i} x={fx - 300} y={GROUND - 260 - (i % 3) * 50} width={220 + (i % 2) * 90} height={260 + (i % 3) * 50} fill="#1c1f24" />
        ))}
        {[180, 820, 1400, 2200, 2750].map((tx, i) => <circle key={i} cx={tx - 300} cy={GROUND - 250} r={70} fill="#1a1d21" />)}
      </g>

      {/* Contractor's workshop: six bays. */}
      <rect x={560} y={GROUND - 250} width={830} height={250} fill="#4a4f57" />
      <rect x={552} y={GROUND - 262} width={846} height={14} fill="#33373d" />
      <rect x={560} y={GROUND - 249} width={830} height={3} fill={C.orange} opacity={0.55} />
      <text x={600} y={GROUND - 215} fontFamily="DM Sans" fontWeight={800} fontSize={20} letterSpacing={5} fill="#aeb3ba">{BUSINESS}</text>
      {Array.from({ length: 6 }, (_, i) => {
        const bx = 590 + i * 132;
        const open = i === 2 ? interpolate(frame, [0, 40], [1, 0.35], { extrapolateRight: 'clamp' }) : 1;
        return (
          <g key={i}>
            <rect x={bx} y={GROUND - 182} width={112} height={182} fill="#1a1c20" />
            {i === 2 && <rect x={bx + 6} y={GROUND - 40} width={100} height={40} fill="#e9cf94" opacity={0.25} />}
            <rect x={bx} y={GROUND - 182} width={112} height={182 * open} fill="url(#slats)" />
            {Array.from({ length: Math.floor(10 * open) }, (_, k) => <rect key={k} x={bx} y={GROUND - 182 + 9 + k * 18} width={112} height={2} fill="#878c93" />)}
            <rect x={bx - 4} y={GROUND - 188} width={120} height={6} fill="#33373d" />
            <text x={bx + 56} y={GROUND + 24} textAnchor="middle" fontFamily="DM Sans" fontWeight={700} fontSize={22} fill="#d6d9dd" opacity={0.8}>{i + 1}</text>
          </g>
        );
      })}

      {/* Office block: inside first, then the front wall that fades away for the cutaway. */}
      <g>
        <rect x={180} y={GROUND - 380} width={380} height={380} fill="#2b2f35" />
        <rect x={180} y={GROUND - 196} width={380} height={12} fill="#3b4047" />
        {/* Upstairs: three desks with screens on. */}
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <rect x={212 + i * 112} y={GROUND - 238} width={86} height={6} fill="#4d535b" />
            <rect x={236 + i * 112} y={GROUND - 274} width={40} height={30} rx={3} fill="#9fb6cc" opacity={0.85} />
            <Person x={226 + i * 112} y={GROUND - 196} sit tone={['#7d838c', '#8e949c', '#6f757e'][i]} />
          </g>
        ))}
        <rect x={470} y={GROUND - 352} width={54} height={70} fill="#363a41" />
        {/* Downstairs: the phone desk, ringing, and someone walking past with a box. */}
        <rect x={210} y={GROUND - 52} width={120} height={6} fill="#4d535b" />
        <rect x={230} y={GROUND - 66} width={30} height={14} rx={3} fill="#1b1d21" />
        {frame > 150 && [0, 1].map((k) => {
          const p = (ring + k * 0.5) % 1;
          return <circle key={k} cx={245} cy={GROUND - 64} r={10 + 46 * p} fill="none" stroke={C.orange} strokeWidth={3} opacity={(1 - p) * 0.9} />;
        })}
        <Person x={300} y={GROUND} hat tone="#6f757e" walk={0} sit />
        <Person x={walker} y={GROUND} hat walk={frame / 3.2} tone="#7d838c" />
        <rect x={walker - 4} y={GROUND - 66} width={30} height={22} fill="#a88a5c" />
        <circle cx={520} cy={GROUND - 150} r={14} fill="#1b1d21" stroke="#5b6068" strokeWidth={3} />

        <g opacity={1 - cutaway}>
          <rect x={180} y={GROUND - 380} width={380} height={380} fill="#565c65" />
          <rect x={172} y={GROUND - 392} width={396} height={14} fill="#3b4047" />
          {[0, 1, 2].map((i) => <Window key={i} x={214 + i * 112} y={GROUND - 330} w={74} h={96} lit={i !== 1} />)}
          <Window x={206} y={GROUND - 150} w={170} h={110} />
          <rect x={410} y={GROUND - 130} width={62} height={130} fill="#30343a" />
          <rect x={462} y={GROUND - 70} width={5} height={5} fill="#c9ccd1" />
        </g>
        {/* Cut edges of the open building. */}
        <rect x={180} y={GROUND - 380} width={380} height={380} fill="none" stroke="#6a7079" strokeWidth={6} opacity={cutaway} />
      </g>

      {HOUSES.map((h, i) => (
        <g key={i}>
          <rect x={h.x} y={GROUND - h.h} width={h.w} height={h.h} fill={h.body} />
          <path d={`M ${h.x - 14} ${GROUND - h.h} L ${h.x + h.w / 2} ${GROUND - h.h - h.roof} L ${h.x + h.w + 14} ${GROUND - h.h} Z`} fill="#2a2e34" />
          <Window x={h.x + h.w * 0.22} y={GROUND - h.h + 34} w={52} h={60} lit={i !== 2} />
          <Window x={h.x + h.w * 0.62} y={GROUND - h.h + 34} w={52} h={60} lit={i % 2 === 0} />
          <rect x={h.x + h.w * 0.44} y={GROUND - 74} width={34} height={74} fill="#25282d" />
        </g>
      ))}
      <Tree x={1450} r={58} />
      <Tree x={2075} r={50} />
      <Tree x={2965} r={64} />
      {[110, 1430, 1980, 2560, 3090].map((lx) => <Lamp key={lx} x={lx} />)}

      {/* Pavement, kerb and road. */}
      <rect x={-1000} y={GROUND} width={5200} height={ROAD_TOP - GROUND} fill="#2c3036" />
      <rect x={-1000} y={ROAD_TOP - 6} width={5200} height={6} fill="#3a3f46" />
      <rect x={-1000} y={ROAD_TOP} width={5200} height={ROAD_BOTTOM - ROAD_TOP} fill="#17191c" />
      {Array.from({ length: 70 }, (_, i) => <rect key={i} x={-1000 + i * 76} y={(LANE_FAR + LANE_NEAR) / 2 - 18} width={38} height={4} fill="#8f949b" opacity={0.6} />)}
      <rect x={-1000} y={ROAD_BOTTOM} width={5200} height={1000} fill="#0f1012" />

      <Car x={carX} y={LANE_FAR} frame={frame} />
      <Van x={vanX} y={LANE_NEAR} frame={frame} />
      <Van x={van2X} y={LANE_NEAR} frame={frame} tint="#dfe1e4" />
    </svg>
  );
}

// ------------------------------------------------------------------ captions and the app
const LINES: { from: number; to: number; words: string[]; key: number[] }[] = [
  { from: 4, to: 116, words: ["Every", "contractor's", "phone", "rings", "while", "they're", "on", "a", "job."], key: [2, 6, 7, 8] },
  { from: 128, to: 226, words: ['Inside,', 'nobody', 'can', 'pick', 'up.'], key: [3, 4] },
  { from: 238, to: 300, words: ['What', 'if', 'every', 'call', 'became', 'a', 'booked', 'visit?'], key: [6, 7] },
];

function Caption({ frame }: { frame: number }) {
  const line = LINES.find((l) => frame >= l.from && frame < l.to);
  if (!line) return null;
  const local = frame - line.from;
  const out = interpolate(frame, [line.to - 8, line.to], [1, 0], { extrapolateLeft: 'clamp' });
  return (
    <div style={{ position: 'absolute', left: 80, right: 80, top: 250, textAlign: 'center', fontFamily: 'DM Sans', fontSize: 66, lineHeight: 1.2, letterSpacing: -1, opacity: out, textShadow: '0 2px 18px rgba(0,0,0,0.9)' }}>
      {line.words.map((w, i) => {
        const shown = interpolate(local, [i * 5, i * 5 + 6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        const key = line.key.includes(i);
        return <span key={i} style={{ opacity: shown, color: key ? '#ffffff' : '#9a9da3', fontWeight: key ? 800 : 500, display: 'inline-block', transform: `translateY(${(1 - shown) * 14}px)`, marginRight: 16 }}>{w}</span>;
      })}
    </div>
  );
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const BOOKED = [{ d: 0, r: 1 }, { d: 2, r: 0 }, { d: 3, r: 2 }, { d: 4, r: 1 }]; // one per house ping

function Bookings({ frame, cam }: { frame: number; cam: { x: number; y: number; z: number } }) {
  const show = interpolate(frame, [236, 252], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  if (show <= 0) return null;
  const card = { x: 150, y: 470, w: 780, h: 400 };
  const col = (d: number) => card.x + 28 + d * ((card.w - 56) / 5);
  const cw = (card.w - 56) / 5 - 10;
  const row = (r: number) => card.y + 96 + r * 92;
  return (
    <>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        {HOUSE_PINGS.map((p, i) => {
          const start = 244 + i * 8;
          const t = interpolate(frame, [start, start + 16], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
          if (t <= 0) return null;
          const a = toScreen(cam, p.x, p.y);
          const b = { x: col(BOOKED[i].d) + cw / 2, y: row(BOOKED[i].r) + 38 };
          const len = Math.hypot(b.x - a.x, b.y - a.y);
          return (
            <g key={i}>
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={C.orange} strokeWidth={3} strokeDasharray={len} strokeDashoffset={len * (1 - t)} opacity={0.85} />
              <circle cx={a.x} cy={a.y} r={7 + 3 * Math.sin(frame / 4 + i)} fill={C.orange} />
              <circle cx={a.x} cy={a.y} r={16} fill={C.orange} opacity={0.25} />
            </g>
          );
        })}
      </svg>
      <div style={{ position: 'absolute', left: card.x, top: card.y, width: card.w, height: card.h, opacity: show, transform: `translateY(${(1 - show) * 30}px)`, background: 'rgba(23,25,28,0.94)', border: '2px solid #2e3238', borderRadius: 28, boxShadow: '0 40px 90px rgba(0,0,0,0.6)', fontFamily: 'DM Sans', color: '#ece8e0' }}>
        <div style={{ position: 'absolute', left: 28, top: 22, fontSize: 26, fontWeight: 800 }}>Northline · this week</div>
        <div style={{ position: 'absolute', right: 28, top: 26, fontSize: 20, color: '#8e9299' }}>Quote visits</div>
        {DAYS.map((d, i) => <div key={d} style={{ position: 'absolute', left: col(i) - card.x, top: 66, width: cw, textAlign: 'center', fontSize: 18, color: '#8e9299' }}>{d}</div>)}
        {DAYS.flatMap((_, d) => [0, 1, 2].map((r) => {
          const k = BOOKED.findIndex((b) => b.d === d && b.r === r);
          const on = k >= 0 ? interpolate(frame, [256 + k * 8, 262 + k * 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;
          return (
            <div key={`${d}-${r}`} style={{ position: 'absolute', left: col(d) - card.x, top: row(r) - card.y, width: cw, height: 76, borderRadius: 12, background: on ? `rgba(255,91,31,${0.2 + 0.75 * on})` : '#202328', border: on ? 'none' : '1px solid #2b2f35', transform: `scale(${1 + 0.08 * Math.sin(Math.PI * on)})`, padding: '10px 12px', fontSize: 16, fontWeight: 700, color: '#fff', overflow: 'hidden' }}>
              {on > 0.5 && <>Booked<div style={{ fontWeight: 500, fontSize: 14, opacity: 0.85 }}>{['9:00', '1:30', '3:00'][r]}</div></>}
            </div>
          );
        }))}
      </div>
    </>
  );
}

function MissedCalls({ frame, cam }: { frame: number; cam: { x: number; y: number; z: number } }) {
  const show = interpolate(frame, [160, 172, 216, 228], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  if (show <= 0) return null;
  const n = Math.min(3, 1 + Math.floor((frame - 160) / 18));
  const p = toScreen(cam, 245, GROUND - 120);
  return (
    <div style={{ position: 'absolute', left: p.x - 40, top: p.y - 190, opacity: show, transform: `scale(${0.85 + 0.15 * show})`, transformOrigin: '40px 190px', background: '#17191c', border: '2px solid #2e3238', borderRadius: 22, padding: '18px 26px', fontFamily: 'DM Sans', color: '#ece8e0', boxShadow: '0 30px 70px rgba(0,0,0,0.6)', whiteSpace: 'nowrap' }}>
      <div style={{ fontSize: 20, color: '#8e9299' }}>Office phone · 2:14 PM</div>
      <div style={{ fontSize: 40, fontWeight: 800 }}><span style={{ color: C.orange }}>{n}</span> missed {n === 1 ? 'call' : 'calls'}</div>
    </div>
  );
}

export const WorldProof: React.FC = () => {
  const frame = useCurrentFrame();
  const cam = camera(frame);
  const cutaway = interpolate(frame, [140, 168], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const music = (f: number) => interpolate(f, [0, 15, 280, 300], [0, 0.3, 0.3, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ background: '#0b0c0e', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', transform: `translate(${W / 2 - cam.x * cam.z}px, ${H / 2 - cam.y * cam.z}px) scale(${cam.z})` }}>
        <World frame={frame} cutaway={cutaway} camX={cam.x} />
      </div>
      {/* Frame the world in the middle of the screen, as the reference does. */}
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(#0b0c0e 0%, rgba(11,12,14,0.86) 14%, rgba(11,12,14,0) 30%, rgba(11,12,14,0) 70%, rgba(11,12,14,0.9) 86%, #0b0c0e 100%)' }} />
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 80% 55% at 50% 50%, transparent 60%, rgba(0,0,0,0.55) 100%)' }} />
      <MissedCalls frame={frame} cam={cam} />
      <Bookings frame={frame} cam={cam} />
      <Caption frame={frame} />
      <Audio src={staticFile('story/music-drive.mp3')} volume={music} />
    </AbsoluteFill>
  );
};
