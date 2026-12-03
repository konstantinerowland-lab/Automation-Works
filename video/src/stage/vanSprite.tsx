// Blender-rendered vans (video/blender/van.py) placed in stage units. Each render is true isometric
// at the stage's angle, and its anchor pixel is the van's corner (x, y, 0), so it drops in exactly
// where the drawn Van would be. Use inside the world's transformed <g>.
//
// The lettering is baked into the render, so a sprite is only used when the van's brand matches the
// one it was rendered with; anything else falls back to the drawn Van.
import { useEffect, useState } from 'react';
import { continueRender, delayRender, staticFile } from 'remotion';
import { P } from './iso';

const SPRITE = { size: 1600, anchor: [562.41, 675.89], ppu: 13.0639 };

/** Rendered sets: van-{name}-h{0|1}-p{0|1}-{day|night}-iso.png in public/stage. */
export const RENDERED: Record<string, { brand: string; phone: boolean }> = {
  ours: { brand: 'NORTHSIDE PLUMBING', phone: true },
  theirs: { brand: "DAVE'S PLUMBING", phone: false },
};

/** Holds the frame until the image has loaded (an SVG <image> isn't waited for on its own). */
function useLoaded(src: string) {
  const [handle] = useState(() => delayRender(`van sprite ${src}`));
  useEffect(() => {
    const img = new Image();
    const done = () => continueRender(handle);
    img.onload = done; img.onerror = done;
    img.src = src;
    if (img.complete) done();
  }, [src, handle]);
}

export function VanSprite({ x, y, file, opacity = 1 }: { x: number; y: number; file: string; opacity?: number }) {
  const src = staticFile(`stage/${file}`);
  useLoaded(src);
  const [px, py] = P(x, y, 0);
  const k = 1 / SPRITE.ppu;
  return <image href={src} x={px - SPRITE.anchor[0] * k} y={py - SPRITE.anchor[1] * k} width={SPRITE.size * k} height={SPRITE.size * k} opacity={opacity} />;
}

const clamp = (v: number) => Math.max(0, Math.min(1, v));

/**
 * A rendered van blended between its variants: night (0..1) crossfades the day and night lighting,
 * headlights (0..1) and phone (0..1) fade in the lit versions.
 */
export function RenderedVan({ name, x, y, night, headlights = 0, phone = 0 }: { name: string; x: number; y: number; night: number; headlights?: number; phone?: number }) {
  const n = clamp(night), h = clamp(headlights / 0.7), p = RENDERED[name]?.phone ? clamp(phone) : 0;
  const stack = (light: 'day' | 'night') => (
    <>
      <VanSprite x={x} y={y} file={`van-${name}-h0-p0-${light}-iso.png`} />
      {h > 0 && <VanSprite x={x} y={y} file={`van-${name}-h1-p0-${light}-iso.png`} opacity={h} />}
      {p > 0 && <VanSprite x={x} y={y} file={`van-${name}-h0-p1-${light}-iso.png`} opacity={p} />}
    </>
  );
  return (
    <g>
      {n < 1 && stack('day')}
      {n > 0 && <g opacity={n}>{stack('night')}</g>}
    </g>
  );
}
