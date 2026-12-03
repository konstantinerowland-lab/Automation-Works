// The story explainer (the main format): a short story about one fictional business on a dark grid,
// one camera gliding from scene to scene, word-by-word captions at the top with key words boxed in
// orange, and scenes drawn in code from a small library (phone screens, receipts, tickets, tallies).
// Layout keeps to the platforms' safe zone: captions 250-480 px from the top, everything that matters
// between 520 and 1500 px, nothing important in the bottom 20% or the right-hand 120 px.
import type React from 'react';
import { AbsoluteFill, Audio, Easing, Img, Loop, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame } from 'remotion';
import { Logo } from './ServiceDemo';
import { C } from './theme';

export const FPS = 30;
export const END_FRAMES = 84;
const MOVE = 26; // frames the camera takes to glide to the next scene (starts 8 frames early)

export interface StoryLine { text: string; amount: number; flag: '' | 'bad' | 'good' | 'highlight' }
export interface StoryScene {
  kind: string; voiceover: string; label: string; lines: StoryLine[]; count: number; amount: number;
  audioUrl?: string | null; audioFrom?: number | null; voiceSeconds?: number | null; frames: number;
  /** A picture of the place where this beat happens, drawn for this story (moments and backdrops). */
  backdropUrl?: string | null;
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

/** Where each scene sits in the world: a zig-zag, so the camera always glides a new way. */
const place = (i: number) => ({ x: i * 1500, y: (i % 2) * 2100 + ((i * 7) % 3) * 160 });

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
    <div style={{ position: 'absolute', left: 70, right: 70, top: 250, textAlign: 'center', fontFamily: 'DM Sans', fontSize: 68, lineHeight: 1.25, letterSpacing: -1, fontWeight: 500, color: '#a4a6ab', textShadow: '0 2px 16px rgba(0,0,0,0.95), 0 0 3px rgba(0,0,0,0.9)' }}>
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

/** A picture that moves: the industry's animated clip when there is one, else the still. */
function Living({ still, clip, style }: { still: string; clip?: string; style: React.CSSProperties }) {
  if (!clip) return <Img src={still} style={style} />;
  return (
    <div style={{ ...style, overflow: 'hidden' }}>
      <Loop durationInFrames={110}><OffthreadVideo src={clip} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></Loop>
    </div>
  );
}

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

/** Faint shapes drifting behind the scenes (slower than the camera), so the glides feel alive. */
function Drift({ cam, frame }: { cam: { x: number; y: number }; frame: number }) {
  const shapes = Array.from({ length: 60 }, (_, i) => {
    const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
    return { x: r(1) * 24000 - 1500, y: r(2) * 5200 - 800, size: 60 + r(3) * 180, kind: Math.floor(r(4) * 4), spin: (r(5) - 0.5) * 0.6, hue: r(6) > 0.82 };
  });
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, transform: `translate(${-cam.x * 0.55}px, ${-cam.y * 0.55}px)` }}>
      {shapes.map((sh, i) => {
        const style: React.CSSProperties = { position: 'absolute', left: sh.x, top: sh.y, width: sh.size, height: sh.size, transform: `rotate(${frame * sh.spin}deg)`, opacity: sh.hue ? 0.22 : 0.07, borderColor: sh.hue ? C.orange : '#fff', color: sh.hue ? C.orange : '#fff' };
        if (sh.kind === 0) return <div key={i} style={{ ...style, borderRadius: '50%', border: '4px solid' }} />;
        if (sh.kind === 1) return <div key={i} style={{ ...style, borderRadius: 18, border: '4px solid' }} />;
        if (sh.kind === 2) return <div key={i} style={{ ...style, fontFamily: 'Bricolage Grotesque', fontWeight: 800, fontSize: sh.size, lineHeight: 1, display: 'grid', placeItems: 'center' }}>$</div>;
        return <div key={i} style={{ ...style, width: sh.size * 0.55, borderRadius: sh.size * 0.12, border: '4px solid' }} />;
      })}
    </div>
  );
}

// ------------------------------------------------------------------ story pictures

/** A steady pseudo-random number from a string, so each picture always drifts the same way. */
const seed = (str: string) => { let h = 7; for (const ch of String(str)) h = (h * 31 + ch.charCodeAt(0)) % 9973; return h / 9973; };

/**
 * The place where the beat happens, behind the scene's phone, paper or number: dimmed, edges fading
 * into the dark grid, slowly drifting and zooming (slower than the camera, so it feels deep).
 */
function Backdrop({ s, t }: { s: StoryScene; t: number }) {
  if (!s.backdropUrl) return null;
  const k = t / Math.max(1, s.frames + 30);
  const dir = seed(s.backdropUrl) > 0.5 ? 1 : -1;
  const mask = 'radial-gradient(ellipse 62% 56% at 50% 52%, #000 62%, transparent 100%)';
  return (
    <AbsoluteFill style={{ overflow: 'hidden', WebkitMaskImage: mask, maskImage: mask, opacity: ease(t, 0, 14) }}>
      <Img src={picSrc(s.backdropUrl)} style={{ position: 'absolute', left: -60, top: -100, width: 1200, height: 2120, objectFit: 'cover', filter: 'brightness(0.5) saturate(0.85)', transform: `translate(${dir * -50 * k}px, ${-30 * k}px) scale(${1.06 + 0.08 * k})` }} />
      <AbsoluteFill style={{ background: 'linear-gradient(rgba(13,14,16,0.75) 0%, rgba(13,14,16,0.15) 32%, rgba(13,14,16,0.2) 70%, rgba(13,14,16,0.7) 100%)' }} />
    </AbsoluteFill>
  );
}

/** A moment in the story, full screen: the picture glides and pushes in, a warm light drifts across, and a small card can say when and where. */
function Moment({ s, t, ctx }: SceneProps) {
  const k = t / Math.max(1, s.frames + 20);
  const r = seed(s.backdropUrl || s.voiceover);
  const dx = (r > 0.5 ? 1 : -1) * 70;
  const mask = 'radial-gradient(ellipse 70% 62% at 50% 52%, #000 70%, transparent 100%)';
  const sweep = interpolate(t, [0, s.frames + 20], [-40, 120], clamp);
  return (
    <AbsoluteFill>
      {s.backdropUrl ? (
        <AbsoluteFill style={{ overflow: 'hidden', WebkitMaskImage: mask, maskImage: mask }}>
          <Img src={picSrc(s.backdropUrl)} style={{ position: 'absolute', left: -90, top: -160, width: 1260, height: 2240, objectFit: 'cover', filter: `brightness(${0.82 + 0.1 * ease(t, 0, 20)})`, transform: `translate(${dx * (k - 0.5)}px, ${-40 * k}px) scale(${1.02 + 0.12 * k})` }} />
          <AbsoluteFill style={{ background: `linear-gradient(100deg, rgba(255,170,90,0) ${sweep - 30}%, rgba(255,170,90,0.12) ${sweep}%, rgba(255,170,90,0) ${sweep + 30}%)` }} />
          <AbsoluteFill style={{ background: 'linear-gradient(rgba(13,14,16,0.7) 0%, rgba(13,14,16,0) 30%, rgba(13,14,16,0) 72%, rgba(13,14,16,0.55) 100%)' }} />
        </AbsoluteFill>
      ) : (
        <div style={{ ...card, left: 140, top: 600, width: 800, height: 520, display: 'grid', placeItems: 'center', fontSize: 60, fontWeight: 800, fontFamily: 'Bricolage Grotesque', textAlign: 'center', padding: 40 }}>{s.label || ctx.business}</div>
      )}
      {s.backdropUrl && (s.label || s.lines.length > 0) && (
        <div style={{ ...card, left: 110, top: 1180, maxWidth: 760, padding: '18px 26px', borderRadius: 20, background: 'rgba(23,25,28,0.88)', opacity: ease(t, 14, 24), transform: `translateY(${(1 - ease(t, 14, 24)) * 30}px)` }}>
          {s.label && <div style={{ fontSize: 30, fontWeight: 800 }}>{s.label}</div>}
          {s.lines.slice(0, 2).map((l, i) => (
            <div key={i} style={{ fontSize: 25, marginTop: 6, opacity: ease(t, 20 + i * 6, 28 + i * 6), color: l.flag === 'bad' ? '#ff8f82' : l.flag === 'good' ? '#8fd6a8' : '#c9c5bd' }}>{l.text}</div>
          ))}
        </div>
      )}
    </AbsoluteFill>
  );
}

// ------------------------------------------------------------------ the scene library

interface SceneProps { s: StoryScene; t: number; ctx: StoryProps }

function Street({ s, t, ctx }: SceneProps) {
  const src = picSrc(ctx.pictures.street);
  const pins = [[0.86, 0.34], [0.9, 0.5], [0.76, 0.61]];
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {src ? <Living still={src} clip={ctx.pictures.streetClip} style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, objectFit: 'cover', transform: `scale(${1 + 0.18 * (t / Math.max(1, s.frames))})`, transformOrigin: '78% 50%' }} />
        : <AbsoluteFill style={{ background: 'radial-gradient(circle at 70% 45%, #2c3346, #0d0e10 70%)' }} />}
      <AbsoluteFill style={{ background: `rgba(6,10,20,${ease(t, s.frames * 0.55, s.frames * 0.85, 0, 0.45)})` }} />
      {pins.map(([x, y], i) => {
        const p = pop(t, 8 + i * 5, 10);
        return <div key={i} style={{ position: 'absolute', left: x * 1080 - 17, top: y * 1920 - 17, width: 34, height: 34, borderRadius: 17, background: C.orange, boxShadow: '0 0 0 8px rgba(255,91,31,0.28), 0 0 50px 14px rgba(255,91,31,0.55)', transform: `scale(${p})`, opacity: Math.min(1, p) }} />;
      })}
      <div style={{ ...card, left: 300, top: 1105, width: 470, padding: '20px 26px', borderRadius: 20, opacity: ease(t, 20, 30), transform: `translateX(${(1 - ease(t, 20, 30)) * 40}px)` }}>
        <div style={{ fontSize: 31, fontWeight: 800 }}>{s.label || ctx.business}</div>
        {s.lines[0]?.text && <div style={{ fontSize: 24, color: '#9a9da3', marginTop: 4 }}>{s.lines[0].text}</div>}
      </div>
    </AbsoluteFill>
  );
}

function Place({ s, t, ctx }: SceneProps) {
  const src = picSrc(ctx.pictures.place);
  return (
    <AbsoluteFill>
      {src ? <Living still={src} clip={ctx.pictures.placeClip} style={{ position: 'absolute', left: 90, top: 450, width: 900, height: 900, objectFit: 'cover', WebkitMaskImage: 'radial-gradient(closest-side, #000 78%, transparent 100%)', maskImage: 'radial-gradient(closest-side, #000 78%, transparent 100%)', transform: `scale(${1 + 0.06 * (t / Math.max(1, s.frames))})` }} />
        : <div style={{ ...card, left: 140, top: 560, width: 800, height: 560, display: 'grid', placeItems: 'center', fontSize: 64, fontWeight: 800, fontFamily: 'Bricolage Grotesque' }}>{ctx.business}</div>}
      <div style={{ ...card, left: 70, top: 1130, width: 940, padding: '24px 30px', opacity: ease(t, 8, 18), transform: `translateY(${(1 - ease(t, 8, 18)) * 60}px)` }}>
        {s.label && <div style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}>{s.label}</div>}
        {s.lines.slice(0, 3).map((l, i) => (
          <div key={i} style={{ ...row, fontSize: 26, padding: '8px 0', opacity: ease(t, 14 + i * 7, 20 + i * 7), color: l.flag === 'bad' ? '#ff8f82' : l.flag === 'good' ? '#8fd6a8' : '#ece8e0' }}>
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
  const bg = picSrc(ctx.pictures.street);
  return (
    <Phone t={t}>
      <div style={{ position: 'absolute', inset: 0, background: bg ? `url(${bg}) center/cover` : '#2a3150' }} />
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

function Grid() {
  return <div style={{ position: 'absolute', left: -3000, top: -3000, width: 30000, height: 10000, backgroundImage: 'linear-gradient(rgba(255,255,255,0.045) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,0.045) 2px, transparent 2px)', backgroundSize: '72px 72px' }} />;
}

export const StoryExplainer = (props: StoryProps) => {
  const frame = useCurrentFrame();
  const scenes = props.scenes;
  const starts: number[] = [];
  let acc = 0;
  for (const s of scenes) { starts.push(acc); acc += s.frames; }
  const endAt = acc;
  const spots = [...scenes.map((_, i) => place(i)), place(scenes.length)];
  const allStarts = [...starts, endAt];

  // The camera glides to each scene, starting a little before it begins.
  // It overshoots a touch and tilts as it moves, like a hand-held glide.
  let cam = spots[0];
  let tilt = 0;
  for (let i = 1; i < spots.length; i++) {
    const k = interpolate(frame, [allStarts[i] - 8, allStarts[i] - 8 + MOVE], [0, 1], { ...clamp, easing: Easing.bezier(0.7, 0, 0.25, 1.12) });
    if (k <= 0) break;
    cam = { x: spots[i - 1].x + (spots[i].x - spots[i - 1].x) * k, y: spots[i - 1].y + (spots[i].y - spots[i - 1].y) * k };
    tilt = Math.sin(Math.PI * Math.min(1, Math.max(0, k))) * (i % 2 ? 1.6 : -1.6);
  }
  const current = Math.max(0, allStarts.findLastIndex((st) => st - 8 <= frame));
  const words = captionWords(scenes, starts);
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

  return (
    <AbsoluteFill style={{ background: '#0d0e10', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${1 + 0.03 * punch}) rotate(${tilt}deg)`, transformOrigin: '540px 1000px' }}>
      <Drift cam={cam} frame={frame} />
      <div style={{ position: 'absolute', left: 0, top: 0, transform: `translate(${-cam.x}px, ${-cam.y}px)` }}>
        <Grid />
        {scenes.map((s, i) => {
          if (Math.abs(i - current) > 1) return null; // only the scenes the camera can see
          const t = frame - starts[i];
          const Comp = LIBRARY[s.kind] || LIBRARY.checklist;
          const push = 1 + 0.04 * interpolate(t, [0, s.frames + 20], [0, 1], clamp);
          return (
            <div key={i} style={{ position: 'absolute', left: spots[i].x, top: spots[i].y, width: 1080, height: 1920, transform: `scale(${push})`, transformOrigin: '50% 55%' }}>
              {s.kind !== 'moment' && <Backdrop s={s} t={Math.max(0, t + 8)} />}
              <Sequence from={starts[i] - 40} layout="none"><Comp s={s} t={Math.max(0, t)} ctx={props} /></Sequence>
              <SceneBursts s={s} t={t} />
            </div>
          );
        })}
        {current >= scenes.length - 1 && (
          <div style={{ position: 'absolute', left: spots[scenes.length].x, top: spots[scenes.length].y, width: 1080, height: 1920 }}>
            <EndCard t={Math.max(0, frame - endAt)} />
          </div>
        )}
      </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 75% 60% at 50% 55%, rgba(13,14,16,0) 45%, rgba(13,14,16,0.9) 100%)' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 560, background: 'linear-gradient(#0d0e10 0%, rgba(13,14,16,0.92) 45%, rgba(13,14,16,0) 100%)' }} />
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
        ...(i > 0 ? [['whoosh', -8, 0.3] as [Sfx, number, number]] : []),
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
