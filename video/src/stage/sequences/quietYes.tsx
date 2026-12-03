// Sequence: a whole one-minute story about a quote that went quiet. Beats are roles, played in this
// order (each beat's id is its role):
//   hook      one of several openings (plan.opening), each a visual conflict the story then explains
//   problem   the customer's trouble at home: water spreads from the heater, the customer reacts
//   quote     the call, the van pulls up, the quote itself (large, readable)
//   yes       the couple agree; the quote folds into a paper plane and flies off to the owner
//   unseen    it reaches the van while he's under a sink: the yes lands on an unattended phone
//   rival     another plumber texts to check in; the customer replies; it goes in his calendar
//   misread   that night the owner stamps the quote with the wrong reason (the unread yes still waits)
//   tally     three accepted quotes pile up, combine into the total and leave for the competitor
//   reframe   the wrong stamp is struck out and corrected: no follow-up
//   fix       the same moment again with an automatic check-in; the customer replies
//   share     the plane lands on the owner's van this time; booked; the van leaves for the job
//
// Directing rules this sequence follows (the creative director gets the same rules, visual-plan.js):
// the neighbourhood is the foundation, but any object that carries the story (a phone, the quote, a
// calendar) is lifted out and shown large over the dimmed world; shots connect through recurring
// objects (the yes as a paper plane, the quote document, the phone) and every camera move has a
// purpose: follow the object, reveal information, establish scale, or show a consequence.
import type React from 'react';
import { aim, camAt, screen, type Cam, type Sfx, type StageSequence } from '../camera';
import { Mug, Owner, PhoneFlat, QuoteSheet, WaterHeater } from '../assets';
import { FLIGHT, HEATER, HOME, OURS, SHEET, SINK, TABLE, THEIRS, Town, WINDSHIELD, windowOf, type TownVan } from './town';
import { io, lin, out, settle, track, type Key } from '../iso';
import { Courier, life as lifeOf, type Leg } from '../behaviours';
import { look } from '../look';
import { Bubble, Tile } from '../overlay';
import { CalendarInsert, Chip, Dim, EndCard, PhoneInsert, QuoteDoc, QuoteStack } from '../inserts';
import { FPS, phrasesOf, type VisualPlan } from '../plan';

// ------------------------------------------------------------------ camera framings

export const anchors: Record<string, Cam> = {
  van: aim(OURS.x + 48, OURS.y + 14, 20, 4.0),
  vanClose: aim(OURS.x + 56, OURS.y + 16, 22, 5.2),
  heater: aim(HEATER.x - 10, HEATER.y + 36, 22, 6.2),
  valve: aim(HEATER.x + 6, HEATER.y + 14, 8, 11),
  house: aim(HOME.x + 110, HOME.y + 120, 20, 2.2),
  sheet: aim(SHEET.x + 11, SHEET.y + 14, SHEET.z, 10.5),
  table: aim(TABLE.x + 26, TABLE.y + 10, 34, 4.1),
  tableClose: aim(TABLE.x + 27, TABLE.y + 12, 32, 4.6),
  town: aim(-40, 150, 70, 0.95),
  lane: aim(60, 150, 24, 2.0),
  job: aim(SINK.x + 52, SINK.y + 50, 18, 4.6),
  street: aim(250, 238, 22, 2.6),
  samAlone: aim(OURS.x + 52, OURS.y + 12, 24, 3.4),
  road: aim(560, 240, 20, 2.2),
};

/** The beats this sequence plays, in order. */
const ROLES = ['hook', 'problem', 'quote', 'yes', 'unseen', 'rival', 'misread', 'tally', 'reframe', 'fix', 'share'] as const;
/** Openings the hook beat can play (plan.opening). */
export const OPENINGS = ['owner-alone', 'unseen-yes', 'misread', 'outpaced'] as const;
/** Spoken words the choreography hangs on (cue name → "beatId:word" in the plan). */
const CUES = ['leak', 'call', 'quoted', 'ask', 'yes', 'wait', 'busy', 'unseen', 'texts', 'check', 'book', 'marks', 'one', 'two', 'three', 'combine', 'went', 'silence', 'checkin', 'after', 'send'] as const;
/** Names, messages and labels the plan's cast must supply. */
const CAST = ['business', 'owner', 'competitor', 'competitorName', 'customer', 'partner', 'ask', 'yes', 'accept', 'checkIn', 'booked', 'bookedDay', 'reply', 'quoteRef', 'lostReason', 'realReason', 'agency', 'endLine', 'endAction'] as const;

type Role = (typeof ROLES)[number];

function cues(raw: Record<string, number>) {
  const c = Object.fromEntries(CUES.map((k) => [k, raw[k] ?? 0])) as Record<(typeof CUES)[number], number>;
  const s = Object.fromEntries(ROLES.map((r) => [r, raw[`${r}.start`] ?? 0])) as Record<Role, number>;
  const e = Object.fromEntries(ROLES.map((r) => [r, raw[`${r}.end`] ?? 0])) as Record<Role, number>;
  return {
    ...c, s, e, end: raw.end,
    fold: c.yes + 6, launch: c.wait - 2, land: c.unseen - 4, steal: e.rival - 24,
    relaunch: s.share + 4, home: s.share + 50, depart: s.share + 128,
  };
}

const clampX = (x: number) => Math.max(230, Math.min(850, x));
const clampY = (y: number) => Math.max(240, Math.min(1640, y));

function frame(t: number, plan: VisualPlan, raw: Record<string, number>) {
  const c = cues(raw);
  const { s, e } = c;
  const cast = plan.cast;
  const opening = String(plan.opening || 'owner-alone');
  const items = plan.quote?.items || [];
  const job = plan.quote?.job || '';
  const total = items.reduce((n, [, v]) => n + v, 0);
  const itemsTxt = items.map(([a, n]) => [a, `$${n.toLocaleString('en-US')}`] as [string, string]);
  const time = cast.booked.split('·').pop()?.trim() || '';
  const life = (a: number, b: number) => lifeOf(t, a, b);
  // the hook's own phrase starts; each opening turns on its last sentence
  const hookBeat = plan.beats.find((b) => b.id === 'hook');
  const hp = hookBeat ? phrasesOf(hookBeat).map((p) => s.hook + Math.round(p.at * FPS)) : [s.hook];
  const turn = hp[hp.length - 1];

  // ---------------------------------------------------------------- camera
  // cuts are two keys a frame apart; moves follow the plane, reveal, or step back to show scale
  const cut = (at: number, from: Cam, to: Cam): Key<Cam>[] => [{ at: at - 1, v: from, ease: 'lin' }, { at, v: to, ease: 'lin' }];
  const hookEnd = opening === 'owner-alone' ? anchors.street : opening === 'misread' ? { ...anchors.samAlone, zoom: 3.8 } : anchors.street;
  const hookStart = opening === 'owner-alone' ? anchors.vanClose : opening === 'misread' ? anchors.samAlone : { ...anchors.street, zoom: 2.3 };
  const heaterOut = { ...anchors.heater, zoom: 5.4 };
  const keys: Key<Cam>[] = [
    { at: s.hook, v: hookStart },
    { at: e.hook - 1, v: hookEnd },
    // the problem: close on the dripping valve, then pull back to show the water and who sees it
    ...cut(s.problem, hookEnd, anchors.valve),
    { at: s.problem + 18, v: anchors.valve },
    { at: c.leak + 6, v: anchors.heater },
    { at: e.problem - 1, v: heaterOut },
    // the quote: the van pulls up (establish), the quote fills the frame, then shrinks onto the table
    ...cut(s.quote, heaterOut, anchors.house),
    { at: c.quoted, v: { ...anchors.house, zoom: 2.6 } },
    { at: c.quoted + 40, v: anchors.sheet },
    { at: c.yes - 12, v: anchors.table },
    { at: c.launch + 2, v: anchors.tableClose, ease: 'out' },
    // follow the plane across town, past the job, to the van
    { at: c.launch + 40, v: anchors.town },
    { at: c.busy + 2, v: anchors.job },
    { at: c.land + 4, v: anchors.van },
    { at: s.rival + 6, v: { ...anchors.van, zoom: 4.1 } },
    { at: c.steal + 4, v: anchors.street },
    { at: e.rival - 1, v: { ...anchors.street, zoom: 2.7 } },
    ...cut(s.misread, { ...anchors.street, zoom: 2.7 }, anchors.samAlone),
    { at: e.misread - 1, v: { ...anchors.samAlone, zoom: 3.8 } },
    // the losses: down the lane to the van that collected them
    { at: s.tally + 24, v: anchors.lane },
    { at: e.reframe - 1, v: { ...anchors.lane, zoom: 2.2 } },
    // the fix: back to the job (he's still busy), then follow the reply out of the kitchen
    ...cut(s.fix, { ...anchors.lane, zoom: 2.2 }, anchors.job),
    { at: c.relaunch - 16, v: { ...anchors.job, zoom: 4.9 } },
    ...cut(c.relaunch - 15, { ...anchors.job, zoom: 4.9 }, anchors.tableClose),
    { at: c.relaunch + 2, v: anchors.tableClose },
    { at: c.relaunch + 32, v: anchors.town },
    { at: c.home + 4, v: anchors.van },
    { at: c.depart, v: anchors.vanClose },
    { at: c.end, v: anchors.road },
  ];
  const cam = camAt(keys, t);

  // time passes: the hook's own hour, Monday night, Tuesday, Wednesday night, the working day,
  // Thursday night; then daylight again for the version where the check-in goes out
  const hookNight = opening === 'outpaced' || opening === 'unseen-yes' ? 0.12 : 1;
  const night = track([
    { at: s.hook, v: hookNight }, { at: s.problem - 1, v: hookNight, ease: 'lin' }, { at: s.problem, v: 1, ease: 'lin' },
    { at: s.quote - 1, v: 1, ease: 'lin' }, { at: s.quote, v: 0.08, ease: 'lin' },
    { at: s.yes - 1, v: 0.08 }, { at: s.yes + 10, v: 1 }, { at: c.launch + 4, v: 1 }, { at: s.unseen + 26, v: 0.06 },
    { at: c.book - 10, v: 0.06 }, { at: s.misread - 1, v: 0.82 }, { at: s.misread, v: 1, ease: 'lin' },
    { at: s.fix - 1, v: 1 }, { at: s.fix, v: 0.1, ease: 'lin' }, { at: c.end, v: 0.2 },
  ], t);
  const L = look(night);

  // ---------------------------------------------------------------- vans
  const oursX = t >= s.quote && t < s.yes
    ? track([{ at: s.quote, v: -900 }, { at: s.quote + 42, v: HOME.x + 70, ease: 'out' }], t)
    : t >= c.depart ? track([{ at: c.depart, v: OURS.x }, { at: c.end, v: OURS.x + 520, ease: 'in' }], t) : OURS.x;
  const theirsX = t >= s.rival - 2 && t < s.misread
    ? track([{ at: s.rival - 2, v: -640 }, { at: s.rival + 34, v: THEIRS.stop, ease: 'out' }], t)
    : THEIRS.stop;
  const showTheirs = (t >= s.rival - 2 && t < s.fix) || (opening === 'outpaced' && t < s.problem);
  const vans: TownVan[] = [
    { key: 'ours', x: oursX, y: OURS.y, body: '#e4e1da', brand: cast.business.toUpperCase(), sub: 'HEATING · DRAINS · REPAIRS', turn: oursX / 6.6,
      phone: (t >= c.land && t < s.misread) || (t >= c.home - 4 && t < c.depart) || (t < s.problem && opening !== 'misread') ? 1 : 0,
      headlights: (t >= s.quote && t < s.quote + 42) || t >= c.depart ? 0.7 : 0 },
  ];
  if (showTheirs) vans.push({ key: 'theirs', x: theirsX, y: THEIRS.y, body: '#5d6670', brand: cast.competitor.toUpperCase(), sub: 'LICENSED PLUMBER', headlights: L.night > 0.4 ? 1 : 0, turn: theirsX / 6.6 });
  // Sam: by his van (the night openings, that night, the ending) or under a sink across town
  const ownerByVan = (t < s.problem && (opening === 'owner-alone' || opening === 'misread')) || (t >= s.misread && t < s.fix) || (t >= c.home - 10 && t < c.depart);

  // ---------------------------------------------------------------- the kitchen
  const sheetOn = t >= c.quoted + 30 && t < c.fold + 6;
  const custPhone = Math.max(lin(t, c.yes - 8, c.yes - 4) * (1 - lin(t, c.wait, c.wait + 20)), t >= c.relaunch - 40 && t < c.relaunch ? 1 : 0);
  const leak = t >= s.problem && t < s.quote ? lin(t, s.problem + 2, e.problem - 10) : 0;
  const world = (
    <Town t={t} L={L} vans={vans} owner={ownerByVan ? { phone: t >= s.misread && t < s.tally ? 1 : 0 } : null} atJob={!ownerByVan && t < c.depart}
      lift={{ 5: t >= s.problem && t < s.quote ? 1 : 0 }}
      home={<>
        <WaterHeater x={HEATER.x} y={HEATER.y} L={L} t={t} leak={leak} />
        {t >= s.problem && t < s.quote && <Owner x={HEATER.x + 2} y={HEATER.y + 82} shirt="#8f979f" alarm={io(t, c.leak - 4, c.leak + 6)} />}
      </>}
      table={<>
        <PhoneFlat x={TABLE.x + 3} y={TABLE.y + 3} z={26.1} lit={lin(t, c.ask - 4, c.ask) * (1 - lin(t, c.wait, c.wait + 20))} />
        <PhoneFlat x={TABLE.x + 46} y={TABLE.y + 4} z={26.1} lit={custPhone} />
        {sheetOn && <QuoteSheet {...SHEET} L={L} business={cast.business} job={job} items={itemsTxt} total={`$${total.toLocaleString('en-US')}`} stamp={out(t, c.yes, c.yes + 8)} />}
        <Mug x={TABLE.x + 6} y={TABLE.y + 28} z={26} />
        <Mug x={TABLE.x + 49} y={TABLE.y + 30} z={26} c="#9aa3a9" />
      </>} />
  );

  // ---------------------------------------------------------------- the yes, as a paper plane
  const sheet = ([[0, 0], [22, 0], [22, 28], [0, 28]] as [number, number][]).map(([u, v]) => [SHEET.x + u, SHEET.y + v, SHEET.z] as [number, number, number]);
  const legs: Leg[] = [
    { kind: 'fold', from: c.fold, to: c.launch, sheet, at: [SHEET.x + 11, SHEET.y + 14, 27] },
    { kind: 'fly', from: c.launch, to: c.land, path: FLIGHT, progress: [{ at: c.launch, v: 0 }, { at: s.unseen + 8, v: 0.5 }, { at: c.busy + 8, v: 0.74, ease: 'lin' }, { at: c.land, v: 1, ease: 'out' }] },
    { kind: 'rest', from: c.land, to: c.steal, at: WINDSHIELD, heading: -0.42 },
    // once he's booked, the yes leaves Sam's windshield for the van that asked
    { kind: 'hop', from: c.steal, to: c.steal + 26, a: WINDSHIELD, b: windowOf(THEIRS.stop), lift: 46, vanish: true },
    // the version with a check-in: the reply folds out of the same table and flies the same route
    { kind: 'fold', from: c.relaunch - 10, to: c.relaunch, sheet, at: [SHEET.x + 11, SHEET.y + 14, 27] },
    { kind: 'fly', from: c.relaunch, to: c.home, path: FLIGHT, progress: [{ at: c.relaunch, v: 0 }, { at: c.home, v: 1, ease: 'out' }] },
    { kind: 'rest', from: c.home, to: c.home + 16, at: WINDSHIELD, heading: -0.42 },
  ];
  // larger than before: the plane is the story's object, it should read at any zoom
  const size = Math.max(52, Math.min(104, 19 * cam.zoom));
  const plane = <Courier t={t} cam={cam} legs={legs} size={size} />;

  // ---------------------------------------------------------------- the openings
  const ws = screen(cam, ...WINDSHIELD);
  const jobAt = screen(cam, SINK.x + 56, SINK.y + 34, 30);
  let hook: React.ReactNode = null;
  let hookDim = 0;
  if (t < s.problem + 2) {
    if (opening === 'owner-alone') {
      const hookLegs: Leg[] = [0, 1, 2].map((i) => ({ kind: 'hop', from: s.hook + 8 + i * 22, to: s.hook + 60 + i * 22, a: [OURS.x + 120 - i * 30, OURS.y + 70 + i * 10, 70], b: [OURS.x - 260 + i * 200, OURS.y - 160 + i * 40, 140], lift: 60, vanish: true }));
      hook = hookLegs.map((l, i) => <Courier key={`h${i}`} t={t} cam={cam} legs={[l]} size={size * 0.8} />);
    } else if (opening === 'unseen-yes') {
      // close on the customer saying yes; then the same yes on the plumber's locked phone, which
      // shrinks back to where it really is: on the dashboard of a van nobody is in
      const a = life(s.hook, turn - 6);
      const shrink = io(t, e.hook - 22, e.hook - 2);
      const b = t >= turn - 4 ? Math.min(settle(t, turn - 4, 10), 1) * (1 - lin(t, e.hook - 4, e.hook + 2)) : 0;
      hookDim = Math.max(a, b * (1 - shrink));
      hook = (
        <>
          <PhoneInsert p={a} t={t} title={cast.owner} sub={cast.business} messages={[
            { text: `${job}: $${total.toLocaleString('en-US')}. Let me know!`, side: 'in', at: s.hook + 2 },
            { text: cast.accept, side: 'out', at: hp[0] + 22, accent: true },
          ]} />
          <PhoneInsert p={b} t={t} locked x={540 + (ws[0] - 540) * shrink} y={520 + (ws[1] - 80 - 520) * shrink} scale={0.92 - 0.78 * shrink}
            notification={{ from: cast.customer, text: cast.accept, at: turn + 2, accent: true }} />
          <Chip x={clampX(jobAt[0])} y={clampY(jobAt[1] - 70)} p={life(e.hook - 16, e.hook + 4)} text={`${cast.owner}: under a sink`} />
          <Chip x={clampX(ws[0])} y={clampY(ws[1] + 110)} p={life(e.hook - 12, e.hook + 4)} text="Phone: in the van" />
        </>
      );
    } else if (opening === 'misread') {
      // close on the wrong stamp; "here's what actually happened" sends the quote back in time
      const p = life(s.hook + 2, turn + 6);
      hookDim = p;
      hook = <QuoteDoc p={p} t={t} business={cast.business} job={job} items={items} total={total} refNo={cast.quoteRef} lostStamp={{ text: cast.lostReason, at: hp[1] ?? s.hook + 30 }} tilt={-2 - 12 * lin(t, turn, turn + 12)} />;
    } else if (opening === 'outpaced') {
      // his quote goes out; then someone else's follow-up lands on the customer's phone
      const a = life(s.hook + 2, turn - 4);
      const b = t >= turn - 4 ? Math.min(settle(t, turn - 4, 10), 1) * (1 - lin(t, e.hook - 4, e.hook + 2)) : 0;
      hookDim = Math.max(a, b);
      hook = (
        <>
          <QuoteDoc p={a} t={t} business={cast.business} job={job} items={items} total={total} refNo={cast.quoteRef} tilt={-2 - 6 * lin(t, turn - 10, turn)} />
          <Chip x={540} y={1300} p={life(s.hook + 12, turn - 4)} text={`Sent by ${cast.owner} · Tuesday`} />
          <PhoneInsert p={b} t={t} title={cast.competitorName} sub={cast.competitor} messages={[{ text: cast.checkIn, side: 'in', at: turn + 10, from: cast.competitorName }]} typingAt={[turn + 34, e.hook + 2]} />
        </>
      );
    }
  }

  // ---------------------------------------------------------------- inserts through the story
  const ownerTop = screen(cam, OURS.x + 86, OURS.y + 18, 44);
  const vanTop = screen(cam, OURS.x + 40, OURS.y + 14, 54);
  const theirsTop = screen(cam, THEIRS.stop + 30, THEIRS.y + 16, 46);
  const askAt = screen(cam, TABLE.x + 16, TABLE.y - 6, 52);
  const yesAt = screen(cam, TABLE.x + 40, TABLE.y - 6, 52);
  const lift = out(t, c.yes - 4, c.yes + 4) * 190;
  const sheetAt = screen(cam, SHEET.x + 11, SHEET.y + 14, SHEET.z);

  // the call (as a message thread), then the quote itself, which shrinks onto the kitchen table
  const callP = life(s.quote + 2, c.quoted - 30);
  const docIn = c.quoted - 24, docOut = c.quoted + 40;
  const docShrink = io(t, docOut - 16, docOut);
  const quoteP = t >= docIn && t < docOut + 1 ? Math.min(settle(t, docIn, 12), 1) * (1 - lin(t, docOut - 2, docOut)) : 0;
  const quoteDoc = quoteP > 0 ? (
    <QuoteDoc p={Math.max(0.3, quoteP)} t={t} x={540 + (sheetAt[0] - 540) * docShrink} y={560 + (sheetAt[1] - 380 - 560) * docShrink} business={cast.business} job={job} items={items} total={total} refNo={cast.quoteRef} />
  ) : null;
  const quoteDim = Math.max(callP, quoteP * (1 - docShrink));

  // the yes reaches an unattended phone
  const unattended = life(c.unseen - 2, e.unseen - 2);
  // the competitor's follow-up, the customer's reply, his calendar
  const rivalPhone = life(c.texts - 8, c.book - 2);
  const rivalCal = life(c.book - 2, c.steal - 2);
  // that night: the wrong reason, while the yes sits unread
  const misreadDoc = life(s.misread + 10, e.misread - 4);
  // the losses pile up and leave for the competitor
  const stackCards = (plan.tally?.cards || []).map((card, i) => ({ ...card, at: [c.one, c.two, c.three][i] ?? c.three }));
  const stackOn = t >= s.tally && t < e.tally + 4;
  const stackDim = stackOn ? lin(t, s.tally, s.tally + 10) * (1 - lin(t, c.went + 30, e.tally)) * 0.8 : 0;
  // the reframe: the same quote, the wrong reason struck out
  const reframeDoc = life(s.reframe + 2, e.reframe - 4);
  // the fix: an automatic check-in on the customer's phone, and the reply
  const fixPhone = life(c.checkin - 10, c.relaunch - 18);
  const bookCal = life(c.home + 10, c.depart - 4);

  const dim = Math.max(hookDim, quoteDim, unattended * 0.8, rivalPhone, rivalCal, misreadDoc, stackDim, reframeDoc, fixPhone, bookCal);
  const stackLabel = `${stackCards.length} quiet yeses`;
  const avg = plan.tally?.each || 0;

  const overlay = (
    <>
      {/* the plane lives in the world: inserts sit above it */}
      {plane}
      <Dim p={dim} />
      {hook}
      <PhoneInsert p={callP} t={t} title={cast.owner} sub={cast.business} messages={[
        { text: `Our water heater is leaking. Can you quote a swap?`, side: 'out', at: s.quote + 6 },
        { text: 'I can come by Tuesday morning.', side: 'in', at: c.call + 16, from: cast.owner },
      ]} />
      {quoteDoc}
      <Bubble x={askAt[0] - 70} y={askAt[1] - 40 - lift} p={life(c.ask, c.fold + 4)} from={cast.partner} text={cast.ask} side="right" width={480} />
      <Bubble x={yesAt[0] + 90} y={yesAt[1] - 40} p={life(c.yes - 4, c.fold)} text={cast.yes} accent side="left" width={500} />
      <PhoneInsert p={unattended} t={t} locked scale={0.86} y={480} notification={{ from: cast.customer, text: cast.accept, at: c.unseen + 2, accent: true, stale: lin(t, e.unseen - 24, e.unseen - 6) }} unread={t >= e.unseen - 20 ? 1 : 0} />
      <Chip x={540} y={1360} p={life(c.unseen + 12, e.unseen - 2)} text="Nobody in the van" />
      <PhoneInsert p={rivalPhone} t={t} title={cast.competitorName} sub={cast.competitor} messages={[
        { text: cast.checkIn, side: 'in', at: c.texts + 2, from: cast.competitorName },
        { text: cast.reply, side: 'out', at: c.check + 14 },
      ]} />
      <CalendarInsert p={rivalCal} t={t} day={cast.bookedDay} at={c.book + 2} title={cast.competitor} time={time} />
      <QuoteDoc p={misreadDoc} t={t} business={cast.business} job={job} items={items} total={total} refNo={cast.quoteRef} lostStamp={{ text: cast.lostReason, at: c.marks }} />
      {/* the surprise that pays off later: his phone still holds the unread yes */}
      <Chip x={540} y={1500} p={life(c.marks + 10, e.misread - 4)} text={`${cast.owner}'s phone: 1 unread · Wednesday`} accent />
      {stackOn && <QuoteStack t={t} cards={stackCards} combineAt={c.combine} sendAt={c.went} sendEnd={c.went + 30} to={[clampX(theirsTop[0]), clampY(theirsTop[1] - 20)]} label={stackLabel} sub={`avg $${avg.toLocaleString('en-US')} a job`} at={[540, 760]} />}
      <Chip x={clampX(theirsTop[0])} y={clampY(theirsTop[1] - 120)} p={life(c.went + 22, e.tally + 2)} text={cast.competitor} />
      <QuoteDoc p={reframeDoc} t={t} business={cast.business} job={job} items={items} total={total} refNo={cast.quoteRef} lostStamp={{ text: cast.lostReason, at: s.reframe - 30 }} correction={{ text: cast.realReason, at: c.silence - 2 }} />
      <PhoneInsert p={fixPhone} t={t} title={cast.owner} sub={cast.business} messages={[
        { text: cast.checkIn, side: 'in', at: c.checkin, from: `${cast.business} · automatic` },
        { text: cast.reply, side: 'out', at: c.after - 4, accent: true },
      ]} />
      <CalendarInsert p={bookCal} t={t} day={cast.bookedDay} at={c.home + 16} title={cast.business} time={time} accent />
      <Tile x={vanTop[0]} y={vanTop[1] - 60} p={life(c.depart - 2, c.depart + 30)} title={cast.booked} sub="Booked" />
      <EndCard p={settle(t, c.end - 56, 12)} title={cast.agency} line={cast.endLine} action={cast.endAction} />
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
    const opening = String(plan.opening || 'owner-alone');
    const hook: [Sfx, number, number][] = opening === 'owner-alone'
      ? [['whoosh', s.hook + 10, 0.4], ['whoosh', s.hook + 32, 0.35], ['whoosh', s.hook + 54, 0.3]]
      : opening === 'misread' ? [['paper', s.hook + 2, 0.5], ['hit', s.hook + 34, 0.5]] : [['pop', s.hook + 26, 0.5], ['ding', s.hook + 64, 0.4]];
    return [
      ...hook,
      ['pop', s.quote + 6, 0.4], ['paper', c.quoted - 24, 0.6],
      ['pop', c.ask, 0.5], ['pop', c.yes - 4, 0.6], ['paper', c.fold, 0.7], ['whoosh', c.launch, 0.5], ['ding', c.unseen + 2, 0.35],
      ['pop', c.texts + 2, 0.5], ['pop', c.check + 14, 0.5], ['tick', c.book + 2, 0.5], ['whoosh', c.steal, 0.4],
      ['hit', c.marks, 0.5],
      ['paper', c.one, 0.5], ['paper', c.two, 0.5], ['paper', c.three, 0.5], ['whoosh', c.went, 0.5],
      ['tick', c.silence - 2, 0.5],
      ['pop', c.checkin, 0.5], ['pop', c.after - 4, 0.6], ['whoosh', c.relaunch, 0.5], ['ding', c.home + 16, 0.7], ['whoosh', c.depart, 0.35],
    ];
  },
};
