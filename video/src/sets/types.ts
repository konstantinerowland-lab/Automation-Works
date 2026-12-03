// A "set" is one drawn scene that shows exactly what a line of the story is about (a backyard dug up
// for a retaining wall, a kitchen ticket rail, a truck cab at night), in the same flat, muted look as
// the illustrated street in World.tsx. The scriptwriter picks a set for each scene from the catalog
// in lib/marketing/story-sets.js; the ids here must match it (scripts/test-marketing-story.mjs checks).
import type React from 'react';
import type { Kit, Pal, Tod } from '../World';

export interface SetProps {
  /** Frames since the scene started (for things that happen once: a door opening, a drip falling). */
  t: number;
  /** Frames since the video started (for loops that carry on across cuts: traffic, steam, people working). */
  frame: number;
  tod: Tod;
  pal: Pal;
  /** Clock time in hours (19.5 = 7:30 PM) when the script gives one. */
  hour?: number;
  /** The business's corner of the world: its name (kit.brand), vehicle, industry details. */
  kit: Kit;
  /** Something calls for attention in this scene: a phone ringing, mail arriving, a good result. */
  fx: 'ring' | 'pins' | 'mail' | 'glow' | '';
}

/** One framing of a set: the point (in the 1080 × 1920 drawing) at the middle of the screen, and the zoom. */
export interface SetShot { x: number; y: number; z: number; dx?: number; dz?: number }

export interface SetDef {
  id: string;
  /** Default time of day when the script names none. */
  tod?: Tod;
  /** 2 or 3 framings: a wide one first, then closer ones on the action. */
  shots: SetShot[];
  /** Draws the whole set inside a 1080 × 1920 <svg> (background from x -300 to 1380, y -400 to 2320). */
  Draw: (p: SetProps) => React.ReactElement;
}
