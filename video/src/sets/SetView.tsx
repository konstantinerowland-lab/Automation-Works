import { AbsoluteFill } from 'remotion';
import { PAL, SH, SW, ease, type Kit, type Tod } from '../World';
import { SET_BY_ID } from './index';
import type { SetProps } from './types';

/** The gradients the shared drawing pieces (Glow, Lamp, Vehicle headlights) refer to by id. */
export function SetDefs({ tod }: { tod: Tod }) {
  const pal = PAL[tod];
  return (
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={pal.sky[0]} /><stop offset="0.72" stopColor={pal.sky[1]} /><stop offset="1" stopColor={pal.sky[2]} />
      </linearGradient>
      <radialGradient id="glow"><stop offset="0" stopColor="#f2c66d" stopOpacity="0.32" /><stop offset="1" stopColor="#f2c66d" stopOpacity="0" /></radialGradient>
      <radialGradient id="screenglow"><stop offset="0" stopColor="#9fd0ff" stopOpacity="0.3" /><stop offset="1" stopColor="#9fd0ff" stopOpacity="0" /></radialGradient>
      <radialGradient id="alert"><stop offset="0" stopColor="#ff5b1f" stopOpacity="0.45" /><stop offset="1" stopColor="#ff5b1f" stopOpacity="0" /></radialGradient>
      <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe6a8" stopOpacity="0.16" /><stop offset="1" stopColor="#ffe6a8" stopOpacity="0.02" /></linearGradient>
      <linearGradient id="beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff2c8" stopOpacity="0.35" /><stop offset="1" stopColor="#fff2c8" stopOpacity="0" /></linearGradient>
      <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.35" /></linearGradient>
    </defs>
  );
}

export interface SetViewProps {
  set: string;
  /** Which of the set's framings (wraps around). */
  shot: number;
  t: number; frame: number; tod: Tod; hour?: number; kit: Kit; fx: SetProps['fx'];
  /** A card covers the middle of the screen: frame the set lower and a little wider, so it shows below the card. */
  low?: number;
}

/** One framing of a drawn set at this moment: a small snap-zoom on the cut, then a slow drift. */
export function SetView({ set, shot, t, frame, tod, hour, kit, fx, low = 0 }: SetViewProps) {
  const def = SET_BY_ID[set];
  if (!def) return null;
  const pal = PAL[tod];
  const cam = def.shots[((shot % def.shots.length) + def.shots.length) % def.shots.length];
  const snap = 1 + 0.05 * (1 - ease(t, 0, 8));
  const z = cam.z * (1 + (cam.dz ?? 0.0018) * t) * snap * (1 - 0.2 * low);
  // Keep the camera inside the drawn area (x -300..1380, y -400..2320) however far it zooms out.
  const halfW = SW / 2 / z;
  const x = Math.max(-300 + halfW, Math.min(1380 - halfW, cam.x + (cam.dx ?? 0.6) * t));
  const anchor = SH / 2 + low * SH * 0.16;
  const y = Math.max(-400 + anchor / z, Math.min(2320 - (SH - anchor) / z, cam.y - low * 60));
  const Draw = def.Draw;
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: pal.sky[0] }}>
      <div style={{ position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', transform: `translate(${SW / 2 - x * z}px, ${anchor - y * z}px) scale(${z})` }}>
        <svg width={SW} height={SH} viewBox={`0 0 ${SW} ${SH}`} style={{ overflow: 'visible' }}>
          <SetDefs tod={tod} />
          <Draw t={t} frame={frame} tod={tod} pal={pal} hour={hour} kit={kit} fx={fx} />
        </svg>
      </div>
    </AbsoluteFill>
  );
}
