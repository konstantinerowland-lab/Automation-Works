// Screen-space pieces drawn over the stage at a projected world point: they stay a readable size
// whatever the camera's zoom. Messages, a booking tile, the story's time tag, the paper plane and
// its fold, and the captions.
import type React from 'react';
import { ACCENT } from './look';
import { clamp01, easeOut, lin, settle } from './iso';
import type { CapWord } from './plan';

const font = 'DM Sans';

/** A message bubble anchored above a point; `p` is its life 0 → 1 → 0 (pop in, hold, shrink out). */
export function Bubble({ x, y, p, from, text, accent = false, side = 'left', width = 470 }: { x: number; y: number; p: number; from?: string; text: string; accent?: boolean; side?: 'left' | 'right'; width?: number }) {
  if (p <= 0.001) return null;
  const s = Math.min(1, p);
  const bg = accent ? ACCENT : '#1d2024';
  const fg = accent ? '#fff' : '#ece8e0';
  const left = side === 'left' ? x - width + 60 : x - 60;
  return (
    <div style={{ position: 'absolute', left, top: y - 20, width, transform: `translateY(-100%) scale(${0.7 + 0.3 * s})`, transformOrigin: side === 'left' ? `${width - 60}px 100%` : '60px 100%', opacity: clamp01(p * 2), fontFamily: font }}>
      {from && <div style={{ fontSize: 26, fontWeight: 600, color: '#a7abb1', margin: side === 'left' ? '0 26px 8px auto' : '0 auto 8px 26px', width: 'fit-content' }}>{from}</div>}
      <div style={{ background: bg, color: fg, fontSize: 40, lineHeight: 1.22, fontWeight: 600, padding: '22px 30px', borderRadius: 30, borderBottomRightRadius: side === 'left' ? 8 : 30, borderBottomLeftRadius: side === 'right' ? 8 : 30, boxShadow: '0 26px 60px rgba(0,0,0,0.55)', border: accent ? 'none' : '1.5px solid #30343a', width: 'fit-content', marginLeft: side === 'left' ? 'auto' : 0 }}>{text}</div>
    </div>
  );
}

/** A booking tile (calendar entry) above a point, in the accent: the thing that was won. */
export function Tile({ x, y, p, title, sub }: { x: number; y: number; p: number; title: string; sub: string }) {
  if (p <= 0.001) return null;
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%, -100%) scale(${0.6 + 0.4 * Math.min(1.1, p)})`, transformOrigin: '50% 100%', opacity: clamp01(p * 2.5), fontFamily: font }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 18, whiteSpace: 'nowrap', background: '#f4efe6', borderRadius: 22, padding: '18px 26px 18px 18px', boxShadow: '0 26px 60px rgba(0,0,0,0.6)', borderLeft: `10px solid ${ACCENT}` }}>
        <div style={{ width: 54, height: 54, borderRadius: 27, background: ACCENT, display: 'grid', placeItems: 'center' }}>
          <svg width="30" height="30" viewBox="0 0 30 30"><path d="M7 15.5 L12.5 21 L23 9.5" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
        <div>
          <div style={{ fontSize: 24, fontWeight: 700, color: '#6b6f74', letterSpacing: 1.2, textTransform: 'uppercase' }}>{sub}</div>
          <div style={{ fontSize: 38, fontWeight: 800, color: '#16171a', marginTop: 2 }}>{title}</div>
        </div>
      </div>
    </div>
  );
}

/** Story information (day, time) as a small label; never production notes. */
export function TimeTag({ text, p }: { text: string; p: number }) {
  if (p <= 0.001) return null;
  return (
    <div style={{ position: 'absolute', left: 64, top: 548, display: 'flex', alignItems: 'center', gap: 16, opacity: clamp01(p), transform: `translateX(${(1 - easeOut(clamp01(p))) * -24}px)`, fontFamily: font }}>
      <div style={{ width: 40, height: 2, background: '#8d9197' }} />
      <div style={{ fontSize: 30, fontWeight: 600, letterSpacing: 2.5, textTransform: 'uppercase', color: '#c9c5bd' }}>{text}</div>
    </div>
  );
}

// ------------------------------------------------------------------ paper plane

type Pt = [number, number];

/** The plane's outline (left tip, nose, right tip, right tail, keel tail, left tail) at a heading. */
export function planeOutline(x: number, y: number, size: number, heading: number, bank = 0): Pt[] {
  const c = Math.cos(heading), s = Math.sin(heading);
  const local: Pt[] = [[-0.62, -0.62 * (1 - bank * 0.35)], [1, 0], [-0.62, 0.62 * (1 + bank * 0.2)], [-0.5, 0.18], [-0.56, 0], [-0.5, -0.18]];
  return local.map(([u, v]) => [x + (u * c - v * s) * size, y + (u * s + v * c) * size]);
}

const poly = (p: Pt[]) => p.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(' ');
const lerpPts = (a: Pt[], b: Pt[], k: number): Pt[] => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * k, p[1] + (b[i][1] - p[1]) * k]);

/** The plane, drawn in screen space; `tick` shows the accent tick it carries from the quote. */
export function PaperPlane({ outline, shadow, trail, tick = 1, glow = 0.6 }: { outline: Pt[]; shadow?: Pt; trail?: Pt[]; tick?: number; glow?: number }) {
  const [lt, nose, rt, rTail, keel, lTail] = outline;
  const cx = (nose[0] + keel[0]) / 2, cy = (nose[1] + keel[1]) / 2;
  const size = Math.hypot(nose[0] - keel[0], nose[1] - keel[1]);
  return (
    <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
      <defs><radialGradient id="pg"><stop offset="0" stopColor={ACCENT} stopOpacity="0.55" /><stop offset="1" stopColor={ACCENT} stopOpacity="0" /></radialGradient></defs>
      {shadow && <ellipse cx={shadow[0]} cy={shadow[1]} rx={size * 0.42} ry={size * 0.16} fill="#000" opacity={0.35} style={{ filter: 'blur(5px)' }} />}
      {trail && trail.length > 1 && <polyline points={poly(trail)} fill="none" stroke={ACCENT} strokeWidth={3} strokeLinecap="round" strokeDasharray="2 12" opacity={0.75} />}
      <circle cx={cx} cy={cy} r={size * 1.1} fill="url(#pg)" opacity={glow} />
      {/* far wing, near wing, keel crease */}
      <polygon points={poly([nose, rt, rTail, keel])} fill="#cfcac0" />
      <polygon points={poly([nose, lt, lTail, keel])} fill="#f6f2ea" />
      <polygon points={poly([nose, keel, rTail])} fill="#b4aea3" />
      <polyline points={poly([nose, keel])} stroke="#9c968b" strokeWidth={1.4} />
      {tick > 0 && (() => {
        const tx = (nose[0] + lt[0] + keel[0]) / 3, ty = (nose[1] + lt[1] + keel[1]) / 3, r = size * 0.13;
        return (
          <g opacity={tick}>
            <circle cx={tx} cy={ty} r={r} fill="none" stroke={ACCENT} strokeWidth={Math.max(2, size * 0.035)} />
            <path d={`M ${tx - r * 0.5} ${ty} L ${tx - r * 0.1} ${ty + r * 0.4} L ${tx + r * 0.55} ${ty - r * 0.4}`} stroke={ACCENT} strokeWidth={Math.max(2.4, size * 0.045)} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      })()}
    </svg>
  );
}

/** The quote sheet folding into the plane: the sheet's six outline points morph into the plane's. */
export function Fold({ sheet, plane, k }: { sheet: Pt[]; plane: Pt[]; k: number }) {
  const [c0, c1, c2, c3] = sheet;
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const from: Pt[] = [c0, mid(c0, c1), c1, c2, mid(c2, c3), c3];
  const shape = lerpPts(from, plane, k);
  const [a, nose, , , keel] = shape;
  const cx = shape.reduce((n, p) => n + p[0], 0) / 6, cy = shape.reduce((n, p) => n + p[1], 0) / 6;
  const r = Math.max(7, Math.hypot(nose[0] - keel[0], nose[1] - keel[1]) * 0.12);
  return (
    <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity: Math.min(1, k * 4) }}>
      <polygon points={poly(shape)} fill="#efe9de" stroke="#b9b2a6" strokeWidth={1.2} />
      <polyline points={poly([nose, keel])} stroke="#9c968b" strokeWidth={1.4} opacity={k} />
      <polyline points={poly([a, keel])} stroke="#c9c2b5" strokeWidth={1} opacity={k * 0.8} />
      {/* the tick travels with the paper, so it stays the same yes */}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={ACCENT} strokeWidth={2.4} />
      <path d={`M ${cx - r * 0.5} ${cy} L ${cx - r * 0.1} ${cy + r * 0.4} L ${cx + r * 0.55} ${cy - r * 0.4}`} stroke={ACCENT} strokeWidth={2.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ------------------------------------------------------------------ captions

/**
 * Captions at the top, as the reference does: the current phrase, words appearing as they're said,
 * the word being spoken in white and the ones already said in grey; key words in a thin selection
 * box with corner handles (ivory, so the accent stays on the story's focal object).
 */
export function StageCaptions({ words, frame, end }: { words: CapWord[]; frame: number; end: number }) {
  const current = [...words].reverse().find((w) => w.at - 2 <= frame);
  if (!current || frame >= end) return null;
  const group = words.filter((w) => w.phrase === current.phrase);
  const lastSaid = [...group].reverse().find((w) => w.at - 2 <= frame);
  const parts: { words: CapWord[]; key: boolean }[] = [];
  for (const w of group) {
    const last = parts[parts.length - 1];
    if (last && last.key && w.key) last.words.push(w);
    else parts.push({ words: [w], key: w.key });
  }
  return (
    <div style={{ position: 'absolute', left: 70, right: 70, top: 270, textAlign: 'center', fontFamily: font, fontSize: 70, lineHeight: 1.2, letterSpacing: -1.2, fontWeight: 600 }}>
      {parts.map((p, i) => {
        const t = frame - p.words[0].at;
        const shown = p.words.filter((w) => w.at - 2 <= frame);
        if (!shown.length) return null;
        const inn = easeOut(lin(t, -2, 5));
        const live = p.words.includes(lastSaid as CapWord);
        const color = live || p.key ? '#fbf8f2' : '#a7abb1';
        const style: React.CSSProperties = { display: 'inline-block', margin: '0 11px', opacity: inn, transform: `translateY(${(1 - inn) * 14}px)`, color, fontWeight: live || p.key ? 800 : 600, filter: `blur(${(1 - inn) * 6}px)`, textShadow: '0 2px 14px rgba(0,0,0,0.85), 0 0 2px rgba(0,0,0,0.6)' };
        if (!p.key) return <span key={i} style={style}>{p.words[0].text}</span>;
        const box = easeOut(lin(t, 0, 7));
        const h = settle(t, 3, 10);
        return (
          <span key={i} style={{ ...style, position: 'relative' }}>
            <span style={{ position: 'absolute', left: -12, right: -12, top: 6, bottom: 0, border: '2.5px solid #d9d4ca', background: 'rgba(255,255,255,0.07)', transform: `scaleX(${box})`, transformOrigin: '0 50%' }} />
            {[{ left: -18, top: -1 }, { right: -18, top: -1 }, { left: -18, bottom: -6 }, { right: -18, bottom: -6 }].map((pos, k) => (
              <span key={k} style={{ position: 'absolute', ...pos, width: 12, height: 12, background: '#0b0c0e', border: '2.5px solid #d9d4ca', transform: `scale(${h})` }} />
            ))}
            <span style={{ position: 'relative' }}>{shown.map((w, k) => <span key={k}>{k ? ' ' : ''}{w.text}</span>)}</span>
          </span>
        );
      })}
    </div>
  );
}

// ------------------------------------------------------------------ figures and records

const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;

/** A running total, large and centred: it counts up to `value` (eased) as things accumulate. */
export function Counter({ y, p, value, from = 0, label }: { y: number; p: number; value: number; from?: number; label?: string }) {
  if (p <= 0.001) return null;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: y, textAlign: 'center', opacity: clamp01(p * 2), transform: `scale(${0.85 + 0.15 * Math.min(1.05, p)})`, fontFamily: font }}>
      <div style={{ fontFamily: 'Bricolage Grotesque', fontSize: 170, fontWeight: 800, letterSpacing: -4, color: '#f6f2ea', lineHeight: 1, textShadow: '0 20px 60px rgba(0,0,0,0.7)' }}>{money(from + (value - from))}</div>
      {label && <div style={{ fontSize: 34, fontWeight: 600, color: '#a7abb1', letterSpacing: 2, textTransform: 'uppercase', marginTop: 12 }}>{label}</div>}
    </div>
  );
}

/** A record card (a job, a quote) above a point, which gets stamped: the stamp is grey, not the accent. */
export function StampCard({ x, y, p, title, sub, stamp, stampText }: { x: number; y: number; p: number; title: string; sub: string; stamp: number; stampText: string }) {
  if (p <= 0.001) return null;
  const s = settle(stamp * 12, 0, 12);
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%, -100%) scale(${0.7 + 0.3 * Math.min(1.05, p)})`, transformOrigin: '50% 100%', opacity: clamp01(p * 2.5), fontFamily: font }}>
      <div style={{ position: 'relative', background: '#efe9de', borderRadius: 18, padding: '26px 34px', width: 520, boxShadow: '0 26px 60px rgba(0,0,0,0.6)' }}>
        <div style={{ fontSize: 24, fontWeight: 700, color: '#6b6f74', letterSpacing: 1.6, textTransform: 'uppercase' }}>{sub}</div>
        <div style={{ fontSize: 40, fontWeight: 800, color: '#16171a', marginTop: 6 }}>{title}</div>
        <div style={{ height: 10, width: 300, background: '#d6cfc2', borderRadius: 5, marginTop: 18 }} />
        <div style={{ height: 10, width: 220, background: '#d6cfc2', borderRadius: 5, marginTop: 12 }} />
        {stamp > 0 && (
          <div style={{ position: 'absolute', right: 26, top: 112, transform: `rotate(-12deg) scale(${2.2 - 1.2 * s})`, opacity: clamp01(stamp * 3), border: '5px solid #5b5f66', color: '#4a4e55', borderRadius: 10, padding: '6px 18px', fontSize: 40, fontWeight: 800, letterSpacing: 2, textTransform: 'uppercase', whiteSpace: 'nowrap', background: 'rgba(239,233,222,0.8)' }}>{stampText}</div>
        )}
      </div>
    </div>
  );
}
