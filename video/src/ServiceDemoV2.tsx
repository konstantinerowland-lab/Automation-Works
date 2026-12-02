// Version 2 of the video template: people on screen, sound, transitions and constant motion.
//  - format "explainer": the automation step by step, with the character reacting beside it.
//  - format "pov": a "POV:" moment first (the person's problem), then the fix, then the relief.
import { AbsoluteFill, Audio, Img, OffthreadVideo, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { TransitionSeries, linearTiming } from '@remotion/transitions';
import { slide } from '@remotion/transitions/slide';
import { Visual, Sfx } from './visuals';
import { Logo, type Scene } from './ServiceDemo';
import { C } from './theme';

export const TRANSITION = 9;

export interface SceneV2 extends Scene {
  /** A full-screen video or image behind the scene (AI clip or stock footage). */
  background?: { kind: 'video' | 'image'; url: string } | null;
  /** A cut-out character (transparent PNG) and how they feel in this scene. */
  character?: { url: string; mood?: 'stressed' | 'neutral' | 'happy' } | null;
  /** Hide the phone/card picture (for a pure "moment" scene). */
  hideVisual?: boolean;
}

export interface DemoV2Props extends Record<string, unknown> {
  format: 'explainer' | 'pov';
  title: string;
  service: string;
  industry: string;
  scenes: SceneV2[];
  music?: { url: string; volume?: number } | null;
}

/** Headline that pops in word by word. Words wrapped in *stars* are highlighted in orange. */
function Headline({ text, pov }: { text: string; pov: boolean }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.replace(/^POV:\s*/i, '').split(/\s+/).filter(Boolean);
  return (
    <div style={{ position: 'absolute', top: 250, left: 70, right: 70, fontFamily: 'Bricolage Grotesque', fontWeight: 800, fontSize: 88, lineHeight: 1.04, letterSpacing: -3, color: C.ivory, textShadow: '0 6px 30px rgba(0,0,0,0.55)' }}>
      {pov ? (
        <span style={{ display: 'inline-block', marginRight: 18, padding: '4px 18px', borderRadius: 14, background: C.orange, color: C.ink, fontSize: 64, verticalAlign: 'middle', transform: `scale(${spring({ frame, fps, config: { damping: 12 } })})` }}>POV</span>
      ) : null}
      {words.map((w, i) => {
        const p = spring({ frame: frame - 2 - i * 3, fps, config: { damping: 13, stiffness: 180 } });
        // *stars* can span several words: a word is highlighted when it sits inside an open pair.
        const before = words.slice(0, i).join(' ').split('*').length - 1;
        const hot = before % 2 === 1 || w.startsWith('*');
        return (
          <span key={i} style={{ display: 'inline-block', marginRight: 22, color: hot ? C.orange : C.ivory, opacity: Math.min(1, p * 1.5), transform: `translateY(${(1 - p) * 50}px) scale(${0.8 + p * 0.2})` }}>
            {w.replace(/\*/g, '')}
          </span>
        );
      })}
    </div>
  );
}

/** Captions in short groups on a dark pill, the current word in orange. */
function Captions({ text, frames }: { text: string; frames: number }) {
  const frame = useCurrentFrame();
  const words = text.split(/\s+/).filter(Boolean);
  const per = Math.max(1, (frames - 8) / words.length);
  const current = Math.min(words.length - 1, Math.floor(frame / per));
  const size = 4;
  const start = Math.floor(current / size) * size;
  return (
    <div style={{ position: 'absolute', left: 90, right: 150, top: 1420, display: 'flex', justifyContent: 'center' }}>
      <div style={{ background: 'rgba(17,18,20,0.78)', borderRadius: 26, padding: '16px 28px', fontFamily: 'DM Sans', fontWeight: 800, fontSize: 60, lineHeight: 1.15, textAlign: 'center' }}>
        {words.slice(start, start + size).map((w, i) => (
          <span key={start + i} style={{ color: start + i === current ? C.orange : C.ivory }}>{w.replace(/\*/g, '')} </span>
        ))}
      </div>
    </div>
  );
}

function Background({ scene }: { scene: SceneV2 }) {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 40) * 60;
  if (scene.background?.kind === 'video') {
    return (
      <AbsoluteFill>
        <OffthreadVideo src={scene.background.url} muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.05 + frame * 0.0008})` }} />
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(17,18,20,0.75) 0%, rgba(17,18,20,0.15) 35%, rgba(17,18,20,0.2) 60%, rgba(17,18,20,0.85) 100%)' }} />
      </AbsoluteFill>
    );
  }
  if (scene.background?.kind === 'image') {
    return (
      <AbsoluteFill>
        <Img src={scene.background.url} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.05 + frame * 0.0008})` }} />
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(17,18,20,0.7), rgba(17,18,20,0.2) 40%, rgba(17,18,20,0.85))' }} />
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <div style={{ position: 'absolute', width: 1300, height: 1300, borderRadius: '50%', right: -600 + drift, top: -480, background: 'radial-gradient(circle, rgba(255,91,31,0.28), rgba(255,91,31,0) 65%)' }} />
      <div style={{ position: 'absolute', width: 1100, height: 1100, borderRadius: '50%', left: -650 - drift, bottom: -420, background: 'radial-gradient(circle, rgba(255,91,31,0.14), rgba(255,91,31,0) 65%)' }} />
    </AbsoluteFill>
  );
}

function Character({ c, frames }: { c: NonNullable<SceneV2['character']>; frames: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 14 } });
  const mood = c.mood || 'neutral';
  const shake = mood === 'stressed' && frame < frames * 0.6 ? Math.sin(frame * 1.7) * 7 : 0;
  const breathe = 1 + Math.sin(frame / 9) * 0.012;
  const hop = mood === 'happy' ? -Math.abs(Math.sin(frame / 6)) * 18 * Math.max(0, 1 - frame / 50) : 0;
  return (
    <Img src={c.url} style={{
      position: 'absolute', left: -30, bottom: 560, height: 820, objectFit: 'contain',
      transform: `translateX(${(1 - enter) * -300 + shake}px) translateY(${hop}px) scale(${breathe})`, transformOrigin: 'bottom center',
      filter: 'drop-shadow(0 30px 40px rgba(0,0,0,0.5))',
    }} />
  );
}

function SceneViewV2({ scene, index, total, service, pov }: { scene: SceneV2; index: number; total: number; service: string; pov: boolean }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isCta = scene.visualType === 'cta';
  const push = interpolate(frame, [0, scene.frames], [1, 1.06]);
  const hasPerson = Boolean(scene.character);
  const visualIn = spring({ frame: frame - (hasPerson ? 8 : 0), fps, config: { damping: 15 } });
  return (
    <AbsoluteFill>
      <Background scene={scene} />
      {scene.audioUrl ? <Audio src={scene.audioUrl} /> : null}
      {index > 0 ? <Sfx name="whoosh" at={0} volume={0.35} /> : <Sfx name="rise" at={0} volume={0.3} />}
      <AbsoluteFill style={{ transform: `scale(${push})` }}>
        {scene.character ? <Character c={scene.character} frames={scene.frames} /> : null}
        {!scene.hideVisual ? (
          <div style={{
            position: 'absolute', left: 0, right: 0, top: isCta ? 0 : 560, height: isCta ? 1920 : 820,
            display: 'flex', alignItems: 'center', justifyContent: hasPerson && !isCta ? 'flex-end' : 'center',
            paddingRight: hasPerson && !isCta ? 30 : 0,
            transform: `${hasPerson && !isCta ? 'scale(0.78)' : ''} translateY(${(1 - visualIn) * 120}px)`, transformOrigin: 'right center', opacity: Math.min(1, visualIn * 1.4),
          }}>
            <Visual type={scene.visualType} items={scene.items} frames={scene.frames} />
          </div>
        ) : null}
      </AbsoluteFill>
      <div style={{ position: 'absolute', top: 110, left: 70, right: 70, display: 'flex', gap: 10 }}>
        {Array.from({ length: total }, (_, i) => (
          <div key={i} style={{ flex: 1, height: 8, borderRadius: 4, background: i < index ? C.orange : 'rgba(255,255,255,0.22)', overflow: 'hidden' }}>
            {i === index ? <div style={{ height: '100%', width: `${Math.min(100, (frame / Math.max(1, scene.frames)) * 100)}%`, background: C.orange }} /> : null}
          </div>
        ))}
      </div>
      {!isCta && (
        <div style={{ position: 'absolute', top: 160, left: 70, display: 'flex', alignItems: 'center', gap: 16 }}>
          <Logo size={48} />
          <span style={{ fontFamily: 'DM Sans', fontWeight: 700, fontSize: 28, color: C.ivory, opacity: 0.85 }}>AutomationWorks · {service.replace(' automation', '')}</span>
        </div>
      )}
      {!isCta && <Headline text={scene.onScreen} pov={pov && index === 0} />}
      <Captions text={scene.voiceover} frames={scene.frames} />
    </AbsoluteFill>
  );
}

export const ServiceDemoV2 = ({ scenes, service, format, music }: DemoV2Props) => {
  const { durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      {music?.url ? (
        <Audio src={music.url} volume={(f) => (music.volume ?? 0.12) * interpolate(f, [0, 15, durationInFrames - 30, durationInFrames], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })} />
      ) : null}
      <TransitionSeries>
        {scenes.flatMap((scene, i) => {
          const items = [
            <TransitionSeries.Sequence key={`s${i}`} durationInFrames={scene.frames + (i < scenes.length - 1 ? TRANSITION : 0)}>
              <SceneViewV2 scene={scene} index={i} total={scenes.length} service={service} pov={format === 'pov'} />
            </TransitionSeries.Sequence>,
          ];
          if (i < scenes.length - 1) items.push(<TransitionSeries.Transition key={`t${i}`} presentation={slide({ direction: 'from-right' })} timing={linearTiming({ durationInFrames: TRANSITION })} />);
          return items;
        })}
      </TransitionSeries>
    </AbsoluteFill>
  );
};
