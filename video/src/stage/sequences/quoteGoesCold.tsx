// Sequence: enquiry → quote → the customer says yes → silence → another provider checks in and
// gets the job. Reusable for any trade that quotes (plumber, roofer, electrician, landscaper): the
// plan supplies the names, the messages, the quote and the cues; this file owns the town, the
// camera framings, and how the objects behave.
//
// Recurring object: the customer's yes, as the quote folded into a paper plane (accent tick on it).
// It stays identifiable from the table to the business's van to whoever collects it.
import { aim, camAt, screen, type Cam, type StageSequence } from '../camera';
import { House, KitchenRun, KitchenTable, Mug, PhoneFlat, QuoteSheet, SinkJob, StreetLight, Tree, Van, Cutaway, Ground } from '../assets';
import { lin, out, settle, track, type Key } from '../iso';
import { Courier, life as lifeOf, type Leg } from '../behaviours';
import { look } from '../look';
import { Bubble, Tile } from '../overlay';
import type { VisualPlan } from '../plan';

// ------------------------------------------------------------------ layout (world units)

const HOME = { x: -430, y: 40, w: 200, d: 140 };
const TABLE = { x: -352, y: 98 };
const SHEET = { x: -340, y: 103, z: 26.1 };
const JOB = { x: 200, y: 40, w: 200, d: 140 };
const SINK = { x: 240, y: 44 };
const OURS = { x: 268, y: 204 };
const THEIRS = { y: 246, stop: 160 };
const WINDSHIELD: [number, number, number] = [OURS.x + 59, OURS.y + 15, 27];

const NORTH = [
  { x: -640, y: 56, w: 130, d: 104, seed: 3 }, { x: -190, y: 62, w: 112, d: 100, seed: 5 }, { x: -40, y: 50, w: 124, d: 112, seed: 8 },
  { x: 110, y: 70, w: 64, d: 92, seed: 11 }, { x: 440, y: 54, w: 126, d: 108, seed: 13 }, { x: 610, y: 60, w: 118, d: 102, seed: 17 },
];
const SOUTH = [
  { x: -540, y: 314, w: 120, d: 100, seed: 21 }, { x: -360, y: 316, w: 116, d: 96, seed: 23 }, { x: -190, y: 312, w: 124, d: 104, seed: 29 },
  { x: -20, y: 318, w: 112, d: 98, seed: 31 }, { x: 150, y: 314, w: 120, d: 104, seed: 37 }, { x: 320, y: 316, w: 118, d: 98, seed: 41 },
  { x: 490, y: 312, w: 126, d: 104, seed: 43 },
];
const TREES: [number, number, number][] = [[-215, 172, 1.1], [-88, 176, 0.9], [96, 172, 1.2], [182, 160, 0.8], [420, 176, 1], [-460, 300, 1], [-245, 300, 1.15], [70, 302, 0.9], [285, 300, 1.1], [455, 302, 0.95]];
const LIGHTS = [-60, 130, 520];

// ------------------------------------------------------------------ camera framings

const anchors: Record<string, Cam> = {
  sheet: aim(SHEET.x + 11, SHEET.y + 14, SHEET.z, 10.5),
  table: aim(TABLE.x + 26, TABLE.y + 10, 34, 4.1),
  tableClose: aim(TABLE.x + 27, TABLE.y + 12, 32, 4.6),
  town: aim(-40, 150, 70, 0.95),
  job: aim(SINK.x + 52, SINK.y + 60, 22, 3.1),
  van: aim(OURS.x + 48, OURS.y + 14, 20, 4.0),
  street: aim(250, 238, 22, 2.6),
  samAlone: aim(OURS.x + 40, OURS.y + 10, 22, 2.9),
};

/** The plane's flight from the table to the van windshield, over the town and past the job. */
const FLIGHT: [number, number, number][] = [
  [SHEET.x + 11, SHEET.y + 14, 42], [-300, 70, 120], [-80, 40, 205], [180, 50, 96], [292, 96, 56], [318, 160, 44], WINDSHIELD,
];

/** Spoken words the choreography hangs on (cue name → "beatId:word" in the plan). */
const CUES = ['ask', 'yes', 'wait', 'busy', 'unseen', 'rival', 'texts', 'check', 'book'] as const;
/** Names, messages and labels the plan's cast must supply. */
const CAST = ['business', 'competitor', 'competitorName', 'partner', 'ask', 'yes', 'checkIn', 'booked'] as const;

function cues(raw: Record<string, number>) {
  const c = Object.fromEntries(CUES.map((k) => [k, raw[k] ?? 0])) as Record<(typeof CUES)[number], number>;
  const A0 = raw['a.start'] ?? 0, B0 = raw['b.start'] ?? 0, C0 = raw['c.start'] ?? 0;
  return { ...c, A0, B0, C0, end: raw.end, fold: c.yes + 6, launch: c.wait - 2, land: c.unseen - 4, steal: c.check + 2, arrive: c.book - 3 };
}

function frame(t: number, plan: VisualPlan, raw: Record<string, number>) {
  const c = cues(raw);
  const cast = plan.cast;
  const items = (plan.quote?.items || []).map(([a, n]) => [a, `$${n.toLocaleString('en-US')}`] as [string, string]);
  const total = `$${(plan.quote?.items || []).reduce((n, [, v]) => n + v, 0).toLocaleString('en-US')}`;

  // camera: close on the quote → the table → follow the plane out to the town → the job → the van →
  // pull back to the street as the other van arrives → settle on our van, alone.
  const keys: Key<Cam>[] = [
    { at: c.A0, v: anchors.sheet },
    { at: c.A0 + 12, v: { ...anchors.sheet, zoom: 10 } },
    { at: c.yes - 12, v: anchors.table },
    { at: c.launch + 2, v: anchors.tableClose, ease: 'out' },
    { at: c.launch + 40, v: anchors.town },
    { at: c.busy + 4, v: anchors.job },
    { at: c.land + 6, v: anchors.van },
    { at: c.C0 + 6, v: { ...anchors.van, zoom: 4.1 } },
    { at: c.C0 + 40, v: anchors.street },
    { at: c.book + 6, v: { ...anchors.street, zoom: 2.7 } },
    { at: c.end, v: anchors.samAlone },
  ];
  const cam = camAt(keys, t);
  // time passes: the night of the yes, a working day, then that night again
  const night = track([{ at: c.A0, v: 1 }, { at: c.launch + 4, v: 1 }, { at: c.B0 + 26, v: 0.06 }, { at: c.book - 10, v: 0.06 }, { at: c.end, v: 0.82 }], t);
  const L = look(night);

  // the other van: arrives with "Thursday", leaves with the job
  const theirsX = track([{ at: c.C0 - 2, v: -640 }, { at: c.C0 + 34, v: THEIRS.stop, ease: 'out' }, { at: c.arrive + 10, v: THEIRS.stop }, { at: c.end - 6, v: 900, ease: 'io' }], t);
  const theirsLights = L.night > 0.4 ? 1 : 0;

  const world = (
    <g>
      <Ground L={L} />
      {NORTH.filter((h) => h.x < HOME.x).map((h) => <House key={h.seed} {...h} L={L} />)}
      <Cutaway {...HOME} L={L} windowAt={0.62}>
        <KitchenRun x={HOME.x + 2} y={HOME.y + 4} d={118} L={L} />
        <KitchenTable x={TABLE.x} y={TABLE.y} L={L} people={['#b9b2a6', '#8f979f']}>
          <PhoneFlat x={TABLE.x + 3} y={TABLE.y + 3} z={26.1} lit={lin(t, c.ask - 4, c.ask) * (1 - lin(t, c.wait, c.wait + 20))} />
          <PhoneFlat x={TABLE.x + 46} y={TABLE.y + 4} z={26.1} lit={lin(t, c.yes - 8, c.yes - 4) * (1 - lin(t, c.wait, c.wait + 20))} />
          {t < c.fold + 6 && <QuoteSheet {...SHEET} L={L} business={cast.business} job={plan.quote?.job || ''} items={items} total={total} stamp={out(t, c.yes, c.yes + 8)} />}
          <Mug x={TABLE.x + 6} y={TABLE.y + 28} z={26} />
          <Mug x={TABLE.x + 49} y={TABLE.y + 30} z={26} c="#9aa3a9" />
        </KitchenTable>
      </Cutaway>
      {NORTH.filter((h) => h.x > HOME.x && h.x < JOB.x).map((h) => <House key={h.seed} {...h} L={L} />)}
      <Cutaway {...JOB} L={L} windowAt={0.25}>
        <SinkJob x={SINK.x} y={SINK.y} L={L} t={t} />
      </Cutaway>
      {NORTH.filter((h) => h.x > JOB.x).map((h) => <House key={h.seed} {...h} L={L} />)}
      {TREES.filter(([, y]) => y < 200).map(([x, y, s]) => <Tree key={`${x}`} x={x} y={y} s={s} L={L} />)}
      {LIGHTS.map((x) => <StreetLight key={x} x={x} y={190} L={L} />)}
      <Van x={OURS.x} y={OURS.y} L={L} body="#e4e1da" brand={cast.business.toUpperCase()} sub="HEATING · DRAINS · REPAIRS" />
      <Van x={theirsX} y={THEIRS.y} L={L} body="#5d6670" brand={cast.competitor.toUpperCase()} sub="LICENSED PLUMBER" headlights={theirsLights} wheelTurn={theirsX / 6.6} />
      {TREES.filter(([, y]) => y > 200).map(([x, y, s]) => <Tree key={`${x}`} x={x} y={y} s={s} L={L} />)}
      {SOUTH.map((h) => <House key={h.seed} {...h} L={L} />)}
    </g>
  );

  // ---------------------------------------------------------------- the yes, as a paper plane
  const theirsWindow: [number, number, number] = [theirsX + 58, THEIRS.y + 30, 27];
  const sheet = ([[0, 0], [22, 0], [22, 28], [0, 28]] as [number, number][]).map(([u, v]) => [SHEET.x + u, SHEET.y + v, SHEET.z] as [number, number, number]);
  const legs: Leg[] = [
    { kind: 'fold', from: c.fold, to: c.launch, sheet, at: [SHEET.x + 11, SHEET.y + 14, 27] },
    { kind: 'fly', from: c.launch, to: c.land, path: FLIGHT, progress: [{ at: c.launch, v: 0 }, { at: c.B0 + 8, v: 0.5 }, { at: c.busy + 8, v: 0.74, ease: 'lin' }, { at: c.land, v: 1, ease: 'out' }] },
    { kind: 'rest', from: c.land, to: c.steal, at: WINDSHIELD, heading: -0.42 },
    { kind: 'hop', from: c.steal, to: c.arrive + 6, a: WINDSHIELD, b: theirsWindow, lift: 46, vanish: true },
  ];
  const plane = <Courier t={t} cam={cam} legs={legs} size={Math.max(36, Math.min(80, 15 * cam.zoom))} />;

  // ---------------------------------------------------------------- messages and the booking
  const life = (a: number, b: number) => lifeOf(t, a, b);
  const askAt = screen(cam, TABLE.x + 16, TABLE.y - 6, 52);
  const yesAt = screen(cam, TABLE.x + 40, TABLE.y - 6, 52);
  const lift = out(t, c.yes - 4, c.yes + 4) * 190;
  const theirsTop = screen(cam, theirsX + 30, THEIRS.y + 16, 46);
  const tileAt = screen(cam, theirsX + 34, THEIRS.y + 14, 52);

  const overlay = (
    <>
      <Bubble x={askAt[0] - 70} y={askAt[1] - 40 - lift} p={life(c.ask, c.fold + 4)} from={cast.partner} text={cast.ask} side="right" width={480} />
      <Bubble x={yesAt[0] + 90} y={yesAt[1] - 40} p={life(c.yes - 4, c.fold)} text={cast.yes} accent side="left" width={500} />
      <Bubble x={theirsTop[0] - 10} y={theirsTop[1] - 20} p={life(c.texts - 4, c.book - 2)} from={cast.competitorName} text={cast.checkIn} side="right" width={500} />
      <Tile x={tileAt[0]} y={tileAt[1] - 20} p={Math.min(settle(t, c.arrive + 2, 12), 1 - lin(t, c.arrive + 22, c.arrive + 32))} title={cast.booked} sub="Booked" />
      {plane}
    </>
  );
  return { world, overlay, cam, night };
}

export const quoteGoesCold: StageSequence = {
  anchors,
  cues: CUES,
  cast: CAST,
  frame,
  sfx: (plan, raw) => {
    const c = cues(raw);
    return [['pop', c.ask, 0.5], ['pop', c.yes - 4, 0.6], ['paper', c.fold, 0.7], ['whoosh', c.launch, 0.5], ['tick', c.land, 0.5], ['pop', c.texts - 4, 0.5], ['whoosh', c.steal, 0.45], ['ding', c.arrive + 2, 0.6]];
  },
};

