// Lighting, lens and material helpers for the stage: what turns flat drawing into a lit, dimensional
// picture. Everything is plain SVG/CSS (no new dependencies, renders headless like the rest):
//   Spotlight   a soft pool of light in a dark space (the reference's "objects under a spotlight")
//   Haze        a volumetric beam from above, for a light you can see
//   Grain       film grain, so gradients don't band and surfaces feel physical
//   Vignette    darkens the frame edges toward the focal area
//   TiltShift   depth of field for a world drawn in one projection: sharp focal band, soft near/far
//   Bokeh       out-of-focus lights behind a close-up
//   Slab        a CSS-3D object with real thickness and perspective (a phone, a quote, a card)
import type React from 'react';
import { AbsoluteFill } from 'remotion';

export function Spotlight({ x = 540, y = 960, rx = 620, ry = 520, color = '#ffffff', strength = 0.16 }: { x?: number; y?: number; rx?: number; ry?: number; color?: string; strength?: number }) {
  const a = Math.round(strength * 255).toString(16).padStart(2, '0');
  return <AbsoluteFill style={{ background: `radial-gradient(ellipse ${rx}px ${ry}px at ${x}px ${y}px, ${color}${a} 0%, ${color}00 100%)`, mixBlendMode: 'screen', pointerEvents: 'none' }} />;
}

/** A visible beam: a soft cone from `top` widening down to the pool at (x, y). */
export function Haze({ x = 540, y = 1000, top = -200, spread = 520, strength = 0.07 }: { x?: number; y?: number; top?: number; spread?: number; strength?: number }) {
  const half = spread / 2;
  return (
    <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen', pointerEvents: 'none' }}>
      <defs>
        <linearGradient id="hazeBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity={strength * 1.6} /><stop offset="1" stopColor="#fff" stopOpacity={0} /></linearGradient>
        <filter id="hazeBlur" x="-30%" y="-10%" width="160%" height="120%"><feGaussianBlur stdDeviation="40" /></filter>
      </defs>
      <polygon points={`${x - 60},${top} ${x + 60},${top} ${x + half},${y} ${x - half},${y}`} fill="url(#hazeBeam)" filter="url(#hazeBlur)" />
    </svg>
  );
}

export function Grain({ opacity = 0.09, seed = 3 }: { opacity?: number; seed?: number }) {
  return (
    <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0, opacity, mixBlendMode: 'overlay', pointerEvents: 'none' }}>
      <filter id={`grain${seed}`}><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={seed} stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter>
      <rect width="100%" height="100%" filter={`url(#grain${seed})`} />
    </svg>
  );
}

export const Vignette = ({ strength = 0.75, x = 540, y = 980 }: { strength?: number; x?: number; y?: number }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse 760px 1100px at ${x}px ${y}px, rgba(0,0,0,0) 45%, rgba(0,0,0,${strength}) 100%)`, pointerEvents: 'none' }} />
);

/**
 * Depth of field for a projected world: renders `children` three times, sharp in a band around
 * `focus` (screen y) and increasingly blurred above (far) and below (near). The world must be
 * deterministic (it is: every frame is a pure function of t).
 */
export function TiltShift({ children, focus = 1000, band = 380, blur = 7 }: { children: React.ReactNode; focus?: number; band?: number; blur?: number }) {
  const top = focus - band / 2, bot = focus + band / 2;
  return (
    <>
      {/* the whole world, blurred (seen where the sharp copy fades out) */}
      <AbsoluteFill style={{ filter: `blur(${blur}px)` }}>{children}</AbsoluteFill>
      {/* the sharp copy, faded out above and below the focal band */}
      <AbsoluteFill style={{ WebkitMaskImage: `linear-gradient(to bottom, transparent 0px, transparent ${top - 300}px, #000 ${top}px, #000 ${bot}px, transparent ${bot + 360}px, transparent 1920px)` }}>{children}</AbsoluteFill>
    </>
  );
}

export function Bokeh({ lights }: { lights: { x: number; y: number; r: number; c: string; o?: number }[] }) {
  return (
    <AbsoluteFill style={{ filter: 'blur(14px)', pointerEvents: 'none' }}>
      {lights.map((l, i) => (
        <div key={i} style={{ position: 'absolute', left: l.x - l.r, top: l.y - l.r, width: l.r * 2, height: l.r * 2, borderRadius: '50%', background: `radial-gradient(circle, ${l.c} 0%, ${l.c} 55%, transparent 72%)`, opacity: l.o ?? 0.7, mixBlendMode: 'screen' }} />
      ))}
    </AbsoluteFill>
  );
}

/**
 * A slab with real thickness under a perspective camera: the face is `children`; the edge is built
 * from thin layers stepped back in z (so it reads as solid at any angle), with a lighter rim on the
 * lit side. Place inside a parent with `perspective` and `transformStyle: preserve-3d`.
 */
export function Slab({ w, h, depth, radius = 0, face, edge, rim = 'rgba(255,255,255,0.35)', children, style }: {
  w: number; h: number; depth: number; radius?: number; face: string; edge: string; rim?: string; children?: React.ReactNode; style?: React.CSSProperties;
}) {
  const steps = Math.max(2, Math.round(depth / 1.5));
  return (
    <div style={{ position: 'absolute', width: w, height: h, transformStyle: 'preserve-3d', ...style }}>
      {Array.from({ length: steps }, (_, i) => (
        <div key={i} style={{ position: 'absolute', inset: 0, borderRadius: radius, background: i === 0 ? rim : edge, transform: `translateZ(${-(i + 1) * (depth / steps)}px)` }} />
      ))}
      <div style={{ position: 'absolute', inset: 0, borderRadius: radius, background: face, overflow: 'hidden', transform: 'translateZ(0.5px)' }}>{children}</div>
    </div>
  );
}
