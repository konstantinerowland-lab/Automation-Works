/**
 * Geometry of the Studio floor. Everything is in floor units (the SVG viewBox). Two layouts:
 * wide (2 rows of 4 rooms around a horizontal hallway) and narrow (2 columns of 4 rooms around a
 * vertical hallway, for phones). Agents walk room -> door -> hallway -> door -> room, never
 * through walls.
 */
import type { Video } from '../types';

export type RoomKey = 'ideas' | 'review1' | 'script' | 'compliance' | 'studio' | 'review2' | 'dock' | 'lab';
export type Loc = RoomKey | 'hall';
export interface Pt { x: number; y: number }

export const ROOMS: { key: RoomKey; title: string; sub: string; you?: boolean }[] = [
  { key: 'ideas', title: 'Strategy desk', sub: 'Strategist plans ideas' },
  { key: 'review1', title: 'Your review 1', sub: 'Confirm the idea', you: true },
  { key: 'script', title: 'Writers’ room', sub: 'Scripts and captions' },
  { key: 'compliance', title: 'Rules and shot check', sub: 'Rules, then every shot' },
  { key: 'studio', title: 'Recording and animation', sub: 'Voiceover, video, render' },
  { key: 'review2', title: 'Your review 2', sub: 'Confirm the finished video', you: true },
  { key: 'dock', title: 'Publishing dock', sub: 'Schedules each platform' },
  { key: 'lab', title: 'Results lab', sub: 'What’s working, lessons' },
];

export const HOME: Record<string, RoomKey> = { strategist: 'ideas', scriptwriter: 'script', compliance: 'compliance', producer: 'studio', publisher: 'dock', analyst: 'lab' };
export const STAGE_ROOM: Record<Video['stage'], RoomKey> = { idea_review: 'review1', script: 'script', compliance: 'compliance', produce: 'studio', qc: 'compliance', final_review: 'review2', scheduled: 'dock', posted: 'dock', rejected: 'ideas', failed: 'compliance' };
export const CARRY: Partial<Record<Video['stage'], string>> = { idea_review: 'idea', script: 'notes', compliance: 'script', produce: 'script', qc: 'video', final_review: 'video', scheduled: 'video' };

/** Furniture is drawn in a design box of this size, scaled uniformly into each room. */
export const DESIGN = { w: 235, h: 190 };

/** Spots inside the design box: where the agent works (behind the desk), where work is handed over, the tray of videos. */
export const SPOTS: Record<RoomKey, { seat: Pt; drop: Pt; tray: Pt }> = {
  ideas: { seat: { x: 165, y: 150 }, drop: { x: 60, y: 176 }, tray: { x: 30, y: 150 } },
  review1: { seat: { x: 117, y: 146 }, drop: { x: 198, y: 176 }, tray: { x: 200, y: 128 } },
  script: { seat: { x: 62, y: 146 }, drop: { x: 196, y: 178 }, tray: { x: 205, y: 150 } },
  compliance: { seat: { x: 125, y: 146 }, drop: { x: 34, y: 178 }, tray: { x: 30, y: 140 } },
  studio: { seat: { x: 167, y: 146 }, drop: { x: 54, y: 178 }, tray: { x: 30, y: 148 } },
  review2: { seat: { x: 117, y: 146 }, drop: { x: 36, y: 176 }, tray: { x: 34, y: 128 } },
  dock: { seat: { x: 62, y: 128 }, drop: { x: 160, y: 120 }, tray: { x: 200, y: 96 } },
  lab: { seat: { x: 177, y: 146 }, drop: { x: 54, y: 178 }, tray: { x: 30, y: 146 } },
};

export interface RoomBox { key: RoomKey; x: number; y: number; w: number; h: number; wall: number; door: Pt; inner: Pt; s: number; ox: number; oy: number; doorSide: 'top' | 'bottom' | 'left' | 'right' }

export interface Layout {
  narrow: boolean; W: number; H: number;
  rooms: Record<RoomKey, RoomBox>;
  /** The hallway's walking line: a horizontal y (wide) or a vertical x (narrow). */
  hall: { x0: number; y0: number; x1: number; y1: number; axis: number };
  coffee: Pt; cooler: Pt; plants: Pt[];
  speed: number;
}

function box(key: RoomKey, x: number, y: number, w: number, h: number, wall: number, doorSide: RoomBox['doorSide']): RoomBox {
  const s = Math.min(w / DESIGN.w, (h - wall) / DESIGN.h);
  const ox = x + (w - DESIGN.w * s) / 2;
  const oy = y + wall + (h - wall - DESIGN.h * s) / 2;
  const cx = x + w / 2, cy = y + h / 2;
  // Doors in the back wall sit to the right so the room's name has room on the left.
  const dx = x + w - 36;
  const door = doorSide === 'bottom' ? { x: cx, y: y + h } : doorSide === 'top' ? { x: dx, y } : doorSide === 'left' ? { x, y: cy } : { x: x + w, y: cy };
  const inner = doorSide === 'bottom' ? { x: cx, y: y + h - 16 } : doorSide === 'top' ? { x: dx, y: y + wall + 14 } : doorSide === 'left' ? { x: x + 18, y: cy + 20 } : { x: x + w - 18, y: cy + 20 };
  return { key, x, y, w, h, wall, door, inner, s, ox, oy, doorSide };
}

export const WIDE: Layout = (() => {
  const W = 1000, H = 640, rw = 235, gap = 10, top = 16, rh = 234, hallY0 = top + rh, hallY1 = 390;
  const col = (i: number) => 15 + i * (rw + gap);
  const top4: RoomKey[] = ['ideas', 'review1', 'script', 'compliance'];
  const bottom4: RoomKey[] = ['lab', 'dock', 'review2', 'studio'];
  const rooms = {} as Record<RoomKey, RoomBox>;
  top4.forEach((k, i) => { rooms[k] = box(k, col(i), top, rw, rh, 32, 'bottom'); });
  bottom4.forEach((k, i) => { rooms[k] = box(k, col(i), hallY1, rw, H - 12 - hallY1, 32, 'top'); });
  return {
    narrow: false, W, H, rooms,
    hall: { x0: 0, y0: hallY0, x1: W, y1: hallY1, axis: (hallY0 + hallY1) / 2 },
    coffee: { x: 255, y: 286 }, cooler: { x: 745, y: 286 }, plants: [{ x: 22, y: 270 }, { x: 978, y: 270 }, { x: 500, y: 372 }],
    speed: 230,
  };
})();

export const NARROW: Layout = (() => {
  const W = 400, rw = 160, rh = 215, step = 227, hallX0 = 168, hallX1 = 232;
  const row = (r: number) => 12 + r * step;
  const left: [RoomKey, number][] = [['ideas', 0], ['compliance', 1], ['studio', 2], ['lab', 3]];
  const right: [RoomKey, number][] = [['review1', 0], ['script', 1], ['review2', 2], ['dock', 3]];
  const rooms = {} as Record<RoomKey, RoomBox>;
  left.forEach(([k, r]) => { rooms[k] = box(k, 8, row(r), rw, rh, 26, 'right'); });
  right.forEach(([k, r]) => { rooms[k] = box(k, hallX1, row(r), rw, rh, 26, 'left'); });
  const H = row(4) - step + rh + 12;
  return {
    narrow: true, W, H, rooms,
    hall: { x0: hallX0, y0: 0, x1: hallX1, y1: H, axis: 200 },
    coffee: { x: 184, y: 240 }, cooler: { x: 216, y: 690 }, plants: [{ x: 186, y: 22 }, { x: 214, y: H - 16 }],
    speed: 250,
  };
})();

/** A point in the design box of a room -> floor units. */
export const at = (r: RoomBox, p: Pt): Pt => ({ x: r.ox + p.x * r.s, y: r.oy + p.y * r.s });
export const seatOf = (L: Layout, k: RoomKey) => at(L.rooms[k], SPOTS[k].seat);
export const dropOf = (L: Layout, k: RoomKey) => at(L.rooms[k], SPOTS[k].drop);
export const trayOf = (L: Layout, k: RoomKey) => at(L.rooms[k], SPOTS[k].tray);
export const hallSpot = (L: Layout, which: 'coffee' | 'cooler'): Pt => {
  const p = L[which];
  return L.narrow ? { x: L.hall.axis, y: p.y + 34 } : { x: p.x, y: p.y + 40 };
};

const onAxis = (L: Layout, p: Pt): Pt => (L.narrow ? { x: L.hall.axis, y: p.y } : { x: p.x, y: L.hall.axis });

/** Waypoints from one place to another through the doors and the hallway. */
export function route(L: Layout, fromLoc: Loc, from: Pt, toLoc: Loc, to: Pt): Pt[] {
  if (fromLoc === toLoc && fromLoc !== 'hall') return [to];
  const pts: Pt[] = [];
  if (fromLoc !== 'hall') {
    const r = L.rooms[fromLoc];
    pts.push(r.inner, r.door, onAxis(L, r.door));
  } else pts.push(onAxis(L, from));
  if (toLoc !== 'hall') {
    const r = L.rooms[toLoc];
    pts.push(onAxis(L, r.door), r.door, r.inner, to);
  } else pts.push(onAxis(L, to), to);
  return pts;
}
