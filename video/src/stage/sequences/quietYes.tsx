// Sequence: a whole one-minute story about a quote that went quiet. Beats are roles, played in this
// order (each beat's id is its role):
//   hook      the owner alone by his van at night; yeses fly off past him (the question)
//   problem   the customer's trouble at home (a leaking water heater)
//   quote     the van pulls up; the quote lands on the kitchen table
//   yes       the couple agree; the quote folds into a paper plane and flies off
//   unseen    it reaches the van while the owner is on another job; nobody sees it
//   rival     a competitor checks in and the plane hops to his van; booked
//   misread   that night the owner marks the quote as lost on price
//   tally     it happened three times: three yeses fly to other vans, a running total
//   reframe   wide on the quiet town: it was silence, not price
//   fix       the automatic check-in goes out; the customer replies yes; the plane flies again
//   share     it lands on the owner's van this time: booked (the opening, resolved)
// Reusable for any trade that quotes: the plan supplies names, messages, the quote, the tally and
// the cues (spoken words the motion hangs on); this file owns the camera, the objects and timing.
// The recurring object is the customer's yes as a paper plane with an accent tick: the same object
// fails to land in the story and lands at the end.
import { aim, camAt, screen, type Cam, type StageSequence } from '../camera';
import { Mug, PhoneFlat, QuoteSheet, WaterHeater } from '../assets';
import { FLIGHT, HEATER, HOME, OURS, OWNER_SPOT, SHEET, SINK, SOUTH, TABLE, THEIRS, Town, WINDSHIELD, windowOf, type TownVan } from './town';
import { lin, out, settle, track, type Key } from '../iso';
import { Courier, life as lifeOf, type Leg } from '../behaviours';
import { look } from '../look';
import { Bubble, Counter, StampCard, Tile } from '../overlay';
import type { VisualPlan } from '../plan';

// ------------------------------------------------------------------ camera framings

const anchors: Record<string, Cam> = {
  van: aim(OURS.x + 48, OURS.y + 14, 20, 4.0),
  vanClose: aim(OURS.x + 56, OURS.y + 16, 22, 5.2),
  heater: aim(HEATER.x + 2, HEATER.y + 30, 24, 5.4),
  house: aim(HOME.x + 110, HOME.y + 120, 20, 2.2),
  sheet: aim(SHEET.x + 11, SHEET.y + 14, SHEET.z, 10.5),
  table: aim(TABLE.x + 26, TABLE.y + 10, 34, 4.1),
  tableClose: aim(TABLE.x + 27, TABLE.y + 12, 32, 4.6),
  town: aim(-40, 150, 70, 0.95),
  townWide: aim(-20, 170, 60, 0.72),
  lane: aim(40, 262, 24, 1.15),
  job: aim(SINK.x + 52, SINK.y + 60, 22, 3.1),
  street: aim(250, 238, 22, 2.6),
  samAlone: aim(OURS.x + 52, OURS.y + 12, 24, 3.2),
};

/** The beats this sequence plays, in order. */
const ROLES = ['hook', 'problem', 'quote', 'yes', 'unseen', 'rival', 'misread', 'tally', 'reframe', 'fix', 'share'] as const;
/** Spoken words the choreography hangs on (cue name → "beatId:word" in the plan). */
const CUES = ['leak', 'quoted', 'ask', 'yes', 'wait', 'busy', 'unseen', 'texts', 'check', 'book', 'marks', 'one', 'two', 'three', 'silence', 'checkin', 'send'] as const;
/** Names, messages and labels the plan's cast must supply. */
const CAST = ['business', 'competitor', 'competitorName', 'partner', 'ask', 'yes', 'checkIn', 'booked', 'reply', 'quoteRef', 'lostReason'] as const;

/** Rival vans parked along the far lane when the losses add up (other businesses that checked in). */
const OTHERS = [-440, -60, 420];
/** Customers' houses (front row) whose yeses go to those vans. */
const CUSTOMERS = [SOUTH[1], SOUTH[3], SOUTH[5]];

function cues(raw: Record<string, number>) {
  const c = Object.fromEntries(CUES.map((k) => [k, raw[k] ?? 0])) as Record<(typeof CUES)[number], number>;
  const s = Object.fromEntries(ROLES.map((r) => [r, raw[`${r}.start`] ?? 0])) as Record<(typeof ROLES)[number], number>;
  return { ...c, s, end: raw.end, fold: c.yes + 6, launch: c.wait - 2, land: c.unseen - 4, steal: c.check + 2, arrive: c.book - 3, reply: s.fix + 62, relaunch: s.fix + 84, home: s.share + 26 };
}

function frame(t: number, plan: VisualPlan, raw: Record<string, number>) {
  const c = cues(raw);
  const { s } = c;
  const cast = plan.cast;
  const items = (plan.quote?.items || []).map(([a, n]) => [a, `$${n.toLocaleString('en-US')}`] as [string, string]);
  const total = `$${(plan.quote?.items || []).reduce((n, [, v]) => n + v, 0).toLocaleString('en-US')}`;
  const tally = plan.tally || { count: 3, each: 0 };
  const hops = [c.one, c.two, c.three].map((at, i) => ({ from: at - 4, to: at + 22, house: CUSTOMERS[i], van: OTHERS[i] }));

  // ---------------------------------------------------------------- camera (cuts are two keys a frame apart)
  const cut = (at: number, from: Cam, to: Cam): Key<Cam>[] => [{ at: at - 1, v: from, ease: 'lin' }, { at, v: to, ease: 'lin' }];
  const keys: Key<Cam>[] = [
    { at: s.hook, v: anchors.vanClose },
    { at: s.problem - 1, v: anchors.street },
    ...cut(s.problem, anchors.street, anchors.heater),
    { at: s.quote - 1, v: { ...anchors.heater, zoom: 6.4 } },
    ...cut(s.quote, { ...anchors.heater, zoom: 6.4 }, anchors.house),
    { at: c.quoted - 16, v: { ...anchors.house, zoom: 2.4 } },
    { at: c.quoted + 4, v: anchors.sheet },
    { at: c.yes - 12, v: anchors.table },
    { at: c.launch + 2, v: anchors.tableClose, ease: 'out' },
    { at: c.launch + 40, v: anchors.town },
    { at: c.busy + 4, v: anchors.job },
    { at: c.land + 6, v: anchors.van },
    { at: s.rival + 6, v: { ...anchors.van, zoom: 4.1 } },
    { at: s.rival + 40, v: anchors.street },
    { at: s.misread - 1, v: { ...anchors.street, zoom: 2.7 } },
    ...cut(s.misread, { ...anchors.street, zoom: 2.7 }, anchors.samAlone),
    { at: s.tally - 1, v: { ...anchors.samAlone, zoom: 3.6 } },
    { at: s.tally + 26, v: anchors.lane },
    { at: s.reframe, v: { ...anchors.lane, zoom: 1.2 } },
    { at: s.fix - 1, v: anchors.townWide },
    ...cut(s.fix, anchors.townWide, anchors.van),
    { at: s.fix + 40, v: { ...anchors.van, zoom: 4.3 } },
    { at: s.fix + 56, v: anchors.tableClose },
    { at: c.relaunch + 40, v: anchors.town },
    { at: c.home + 6, v: anchors.van },
    { at: c.end, v: anchors.street },
  ];
  const cam = camAt(keys, t);

  // time passes: night (the hook), Monday night, Tuesday's visit, Wednesday night, the working
  // day, Thursday night, then daylight again for the version where the check-in goes out
  const night = track([
    { at: s.hook, v: 1 }, { at: s.quote - 1, v: 1, ease: 'lin' }, { at: s.quote, v: 0.08, ease: 'lin' },
    { at: s.yes - 1, v: 0.08 }, { at: s.yes + 10, v: 1 }, { at: c.launch + 4, v: 1 }, { at: s.unseen + 26, v: 0.06 },
    { at: c.book - 10, v: 0.06 }, { at: s.misread - 1, v: 0.82 }, { at: s.misread, v: 1, ease: 'lin' },
    { at: s.fix - 1, v: 1 }, { at: s.fix, v: 0.1, ease: 'lin' }, { at: c.end, v: 0.3 },
  ], t);
  const L = look(night);

  // ---------------------------------------------------------------- vans
  // ours: by the job at night (hook); pulls up at the customer's house (quote); back at the job
  const oursX = t < s.quote ? OURS.x : t < s.yes ? track([{ at: s.quote, v: -900 }, { at: s.quote + 42, v: HOME.x + 70, ease: 'out' }], t) : OURS.x;
  const theirsX = track([{ at: s.rival - 2, v: -640 }, { at: s.rival + 34, v: THEIRS.stop, ease: 'out' }, { at: c.arrive + 10, v: THEIRS.stop }, { at: s.misread - 6, v: 900, ease: 'io' }], t);
  const showOthers = t >= s.tally && t < s.fix;
  const lights = L.night > 0.4 ? 1 : 0;
  const phone = t >= s.fix + 6 && t < s.fix + 50 ? 1 : 0;
  const vans: TownVan[] = [
    { key: 'ours', x: oursX, y: OURS.y, body: '#e4e1da', brand: cast.business.toUpperCase(), sub: 'HEATING · DRAINS · REPAIRS', phone, turn: oursX / 6.6, headlights: t >= s.quote && t < s.quote + 42 ? 0.6 : 0 },
  ];
  if (t >= s.rival - 2 && t < s.misread) vans.push({ key: 'theirs', x: theirsX, y: THEIRS.y, body: '#5d6670', brand: cast.competitor.toUpperCase(), sub: 'LICENSED PLUMBER', headlights: lights, turn: theirsX / 6.6 });
  if (showOthers) OTHERS.forEach((x, i) => vans.push({ key: `o${i}`, x, y: THEIRS.y, body: ['#5d6670', '#6e6a62', '#4f5a52'][i] }));
  // Sam: by his van (hook, that night, the tally, the ending) or under a sink across town
  const atJob = (t >= s.yes && t < s.misread) || (t >= s.fix && t < c.home - 10);
  const owner = (t < s.problem) || (t >= s.misread && t < s.fix) || t >= c.home - 10 ? { phone: t >= s.misread && t < s.tally ? 1 : 0 } : null;

  // ---------------------------------------------------------------- the kitchen
  const sheetIn = out(t, c.quoted - 24, c.quoted - 6);
  const sheetOn = t >= c.quoted - 24 && t < c.fold + 6;
  const custPhone = Math.max(lin(t, c.yes - 8, c.yes - 4) * (1 - lin(t, c.wait, c.wait + 20)), t >= c.reply - 16 && t < c.relaunch ? 1 : 0);
  const world = (
    <Town t={t} L={L} vans={vans} owner={owner} atJob={atJob}
      home={<WaterHeater x={HEATER.x} y={HEATER.y} L={L} t={t} leak={t < s.quote ? lin(t, Math.min(c.leak - 20, s.problem + 8), s.quote) : 0} />}
      table={<>
        <PhoneFlat x={TABLE.x + 3} y={TABLE.y + 3} z={26.1} lit={lin(t, c.ask - 4, c.ask) * (1 - lin(t, c.wait, c.wait + 20))} />
        <PhoneFlat x={TABLE.x + 46} y={TABLE.y + 4} z={26.1} lit={custPhone} />
        {sheetOn && (
          <g opacity={sheetIn} transform={`translate(${(1 - sheetIn) * -26} ${(1 - sheetIn) * -10})`}>
            <QuoteSheet {...SHEET} L={L} business={cast.business} job={plan.quote?.job || ''} items={items} total={total} stamp={out(t, c.yes, c.yes + 8)} />
          </g>
        )}
        <Mug x={TABLE.x + 6} y={TABLE.y + 28} z={26} />
        <Mug x={TABLE.x + 49} y={TABLE.y + 30} z={26} c="#9aa3a9" />
      </>} />
  );

  // ---------------------------------------------------------------- the yes, as a paper plane
  const theirsWindow = windowOf(theirsX);
  const sheet = ([[0, 0], [22, 0], [22, 28], [0, 28]] as [number, number][]).map(([u, v]) => [SHEET.x + u, SHEET.y + v, SHEET.z] as [number, number, number]);
  const legs: Leg[] = [
    { kind: 'fold', from: c.fold, to: c.launch, sheet, at: [SHEET.x + 11, SHEET.y + 14, 27] },
    { kind: 'fly', from: c.launch, to: c.land, path: FLIGHT, progress: [{ at: c.launch, v: 0 }, { at: s.unseen + 8, v: 0.5 }, { at: c.busy + 8, v: 0.74, ease: 'lin' }, { at: c.land, v: 1, ease: 'out' }] },
    { kind: 'rest', from: c.land, to: c.steal, at: WINDSHIELD, heading: -0.42 },
    { kind: 'hop', from: c.steal, to: c.arrive + 6, a: WINDSHIELD, b: theirsWindow, lift: 46, vanish: true },
    // the version with a check-in: the reply flies the same route and stays
    { kind: 'fly', from: c.relaunch, to: c.home, path: FLIGHT, progress: [{ at: c.relaunch, v: 0 }, { at: c.home, v: 1, ease: 'out' }] },
    { kind: 'rest', from: c.home, to: c.home + 16, at: WINDSHIELD, heading: -0.42 },
  ];
  const size = Math.max(36, Math.min(80, 15 * cam.zoom));
  const plane = <Courier t={t} cam={cam} legs={legs} size={size} />;
  // the hook: yeses lift off past the owner and away, three of them
  const hookLegs: Leg[] = [0, 1, 2].map((i) => ({ kind: 'hop', from: s.hook + 8 + i * 22, to: s.hook + 60 + i * 22, a: [OURS.x + 120 - i * 30, OURS.y + 70 + i * 10, 70], b: [OURS.x - 260 + i * 200, OURS.y - 160 + i * 40, 140], lift: 60, vanish: true }));
  const hookPlanes = hookLegs.map((l, i) => <Courier key={`h${i}`} t={t} cam={cam} legs={[l]} size={size * 0.8} />);
  // the losses: one yes from each customer's house to another van
  const tallyPlanes = hops.map((h, i) => (
    <Courier key={`t${i}`} t={t} cam={cam} size={Math.max(46, size * 0.9)} legs={[{ kind: 'hop', from: h.from, to: h.to, a: [h.house.x + h.house.w / 2, h.house.y + h.house.d / 2, 64], b: windowOf(h.van), lift: 70, vanish: true }]} />
  ));
  const landed = hops.filter((h) => t >= h.to - 6).length;

  // ---------------------------------------------------------------- messages, records and totals
  const life = (a: number, b: number) => lifeOf(t, a, b);
  const askAt = screen(cam, TABLE.x + 16, TABLE.y - 6, 52);
  const yesAt = screen(cam, TABLE.x + 40, TABLE.y - 6, 52);
  const lift = out(t, c.yes - 4, c.yes + 4) * 190;
  const theirsTop = screen(cam, theirsX + 30, THEIRS.y + 16, 46);
  const tileAt = screen(cam, theirsX + 34, THEIRS.y + 14, 52);
  const oursTop = screen(cam, OURS.x + 34, OURS.y + 14, 52);
  const ownerTop = screen(cam, OWNER_SPOT.x, OWNER_SPOT.y, 44);
  const tallyP = t >= s.tally && t < s.fix ? Math.min(settle(t, hops[0].to - 6, 10), 1 - lin(t, s.fix - 8, s.fix)) : 0;

  const overlay = (
    <>
      {hookPlanes}
      <Bubble x={askAt[0] - 70} y={askAt[1] - 40 - lift} p={life(c.ask, c.fold + 4)} from={cast.partner} text={cast.ask} side="right" width={480} />
      <Bubble x={yesAt[0] + 90} y={yesAt[1] - 40} p={life(c.yes - 4, c.fold)} text={cast.yes} accent side="left" width={500} />
      <Bubble x={theirsTop[0] - 10} y={theirsTop[1] - 20} p={life(c.texts - 4, c.book - 2)} from={cast.competitorName} text={cast.checkIn} side="right" width={500} />
      <Tile x={tileAt[0]} y={tileAt[1] - 20} p={t < s.misread ? Math.min(settle(t, c.arrive + 2, 12), 1 - lin(t, c.arrive + 22, c.arrive + 32)) : 0} title={cast.booked} sub="Booked" />
      <StampCard x={ownerTop[0] - 120} y={ownerTop[1] - 40} p={life(s.misread + 6, s.tally - 2)} title={cast.quoteRef} sub={plan.quote?.job || 'Quote'} stamp={lin(t, c.marks - 2, c.marks + 8)} stampText={cast.lostReason} />
      {tallyPlanes}
      <Counter y={600} p={tallyP} value={landed * tally.each} label={`${landed} quiet ${landed === 1 ? 'yes' : 'yeses'}`} />
      <Bubble x={oursTop[0] - 60} y={oursTop[1] - 30} p={life(s.fix + 8, s.fix + 52)} from={`${cast.business} · automatic`} text={cast.checkIn} side="right" width={520} />
      <Bubble x={yesAt[0] + 90} y={yesAt[1] - 40} p={life(c.reply, c.relaunch + 6)} text={cast.reply} accent side="left" width={500} />
      {plane}
      <Tile x={oursTop[0]} y={oursTop[1] - 30} p={settle(t, c.home + 4, 12)} title={cast.booked} sub="Booked" />
    </>
  );
  return { world, overlay, cam, night };
}

export const quietYes: StageSequence = {
  anchors,
  cues: CUES,
  cast: CAST,
  roles: ROLES,
  frame,
  sfx: (plan, raw) => {
    const c = cues(raw);
    const { s } = c;
    return [
      ['whoosh', s.hook + 10, 0.4], ['whoosh', s.hook + 32, 0.35], ['whoosh', s.hook + 54, 0.3],
      ['paper', c.quoted - 22, 0.6],
      ['pop', c.ask, 0.5], ['pop', c.yes - 4, 0.6], ['paper', c.fold, 0.7], ['whoosh', c.launch, 0.5], ['tick', c.land, 0.5],
      ['pop', c.texts - 4, 0.5], ['whoosh', c.steal, 0.45], ['ding', c.arrive + 2, 0.6],
      ['hit', c.marks, 0.5],
      ['tick', c.one + 18, 0.5], ['tick', c.two + 18, 0.5], ['tick', c.three + 18, 0.5],
      ['pop', s.fix + 8, 0.5], ['pop', c.reply, 0.6], ['whoosh', c.relaunch, 0.5], ['ding', c.home + 4, 0.7],
    ];
  },
};
