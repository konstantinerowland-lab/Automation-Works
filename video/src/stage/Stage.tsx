// The stage composition: plays a visual plan through its sequence. Dark ground with a soft spotlight,
// the world drawn in one projection under a moving camera, readable overlays pinned to world points,
// captions at the top. Production notes from the plan never reach the screen; only the story's own
// tags (a day, a time) do.
import type React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { look } from './look';
import { StageCaptions, TimeTag } from './overlay';
import { StageDefs } from './parts';
import { FPS, cueFrames, planFrames, planWords, timeBeats, type VisualPlan } from './plan';
import { SEQUENCES } from './sequences';
import { FOCUS_Y } from './camera';

const SFX_LEVEL = 0.3;
const picSrc = (ref: string) => (ref.startsWith('static:') ? staticFile(ref.slice(7)) : ref);

export const StageStory: React.FC<VisualPlan> = (plan) => {
  const t = useCurrentFrame();
  const seq = SEQUENCES[plan.sequence];
  const cue = cueFrames(plan);
  const timed = timeBeats(plan);
  const total = planFrames(plan);
  // quiet beats hide captions; the last beat's quiet window runs through the tail frames too
  const hush = plan.beats
    .map((b, i) => (plan.quiet?.includes(b.id) ? { start: timed[i].start, end: i === plan.beats.length - 1 ? total : timed[i].start + timed[i].frames } : null))
    .filter((x): x is { start: number; end: number } => !!x);
  const words = planWords(plan).filter((w) => !hush.some((h) => w.at >= h.start && w.at < h.end));
  const f = seq.frame(t, plan, cue);
  const L = look(f.night);
  const { cam } = f;
  const bi = Math.max(0, timed.findIndex((b) => t >= b.start && t < b.start + b.frames));
  const beat = plan.beats[t >= total - 14 ? plan.beats.length - 1 : bi];
  const tagStart = timed[plan.beats.indexOf(beat)].start;
  const tagLife = beat.tag ? Math.min((t - tagStart - 4) / 8, (tagStart + 70 - t) / 8) : 0;
  return (
    <AbsoluteFill style={{ background: L.bg, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 42% at 50% 54%, ${L.bgGlow} 0%, ${L.bg} 75%)` }} />
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <StageDefs />
        <g transform={`translate(540 ${FOCUS_Y}) scale(${cam.zoom}) translate(${-cam.x} ${-cam.y})`}>{f.world}</g>
      </svg>
      {/* the world dissolves into the dark at the edges: the spotlight look */}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 78% 46% at 50% 55%, ${L.bg}00 52%, ${L.bg}cc 82%, ${L.bg} 100%)` }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 560, background: `linear-gradient(${L.bg} 0%, ${L.bg}e6 50%, ${L.bg}00 100%)` }} />
      {f.overlay}
      {beat.tag && <TimeTag text={beat.tag} p={tagLife} />}
      {!hush.some((h) => t >= h.start && t < h.end) && <StageCaptions words={words} frame={t} end={total} />}

      {plan.beats.map((b, i) => (
        <Sequence key={b.id} from={timed[i].start} durationInFrames={timed[i].frames} layout="none">
          {(b.audioUrl || plan.audioUrl) ? <Audio src={picSrc(b.audioUrl || plan.audioUrl)} trimBefore={Math.round(b.audio.from * FPS)} trimAfter={Math.round(b.audio.to * FPS)} /> : null}
        </Sequence>
      ))}
      {seq.sfx(plan, cue).map(([name, at, vol], k) => (
        <Sequence key={`s${k}`} from={Math.max(0, Math.round(at))} durationInFrames={60} layout="none"><Audio src={staticFile(`sfx/${name}.wav`)} volume={vol * SFX_LEVEL} /></Sequence>
      ))}
      {plan.music?.url ? <Audio src={picSrc(plan.music.url)} volume={(frame) => (plan.music?.volume ?? 0.12) * (plan.sequence === 'editorial-demand' ? 0.5 * Math.max(0, Math.min(1, frame / 12, (total - frame) / 18)) : 1)} /> : null}
    </AbsoluteFill>
  );
};
