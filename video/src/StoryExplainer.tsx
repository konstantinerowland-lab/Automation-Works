// The story explainer (the main format): a short story about one fictional business, told in an
// illustrated side-on world drawn in code (World.tsx: the business opening up like a dollhouse, the
// customer's home, a job site, the street and its traffic). Every scene cuts to a framing of that
// world, longer scenes cut again partway through, and the scene's phone, receipt or tally floats over
// it. Word-by-word captions at the top with key words boxed in orange.
// Layout keeps to the platforms' safe zone: captions 250-480 px from the top, everything that matters
// between 520 and 1500 px, nothing important in the bottom 20% or the right-hand 120 px.
import type React from 'react';
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame } from 'remotion';
import { Logo } from './ServiceDemo';
import { C } from './theme';
import { WorldView, kitFor, planStory, type ScenePlan } from './World';
import { SET_BY_ID } from './sets';
import { SetView } from './sets/SetView';

export const FPS = 30;
export const END_FRAMES = 84;

export interface StoryLine { text: string; amount: number; flag: '' | 'bad' | 'good' | 'highlight' }
export interface StoryScene {
  kind: string; voiceover: string; label: string; lines: StoryLine[]; count: number; amount: number;
  audioUrl?: string | null; audioFrom?: number | null; voiceSeconds?: number | null; frames: number;
  /** Where this beat happens, in the writer's words: picks the place in the world and the time of day. */
  backdrop?: string | null;
  /** The drawn set this beat plays in front of (video/src/sets), or a world_* place on the street. */
  set?: string | null;
  /** More drawn sets the beat cuts between (the main one first); `set` is the older single pick. */
  sets?: string[] | null;
}
export interface StoryProps extends Record<string, unknown> {
  title: string; industry: string; business: string;
  pictures: Record<string, string>; trades: string[];
  scenes: StoryScene[];
  music?: { url: string; volume?: number } | null;
}

type Sfx = 'pop' | 'tick' | 'ding' | 'buzz' | 'whoosh' | 'rise' | 'ring' | 'printer' | 'cash' | 'hit' | 'typing' | 'paper';

/** Shortest a scene may be, so its animation has room even when the line is short. */
const MIN_FRAMES: Record<string, number> = { moment: 72, tally: 100, checkout: 86, receipt: 80, pile: 80, chat: 84, texts: 84, share: 84, call: 76, number: 66 };
export const storyFrames = (s: Pick<StoryScene, 'kind' | 'voiceover' | 'voiceSeconds'>) => {
  const words = spokenText(s.voiceover).split(/\s+/).filter(Boolean).length;
  const voice = s.voiceSeconds ? Math.ceil(s.voiceSeconds * FPS) + 10 : Math.round((words / 2.6) * FPS) + 16;
  return Math.max(MIN_FRAMES[s.kind] || 60, voice);
};
export const spokenText = (t: string) => String(t || '').replace(/[[\]]/g, '').replace(/\s+/g, ' ').trim();

const picSrc = (ref?: string) => (!ref ? '' : ref.startsWith('static:') ? staticFile(ref.slice(7)) : ref);
const money = (n: number) => `${n < 0 ? '−' : ''}$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
const sum = (lines: StoryLine[]) => Math.round(lines.reduce((n, l) => n + (Number(l.amount) || 0), 0) * 100) / 100;
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const ease = (t: number, a: number, b: number, from = 0, to = 1) => interpolate(t, [a, b], [from, to], { ...clamp, easing: Easing.out(Easing.cubic) });
const pop = (t: number, at: number, damping = 12) => spring({ frame: t - at, fps: FPS, config: { damping, stiffness: 170 } });


// ------------------------------------------------------------------ captions

interface Word { text: string; key: boolean; at: number; phrase: number }

/** Every word of the narration with the frame it is spoken, grouped into short phrases. */
export function captionWords(scenes: StoryScene[], starts: number[]) {
  const words: Word[] = [];
  let phrase = 0;
  scenes.forEach((s, i) => {
    const tokens: { text: string; key: boolean }[] = [];
    let open = false;
    for (const raw of String(s.voiceover || '').split(/\s+/).filter(Boolean)) {
      const starts_ = raw.startsWith('[');
      const ends = /\][^\w]*$/.test(raw);
      if (starts_) open = true;
      tokens.push({ text: raw.replace(/[[\]]/g, ''), key: open });
      if (ends) open = false;
    }
    if (!tokens.length) return;
    const span = s.voiceSeconds ? s.voiceSeconds * FPS - 4 : s.frames - 14;
    const weight = (w: string) => w.length + 3 + (/[,.;:?!]$/.test(w) ? 7 : 0);
    const total = tokens.reduce((n, w) => n + weight(w.text), 0);
    let at = starts[i] + 2, inPhrase = 0;
    phrase++;
    tokens.forEach((w, j) => {
      words.push({ ...w, at: Math.round(at), phrase });
      at += (weight(w.text) / total) * span;
      inPhrase++;
      const next = tokens[j + 1];
      const breakHere = /[,.;:?!]$/.test(w.text) || (inPhrase >= 5 && !(w.key && next?.key));
      if (next && breakHere && inPhrase >= 2) { phrase++; inPhrase = 0; }
    });
  });
  return words;
}

function Captions({ words, end }: { words: Word[]; end: number }) {
  const frame = useCurrentFrame();
  const current = [...words].reverse().find((w) => w.at - 2 <= frame);
  if (!current || frame >= end) return null;
  const group = words.filter((w) => w.phrase === current.phrase);
  // Key words next to each other share one box.
  const parts: { words: Word[]; key: boolean }[] = [];
  for (const w of group) {
    const last = parts[parts.length - 1];
    if (last && last.key && w.key) last.words.push(w);
    else parts.push({ words: [w], key: w.key });
  }
  return (
    <div style={{ position: 'absolute', left: 70, right: 70, top: 250, textAlign: 'center', fontFamily: 'DM Sans', fontSize: 74, lineHeight: 1.22, letterSpacing: -1.5, fontWeight: 700, color: '#f4efe6', textShadow: '0 2px 16px rgba(0,0,0,0.95), 0 0 3px rgba(0,0,0,0.9)' }}>
      {parts.map((p, i) => {
        const t = frame - p.words[0].at;
        const inn = ease(t, -2, 4);
        const style: React.CSSProperties = { display: 'inline-block', margin: '0 10px', opacity: inn, transform: `translateY(${(1 - inn) * 18}px)` };
        if (!p.key) return <span key={i} style={style}>{p.words[0].text}</span>;
        const box = ease(t, 0, 6);
        const h = pop(t, 3, 9);
        return (
          <span key={i} style={{ ...style, position: 'relative', color: '#fff', fontWeight: 800 }}>
            <span style={{ position: 'absolute', left: -12, right: -12, top: 4, bottom: 0, border: `3px solid ${C.orange}`, background: 'rgba(255,91,31,0.17)', borderRadius: 3, transform: `scaleX(${box})`, transformOrigin: '0 50%' }} />
            {[{ left: -19, top: -4 }, { right: -19, bottom: -6 }].map((pos, k) => (
              <span key={k} style={{ position: 'absolute', ...pos, width: 15, height: 15, borderRadius: 8, background: '#fff', border: `3px solid ${C.orange}`, transform: `scale(${h})` }} />
            ))}
            <span style={{ position: 'relative' }}>
              {p.words.map((w, k) => <span key={k} style={{ opacity: frame >= w.at - 2 ? 1 : 0.35 }}>{k ? ' ' : ''}{w.text}</span>)}
            </span>
          </span>
        );
      })}
    </div>
  );
}

// ------------------------------------------------------------------ building blocks

const card: React.CSSProperties = { position: 'absolute', background: '#17191c', border: '2px solid #2a2d33', borderRadius: 26, boxShadow: '0 40px 90px rgba(0,0,0,0.6)', color: '#ece8e0', fontFamily: 'DM Sans' };
const paper: React.CSSProperties = { position: 'absolute', background: C.ivory, color: '#16171a', borderRadius: 10, boxShadow: '0 40px 90px rgba(0,0,0,0.65)', fontFamily: 'DM Sans' };
const row: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20 };

const HAND_MASK = 'radial-gradient(ellipse 58% 50% at 47% 50%, #000 72%, transparent 100%), linear-gradient(transparent 30%, #000 46%)';
/** A hand holding a phone (photo), with a screen drawn in code at normal phone size. */
function Phone({ children, t }: { children: React.ReactNode; t: number }) {
  const lift = ease(t, 0, 14);
  return (
    <div style={{ position: 'absolute', inset: 0, transform: `translateY(${(1 - lift) * 120}px)`, opacity: lift }}>
      {/* The photo's dark backdrop above the fingers fades out, so the place behind the phone shows. */}
      <Img src={staticFile('story/hand.jpg')} style={{ position: 'absolute', left: -49, top: 41, width: 1180, WebkitMaskImage: HAND_MASK, maskImage: HAND_MASK, WebkitMaskComposite: 'source-in', maskComposite: 'intersect' }} />
      <div style={{ position: 'absolute', left: 271, top: 516, width: 540, height: 1159, borderRadius: 58, background: '#000' }} />
      <div style={{ position: 'absolute', left: 275, top: 520, width: 390, height: 844, transform: 'scale(1.3628)', transformOrigin: '0 0', borderRadius: 40, overflow: 'hidden', background: '#fff', color: '#16171a', fontFamily: 'DM Sans' }}>
        {children}
      </div>
    </div>
  );
}
const StatusBar = ({ time = '7:02', dark = false }: { time?: string; dark?: boolean }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '16px 30px 0', fontWeight: 700, fontSize: 15, color: dark ? '#fff' : '#16171a' }}><span>{time}</span><span>●●● ▮</span></div>
);

const Ticket = ({ line, style }: { line: string; style?: React.CSSProperties }) => {
  const [head, ...rest] = line.split(' · ');
  return (
    <div style={{ position: 'absolute', width: 236, background: '#fbf8f3', color: '#16171a', borderRadius: 4, padding: '16px 18px', fontFamily: 'DM Sans', fontSize: 23, lineHeight: 1.35, boxShadow: '0 18px 40px rgba(0,0,0,0.55)', ...style }}>
      <b style={{ fontSize: 27 }}>{head}</b>
      {rest.map((r, i) => <div key={i}>{r}</div>)}
    </div>
  );
};

/** Little chips that burst out and float away (coins, "Missed" badges, "New order" pings): more going on. */
/** Pop-ups never fly into the caption band at the top. */
const CAPTION_BOTTOM = 470;

function Burst({ t, at, items, x, y, spread = 1 }: { t: number; at: number; items: { text: string; bg: string; fg: string }[]; x: number; y: number; spread?: number }) {
  if (t < at) return null;
  return (
    <>
      {items.map((it, i) => {
        const k = t - at - i * 3;
        if (k < 0) return null;
        const angle = (-150 + (i * 300) / Math.max(1, items.length - 1)) * (Math.PI / 180) * 0.5 - Math.PI / 2;
        const p = interpolate(k, [0, 34], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
        const dx = Math.cos(angle) * 300 * spread * p;
        const dy = Math.sin(angle) * 260 * spread * p - 80 * p + 140 * p * p;
        const fade = interpolate(k, [22, 40], [1, 0], clamp);
        return (
          <div key={i} style={{ position: 'absolute', left: x + dx, top: Math.max(CAPTION_BOTTOM, y + dy), transform: `translate(-50%, -50%) scale(${0.6 + 0.5 * Math.min(1, k / 6)}) rotate(${(i % 2 ? 1 : -1) * 12 * p}deg)`, opacity: fade, padding: it.text.length > 2 ? '10px 20px' : 0, width: it.text.length > 2 ? undefined : 64, height: it.text.length > 2 ? undefined : 64, borderRadius: 999, display: 'grid', placeItems: 'center', background: it.bg, color: it.fg, fontFamily: 'DM Sans', fontWeight: 900, fontSize: it.text.length > 2 ? 26 : 34, boxShadow: '0 14px 30px rgba(0,0,0,0.45)', whiteSpace: 'nowrap' }}>{it.text}</div>
        );
      })}
    </>
  );
}
const coin = { text: '$', bg: '#f7c948', fg: '#5c3d00' };
const missed = { text: 'Missed call', bg: '#e5483a', fg: '#fff' };

/** Bursts for each scene kind, at the moment its animation lands. */
function SceneBursts({ s, t }: { s: StoryScene; t: number }) {
  const f = s.frames;
  switch (s.kind) {
    case 'number': return s.amount > 0 ? <Burst t={t} at={24} items={Array(7).fill(coin)} x={540} y={860} spread={1.4} /> : null;
    case 'tally': return <Burst t={t} at={66} items={Array(6).fill(coin)} x={760} y={1160} />;
    case 'receipt': return s.lines.some((l) => l.flag === 'highlight') ? <Burst t={t} at={30} items={Array(5).fill(coin)} x={820} y={980} /> : null;
    case 'checkout': return <Burst t={t} at={Math.max(40, f - 34) + 8} items={[{ text: '✓ Paid', bg: C.ok, fg: '#fff' }, coin, coin]} x={540} y={1450} />;
    case 'call': return s.lines[0]?.flag === 'bad' ? <Burst t={t} at={Math.max(30, f - 40) + 4} items={[missed, missed]} x={540} y={980} spread={1.3} /> : null;
    case 'call_log': return <Burst t={t} at={10 + Math.min(4, s.lines.length - 1) * 7 + 6} items={s.lines.filter((l) => l.flag === 'bad').slice(0, 4).map(() => missed)} x={900} y={720} spread={0.8} />;
    // Words that fit any industry (this said "New order" / "Where's my food?" in an engineering story).
    case 'pile': return <Burst t={t} at={20} items={[{ text: 'New', bg: C.orange, fg: C.ink }, { text: 'New', bg: C.orange, fg: C.ink }, { text: 'Still waiting', bg: '#fff', fg: C.ink }]} x={540} y={820} spread={1.2} />;
    // On the fix scene the checks rise from under the card, clear of the logo and the card's title.
    case 'fix': case 'printout': return <Burst t={t} at={f - 30} items={[{ text: '✓', bg: C.ok, fg: '#fff' }, { text: '✓', bg: C.ok, fg: '#fff' }, { text: '✓', bg: C.ok, fg: '#fff' }]} x={540} y={s.kind === 'fix' ? 1260 : 760} />;
    // The hearts rise in the empty top of the phone screen, clear of the contacts' names.
    case 'share': return <Burst t={t} at={Math.max(36, f * 0.55) + 8} items={[{ text: '♥', bg: '#ff4d6d', fg: '#fff' }, { text: '♥', bg: '#ff4d6d', fg: '#fff' }, { text: '♥', bg: '#ff4d6d', fg: '#fff' }]} x={540} y={760} />;
    default: return null;
  }
}

/** A moment in the story: the world itself is the picture; a small card can say when and where. */
function Moment({ s, t }: SceneProps) {
  if (!s.label && !s.lines.length) return <AbsoluteFill />;
  return (
    <AbsoluteFill>
      <div style={{ ...card, left: 110, top: 1390, maxWidth: 760, padding: '18px 26px', borderRadius: 20, background: 'rgba(23,25,28,0.9)', opacity: ease(t, 14, 24), transform: `translateY(${(1 - ease(t, 14, 24)) * 30}px)` }}>
        {s.label && <div style={{ fontSize: 30, fontWeight: 800 }}>{s.label}</div>}
        {s.lines.slice(0, 2).map((l, i) => (
          <div key={i} style={{ fontSize: 25, marginTop: 6, opacity: ease(t, 20 + i * 6, 28 + i * 6), color: l.flag === 'bad' ? '#ff8f82' : l.flag === 'good' ? '#8fd6a8' : '#c9c5bd' }}>{l.text}</div>
        ))}
      </div>
    </AbsoluteFill>
  );
}

// ------------------------------------------------------------------ the scene library

interface SceneProps { s: StoryScene; t: number; ctx: StoryProps }

/** The opening shot of the street: the world shows the place (with pins); a card names the business. */
function Street({ s, t, ctx }: SceneProps) {
  return (
    <AbsoluteFill>
      <div style={{ ...card, left: 110, top: 1390, width: 560, padding: '20px 26px', borderRadius: 20, opacity: ease(t, 20, 30), transform: `translateX(${(1 - ease(t, 20, 30)) * 40}px)` }}>
        <div style={{ fontSize: 31, fontWeight: 800 }}>{s.label || ctx.business}</div>
        {s.lines[0]?.text && <div style={{ fontSize: 24, color: '#9a9da3', marginTop: 4 }}>{s.lines[0].text}</div>}
      </div>
    </AbsoluteFill>
  );
}

/** Inside the business: the world opens the building up; a card says what is going on right now. */
function Place({ s, t }: SceneProps) {
  return (
    <AbsoluteFill>
      <div style={{ ...card, left: 70, top: 1330, width: 940, padding: '22px 30px', background: 'rgba(23,25,28,0.92)', opacity: ease(t, 8, 18), transform: `translateY(${(1 - ease(t, 8, 18)) * 60}px)` }}>
        {s.label && <div style={{ fontSize: 28, fontWeight: 800, marginBottom: 6 }}>{s.label}</div>}
        {s.lines.slice(0, 3).map((l, i) => (
          <div key={i} style={{ ...row, fontSize: 26, padding: '6px 0', opacity: ease(t, 14 + i * 7, 20 + i * 7), color: l.flag === 'bad' ? '#ff8f82' : l.flag === 'good' ? '#8fd6a8' : '#ece8e0' }}>
            <span>{l.text}</span>{l.flag === 'bad' && <span style={{ fontWeight: 800 }}>●</span>}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
}

function BigNumber({ s, t }: SceneProps) {
  const isMoney = s.amount > 0;
  const value = isMoney ? s.amount : s.count;
  const v = value * ease(t, 2, 26);
  const shown = isMoney ? money(Number.isInteger(value) ? Math.round(v) : Math.round(v * 100) / 100) : String(Math.round(v));
  const p = pop(t, 0, 10);
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: -200, top: 380, width: 1480, height: 1100, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,91,31,0.26), rgba(255,91,31,0) 62%)', opacity: ease(t, 0, 20) }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 720, textAlign: 'center', fontFamily: 'Bricolage Grotesque', fontWeight: 800, fontSize: shown.length > 6 ? 230 : 290, letterSpacing: -10, color: C.orange, transform: `scale(${0.7 + 0.3 * p})` }}>{shown}</div>
      <div style={{ position: 'absolute', left: 90, right: 120, top: 1080, textAlign: 'center', fontFamily: 'DM Sans', fontWeight: 700, fontSize: 52, color: C.ivory, opacity: ease(t, 14, 24) }}>{s.label}</div>
    </AbsoluteFill>
  );
}

function Search({ s, t, ctx }: SceneProps) {
  const query = s.label || 'near me';
  const typed = query.slice(0, Math.round(query.length * ease(t, 6, 26)));
  const results = (s.lines.length ? s.lines : [{ text: ctx.business, amount: 0, flag: '' as const }]).slice(0, 3);
  const press = pop(t, Math.max(40, s.frames - 26), 8);
  return (
    <Phone t={t}>
      <StatusBar />
      <div style={{ margin: '22px 18px 0', height: 50, borderRadius: 25, background: '#f0f1f3', display: 'flex', alignItems: 'center', padding: '0 18px', fontSize: 18 }}>
        <span style={{ color: '#8a8d93', marginRight: 10 }}>⌕</span>{typed}<span style={{ width: 2, height: 22, background: C.orange, marginLeft: 2, opacity: Math.floor(t / 8) % 2 ? 0 : 1 }} />
      </div>
      <div style={{ display: 'flex', gap: 8, margin: '16px 18px 0', fontSize: 14, fontWeight: 600, color: '#55585e' }}>
        <span style={{ padding: '6px 12px', borderRadius: 14, background: '#16171a', color: '#fff' }}>All</span>
        <span style={{ padding: '6px 12px', borderRadius: 14, background: '#f0f1f3' }}>Maps</span>
        <span style={{ padding: '6px 12px', borderRadius: 14, background: '#f0f1f3' }}>Open now</span>
      </div>
      <div style={{ margin: '18px 14px 0' }}>
        {results.map((r, i) => (
          <div key={i} style={{ border: '1.5px solid #e6e7ea', borderRadius: 18, padding: '14px 16px', marginBottom: 12, opacity: ease(t, 28 + i * 4, 34 + i * 4), transform: `translateY(${(1 - ease(t, 28 + i * 4, 34 + i * 4)) * 24}px)` }}>
            <div style={row}>
              <div><div style={{ fontSize: 19, fontWeight: 800 }}>{r.text}</div><div style={{ fontSize: 14, color: '#6b6e74', marginTop: 3 }}>★ {(4.7 - i * 0.2).toFixed(1)} · {(0.4 + i * 0.7).toFixed(1)} km · Open now</div></div>
              <div style={{ padding: '10px 16px', borderRadius: 20, background: i === 0 ? C.orange : '#f0f1f3', fontWeight: 800, fontSize: 16, transform: i === 0 ? `scale(${1 - 0.1 * Math.sin(Math.PI * Math.min(1, press))})` : undefined }}>Call</div>
            </div>
          </div>
        ))}
      </div>
    </Phone>
  );
}

function Call({ s, t }: SceneProps) {
  const outcome = s.lines[0];
  const at = Math.max(30, s.frames - 40);
  const shown = ease(t, at, at + 6);
  const good = outcome?.flag === 'good';
  const initials = (s.label || 'Call').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <Phone t={t}>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg,#2a3150,#121522)', color: '#fff', textAlign: 'center' }}>
        <StatusBar time="7:03" dark />
        <div style={{ marginTop: 70, fontSize: 18, color: '#c7cbe0', opacity: 1 - shown * 0.7 }}>calling…</div>
        <div style={{ fontSize: 32, fontWeight: 800, marginTop: 8 }}>{s.label}</div>
        {s.amount > 0 && <div style={{ display: 'inline-block', marginTop: 16, padding: '6px 16px', borderRadius: 14, background: 'rgba(255,91,31,0.18)', border: `1.5px solid ${C.orange}`, color: '#ff8a5c', fontWeight: 800, fontSize: 20 }}>Your order: {money(s.amount)}</div>}
        <div style={{ position: 'relative', width: 150, height: 150, margin: '60px auto 0' }}>
          {[6, 40].filter((r) => r < at).map((r, i) => {
            const k = ease(t, r, r + 34);
            return <div key={i} style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '4px solid rgba(255,255,255,0.5)', transform: `scale(${1 + 1.1 * k})`, opacity: t < r ? 0 : 0.9 * (1 - k) }} />;
          })}
          <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: '#3b4366', display: 'grid', placeItems: 'center', fontSize: 48, fontWeight: 800 }}>{initials}</div>
        </div>
        {outcome && <div style={{ marginTop: 40, fontSize: 26, fontWeight: 800, color: good ? '#6fdfa3' : '#ff6b5a', opacity: shown, transform: `translateY(${(1 - shown) * 10}px)` }}>{outcome.text}</div>}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 70, display: 'flex', justifyContent: 'center', gap: 42 }}>
          <div style={{ width: 66, height: 66, borderRadius: 33, background: 'rgba(255,255,255,0.14)' }} />
          <div style={{ width: 66, height: 66, borderRadius: 33, background: '#e5483a' }} />
          <div style={{ width: 66, height: 66, borderRadius: 33, background: 'rgba(255,255,255,0.14)' }} />
        </div>
      </div>
    </Phone>
  );
}

function CallLog({ s, t, ctx }: SceneProps) {
  const lines = s.lines.slice(0, 5);
  const visible = lines.filter((_, i) => t >= 10 + i * 7);
  const missed = visible.filter((l) => l.flag === 'bad').length;
  return (
    <AbsoluteFill>
      <div style={{ ...card, left: 70, top: 620, width: 940, padding: '28px 32px', opacity: ease(t, 0, 10), transform: `translateY(${(1 - ease(t, 0, 10)) * 70}px)` }}>
        <div style={{ ...row, marginBottom: 14 }}>
          <div style={{ fontSize: 30, fontWeight: 800 }}>{ctx.business} · {s.label || 'Calls'}</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#ff6b5a' }}>MISSED {missed}</div>
        </div>
        {lines.map((l, i) => (
          <div key={i} style={{ ...row, fontSize: 26, padding: '13px 16px', borderRadius: 12, marginTop: 6, background: l.flag === 'bad' ? 'rgba(229,72,58,0.16)' : 'transparent', color: l.flag === 'bad' ? '#ff8f82' : '#a9acb2', opacity: ease(t, 10 + i * 7, 15 + i * 7), transform: `translateX(${(1 - ease(t, 10 + i * 7, 15 + i * 7)) * -30}px)` }}>
            <span>{l.text}</span><span>(555) 01{i}-{2291 + i * 1013}</span><span style={{ fontWeight: 700 }}>{l.flag === 'bad' ? 'Missed' : 'Answered'}</span>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
}

function Pile({ s, t }: SceneProps) {
  const lines = s.lines.slice(0, 8);
  const shown = lines.filter((_, i) => t >= 6 + i * 6).length;
  return (
    <AbsoluteFill>
      {[640, 970].map((y) => <div key={y} style={{ position: 'absolute', left: 60, top: y, width: 960, height: 16, borderRadius: 8, background: 'linear-gradient(#9aa0a8,#5d6168)' }} />)}
      {lines.map((l, i) => {
        const k = spring({ frame: t - 6 - i * 6, fps: FPS, config: { damping: 11, stiffness: 160 } });
        return <Ticket key={i} line={l.text} style={{ left: 66 + (i % 4) * 232, top: 652 + Math.floor(i / 4) * 330 + (i % 2) * 20, transform: `translateY(${(1 - k) * -260}px) rotate(${[-3, 2, -1, 3, -2, 1, -3, 2][i]}deg)`, opacity: t < 6 + i * 6 ? 0 : 1 }} />;
      })}
      <div style={{ ...card, left: 330, top: 1320, width: 420, padding: '16px 24px', textAlign: 'center' }}>
        <div style={{ fontSize: 26, color: '#9a9da3' }}>{s.label || 'Waiting'}</div>
        <div style={{ fontSize: 66, fontWeight: 800, color: C.orange }}>{shown}</div>
      </div>
    </AbsoluteFill>
  );
}

function Checkout({ s, t }: SceneProps) {
  const total = sum(s.lines);
  const pressAt = Math.max(40, s.frames - 34);
  const placed = ease(t, pressAt + 6, pressAt + 10);
  return (
    <Phone t={t}>
      <div style={{ position: 'absolute', inset: 0, background: '#f6f6f7' }}>
        <StatusBar time="7:05" />
        <div style={{ padding: '18px 22px 0', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: '#2a2d33' }} />
          <div><div style={{ fontWeight: 800, fontSize: 20 }}>{s.label || 'Checkout'}</div><div style={{ fontSize: 13, color: '#7a7d83' }}>Sample screen</div></div>
        </div>
        <div style={{ margin: '22px 16px 0', background: '#fff', borderRadius: 18, padding: '8px 18px', fontSize: 17 }}>
          {s.lines.slice(0, 4).map((l, i) => (
            <div key={i} style={{ ...row, padding: '12px 0', borderBottom: '1px solid #eee', opacity: ease(t, 8 + i * 5, 13 + i * 5) }}><span>{l.text}</span><span style={{ fontWeight: 700 }}>{money(l.amount)}</span></div>
          ))}
          <div style={{ ...row, padding: '14px 0', fontWeight: 800, fontSize: 19 }}><span>Total</span><span>{money(total)}</span></div>
        </div>
        <div style={{ position: 'absolute', left: 16, right: 16, bottom: 44, height: 62, borderRadius: 31, background: '#16171a', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 19, opacity: 1 - placed, transform: `scale(${1 - 0.06 * Math.sin(Math.PI * ease(t, pressAt, pressAt + 6))})` }}>Place order · {money(total)}</div>
        <div style={{ position: 'absolute', left: 16, right: 16, bottom: 44, height: 62, borderRadius: 31, background: C.ok, color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 19, opacity: placed }}>✓ Done</div>
      </div>
    </Phone>
  );
}

function Receipt({ s, t, ctx }: SceneProps) {
  const total = sum(s.lines);
  const k = ease(t, 2, 16);
  return (
    <AbsoluteFill>
      <div style={{ ...paper, left: 90, top: 660, width: 900, padding: '48px 54px', opacity: k, transform: `translateY(${(1 - k) * 90}px) rotate(${(1 - k) * -2}deg)` }}>
        <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: 2, color: '#5b5449', textTransform: 'uppercase' }}>{s.label}</div>
        <div style={{ fontSize: 40, fontWeight: 800, marginTop: 6, fontFamily: 'Bricolage Grotesque' }}>{ctx.business}</div>
        <div style={{ height: 2, background: C.line, margin: '26px 0 10px' }} />
        {s.lines.slice(0, 4).map((l, i) => {
          const hot = l.flag === 'highlight' ? ease(t, 26 + i * 4, 32 + i * 4) : 0;
          return (
            <div key={i} style={{ ...row, fontSize: 32, padding: '14px 18px', margin: '4px -18px', borderRadius: 10, background: `rgba(255,91,31,${0.95 * hot})`, fontWeight: l.flag === 'highlight' ? 800 : 500, opacity: ease(t, 10 + i * 6, 15 + i * 6) }}>
              <span>{l.text}</span><span style={{ fontWeight: 800 }}>{money(l.amount)}</span>
            </div>
          );
        })}
        <div style={{ height: 2, background: C.line, margin: '10px 0' }} />
        <div style={{ ...row, fontSize: 36, padding: '12px 0', fontWeight: 800, opacity: ease(t, 34, 40) }}><span>Total</span><span>{money(total)}</span></div>
      </div>
    </AbsoluteFill>
  );
}

function Tally({ s, t, ctx }: SceneProps) {
  const total = Math.round(s.count * s.amount * 100) / 100;
  const k = ease(t, 2, 16);
  const [what, each, means] = [s.lines[0]?.text || 'Times', s.lines[1]?.text || 'Each', s.lines[2]?.text || 'Total'];
  return (
    <AbsoluteFill>
      <div style={{ ...paper, left: 90, top: 660, width: 900, padding: '50px 56px', opacity: k, transform: `translateY(${(1 - k) * 90}px) rotate(${(1 - k) * 2}deg)` }}>
        <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: 2, color: '#5b5449', textTransform: 'uppercase' }}>{s.label}</div>
        <div style={{ fontSize: 42, fontWeight: 800, marginTop: 6, fontFamily: 'Bricolage Grotesque' }}>{ctx.business}</div>
        <div style={{ height: 2, background: C.line, margin: '24px 0 8px' }} />
        <div style={{ ...row, fontSize: 36, padding: '16px 0' }}><span>{what}</span><span style={{ fontWeight: 800 }}>{Math.round(s.count * ease(t, 10, 26))}</span></div>
        <div style={{ ...row, fontSize: 36, padding: '16px 0', opacity: ease(t, 28, 34) }}><span>{each}</span><span style={{ fontWeight: 800 }}>× {money(s.amount)}</span></div>
        <div style={{ ...row, fontSize: 40, padding: 22, margin: '14px -22px 0', borderRadius: 12, background: C.orange, color: C.ink, fontWeight: 800, opacity: ease(t, 42, 48), transform: `scale(${0.96 + 0.04 * ease(t, 42, 50)})` }}>
          <span>{means}</span><span>{money(Math.round(total * ease(t, 44, 72) * 100) / 100)}</span>
        </div>
      </div>
    </AbsoluteFill>
  );
}

function Bubbles({ lines, t, frames, phone = false }: { lines: StoryLine[]; t: number; frames: number; phone?: boolean }) {
  const gap = Math.max(10, Math.min(22, (frames - 30) / Math.max(1, lines.length)));
  return (
    <>
      {lines.slice(0, 4).map((l, i) => {
        const k = ease(t, 12 + i * gap, 18 + i * gap);
        const mine = l.flag === 'good' || l.flag === 'highlight'; // the business side
        return (
          <div key={i} style={{ display: 'flex', justifyContent: phone ? (mine ? 'flex-start' : 'flex-end') : (mine ? 'flex-start' : 'flex-end'), margin: phone ? '10px 14px' : '0 0 22px', opacity: k, transform: `translateY(${(1 - k) * 24}px)` }}>
            <div style={{ maxWidth: phone ? 270 : 680, padding: phone ? '10px 14px' : '22px 28px', borderRadius: phone ? 18 : 30, fontSize: phone ? 16 : 32, lineHeight: 1.3, background: mine ? (phone ? '#e9e9eb' : '#26292e') : C.orange, color: mine ? (phone ? '#16171a' : C.ivory) : C.ink, fontWeight: mine ? 500 : 700 }}>{l.text}</div>
          </div>
        );
      })}
    </>
  );
}

function Chat({ s, t }: SceneProps) {
  const answered = s.lines.some((l) => l.flag === 'good');
  return (
    <AbsoluteFill>
      {answered && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 540, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 18, opacity: ease(t, 0, 10) }}>
          <Logo size={64} /><span style={{ fontFamily: 'Bricolage Grotesque', fontWeight: 800, fontSize: 46, letterSpacing: -1.5, color: C.ivory }}>AutomationWorks</span>
        </div>
      )}
      <div style={{ ...card, left: 90, top: 660, width: 900, padding: '22px 28px', opacity: ease(t, 4, 12) }}>
        <div style={row}>
          <div style={{ fontSize: 28, fontWeight: 800 }}>{s.label}</div>
          {answered && <div style={{ padding: '10px 20px', borderRadius: 24, background: C.ok, color: '#fff', fontWeight: 800, fontSize: 22, transform: `scale(${pop(t, 10, 10)})` }}>✓ Answered by assistant</div>}
        </div>
      </div>
      <div style={{ position: 'absolute', left: 90, width: 900, top: 820, fontFamily: 'DM Sans' }}><Bubbles lines={s.lines} t={t} frames={s.frames} /></div>
    </AbsoluteFill>
  );
}

function Texts({ s, t }: SceneProps) {
  return (
    <Phone t={t}>
      <StatusBar time="7:41" />
      <div style={{ textAlign: 'center', padding: '14px 0 12px', borderBottom: '1px solid #eee' }}>
        <div style={{ width: 46, height: 46, borderRadius: 23, background: '#c9d0de', margin: '0 auto 6px', display: 'grid', placeItems: 'center', fontWeight: 800 }}>{(s.label || '?')[0]}</div>
        <div style={{ fontSize: 15, fontWeight: 700 }}>{s.label}</div>
      </div>
      <div style={{ paddingTop: 10 }}><Bubbles lines={s.lines} t={t} frames={s.frames} phone /></div>
    </Phone>
  );
}

function Calendar({ s, t }: SceneProps) {
  const lines = s.lines.slice(0, 4);
  const hotAt = Math.max(24, s.frames * 0.4);
  return (
    <AbsoluteFill>
      <div style={{ ...card, left: 110, top: 620, width: 860, padding: '30px 34px', opacity: ease(t, 0, 10), transform: `translateY(${(1 - ease(t, 0, 10)) * 60}px)` }}>
        <div style={{ ...row, marginBottom: 18 }}><div style={{ fontSize: 34, fontWeight: 800 }}>{s.label || 'Today'}</div><div style={{ fontSize: 24, color: '#9a9da3' }}>Calendar</div></div>
        {lines.map((l, i) => {
          const hot = l.flag === 'highlight';
          const k = hot ? pop(t, hotAt, 11) : 1;
          return (
            <div key={i} style={{ display: 'flex', gap: 18, alignItems: 'center', fontSize: 28, padding: '18px 20px', marginTop: 10, borderRadius: 14, background: hot ? 'rgba(255,91,31,0.16)' : '#202328', border: hot ? `3px solid ${C.orange}` : '3px solid transparent', transform: `scale(${hot ? 0.6 + 0.4 * k : 1})`, opacity: hot ? Math.min(1, k) : ease(t, 6 + i * 4, 12 + i * 4) }}>
              <div style={{ width: 10, alignSelf: 'stretch', borderRadius: 5, background: hot ? C.orange : '#4a4f58' }} />
              <span style={{ fontWeight: hot ? 800 : 500 }}>{l.text}</span>
              {hot && <span style={{ marginLeft: 'auto', fontSize: 22, fontWeight: 800, color: C.orange }}>NEW</span>}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}

function Checklist({ s, t, brand = false }: SceneProps & { brand?: boolean }) {
  const lines = s.lines.slice(0, 4);
  const step = Math.max(10, (s.frames - 30) / Math.max(1, lines.length));
  return (
    <AbsoluteFill>
      {brand && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 560, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 20, opacity: ease(t, 0, 10), transform: `translateY(${(1 - ease(t, 0, 10)) * 20}px)` }}>
          <Logo size={80} /><span style={{ fontFamily: 'Bricolage Grotesque', fontWeight: 800, fontSize: 56, letterSpacing: -1.5, color: C.ivory }}>AutomationWorks</span>
        </div>
      )}
      <div style={{ ...card, left: 110, top: brand ? 720 : 640, width: 860, padding: '30px 34px', opacity: ease(t, 4, 12) }}>
        {s.label && <div style={{ fontSize: 34, fontWeight: 800, marginBottom: 14 }}>{s.label}</div>}
        {lines.map((l, i) => {
          const on = ease(t, 12 + i * step, 16 + i * step);
          return (
            <div key={i} style={{ display: 'flex', gap: 20, alignItems: 'center', fontSize: 30, padding: '16px 0', borderTop: i ? '1px solid #2a2d33' : 'none' }}>
              <div style={{ width: 46, height: 46, borderRadius: 23, flexShrink: 0, border: `3px solid ${on > 0.5 ? C.orange : '#4a4f58'}`, background: on > 0.5 ? C.orange : 'transparent', display: 'grid', placeItems: 'center', color: C.ink, fontWeight: 900, fontSize: 26 }}>{on > 0.5 ? '✓' : ''}</div>
              <span style={{ opacity: 0.45 + 0.55 * on }}>{l.text}</span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}

function Split({ s, t }: SceneProps) {
  const [a, b] = (s.label || 'Before|After').split('|').map((x) => x.trim());
  const right = Math.max(24, s.frames * 0.42);
  const col = (title: string, lines: StoryLine[], good: boolean, at: number, x: number) => (
    <div style={{ ...card, left: x, top: 640, width: 430, minHeight: 640, padding: '26px 26px', opacity: ease(t, at, at + 10), transform: `translateY(${(1 - ease(t, at, at + 10)) * 60}px)`, borderColor: good ? '#2f6b45' : '#5a2a26' }}>
      <div style={{ fontSize: 34, fontWeight: 800, color: good ? '#8fd6a8' : '#ff8f82', marginBottom: 12 }}>{title || (good ? 'After' : 'Before')}</div>
      {lines.slice(0, 3).map((l, i) => (
        <div key={i} style={{ display: 'flex', gap: 12, fontSize: 27, lineHeight: 1.3, padding: '14px 0', borderTop: '1px solid #2a2d33', opacity: ease(t, at + 8 + i * 6, at + 13 + i * 6) }}>
          <span style={{ fontWeight: 900, color: good ? '#8fd6a8' : '#ff8f82' }}>{good ? '✓' : '✕'}</span><span>{l.text}</span>
        </div>
      ))}
    </div>
  );
  return (
    <AbsoluteFill>
      {col(a, s.lines.filter((l) => l.flag !== 'good'), false, 0, 90)}
      {col(b, s.lines.filter((l) => l.flag === 'good'), true, right, 560)}
    </AbsoluteFill>
  );
}

function Printout({ s, t }: SceneProps) {
  const k = ease(t, 10, 40);
  const lines = s.lines.slice(0, 3);
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: 240, top: 640, width: 600, height: 120, borderRadius: 24, background: 'linear-gradient(#3a3e46,#24272c)', boxShadow: '0 30px 70px rgba(0,0,0,0.6)' }}>
        <div style={{ position: 'absolute', left: 60, right: 60, bottom: 26, height: 12, borderRadius: 6, background: '#0b0c0e' }} />
        <div style={{ position: 'absolute', right: 34, top: 30, width: 16, height: 16, borderRadius: 8, background: t % 12 < 6 && k < 1 ? '#6fdfa3' : '#2f6b45' }} />
      </div>
      <div style={{ position: 'absolute', left: 300, top: 738, width: 480, height: 620, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: 60, top: 0, width: 360, background: '#fbf8f3', color: '#16171a', padding: '26px 28px', fontFamily: 'DM Sans', fontSize: 30, lineHeight: 1.4, boxShadow: '0 18px 40px rgba(0,0,0,0.55)', transform: `translateY(${(k - 1) * 420}px)` }}>
          <b style={{ fontSize: 38 }}>{s.label}</b>
          {lines.map((l, i) => <div key={i} style={i === lines.length - 1 ? { color: C.ok, fontWeight: 800 } : undefined}>{l.text}</div>)}
        </div>
      </div>
    </AbsoluteFill>
  );
}

function Share({ s, t, ctx }: SceneProps) {
  const names = ['Dana', 'Marco', 'Priya', 'Jordan', 'Alex', 'Sam', 'Tom', 'Rosa'];
  const friend = (s.label || 'Dana').split(/\s+/)[0];
  const people = [friend, ...names.filter((n) => n !== friend)].slice(0, 8);
  const colours = ['#f2c59f', '#c9d6f2', '#cfe8d3', '#e6d4f2', '#f2e0b6', '#d4dde6', '#f2cfcf', '#e3f0e6'];
  const sheet = ease(t, 8, 22);
  const pick = Math.max(36, s.frames * 0.55);
  return (
    <Phone t={t}>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(160deg, #3a4256, #1d2230)' }} />
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(10,11,14,0.55)' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 470, background: '#fff', borderRadius: '28px 28px 40px 40px', padding: '16px 18px', transform: `translateY(${(1 - sheet) * 470}px)` }}>
        <div style={{ width: 40, height: 5, borderRadius: 3, background: '#d6d7da', margin: '0 auto 14px' }} />
        <div style={{ fontWeight: 800, fontSize: 18, marginBottom: 14 }}>Send to</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px 6px', textAlign: 'center', fontSize: 12.5, color: '#33363b' }}>
          {people.map((n, i) => (
            <div key={i}>
              <div style={{ width: 58, height: 58, borderRadius: 29, margin: '0 auto 6px', background: colours[i], display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 18, boxShadow: i === 0 && t >= pick ? `0 0 0 6px ${C.orange}` : 'none', transform: i === 0 ? `scale(${1 + 0.08 * ease(t, pick, pick + 5)})` : undefined }}>{n.slice(0, 2).toUpperCase()}</div>
              <b>{n}</b><br />{ctx.trades[i % ctx.trades.length]}
            </div>
          ))}
        </div>
        <div style={{ position: 'absolute', left: 18, right: 18, bottom: 26, height: 52, borderRadius: 26, background: '#16171a', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 17, opacity: ease(t, pick + 8, pick + 14) }}>Sent to {friend} ✓</div>
      </div>
    </Phone>
  );
}

function EndCard({ t }: { t: number }) {
  const k = pop(t, 6, 11);
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: -200, top: 200, width: 1480, height: 1480, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,91,31,0.22), rgba(255,91,31,0) 62%)', opacity: ease(t, 0, 20) }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 600, textAlign: 'center', transform: `scale(${0.85 + 0.15 * k})`, opacity: Math.min(1, k) }}>
        <div style={{ display: 'inline-block' }}><Logo size={190} /></div>
        <div style={{ fontFamily: 'Bricolage Grotesque', fontWeight: 800, fontSize: 92, letterSpacing: -3, marginTop: 30, color: C.ivory }}>AutomationWorks</div>
        <div style={{ display: 'inline-block', marginTop: 52, background: C.orange, color: C.ink, borderRadius: 999, padding: '24px 52px', fontFamily: 'DM Sans', fontWeight: 800, fontSize: 56 }}>Book a free audit</div>
        <div style={{ marginTop: 30, fontFamily: 'DM Sans', fontSize: 38, fontWeight: 600, color: C.fog }}>Link in bio · automationworks.ca</div>
      </div>
    </AbsoluteFill>
  );
}

// ------------------------------------------------------------------ pace: cuts, transitions, place tags

/**
 * Cut the picture on every new caption phrase (about every 1 to 1.5 seconds), so the eye always has
 * something new: the scene's sets in turn, each through its framings (wide, close, wide...).
 */
function cutOnPhrases(plan: ScenePlan[], scenes: StoryScene[], starts: number[], words: Word[]): ScenePlan[] {
  return plan.map((p, i) => {
    const s = scenes[i];
    if (['share', 'fix'].includes(s.kind)) return p;
    const cuts = [0];
    words.forEach((w, j) => {
      if (j > 0 && words[j - 1].phrase === w.phrase) return;
      const at = w.at - starts[i];
      if (at < 18 || at > s.frames - 14 || at - cuts[cuts.length - 1] < 22) return;
      if (cuts.length < 7) cuts.push(at);
    });
    // A long phrase still gets a new framing about every 1.6 seconds.
    for (let k = 1; k < cuts.length + 1 && cuts.length < 7; k++) {
      const a = cuts[k - 1], b = k < cuts.length ? cuts[k] : s.frames;
      if (b - a > 64) cuts.splice(k, 0, Math.round(a + (b - a) / 2));
    }
    const src = p.shots;
    const shots = cuts.map((from, j) => {
      const base = src[j % src.length];
      const round = Math.floor(j / src.length);
      return base.set ? { ...base, from, k: (base.k || 0) + round } : { ...base, from, open: j === 0 && base.open };
    });
    return { ...p, shots };
  });
}

type Style = 'iris' | 'push' | 'wipe' | 'tilt' | 'pull' | 'whip';
/** Every cut has a move, never the same one twice in a row: the eye is carried from one drawing to the next. */
const STYLES: Style[] = ['iris', 'push', 'wipe', 'tilt', 'pull', 'whip'];
const IRIS_AT = [[540, 980], [330, 1120], [760, 860], [540, 1240]];
const inOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/**
 * Two pictures mid-cut: `from` leaves and `to` arrives, p goes 0 to 1 across the cut.
 * iris: the new drawing opens in a growing circle with an orange ring; push: the camera flies
 * through the old one into the new; wipe: an orange band sweeps the new one in; tilt: the camera
 * swings down to the next drawing; pull: the new one starts close on a detail and pulls back;
 * whip: a fast pan sideways.
 */
function Cut({ from, to, p, style, n }: { from: React.ReactElement; to: React.ReactElement; p: number; style: Style; n: number }) {
  const e = inOut(Math.min(1, Math.max(0, p)));
  const blur = Math.sin(Math.PI * e);
  const layer = (el: React.ReactElement, st: React.CSSProperties) => <AbsoluteFill style={{ overflow: 'hidden', ...st }}>{el}</AbsoluteFill>;
  switch (style) {
    case 'iris': {
      const [cx, cy] = IRIS_AT[n % IRIS_AT.length];
      const r = e * 2300;
      return (
        <>
          {layer(from, { transform: `scale(${1 + e * 0.12})`, filter: `brightness(${1 - e * 0.4})` })}
          {layer(to, { clipPath: `circle(${r}px at ${cx}px ${cy}px)`, transform: `scale(${1.12 - e * 0.12})` })}
          <div style={{ position: 'absolute', left: cx - r, top: cy - r, width: r * 2, height: r * 2, borderRadius: '50%', border: `${10 - e * 6}px solid ${C.orange}`, boxShadow: `0 0 40px ${C.orange}`, opacity: 1 - e }} />
        </>
      );
    }
    case 'push':
      return (
        <>
          {layer(from, { transform: `scale(${1 + e * 1.4})`, opacity: 1 - e, filter: `blur(${e * 14}px)` })}
          {layer(to, { transform: `scale(${0.7 + e * 0.3})`, opacity: Math.min(1, e * 1.6), filter: `blur(${(1 - e) * 10}px)` })}
          <AbsoluteFill style={{ background: `rgba(255,244,232,${blur * 0.16})` }} />
        </>
      );
    case 'wipe': {
      const x = -700 + e * 2500;
      return (
        <>
          {layer(from, { transform: `translateX(${-e * 120}px)` })}
          {layer(to, { clipPath: `polygon(0 0, ${x + 380}px 0, ${x}px 1920px, 0 1920px)`, transform: `translateX(${(1 - e) * 120}px)` })}
          <div style={{ position: 'absolute', top: -200, left: x + 190 - 36, width: 72, height: 2320, background: C.orange, transform: 'rotate(11deg)', transformOrigin: '50% 50%', boxShadow: `0 0 50px ${C.orange}` }} />
        </>
      );
    }
    case 'tilt':
      return (
        <>
          {layer(from, { transform: `translateY(${-e * 1920}px)`, filter: `blur(${blur * 12}px)` })}
          {layer(to, { transform: `translateY(${(1 - e) * 1920}px)`, filter: `blur(${blur * 12}px)` })}
        </>
      );
    case 'pull':
      return (
        <>
          {layer(from, { opacity: 1 - e, transform: `scale(${1 - e * 0.08})` })}
          {layer(to, { opacity: Math.min(1, e * 1.5), transform: `scale(${2.4 - e * 1.4})`, filter: `blur(${(1 - e) * 8}px)` })}
        </>
      );
    default: {
      const d = n % 2 ? 1 : -1;
      return (
        <>
          {layer(from, { transform: `translateX(${d * e * 1080}px)`, filter: `blur(${blur * 26}px)` })}
          {layer(to, { transform: `translateX(${-d * (1 - e) * 1080}px)`, filter: `blur(${blur * 26}px)` })}
        </>
      );
    }
  }
}

interface Tag { title: string; sub: string }
const TIME_WORDS = /\b(mon|tues|wednes|thurs|fri|satur|sun)day|\b\d{1,2}(:\d\d)?\s?(am|pm)\b|\b(tonight|right now|next week|last week|this morning|tomorrow|midnight|that night|later)\b/i;
const STOP = new Set(['with', 'where', 'while', 'and', 'beside', 'as', 'next', 'near', 'under', 'holding', 'seen', 'lit']);
/** A short name for where a beat happens, from the writer's backdrop sentence ("A dim basement at night"). */
function placeName(text: string) {
  let first = String(text || '').split(/[,.;:]/)[0].trim().replace(/^(a|an|the)\s+/i, '');
  // "Sam sits alone in his parked work van on a quiet street": keep the place ("In his parked work van").
  const words = first.split(/\s+/).filter(Boolean);
  const prep = words.findIndex((w, i) => i > 0 && /^(in|at|inside)$/i.test(w));
  if (words.length > 7 && prep > 0) first = words.slice(prep).join(' ');
  const out: string[] = [];
  for (const w of first.split(/\s+/).filter(Boolean)) {
    if (out.length >= 3 && /^(on|in|at|of|for|to)$/i.test(w) && first.split(/\s+/).length > 7) break;
    if (out.length >= 2 && STOP.has(w.toLowerCase())) break;
    out.push(w);
    if (out.length >= 7) return '';
  }
  const t = out.join(' ');
  return t ? t[0].toUpperCase() + t.slice(1) : '';
}

/** Where and when, shown each time the story moves somewhere new (and who, at the very start). */
function placeTags(scenes: StoryScene[], plan: ScenePlan[], business: string): (Tag | null)[] {
  let last = '';
  let lastWhere = '';
  return scenes.map((s, i) => {
    const shot = plan[i]?.shots[0];
    const key = shot?.set || plan[i]?.loc || '';
    const changed = key !== last;
    last = key;
    if (['share', 'fix'].includes(s.kind)) return null;
    // A moment card already shows its time.
    const when = TIME_WORDS.test(s.label || '') && s.kind !== 'moment' ? s.label : '';
    const named = placeName(s.backdrop || '');
    const where = named === lastWhere ? '' : named;
    if (named) lastWhere = named;
    if (i === 0) return business ? { title: business, sub: where } : where ? { title: where, sub: when } : null;
    if (!changed || !where) return when ? { title: when, sub: '' } : null;
    return { title: where, sub: when };
  });
}

function PlaceTag({ tag, t }: { tag: Tag; t: number }) {
  const inn = pop(t, 2, 14);
  const out = ease(t, 70, 82);
  if (out >= 1) return null;
  return (
    <div style={{ position: 'absolute', left: 60, top: 520, display: 'flex', alignItems: 'center', gap: 18, opacity: Math.min(1, inn) * (1 - out),
      transform: `translateX(${(1 - Math.min(1, inn)) * -80 - out * 40}px)` }}>
      <div style={{ width: 62, height: 62, borderRadius: 31, background: C.orange, display: 'grid', placeItems: 'center', boxShadow: '0 0 30px rgba(255,91,31,0.55)', flexShrink: 0 }}>
        <svg viewBox="0 0 24 24" width={34} height={34} fill="#fff"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" /></svg>
      </div>
      <div style={{ background: 'rgba(17,18,20,0.88)', border: '2px solid rgba(255,255,255,0.14)', borderRadius: 18, padding: '12px 24px', fontFamily: 'DM Sans', boxShadow: '0 20px 50px rgba(0,0,0,0.5)' }}>
        <div style={{ fontSize: 40, fontWeight: 800, color: C.ivory, letterSpacing: -0.5, whiteSpace: 'nowrap' }}>{tag.title}</div>
        {tag.sub ? <div style={{ fontSize: 30, fontWeight: 600, color: '#ff8a5c', marginTop: 2, whiteSpace: 'nowrap' }}>{tag.sub}</div> : null}
      </div>
    </div>
  );
}

const LIBRARY: Record<string, (p: SceneProps) => React.ReactElement> = {
  street: Street, place: Place, moment: Moment, number: BigNumber, search: Search, call: Call, call_log: CallLog, pile: Pile,
  checkout: Checkout, receipt: Receipt, tally: Tally, chat: Chat, texts: Texts, calendar: Calendar,
  checklist: (p) => <Checklist {...p} />, fix: (p) => <Checklist {...p} brand />, split: Split, printout: Printout, share: Share,
};

/**
 * Every sound effect is scaled by this, so effects stay well under the voice and the music
 * (the owner wants them quiet: 0.3 is about 10 dB below the levels in the table below).
 */
const SFX_LEVEL = 0.3;

/** Sound cues for a scene, in frames from its start (they follow the animations above). */
function cues(s: StoryScene): [Sfx, number, number][] {
  const f = s.frames;
  const n = s.lines.length;
  switch (s.kind) {
    case 'street': return [['rise', 0, 0.35], ['pop', 8, 0.3], ['pop', 13, 0.3], ['pop', 18, 0.3]];
    case 'place': return s.lines.slice(0, 3).map((_, i) => ['tick', 14 + i * 7, 0.35] as [Sfx, number, number]);
    case 'moment': return [['rise', 0, 0.25], ...(s.label ? [['tick', 16, 0.3] as [Sfx, number, number]] : [])];
    case 'number': return [['hit', 0, 0.6], [s.amount > 0 ? 'cash' : 'ding', 26, 0.45]];
    case 'search': return [['typing', 6, 0.4], ['pop', 28, 0.3], ['tick', Math.max(40, f - 26), 0.4]];
    case 'call': return [['ring', 6, 0.45], ...(f > 80 ? [['ring', 40, 0.4] as [Sfx, number, number]] : []), ['buzz', Math.max(30, f - 40), s.lines[0]?.flag === 'good' ? 0 : 0.3]];
    case 'call_log': return s.lines.slice(0, 5).map((l, i) => [l.flag === 'bad' ? 'buzz' : 'tick', 10 + i * 7, l.flag === 'bad' ? 0.18 : 0.3] as [Sfx, number, number]);
    case 'pile': return s.lines.slice(0, 3).map((_, i) => ['paper', 6 + i * 10, 0.35] as [Sfx, number, number]);
    case 'checkout': return [['pop', 8, 0.25], ['tick', Math.max(40, f - 34), 0.4], ['ding', Math.max(40, f - 34) + 6, 0.4]];
    case 'receipt': return [['printer', 2, 0.45], ['whoosh', 26, 0.25]];
    case 'tally': return [['paper', 2, 0.35], ['tick', 28, 0.35], ['hit', 42, 0.45], ['cash', 66, 0.5]];
    case 'chat': case 'texts': {
      const gap = Math.max(10, Math.min(22, (f - 30) / Math.max(1, n)));
      return s.lines.slice(0, 4).map((_, i) => ['pop', 12 + i * gap, 0.4] as [Sfx, number, number]);
    }
    case 'calendar': return [['ding', Math.max(24, f * 0.4), 0.45]];
    case 'checklist': case 'fix': {
      const step = Math.max(10, (f - 30) / Math.max(1, n));
      return [...(s.kind === 'fix' ? [['rise', 0, 0.35] as [Sfx, number, number]] : []), ...s.lines.slice(0, 4).map((_, i) => ['tick', 12 + i * step, 0.4] as [Sfx, number, number])];
    }
    case 'split': return [['buzz', 4, 0.15], ['whoosh', Math.max(24, f * 0.42), 0.35], ['ding', Math.max(24, f * 0.42) + 10, 0.35]];
    case 'printout': return [['printer', 10, 0.5], ['ding', 42, 0.35]];
    case 'share': return [['whoosh', 8, 0.3], ['tick', Math.max(36, f * 0.55), 0.4], ['ding', Math.max(36, f * 0.55) + 8, 0.4]];
    default: return [];
  }
}

/** Scenes drawn as a card in the upper middle: the world is framed lower, so it shows underneath. */
const CARDS = new Set(['number', 'call_log', 'pile', 'receipt', 'tally', 'chat', 'calendar', 'checklist', 'split', 'fix', 'printout']);
/** Scenes whose phone, paper or number covers the middle: the world behind them is dimmed a little. */
const FLOATING = new Set(['number', 'search', 'call', 'call_log', 'pile', 'checkout', 'receipt', 'tally', 'chat', 'texts', 'calendar', 'checklist', 'split', 'fix', 'printout', 'share']);

export const StoryExplainer = (props: StoryProps) => {
  const frame = useCurrentFrame();
  const scenes = props.scenes;
  const starts: number[] = [];
  let acc = 0;
  for (const s of scenes) { starts.push(acc); acc += s.frames; }
  const endAt = acc;
  const kit = kitFor(props.industry, props.business);
  const current = frame >= endAt ? -1 : Math.max(0, starts.findLastIndex((st) => st <= frame));
  const words = captionWords(scenes, starts);
  const plan = cutOnPhrases(planStory(scenes, (id) => Boolean(SET_BY_ID[id])), scenes, starts, words);
  const tags = placeTags(scenes, plan, props.business);
  // A quick zoom punch on every highlighted word.
  const punch = words.filter((w, i) => w.key && !(i > 0 && words[i - 1].key && words[i - 1].phrase === w.phrase))
    .reduce((m, w) => Math.max(m, interpolate(frame - w.at, [0, 3, 10], [0, 1, 0], clamp)), 0);

  // Music: low under the narrator, up in the gaps, a swell on the end card.
  const voiced = scenes.map((s, i) => [starts[i], starts[i] + Math.ceil((s.voiceSeconds || (s.frames - 14) / FPS) * FPS)]);
  const base = props.music?.volume ?? 0.3;
  const musicVolume = (f: number) => {
    const talking = voiced.some(([a, b]) => f >= a - 4 && f <= b + 4);
    const end = f >= endAt;
    const fadeOut = interpolate(f, [endAt + END_FRAMES - 20, endAt + END_FRAMES], [1, 0], clamp);
    return (end ? base * 1.3 : talking ? base * 0.5 : base) * fadeOut;
  };

  // Every cut in the video (each scene's drawings in turn, then the end card's street).
  const cuts: { scene: number; shot: number; at: number }[] = [];
  plan.forEach((p, i) => p.shots.forEach((sh, j) => cuts.push({ scene: i, shot: j, at: starts[i] + sh.from })));
  cuts.push({ scene: -1, shot: 0, at: endAt });
  const drawCut = (c: number) => {
    const { scene: i, shot: j } = cuts[c];
    if (i < 0) {
      const last = plan[plan.length - 1];
      const t = frame - endAt;
      return <WorldView shot="street_wide" t={t} frame={frame} tod={last?.tod || 'dusk'} kit={kit} fx="glow" fxT={t} open={false} />;
    }
    const s = scenes[i];
    const p = plan[i];
    const t = frame - starts[i];
    const shot = p.shots[j];
    const low = CARDS.has(s.kind) ? (p.lead ? ease(t, p.lead, p.lead + 12) : 1) : 0;
    return shot.set
      ? <SetView set={shot.set} shot={shot.k || 0} t={t - shot.from} frame={frame} tod={p.tod} hour={p.hour} kit={kit} fx={p.fx} low={low} />
      : <WorldView shot={shot.name} t={t - shot.from} frame={frame} tod={p.tod} hour={p.hour} kit={kit} fx={p.fx} fxT={t} open={shot.open} low={low} />;
  };
  // Half a cut's length: a little longer where the scene changes.
  const half = (c: number) => (c > 0 && cuts[c].shot === 0 ? 7 : 5);
  const c = Math.max(0, cuts.findLastIndex((x) => x.at <= frame));
  let world: React.ReactElement;
  const into = (n: number) => (frame - (cuts[n].at - half(n))) / (2 * half(n));
  if (c + 1 < cuts.length && frame >= cuts[c + 1].at - half(c + 1)) {
    world = <Cut from={drawCut(c)} to={drawCut(c + 1)} p={into(c + 1)} style={STYLES[(c + 1) % STYLES.length]} n={c + 1} />;
  } else if (c > 0 && frame < cuts[c].at + half(c)) {
    world = <Cut from={drawCut(c - 1)} to={drawCut(c)} p={into(c)} style={STYLES[c % STYLES.length]} n={c} />;
  } else {
    world = drawCut(c);
  }

  let scene: React.ReactElement | null = null;
  if (current >= 0) {
    const s = scenes[current];
    const p = plan[current];
    const t = frame - starts[current];
    const onSet = Boolean(p.shots[0]?.set);
    const Comp = LIBRARY[s.kind] || LIBRARY.checklist;
    const lt = Math.max(0, t - p.lead);
    // The card leaves with the scene: it shrinks and fades as the next cut begins.
    const leave = ease(t, s.frames - 7, s.frames);
    scene = (
      <AbsoluteFill style={{ opacity: 1 - leave, transform: `scale(${1 - leave * 0.06})` }}>
        {FLOATING.has(s.kind) && <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 48% at 50% 54%, rgba(11,12,14,${onSet ? 0.32 : 0.5}) 0%, rgba(11,12,14,${onSet ? 0.14 : 0.25}) 70%, rgba(11,12,14,0) 100%)`, opacity: ease(t, p.lead, p.lead + 10) }} />}
        {/* In front of a drawn set the card is a little smaller, so the picture keeps the screen. */}
        {t >= p.lead && (onSet
          ? <AbsoluteFill style={{ transform: 'scale(0.95)', transformOrigin: '540px 1920px' }}><Comp s={s} t={lt} ctx={props} /></AbsoluteFill>
          : <Comp s={s} t={lt} ctx={props} />)}
        <SceneBursts s={s} t={lt} />
      </AbsoluteFill>
    );
  } else {
    const t = frame - endAt;
    scene = (
      <>
        <AbsoluteFill style={{ background: 'rgba(11,12,14,0.55)', opacity: ease(t, 0, 12) }} />
        <EndCard t={t} />
      </>
    );
  }

  return (
    <AbsoluteFill style={{ background: '#0b0c0e', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${1 + 0.05 * punch})`, transformOrigin: '540px 1000px' }}>
        {world}
        {/* Frame the world in the middle of the screen, as the reference does: dark above and below. */}
        <AbsoluteFill style={{ background: 'linear-gradient(rgba(11,12,14,0) 66%, rgba(11,12,14,0.4) 82%, rgba(11,12,14,0.75) 100%)' }} />
        {scene}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 80% 62% at 50% 55%, rgba(13,14,16,0) 60%, rgba(13,14,16,0.45) 100%)' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 560, background: 'linear-gradient(#0d0e10 0%, rgba(13,14,16,0.92) 45%, rgba(13,14,16,0) 100%)' }} />
      {current >= 0 && tags[current] && <PlaceTag tag={tags[current]} t={frame - starts[current]} />}
      <Captions words={words} end={endAt} />

      {scenes.map((s, i) => s.audioUrl ? (
        <Sequence key={`v${i}`} from={starts[i]} durationInFrames={s.frames} layout="none">
          {/* A line from the one-take narration plays only its own stretch of the file. */}
          {typeof s.audioFrom === 'number'
            ? <Audio src={s.audioUrl} trimBefore={Math.round(s.audioFrom * FPS)} trimAfter={Math.round((s.audioFrom + (s.voiceSeconds || s.frames / FPS)) * FPS)} />
            : <Audio src={s.audioUrl} />}
        </Sequence>
      ) : null)}
      {scenes.flatMap((s, i) => [
        ...(i > 0 ? [['whoosh', -4, 0.3] as [Sfx, number, number]] : []),
        ...cues(s),
      ].filter(([, at, vol]) => vol > 0 && at < s.frames).map(([name, at, vol], k) => (
        <Sequence key={`s${i}-${k}`} from={Math.max(0, Math.round(starts[i] + at))} durationInFrames={70} layout="none"><Audio src={staticFile(`sfx/${name}.wav`)} volume={vol * SFX_LEVEL} /></Sequence>
      )))}
      <Sequence from={Math.max(0, endAt - 8)} durationInFrames={70} layout="none"><Audio src={staticFile('sfx/whoosh.wav')} volume={0.3 * SFX_LEVEL} /></Sequence>
      <Sequence from={endAt + 6} durationInFrames={70} layout="none"><Audio src={staticFile('sfx/hit.wav')} volume={0.55 * SFX_LEVEL} /></Sequence>
      {props.music?.url ? <Audio src={picSrc(props.music.url)} loop volume={musicVolume} /> : null}
    </AbsoluteFill>
  );
};
