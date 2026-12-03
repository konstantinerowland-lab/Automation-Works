// Sequence: the quiet-yes story cut to about 40 seconds. It opens on the yes itself and never
// re-explains the setup; every beat moves the same objects forward (the customer's phone, Sam's
// phone in the van, the quote, a calendar) instead of returning to wide views of the street.
//   hook     the customer says yes on her phone; the same yes lands on a locked phone in an empty van
//   unseen   why: Sam is under a sink across town (the camera travels from him to the van)
//   rival    another plumber's van pulls up; his check-in, her reply, then his calendar
//   misread  that night Sam stamps the quote "too expensive" (his phone still holds the unread yes)
//   reframe  on the same quote, the wrong reason is struck out: silence
//   fix      two days after the quote, an automatic check-in lands; she replies yes
//   share    this time the yes reaches Sam: his phone, his calendar, the van leaves for the job
//   cta      the offer: comment FREE (Instagram) or the link in the profile, with the page it opens
import type React from 'react';
import { camAt, screen, type Cam, type Sfx, type StageSequence } from '../camera';
import { Mug, PhoneFlat } from '../assets';
import { FLIGHT, OURS, SINK, TABLE, THEIRS, Town, WINDSHIELD, type TownVan } from './town';
import { anchors } from './quietYes';
import { io, lin, settle, track, type Key } from '../iso';
import { Courier, life as lifeOf, type Leg } from '../behaviours';
import { ACCENT, look } from '../look';
import { Tile } from '../overlay';
import { CalendarInsert, Chip, Dim, PhoneInsert, QuoteDoc } from '../inserts';
import { FPS, phrasesOf, type VisualPlan } from '../plan';

const ROLES = ['hook', 'unseen', 'rival', 'misread', 'reframe', 'fix', 'share', 'cta'] as const;
const CUES = ['yes', 'sink', 'van', 'check', 'booked', 'marks', 'silence', 'checks', 'reaches', 'friday', 'comment', 'link'] as const;
const CAST = ['business', 'owner', 'competitor', 'competitorName', 'customer', 'accept', 'checkIn', 'booked', 'bookedDay', 'reply', 'quoteRef', 'lostReason', 'realReason', 'agency', 'ctaMode', 'ctaWord', 'linkHost', 'linkPath', 'linkTitle', 'linkSub', 'dmText'] as const;
type Role = (typeof ROLES)[number];

const font = 'DM Sans';
const display = 'Bricolage Grotesque';

function cues(raw: Record<string, number>) {
  const c = Object.fromEntries(CUES.map((k) => [k, raw[k] ?? 0])) as Record<(typeof CUES)[number], number>;
  const s = Object.fromEntries(ROLES.map((r) => [r, raw[`${r}.start`] ?? 0])) as Record<Role, number>;
  const e = Object.fromEntries(ROLES.map((r) => [r, raw[`${r}.end`] ?? 0])) as Record<Role, number>;
  return { ...c, s, e, end: raw.end, depart: e.share - 18 };
}

const clampX = (x: number) => Math.max(230, Math.min(850, x));
const clampY = (y: number) => Math.max(620, Math.min(1640, y));

/** The offer: what to do (comment the word, or the link in the profile) and the page it leads to. */
function Offer({ t, at, linkAt, mode, word, host, path, title, sub, dm, agency }: {
  t: number; at: number; linkAt: number; mode: string; word: string; host: string; path: string; title: string; sub: string; dm: string; agency: string;
}) {
  const a = Math.min(1.06, settle(t, at, 10));
  const b = t >= linkAt ? Math.min(1, settle(t, linkAt, 12)) : 0;
  if (a <= 0.001) return null;
  const comment = mode !== 'link';
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 600, display: 'flex', flexDirection: 'column', alignItems: 'center', fontFamily: font }}>
      {/* the action, large */}
      <div style={{ transform: `scale(${0.8 + 0.2 * a})`, opacity: Math.min(1, a * 2), display: 'flex', alignItems: 'center', gap: 22, background: ACCENT, color: '#fff', borderRadius: 999, padding: '26px 54px', boxShadow: `0 24px 60px rgba(0,0,0,0.55), 0 0 80px ${ACCENT}55` }}>
        {comment && <svg width="62" height="62" viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A2.5 2.5 0 0 1 4 13.5z" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round" /></svg>}
        <div style={{ fontFamily: display, fontSize: comment ? 92 : 76, fontWeight: 800, letterSpacing: -1, lineHeight: 1 }}>{comment ? <>COMMENT <span style={{ background: '#fff', color: ACCENT, borderRadius: 18, padding: '2px 18px' }}>{word}</span></> : 'LINK IN PROFILE'}</div>
      </div>
      {/* what arrives: a message with the booking link and a preview of the page it opens */}
      <div style={{ marginTop: 56, width: 840, opacity: Math.min(1, b * 2), transform: `translateY(${(1 - b) * 50}px)` }}>
        {comment && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 18 }}>
            <div style={{ width: 64, height: 64, borderRadius: 32, background: '#f4efe6', color: '#111214', fontFamily: display, fontWeight: 800, fontSize: 30, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>AW</div>
            <div style={{ color: '#d9dde2', fontSize: 30, fontWeight: 700 }}>{agency} <span style={{ color: '#8e939a', fontWeight: 600 }}>· sends you</span></div>
          </div>
        )}
        <div style={{ background: '#f4efe6', borderRadius: 34, padding: 30, boxShadow: '0 40px 90px rgba(0,0,0,0.7)' }}>
          {comment && <div style={{ fontSize: 34, fontWeight: 600, color: '#16171a', lineHeight: 1.3, marginBottom: 22 }}>{dm}</div>}
          <div style={{ background: '#111214', borderRadius: 24, overflow: 'hidden' }}>
            <div style={{ padding: '30px 34px 26px', borderBottom: `6px solid ${ACCENT}` }}>
              <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: 2, color: ACCENT }}>{sub.toUpperCase()}</div>
              <div style={{ fontFamily: display, fontSize: 50, fontWeight: 800, color: '#f4efe6', lineHeight: 1.05, marginTop: 10 }}>{title}</div>
            </div>
            <div style={{ padding: '20px 34px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 30, fontWeight: 700, color: '#d9dde2' }}>{host}<span style={{ color: '#8e939a' }}>{path}</span></div>
              <div style={{ background: ACCENT, color: '#fff', borderRadius: 999, padding: '10px 24px', fontSize: 26, fontWeight: 800 }}>Book</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function frame(t: number, plan: VisualPlan, raw: Record<string, number>) {
  const c = cues(raw);
  const { s, e } = c;
  const cast = plan.cast;
  const items = plan.quote?.items || [];
  const job = plan.quote?.job || '';
  const total = items.reduce((n, [, v]) => n + v, 0);
  const time = cast.booked.split('·').pop()?.trim() || '';
  const life = (a: number, b: number) => lifeOf(t, a, b);
  const hookBeat = plan.beats.find((b) => b.id === 'hook');
  const hp = hookBeat ? phrasesOf(hookBeat).map((p) => s.hook + Math.round(p.at * FPS)) : [s.hook];
  const turn = hp[hp.length - 1];

  // ---------------------------------------------------------------- camera
  const cut = (at: number, from: Cam, to: Cam): Key<Cam>[] => [{ at: at - 1, v: from, ease: 'lin' }, { at, v: to, ease: 'lin' }];
  const vanNear = { ...anchors.van, zoom: 4.4 };
  const keys: Key<Cam>[] = [
    // the yes in the kitchen, then the van nobody is in
    { at: s.hook, v: anchors.tableClose },
    ...cut(turn + 6, anchors.tableClose, anchors.vanClose),
    { at: e.hook - 1, v: { ...anchors.vanClose, zoom: 4.8 } },
    // why: from Sam under the sink, back across town to the van holding his phone
    ...cut(s.unseen, { ...anchors.vanClose, zoom: 4.8 }, anchors.job),
    { at: c.sink + 10, v: { ...anchors.job, zoom: 4.2 } },
    { at: c.van - 6, v: anchors.street, ease: 'io' },
    { at: e.unseen - 1, v: vanNear },
    // the next day: another van pulls up on the same street
    { at: s.rival + 4, v: anchors.street },
    { at: e.rival - 1, v: { ...anchors.street, zoom: 2.8 } },
    // that night, Sam by his van
    ...cut(s.misread, { ...anchors.street, zoom: 2.8 }, anchors.samAlone),
    { at: e.reframe - 1, v: { ...anchors.samAlone, zoom: 3.9 } },
    // the fix: he is still under a sink; the check-in goes out without him
    ...cut(s.fix, { ...anchors.samAlone, zoom: 3.9 }, anchors.job),
    { at: s.fix + 30, v: { ...anchors.job, zoom: 4.9 } },
    ...cut(s.fix + 31, { ...anchors.job, zoom: 4.9 }, anchors.tableClose),
    { at: e.fix - 1, v: anchors.tableClose },
    // the yes flies to Sam this time; follow it to the van, then the van leaves
    { at: s.share + 30, v: anchors.town },
    { at: c.reaches + 16, v: anchors.van },
    { at: c.depart, v: anchors.vanClose },
    { at: c.end, v: anchors.road },
  ];
  const cam = camAt(keys, t);

  // daylight for the yes and the next day; night when he misreads it; daylight again for the fix
  const night = track([
    { at: s.hook, v: 0.1 }, { at: s.rival - 1, v: 0.1 }, { at: e.rival - 8, v: 0.5 },
    { at: s.misread - 1, v: 0.6 }, { at: s.misread, v: 1, ease: 'lin' },
    { at: s.fix - 1, v: 1 }, { at: s.fix, v: 0.1, ease: 'lin' }, { at: c.end, v: 0.2 },
  ], t);
  const L = look(night);

  // ---------------------------------------------------------------- vans
  const oursX = t >= c.depart ? track([{ at: c.depart, v: OURS.x }, { at: c.end, v: OURS.x + 560, ease: 'in' }], t) : OURS.x;
  const theirsX = track([{ at: s.rival - 2, v: -640 }, { at: s.rival + 34, v: THEIRS.stop, ease: 'out' }], t);
  const showTheirs = t >= s.rival - 2 && t < s.fix;
  const ownerByVan = (t >= s.misread && t < s.fix) || (t >= c.reaches - 30 && t < c.depart);
  const vans: TownVan[] = [
    { key: 'ours', x: oursX, y: OURS.y, body: '#e4e1da', brand: cast.business.toUpperCase(), sub: 'HEATING · DRAINS · REPAIRS', turn: oursX / 6.6,
      // the unread yes glows on the dashboard until he's with the van at the end
      phone: t >= turn && t < s.fix ? 1 : t >= c.reaches - 4 && t < c.depart ? 1 : 0,
      headlights: t >= c.depart ? 0.7 : 0 },
  ];
  if (showTheirs) vans.push({ key: 'theirs', x: theirsX, y: THEIRS.y, body: '#5d6670', brand: cast.competitor.toUpperCase(), sub: 'LICENSED PLUMBER', headlights: t < s.rival + 34 ? 1 : 0, turn: theirsX / 6.6 });

  const custPhone = (t < turn) || (t >= s.fix + 31 && t < s.share + 10) ? 1 : 0;
  const world = (
    <Town t={t} L={L} vans={vans} owner={ownerByVan ? { phone: t >= c.reaches - 30 ? 1 : 0 } : null} atJob={!ownerByVan && t < c.depart}
      table={<>
        <PhoneFlat x={TABLE.x + 46} y={TABLE.y + 4} z={26.1} lit={custPhone} />
        <Mug x={TABLE.x + 6} y={TABLE.y + 28} z={26} />
        <Mug x={TABLE.x + 49} y={TABLE.y + 30} z={26} c="#9aa3a9" />
      </>} />
  );

  // ---------------------------------------------------------------- the yes, flying to Sam this time
  const legs: Leg[] = [
    { kind: 'fly', from: s.share + 2, to: c.reaches + 12, path: FLIGHT, progress: [{ at: s.share + 2, v: 0 }, { at: c.reaches + 12, v: 1, ease: 'out' }] },
    { kind: 'rest', from: c.reaches + 12, to: c.reaches + 26, at: WINDSHIELD, heading: -0.42 },
  ];
  const size = Math.max(52, Math.min(104, 19 * cam.zoom));
  const plane = <Courier t={t} cam={cam} legs={legs} size={size} />;

  // ---------------------------------------------------------------- inserts
  const ws = screen(cam, ...WINDSHIELD);
  const jobAt = screen(cam, SINK.x + 56, SINK.y + 34, 30);
  const vanTop = screen(cam, OURS.x + 40, OURS.y + 14, 54);
  // hook: on screen from the first frame (no fade-in), the yes is typed on the word "yes"
  const custP = t < turn + 6 ? 1 : 0;
  const shrink = io(t, e.hook - 24, e.hook - 2);
  const lockP = t >= turn + 6 ? Math.min(settle(t, turn + 6, 8), 1) * (1 - lin(t, e.hook - 4, e.hook + 2)) : 0;
  // rival: his check-in and her reply, then his calendar
  const rivalPhone = life(s.rival + 26, c.booked - 2);
  const rivalCal = life(c.booked - 2, e.rival - 2);
  // misread → reframe: one quote, stamped wrong, then corrected
  const doc = life(s.misread + 8, e.reframe - 2);
  // fix: the automatic check-in, and her reply
  const fixPhone = life(s.fix + 36, e.fix + 2);
  const bookCal = life(c.friday - 6, e.share - 4);
  const offer = t >= s.cta;
  const dim = Math.max(custP, lockP * (1 - shrink), rivalPhone, rivalCal, doc, fixPhone, bookCal, offer ? lin(t, s.cta, s.cta + 10) * 1.3 : 0);

  const overlay = (
    <>
      {plane}
      <Dim p={dim} amount={offer ? 0.8 : 0.62} />
      <PhoneInsert p={custP} t={t} title={cast.owner} sub={cast.business} messages={[
        { text: `${job}: $${total.toLocaleString('en-US')}. Let me know!`, side: 'in', at: s.hook - 40, from: cast.owner },
        { text: cast.accept, side: 'out', at: s.hook + 14, accent: true },
      ]} />
      <PhoneInsert p={lockP} t={t} locked x={540 + (ws[0] - 540) * shrink} y={560 + (ws[1] - 80 - 560) * shrink} scale={0.9 - 0.78 * shrink}
        notification={{ from: cast.customer, text: cast.accept, at: turn + 10, accent: true }} />
      <Chip x={clampX(jobAt[0])} y={clampY(jobAt[1] - 80)} p={life(c.sink - 4, c.van - 4)} text={`${cast.owner}: under a sink`} />
      <Chip x={clampX(ws[0])} y={clampY(ws[1] - 120)} p={life(c.van, e.unseen + 2)} text="1 unread · in the van" accent />
      <PhoneInsert p={rivalPhone} t={t} title={cast.competitorName} sub={cast.competitor} messages={[
        { text: cast.checkIn, side: 'in', at: s.rival + 34, from: cast.competitorName },
        { text: cast.reply, side: 'out', at: c.check + 24 },
      ]} />
      <CalendarInsert p={rivalCal} t={t} day={cast.bookedDay} at={c.booked + 2} title={cast.competitor} time={time} />
      <QuoteDoc p={doc} t={t} business={cast.business} job={job} items={items} total={total} refNo={cast.quoteRef}
        lostStamp={{ text: cast.lostReason, at: c.marks }} correction={{ text: cast.realReason, at: c.silence - 2 }} />
      <Chip x={540} y={1560} p={life(c.marks + 12, e.reframe - 2)} text={`${cast.owner}'s phone: 1 unread`} accent />
      <PhoneInsert p={fixPhone} t={t} title={cast.owner} sub={cast.business} messages={[
        { text: cast.checkIn, side: 'in', at: c.checks - 4, from: `${cast.business} · automatic` },
        { text: cast.reply, side: 'out', at: e.fix - 34, accent: true },
      ]} />
      <CalendarInsert p={bookCal} t={t} day={cast.bookedDay} at={c.friday} title={cast.business} time={time} accent />
      <Tile x={clampX(vanTop[0])} y={vanTop[1] - 60} p={life(c.depart - 2, s.cta)} title={cast.booked} sub="Booked" />
      {offer && <Offer t={t} at={c.comment - 4} linkAt={c.link - 8} mode={cast.ctaMode} word={cast.ctaWord} host={cast.linkHost} path={cast.linkPath} title={cast.linkTitle} sub={cast.linkSub} dm={cast.dmText} agency={cast.agency} />}
    </>
  );
  return { world, overlay, cam, night };
}

export const quietYesShort: StageSequence = {
  anchors,
  cues: CUES,
  cast: CAST,
  roles: ROLES,
  frame,
  sfx: (plan, raw) => {
    const c = cues(raw);
    const { s, e } = c;
    const hookBeat = plan.beats.find((b) => b.id === 'hook');
    const hp = hookBeat ? phrasesOf(hookBeat).map((p) => s.hook + Math.round(p.at * FPS)) : [s.hook];
    const turn = hp[hp.length - 1];
    const out: [Sfx, number, number][] = [
      ['pop', s.hook + 14, 0.6], ['ding', turn + 10, 0.4],
      ['whoosh', c.van - 10, 0.35],
      ['pop', s.rival + 34, 0.5], ['pop', c.check + 24, 0.5], ['tick', c.booked + 2, 0.5],
      ['hit', c.marks, 0.5], ['tick', c.silence - 2, 0.5],
      ['pop', c.checks - 4, 0.5], ['pop', e.fix - 34, 0.6],
      ['whoosh', s.share + 2, 0.5], ['ding', c.friday, 0.7], ['whoosh', c.depart, 0.35],
      ['pop', c.comment - 4, 0.6], ['paper', c.link - 8, 0.5],
    ];
    return out;
  },
};
