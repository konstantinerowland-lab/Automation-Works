// Sequence: enquiry → quote → the customer says yes → silence → another provider checks in and
// gets the job. Reusable for any trade that quotes (plumber, roofer, electrician, landscaper): the
// plan supplies the names, the messages, the quote and the cues; this file owns the town, the
// camera framings, and how the objects behave.
//
// Recurring object: the customer's yes, as the quote folded into a paper plane (accent tick on it).
// It stays identifiable from the table to the business's van to whoever collects it.
import { aim, camAt, screen, type Cam, type StageSequence } from '../camera';
import { Mug, PhoneFlat, QuoteSheet } from '../assets';
import { FLIGHT, OURS, SHEET, SINK, TABLE, THEIRS, Town, WINDSHIELD } from './town';
import { lin, out, settle, track, type Key } from '../iso';
import { Courier, life as lifeOf, type Leg } from '../behaviours';
import { look } from '../look';
import { Bubble, Tile } from '../overlay';
import type { VisualPlan } from '../plan';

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
    <Town t={t} L={L} vans={[
      { key: 'ours', x: OURS.x, y: OURS.y, body: '#e4e1da', brand: cast.business.toUpperCase(), sub: 'HEATING · DRAINS · REPAIRS' },
      { key: 'theirs', x: theirsX, y: THEIRS.y, body: '#5d6670', brand: cast.competitor.toUpperCase(), sub: 'LICENSED PLUMBER', headlights: theirsLights, turn: theirsX / 6.6 },
    ]} table={<>
      <PhoneFlat x={TABLE.x + 3} y={TABLE.y + 3} z={26.1} lit={lin(t, c.ask - 4, c.ask) * (1 - lin(t, c.wait, c.wait + 20))} />
      <PhoneFlat x={TABLE.x + 46} y={TABLE.y + 4} z={26.1} lit={lin(t, c.yes - 8, c.yes - 4) * (1 - lin(t, c.wait, c.wait + 20))} />
      {t < c.fold + 6 && <QuoteSheet {...SHEET} L={L} business={cast.business} job={plan.quote?.job || ''} items={items} total={total} stamp={out(t, c.yes, c.yes + 8)} />}
      <Mug x={TABLE.x + 6} y={TABLE.y + 28} z={26} />
      <Mug x={TABLE.x + 49} y={TABLE.y + 30} z={26} c="#9aa3a9" />
    </>} />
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

