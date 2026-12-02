import { AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/fonts';
import { Visual } from './visuals';
import { C } from './theme';

export const FPS = 30;

export type VisualType =
  | 'missed_call' | 'text_message' | 'chat' | 'web_form' | 'email' | 'calendar'
  | 'crm_card' | 'notification' | 'checklist' | 'social_post' | 'cta';

export interface Scene {
  voiceover: string;
  onScreen: string;
  visualType: VisualType;
  items: string[];
  audioUrl?: string;
  frames: number;
}

export interface DemoProps extends Record<string, unknown> {
  title: string;
  service: string;
  industry: string;
  scenes: Scene[];
}

const fonts = Promise.all([
  loadFont({ family: 'Bricolage Grotesque', url: staticFile('fonts/bricolage-grotesque-normal-latin.woff2'), weight: '200 800' }),
  loadFont({ family: 'DM Sans', url: staticFile('fonts/dm-sans-latin.woff2'), weight: '100 1000' }),
  loadFont({ family: 'Instrument Serif', url: staticFile('fonts/instrument-serif-italic-latin.woff2'), style: 'italic' }),
]);
void fonts;

function Logo({ size = 64 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <rect width="48" height="48" rx="10" fill={C.orange} />
      <g transform="translate(6 8)" fill={C.ink}><path d="M1 29 13 3h7L8 29z" /><path d="m13 18 5 11h7L36 3h-8l-7 17-4-9z" /></g>
    </svg>
  );
}

/** Voiceover text shown a few words at a time, the current word highlighted. */
function Captions({ text, frames }: { text: string; frames: number }) {
  const frame = useCurrentFrame();
  const words = text.split(/\s+/).filter(Boolean);
  const per = Math.max(1, (frames - 10) / words.length);
  const current = Math.min(words.length - 1, Math.floor(frame / per));
  const groupSize = 6;
  const start = Math.floor(current / groupSize) * groupSize;
  const group = words.slice(start, start + groupSize);
  return (
    <div style={{ position: 'absolute', left: 80, right: 80, top: 1400, textAlign: 'center', fontFamily: 'DM Sans', fontWeight: 700, fontSize: 52, lineHeight: 1.25 }}>
      {group.map((w, i) => (
        <span key={start + i} style={{ color: start + i === current ? C.orange : C.ivory, opacity: start + i <= current ? 1 : 0.45 }}>{w} </span>
      ))}
    </div>
  );
}

function SceneView({ scene, index, total, service }: { scene: Scene; index: number; total: number; service: string }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200 }, durationInFrames: 14 });
  const isCta = scene.visualType === 'cta';
  return (
    <AbsoluteFill>
      {scene.audioUrl ? <Audio src={scene.audioUrl} /> : null}
      {/* progress */}
      <div style={{ position: 'absolute', top: 120, left: 80, right: 80, display: 'flex', gap: 12 }}>
        {Array.from({ length: total }, (_, i) => (
          <div key={i} style={{ flex: 1, height: 8, borderRadius: 4, background: i < index ? C.orange : i === index ? C.ink3 : C.ink2, overflow: 'hidden' }}>
            {i === index ? <div style={{ height: '100%', width: `${Math.min(100, (frame / Math.max(1, scene.frames)) * 100)}%`, background: C.orange }} /> : null}
          </div>
        ))}
      </div>
      {!isCta && (
        <div style={{ position: 'absolute', top: 190, left: 80, right: 80, display: 'flex', alignItems: 'center', gap: 20 }}>
          <Logo size={56} />
          <span style={{ fontFamily: 'DM Sans', fontWeight: 600, fontSize: 30, color: C.fog, letterSpacing: 1 }}>AutomationWorks · {service.replace(' automation', '')}</span>
        </div>
      )}
      {!isCta && (
        <div style={{
          position: 'absolute', top: 300, left: 80, right: 80, fontFamily: 'Bricolage Grotesque', fontWeight: 700, fontSize: 92,
          lineHeight: 1.02, letterSpacing: -3, color: C.ivory, opacity: enter, transform: `translateY(${interpolate(enter, [0, 1], [40, 0])}px)`,
        }}>{scene.onScreen}</div>
      )}
      <div style={{ position: 'absolute', top: isCta ? 0 : 560, left: 0, right: 0, height: isCta ? 1920 : 800, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <Visual type={scene.visualType} items={scene.items} frames={scene.frames} />
      </div>
      <Captions text={scene.voiceover} frames={scene.frames} />
    </AbsoluteFill>
  );
}

export const ServiceDemo = ({ scenes, service }: DemoProps) => {
  let from = 0;
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <div style={{ position: 'absolute', width: 1400, height: 1400, borderRadius: '50%', right: -700, top: -500, background: 'radial-gradient(circle, rgba(255,91,31,0.22), rgba(255,91,31,0) 65%)' }} />
      {scenes.map((scene, i) => {
        const seq = (
          <Sequence key={i} from={from} durationInFrames={scene.frames} premountFor={15}>
            <SceneView scene={scene} index={i} total={scenes.length} service={service} />
          </Sequence>
        );
        from += scene.frames;
        return seq;
      })}
    </AbsoluteFill>
  );
};

export { Logo };
