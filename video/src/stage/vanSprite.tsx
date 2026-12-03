// Blender-rendered vans (video/blender/van.py) placed in stage units. Each render is true isometric
// at the stage's angle, and its anchor pixel is the van's corner (x, y, 0), so it drops in exactly
// where the drawn Van would be. Use inside the world's transformed <g>.
//
// The renders have blank sides: the stage letters them (any business name, laid on the side panel
// in the same projection), and turns the near wheel hubs as the van rolls, so a moving van doesn't
// slide. Paint colours are rendered once each (RENDERED); any other colour falls back to the drawn Van.
import { useEffect, useState } from 'react';
import { continueRender, delayRender, staticFile } from 'remotion';
import { P, mix, onLeft } from './iso';

const SPRITE = { size: 1600, anchor: [562.41, 675.89], ppu: 13.0639 };

/** Paint → rendered set (van-{set}-h{0|1}-p{0|1}-{day|night}-iso.png in public/stage) and its lettering ink. */
export const RENDERED: Record<string, { set: string; phone: boolean; ink: string; inkNight: string }> = {
  '#e4e1da': { set: 'white', phone: true, ink: '#2c2d2f', inkNight: '#1f2125' },
  '#5d6670': { set: 'grey', phone: false, ink: '#e3e4e2', inkNight: '#9aa1aa' },
};

/** Holds the frame until the image has loaded (an SVG <image> isn't waited for on its own). */
function useLoaded(src: string) {
  const [handle] = useState(() => delayRender(`van sprite ${src}`));
  useEffect(() => {
    let done = false;
    const finish = () => { if (!done) { done = true; continueRender(handle); } };
    const img = new Image();
    img.onload = finish; img.onerror = finish;
    img.src = src;
    if (img.complete) finish();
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

/** Fits a line of lettering to the panel between the rear doors and the cab (about 46 units). */
const fit = (text: string, size: number, room: number) => Math.min(size, room / Math.max(1, text.length * 0.62));

/**
 * A rendered van blended between its variants: night (0..1) crossfades the day and night lighting,
 * headlights (0..1) and phone (0..1) fade in the lit versions. Brand and sub are lettered on the side.
 */
export function RenderedVan({ body, x, y, night, brand = '', sub = '', headlights = 0, phone = 0 }: {
  body: string; x: number; y: number; night: number; brand?: string; sub?: string; headlights?: number; phone?: number;
}) {
  const r = RENDERED[body];
  const n = clamp(night), h = clamp(headlights / 0.7), p = r.phone ? clamp(phone) : 0;
  const stack = (light: 'day' | 'night') => (
    <>
      <VanSprite x={x} y={y} file={`van-${r.set}-h0-p0-${light}-iso.png`} />
      {h > 0 && <VanSprite x={x} y={y} file={`van-${r.set}-h1-p0-${light}-iso.png`} opacity={h} />}
      {p > 0 && <VanSprite x={x} y={y} file={`van-${r.set}-h0-p1-${light}-iso.png`} opacity={p} />}
    </>
  );
  const ink = mix(r.ink, r.inkNight, n);
  // the near side is the plane y + 29 (the body runs 1 to 29 across); lettering sits just proud of it
  const side = y + 29.2;
  const brandSize = fit(brand, 3.4, 44), subSize = fit(sub, 1.6, 40);
  // rolling: the hub turns by distance / radius (radius 5.5 units)
  const spin = (x / 5.5) * (180 / Math.PI);
  return (
    <g>
      {n < 1 && stack('day')}
      {n > 0 && <g opacity={n}>{stack('night')}</g>}
      <g fontFamily="DM Sans" fontWeight={800} fill={ink} textAnchor="middle">
        {brand && <g transform={onLeft(x + 25.5, side, 23.5)}><text x={0} y={brandSize * 0.36} fontSize={brandSize} letterSpacing={0.1}>{brand}</text></g>}
        {sub && <g transform={onLeft(x + 25.5, side, 18.8)}><text x={0} y={subSize * 0.36} fontSize={subSize} fontWeight={600} letterSpacing={0.25} opacity={0.85}>{sub}</text></g>}
      </g>
      {[13.5, 58.5].map((u) => (
        <g key={u} transform={onLeft(x + u, y + 29.6, 5.5)}>
          <g transform={`rotate(${spin})`}>
            {[0, 72, 144, 216, 288].map((a) => (
              <line key={a} x1={0} y1={-1.15} x2={0} y2={-2.7} transform={`rotate(${a})`} stroke={mix('#5b5f64', '#2c2f33', n)} strokeWidth={0.55} strokeLinecap="round" />
            ))}
          </g>
        </g>
      ))}
    </g>
  );
}
