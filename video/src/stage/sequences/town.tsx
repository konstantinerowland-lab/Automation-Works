// The town every trade sequence plays in: the customer's home (a cutaway kitchen with a table),
// a job across town (a cutaway with a sink), the street between them, the business's van and any
// other vans. Sequences place things in it and move the camera; the layout itself stays put, so
// every story set here shares the same geography and objects stay recognisable from shot to shot.
import type React from 'react';
import { Cutaway, Ground, House, KitchenRun, KitchenTable, Owner, SinkJob, StreetLight, Tree, Van } from '../assets';
import type { Look } from '../look';
import { RENDERED, RenderedVan } from '../vanSprite';

export const HOME = { x: -430, y: 40, w: 200, d: 140 };
export const TABLE = { x: -352, y: 98 };
export const SHEET = { x: -340, y: 103, z: 26.1 };
export const HEATER = { x: -262, y: 52 };
export const JOB = { x: 200, y: 40, w: 200, d: 140 };
export const SINK = { x: 240, y: 44 };
export const OURS = { x: 268, y: 204 };
export const THEIRS = { y: 246, stop: 160 };
export const OWNER_SPOT = { x: OURS.x + 86, y: OURS.y + 18 };
export const WINDSHIELD: [number, number, number] = [OURS.x + 59, OURS.y + 15, 27];
/** The plane's flight from the kitchen table to the van's windshield, over the town and past the job. */
export const FLIGHT: [number, number, number][] = [
  [SHEET.x + 11, SHEET.y + 14, 42], [-300, 70, 120], [-80, 40, 205], [180, 50, 96], [292, 96, 56], [318, 160, 44], WINDSHIELD,
];
/** Where a van parked at x on the far lane takes something in through its window. */
export const windowOf = (x: number, y = THEIRS.y): [number, number, number] => [x + 58, y + 30, 27];

export const NORTH = [
  { x: -640, y: 56, w: 130, d: 104, seed: 3 }, { x: -190, y: 62, w: 112, d: 100, seed: 5 }, { x: -40, y: 50, w: 124, d: 112, seed: 8 },
  { x: 110, y: 70, w: 64, d: 92, seed: 11 }, { x: 440, y: 54, w: 126, d: 108, seed: 13 }, { x: 610, y: 60, w: 118, d: 102, seed: 17 },
];
export const SOUTH = [
  { x: -540, y: 314, w: 120, d: 100, seed: 21 }, { x: -360, y: 316, w: 116, d: 96, seed: 23 }, { x: -190, y: 312, w: 124, d: 104, seed: 29 },
  { x: -20, y: 318, w: 112, d: 98, seed: 31 }, { x: 150, y: 314, w: 120, d: 104, seed: 37 }, { x: 320, y: 316, w: 118, d: 98, seed: 41 },
  { x: 490, y: 312, w: 126, d: 104, seed: 43 },
];
const TREES: [number, number, number][] = [[-215, 172, 1.1], [-88, 176, 0.9], [96, 172, 1.2], [182, 160, 0.8], [420, 176, 1], [-460, 300, 1], [-245, 300, 1.15], [70, 302, 0.9], [285, 300, 1.1], [455, 302, 0.95]];
const LIGHTS = [-60, 130, 520];

export interface TownVan { key: string; x: number; y: number; body?: string; brand?: string; sub?: string; headlights?: number; turn?: number; phone?: number }

export interface TownProps {
  t: number;
  L: Look;
  /** Things on the kitchen table (sheet, phones, mugs). */
  table?: React.ReactNode;
  /** Other things in the customer's kitchen (a leaking heater). */
  home?: React.ReactNode;
  /** Vans on the street, drawn in order (the business's first). */
  vans: TownVan[];
  /** The business owner standing by the van (phone in hand), or null. */
  owner?: { phone: number } | null;
  /** The owner at work under the sink across town (default true). */
  atJob?: boolean;
  /** Houses (by seed) lifted out of a close-up so they don't block it, 0..1 (1 = gone). */
  lift?: Record<number, number>;
}

export function Town({ t, L, table, home, vans, owner, atJob = true, lift = {} }: TownProps) {
  const house = (h: (typeof NORTH)[number]) => (lift[h.seed] ?? 0) >= 1 ? null
    : <g key={h.seed} opacity={1 - (lift[h.seed] ?? 0)}><House {...h} L={L} /></g>;
  return (
    <g>
      <Ground L={L} />
      {NORTH.filter((h) => h.x < HOME.x).map((h) => <House key={h.seed} {...h} L={L} />)}
      <Cutaway {...HOME} L={L} windowAt={0.62}>
        <KitchenRun x={HOME.x + 2} y={HOME.y + 4} d={118} L={L} />
        {home}
        <KitchenTable x={TABLE.x} y={TABLE.y} L={L} people={['#b9b2a6', '#8f979f']}>{table}</KitchenTable>
      </Cutaway>
      {NORTH.filter((h) => h.x > HOME.x && h.x < JOB.x).map(house)}
      <Cutaway {...JOB} L={L} windowAt={0.25}>
        <SinkJob x={SINK.x} y={SINK.y} L={L} t={t} worker={atJob} />
      </Cutaway>
      {NORTH.filter((h) => h.x > JOB.x).map((h) => <House key={h.seed} {...h} L={L} />)}
      {TREES.filter(([, y]) => y < 200).map(([x, y, s]) => <Tree key={`${x}`} x={x} y={y} s={s} L={L} />)}
      {LIGHTS.map((x) => <StreetLight key={x} x={x} y={190} L={L} />)}
      {[...vans].sort((a, b) => a.y - b.y).map((v) => (
        v.body && RENDERED[v.body]
          ? <RenderedVan key={v.key} body={v.body} x={v.x} y={v.y} night={L.night} brand={v.brand} sub={v.sub} headlights={v.headlights} phone={v.phone} />
          : <Van key={v.key} x={v.x} y={v.y} L={L} body={v.body} brand={v.brand} sub={v.sub} headlights={v.headlights} wheelTurn={v.turn} phone={v.phone} />
      ))}
      {owner && <Owner x={OWNER_SPOT.x} y={OWNER_SPOT.y} phone={owner.phone} />}
      {TREES.filter(([, y]) => y > 200).map(([x, y, s]) => <Tree key={`${x}`} x={x} y={y} s={s} L={L} />)}
      {SOUTH.map((h) => <House key={h.seed} {...h} L={L} />)}
    </g>
  );
}
