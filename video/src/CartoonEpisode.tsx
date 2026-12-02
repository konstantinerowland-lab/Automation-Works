// Cartoon episode: one AI-animated 4 s shot per beat (hard cuts), screen text drawn in code on top
// (AI-drawn text comes out garbled), word-timed subtitles for the narration, music that ducks under
// the voice, and the real logo end card.
import { AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Visual } from './visuals';
import { Logo, type VisualType } from './ServiceDemo';
import { C } from './theme';

export interface CartoonShot {
  voiceover: string;
  onScreen: string;
  visualType: VisualType | 'none';
  items: string[];
  clipUrl?: string | null;
  audioUrl?: string | null;
  voiceSeconds?: number | null;
  frames: number;
}

export interface CartoonProps extends Record<string, unknown> {
  title: string;
  service: string;
  industry: string;
  scenes: CartoonShot[];
  cta: { text: string; audioUrl?: string | null; seconds?: number | null; frames: number };
  music?: { url: string } | null;
}

export const CLIP_SECONDS = 4;

/** Big caption in the top third for silent shots (one or two words can be *highlighted*). */
function Title({ text }: { text: string }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (!text) return null;
  const p = spring({ frame: frame - 3, fps, config: { damping: 14, stiffness: 170 } });
  const parts = text.split('*');
  return (
    <div style={{ position: 'absolute', top: 230, left: 70, right: 70, textAlign: 'center', fontFamily: 'Bricolage Grotesque', fontWeight: 800, fontSize: 86, lineHeight: 1.05, letterSpacing: -2, color: C.ivory, textShadow: '0 6px 28px rgba(0,0,0,0.65)', opacity: Math.min(1, p * 1.4), transform: `translateY(${(1 - p) * 40}px)` }}>
      {parts.map((t, i) => (i % 2 ? <span key={i} style={{ fontFamily: 'Instrument Serif', fontStyle: 'italic', fontWeight: 400, color: C.orange }}>{t}</span> : <span key={i}>{t}</span>))}
    </div>
  );
}

/** Narration subtitles, a few words at a time, timed across the spoken line. */
function Subtitles({ text, frames }: { text: string; frames: number }) {
  const frame = useCurrentFrame();
  const words = text.replace(/\*/g, '').split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  const per = Math.max(1, frames / words.length);
  const current = Math.min(words.length - 1, Math.floor(frame / per));
  const size = 4;
  const start = Math.floor(current / size) * size;
  return (
    <div style={{ position: 'absolute', left: 70, right: 70, top: 1440, display: 'flex', justifyContent: 'center' }}>
      <div style={{ background: 'rgba(17,18,20,0.8)', borderRadius: 26, padding: '16px 30px', fontFamily: 'DM Sans', fontWeight: 800, fontSize: 60, lineHeight: 1.15, textAlign: 'center' }}>
        {words.slice(start, start + size).map((w, i) => (
          <span key={start + i} style={{ color: start + i === current ? C.orange : C.ivory }}>{w} </span>
        ))}
      </div>
    </div>
  );
}

function Shot({ shot }: { shot: CartoonShot }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // A shot longer than its clip (long narration) plays the clip a little slower instead of freezing.
  const rate = Math.max(0.55, Math.min(1, (CLIP_SECONDS * fps) / shot.frames));
  const push = interpolate(frame, [0, shot.frames], [1.02, 1.08]);
  const overlayIn = spring({ frame: frame - 6, fps, config: { damping: 15 } });
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      {shot.clipUrl ? (
        <OffthreadVideo src={shot.clipUrl} muted playbackRate={rate} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${push})` }} />
      ) : (
        <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 40%, ${C.ink3}, ${C.ink})` }} />
      )}
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(17,18,20,0.45) 0%, rgba(17,18,20,0) 26%, rgba(17,18,20,0) 66%, rgba(17,18,20,0.55) 100%)' }} />
      {shot.audioUrl ? <Audio src={shot.audioUrl} /> : null}
      {shot.visualType !== 'none' ? (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 520, height: 820, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(0.74) translateY(${(1 - overlayIn) * 160}px)`, opacity: Math.min(1, overlayIn * 1.5) }}>
          <Visual type={shot.visualType} items={shot.items} frames={shot.frames} />
        </div>
      ) : null}
      <div style={{ position: 'absolute', top: 110, left: 70, display: 'flex', alignItems: 'center', gap: 14, opacity: 0.9 }}>
        <Logo size={44} />
        <span style={{ fontFamily: 'DM Sans', fontWeight: 700, fontSize: 26, color: C.ivory, textShadow: '0 2px 10px rgba(0,0,0,0.6)' }}>AutomationWorks</span>
      </div>
      {shot.voiceover ? null : <Title text={shot.onScreen} />}
      {shot.voiceover ? <Subtitles text={shot.voiceover} frames={shot.voiceSeconds ? Math.round(shot.voiceSeconds * fps) : shot.frames - 8} /> : null}
    </AbsoluteFill>
  );
}

function EndCard({ cta }: { cta: CartoonProps['cta'] }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 11, stiffness: 160 } });
  const line = spring({ frame: frame - 10, fps, config: { damping: 15 } });
  return (
    <AbsoluteFill style={{ background: C.ink, alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'absolute', width: 1300, height: 1300, borderRadius: '50%', top: -300, background: 'radial-gradient(circle, rgba(255,91,31,0.25), rgba(255,91,31,0) 65%)' }} />
      {cta.audioUrl ? <Audio src={cta.audioUrl} /> : null}
      <div style={{ transform: `scale(${pop})`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 34, marginTop: -160 }}>
        <Logo size={190} />
        <div style={{ fontFamily: 'Bricolage Grotesque', fontWeight: 800, fontSize: 92, letterSpacing: -3, color: C.ivory }}>AutomationWorks</div>
      </div>
      <div style={{ position: 'absolute', top: 1180, left: 80, right: 80, textAlign: 'center', opacity: line, transform: `translateY(${(1 - line) * 30}px)` }}>
        <div style={{ display: 'inline-block', background: C.orange, color: C.ink, borderRadius: 999, padding: '22px 48px', fontFamily: 'DM Sans', fontWeight: 800, fontSize: 58 }}>Book a free audit</div>
        <div style={{ marginTop: 30, fontFamily: 'DM Sans', fontWeight: 600, fontSize: 40, color: C.fog }}>Link in bio · automationworks.ca</div>
      </div>
      {cta.text ? <Subtitles text={cta.text} frames={cta.seconds ? Math.round(cta.seconds * fps) : cta.frames - 20} /> : null}
    </AbsoluteFill>
  );
}

export const CartoonEpisode = ({ scenes, cta, music }: CartoonProps) => {
  const { durationInFrames, fps } = useVideoConfig();
  const starts: number[] = [];
  let at = 0;
  for (const s of scenes) { starts.push(at); at += s.frames; }
  // Narration spans (frames) so the music can duck under the voice.
  const voice = scenes.map((s, i) => (s.audioUrl ? [starts[i], starts[i] + Math.round((s.voiceSeconds || s.frames / fps) * fps)] : null)).filter(Boolean) as number[][];
  if (cta.audioUrl) voice.push([at, at + Math.round((cta.seconds || cta.frames / fps) * fps)]);
  const musicVolume = (f: number) => {
    const fade = interpolate(f, [0, 10, durationInFrames - 30, durationInFrames], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    // Distance (frames) to the nearest narration: under the voice ~0.07, in the clear ~0.32.
    let near = 99;
    for (const [a, b] of voice) near = Math.min(near, f < a ? a - f : f > b ? f - b : 0);
    return fade * interpolate(near, [0, 8], [0.07, 0.32], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  };
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      {music?.url ? <Audio src={music.url} volume={musicVolume} /> : null}
      {scenes.map((s, i) => (
        <Sequence key={i} from={starts[i]} durationInFrames={s.frames}>
          <Shot shot={s} />
        </Sequence>
      ))}
      <Sequence from={at} durationInFrames={cta.frames}>
        <EndCard cta={cta} />
      </Sequence>
    </AbsoluteFill>
  );
};
