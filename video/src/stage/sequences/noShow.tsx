// Sequence: "fully booked, six tables empty" (restaurant no-shows). One street: our restaurant as a
// cutaway (nine tables, a host stand) and the place next door. The recurring object is the
// reserved table: its card becomes a tag, the tag becomes money, the money becomes a list of names,
// and the list's answer puts people back at those tables.
//   hook     at the door: "Sorry, we're fully booked tonight." The couple turns away.
//   reveal   pull back: behind the host, six tables carry reserved tags and nobody is at them
//   walk     the couple walks next door and is seated; back inside, 8:45 and still empty
//   cost     each tag turns into what the table would have spent
//   total    the tags fly together into the night's total
//   why      the same six bookings, as a list: every one a no-show, zero reminders sent
//   fix      the morning of (daylight), a reminder lands on a guest's phone; she frees her table
//   release  the list again: four confirmed, two released
//   payoff   the same door, the same couple, the same night: "Right this way", and every table full
//   cta      comment the word for a free audit
import type React from 'react';
import { camAt, screen, aim, type Cam, type Sfx, type StageSequence } from '../camera';
import { Ground, House, StreetLight, Tree, Cutaway } from '../assets';
import { BladeSign, DiningTable, HostStand, Person, Storefront } from '../restaurant';
import { Box } from '../parts';
import { io, lin, shade, track, type Key } from '../iso';
import { life as lifeOf } from '../behaviours';
import { look, type Look } from '../look';
import { Bubble, Counter } from '../overlay';
import { Chip, CommentCard, Dim, PhoneInsert, PinTag, StatusList, type ListRow, type RowStatus } from '../inserts';
import type { VisualPlan } from '../plan';

const ROLES = ['hook', 'reveal', 'walk', 'cost', 'total', 'why', 'fix', 'release', 'payoff', 'cta'] as const;
const CUES = ['away', 'six', 'empty', 'door', 'never', 'each', 'total', 'gone', 'cancelled', 'reminded', 'text', 'confirm', 'free', 'four', 'two', 'table', 'comment'] as const;
const CAST = ['restaurant', 'neighbour', 'host', 'hostYes', 'neighbourYes', 'guest', 'reminder', 'guestReply', 'perTable', 'agency', 'ctaWord', 'ctaLine'] as const;
type Role = (typeof ROLES)[number];

// ------------------------------------------------------------------ the street (layout stays put)

export const REST = { x: -120, y: 24, w: 240, d: 156 };
export const NEXT = { x: 150, y: 70, w: 120, d: 110 };
const TX = [-108, -40, 28], TY = [34, 92, 150];
/** Nine tables, row by row (table 8 is the one nearest the door). */
export const TABLES = TY.flatMap((y) => TX.map((x) => ({ x, y })));
/** Tables reserved for tonight, in the order of the reservation list (row i sits at RESERVED[i]). */
export const RESERVED = [8, 0, 2, 4, 3, 7];
/** Reservation rows that free their table after the reminder; the rest confirm. */
const RELEASED = [0, 3];
const WALK_INS = [1, 5, 6];
export const HOST = { x: 72, y: 150 };
const HOST_AT = { x: 79, y: 145 };
const COUPLE = [{ x: 88, y: 192, shirt: '#8a5a4a', hair: '#2b2622' }, { x: 100, y: 190, shirt: '#56708a', hair: '#6b4a32' }];
const NEXT_DOOR = { x: NEXT.x + NEXT.w * 0.7 + 6, y: 186 };
const DINERS = ['#9aa3a9', '#a8836b', '#6f7d6a', '#b9b2a6', '#7b6f8e', '#8f979f', '#a39a86', '#5f7388', '#9b7a72', '#7f8b7a', '#b5a28c', '#6d7784', '#8e6e5f', '#a5aab0', '#71806f', '#c0a890', '#5e6b7a', '#9c8f7d'];

export const anchors: Record<string, Cam> = {
  door: aim(56, 168, 26, 4.1),
  doorNear: aim(60, 170, 26, 4.7),
  room: aim(-36, 104, 22, 2.75),
  roomWide: aim(-16, 118, 20, 2.1),
  street: aim(150, 176, 22, 2.2),
  nextDoor: aim(222, 182, 24, 3.4),
  table8: aim(20, 146, 26, 4.4),
};

const SOUTH = [
  { x: -300, y: 316, w: 118, d: 96, seed: 23 }, { x: -130, y: 312, w: 124, d: 104, seed: 29 },
  { x: 40, y: 318, w: 112, d: 98, seed: 31 }, { x: 200, y: 314, w: 120, d: 104, seed: 37 }, { x: 370, y: 316, w: 118, d: 98, seed: 41 },
];
const NORTH = [{ x: -330, y: 56, w: 150, d: 120, seed: 3 }, { x: 320, y: 62, w: 120, d: 110, seed: 13 }];
const TREES: [number, number, number][] = [[-160, 172, 1.05], [135, 170, 0.85], [300, 172, 1.1], [-210, 300, 1], [-20, 302, 0.9], [170, 300, 1.1], [340, 302, 0.95]];

interface WorldState {
  t: number; L: Look; name: string;
  /** Diner colours per table (empty array = nobody). */
  seated: string[][];
  /** Reserved-card visibility per table. */
  cards: number[];
  host: boolean; hostHand: number;
  couple: { x: number; y: number; walk: number; moving: boolean; opacity: number }[];
}

function Street({ L, seated, cards, host, hostHand, couple, name }: WorldState) {
  const order = TABLES.map((p, i) => ({ ...p, i })).sort((a, b) => a.x + a.y - (b.x + b.y));
  return (
    <g>
      <Ground L={L} from={-700} to={700} />
      {NORTH.map((h) => <House key={h.seed} {...h} L={L} />)}
      <Cutaway {...REST} L={L} windowAt={0.3}>
        {/* the bar along the back wall */}
        <Box x={68} y={30} w={46} d={16} h={26} c={shade(L.floor, 0.9)} edge={shade(L.floor, 0.55)} />
        <Box x={67} y={29} z={26} w={48} d={18} h={2} c={shade(L.roof, 1.1)} />
        {order.map((p) => <DiningTable key={p.i} x={p.x} y={p.y} L={L} diners={seated[p.i]} reserved={cards[p.i]} light={seated[p.i].length ? 1 : 0.6} />)}
        {host && <Person x={HOST_AT.x} y={HOST_AT.y} shirt="#2f3238" pants="#1d2024" hand={hostHand} />}
        <HostStand x={HOST.x} y={HOST.y} L={L} />
      </Cutaway>
      <BladeSign x={REST.x + REST.w + 6} y={REST.y + 96} L={L} name={name} />
      <Storefront {...NEXT} L={L} name="BASIL & VINE" />
      {TREES.filter(([, y]) => y < 200).map(([x, y, s]) => <Tree key={x} x={x} y={y} s={s} L={L} />)}
      {[-60, 280].map((x) => <StreetLight key={x} x={x} y={190} L={L} />)}
      {couple.map((c, i) => <Person key={i} x={c.x} y={c.y} shirt={COUPLE[i].shirt} hair={COUPLE[i].hair} walk={c.walk} moving={c.moving} opacity={c.opacity} />)}
      {TREES.filter(([, y]) => y > 200).map(([x, y, s]) => <Tree key={x} x={x} y={y} s={s} L={L} />)}
      {SOUTH.map((h) => <House key={h.seed} {...h} L={L} />)}
    </g>
  );
}

// ------------------------------------------------------------------ timing

function cues(raw: Record<string, number>) {
  const c = Object.fromEntries(CUES.map((k) => [k, raw[k] ?? 0])) as Record<(typeof CUES)[number], number>;
  const s = Object.fromEntries(ROLES.map((r) => [r, raw[`${r}.start`] ?? 0])) as Record<Role, number>;
  const e = Object.fromEntries(ROLES.map((r) => [r, raw[`${r}.end`] ?? 0])) as Record<Role, number>;
  return { ...c, s, e, end: raw.end };
}

const cut = (at: number, from: Cam, to: Cam): Key<Cam>[] => [{ at: at - 1, v: from, ease: 'lin' }, { at, v: to, ease: 'lin' }];

function frame(t: number, plan: VisualPlan, raw: Record<string, number>) {
  const c = cues(raw);
  const { s, e } = c;
  const cast = plan.cast;
  const rows = ((plan as { reservations?: ListRow[] }).reservations || []);
  const per = Number(cast.perTable || 0);
  const life = (a: number, b: number) => lifeOf(t, a, b);

  // ---------------------------------------------------------------- camera
  const keys: Key<Cam>[] = [
    // at the door, a slow push in while the host says no
    { at: s.hook, v: anchors.door },
    { at: e.hook - 1, v: anchors.doorNear },
    // behind them: pull back fast to the whole room
    { at: s.reveal + 16, v: anchors.room, ease: 'out' },
    { at: e.reveal - 1, v: { ...anchors.room, zoom: 2.9 } },
    // follow the couple next door, then back inside where nothing has changed
    { at: c.door - 4, v: anchors.nextDoor },
    ...cut(c.never - 6, anchors.nextDoor, { ...anchors.room, zoom: 2.6 }),
    { at: e.walk - 1, v: anchors.room },
    { at: e.total - 1, v: { ...anchors.room, zoom: 3.0 } },
    // morning: the same room in daylight, then the list
    ...cut(s.fix, { ...anchors.room, zoom: 3.0 }, anchors.roomWide),
    { at: e.release - 1, v: { ...anchors.roomWide, zoom: 2.05 } },
    // the same door that night, then the full room
    ...cut(s.payoff, { ...anchors.roomWide, zoom: 2.05 }, anchors.door),
    { at: c.table - 4, v: anchors.door },
    { at: e.payoff - 8, v: anchors.room, ease: 'io' },
    { at: c.end, v: anchors.roomWide },
  ];
  const cam = camAt(keys, t);

  // night for the evening; daylight for the morning of; night again for the payoff
  const night = track([{ at: 0, v: 0.88 }, { at: s.fix - 1, v: 0.88 }, { at: s.fix, v: 0.08, ease: 'lin' }, { at: s.payoff - 1, v: 0.08 }, { at: s.payoff, v: 0.88, ease: 'lin' }], t);
  const L = look(night);
  const evening = t < s.fix;
  const morning = t >= s.fix && t < s.payoff;
  const replay = t >= s.payoff;

  // ---------------------------------------------------------------- who is where
  // the couple: at the door, then (first night) next door; (replay) in to table 8
  const walkPhase = t * 0.5;
  const coupleOut = COUPLE.map((p, i) => {
    const k = io(t, c.away - 4 + i * 3, c.door + i * 2);
    const x = p.x + (NEXT_DOOR.x + i * 10 - p.x) * k;
    return { x, y: p.y, walk: walkPhase + i, moving: k > 0 && k < 1, opacity: 1 - lin(t, c.door + 4 + i * 2, c.door + 14 + i * 2) };
  });
  const table8 = TABLES[8];
  const coupleIn = COUPLE.map((p, i) => {
    const k = io(t, s.payoff + 26 + i * 3, c.table + 4 + i * 2);
    const tx = table8.x + 22 + i * 6, ty = table8.y + 30 - i * 6;
    return { x: p.x + (tx - p.x) * k, y: p.y + (ty - p.y) * k, walk: walkPhase + i, moving: k > 0 && k < 1, opacity: 1 - lin(t, c.table + 6, c.table + 10) };
  });
  const coupleSeated = replay && t >= c.table + 8;
  const couple = evening ? coupleOut : replay && !coupleSeated ? coupleIn : [];

  const seated: string[][] = TABLES.map((_, i) => {
    if (morning) return [];
    if (WALK_INS.includes(i)) return [DINERS[i * 2], DINERS[i * 2 + 1]];
    if (!replay) return [];
    if (i === 8) return coupleSeated ? [COUPLE[0].shirt, COUPLE[1].shirt] : [];
    // everyone else who confirmed (and the other released table, given to walk-ins) is already seated
    return [DINERS[(i * 2 + 5) % DINERS.length], DINERS[(i * 2 + 9) % DINERS.length]];
  });
  const cards = TABLES.map((_, i) => (RESERVED.includes(i) && !(replay && seated[i].length) ? 1 : 0));

  const world = (
    <Street t={t} L={L} name={cast.restaurant.toUpperCase()} seated={seated} cards={cards} host={!morning} hostHand={replay ? io(t, s.payoff + 8, s.payoff + 18) * (1 - io(t, c.table, c.table + 10)) : 0} couple={couple} />
  );

  // ---------------------------------------------------------------- overlays
  const at3 = (x: number, y: number, z: number) => screen(cam, x, y, z);
  const hh = at3(HOST_AT.x, HOST_AT.y, 44);
  // keep the host's bubble on screen (it opens to the right of the host)
  const hostHead: [number, number] = [Math.min(hh[0], 1080 - 520 + 60 - 44), hh[1]];
  const nextDoor = at3(NEXT_DOOR.x + 6, NEXT_DOOR.y - 6, 78);
  const tagPos = (i: number) => { const p = TABLES[RESERVED[i]]; return at3(p.x + 11, p.y + 11, 34); };

  // the reserved tags: pop in on "six", turn into money on "$140", fly into the total on "$840"
  const fly = io(t, c.total - 8, c.total + 10);
  const centre: [number, number] = [540, 1040];
  const tags = RESERVED.map((_, i) => {
    const [x0, y0] = tagPos(i);
    const p = life(c.six + i * 4, e.total + 40) * (1 - lin(fly, 0.85, 1));
    const money = t >= c.each - 6 + i * 3;
    return <PinTag key={i} x={x0 + (centre[0] - x0) * fly} y={y0 + (centre[1] - y0) * fly} p={p} text={money ? `$${per}` : 'Reserved'} accent={money} scale={1 - 0.4 * fly} />;
  });
  const counted = Math.round(io(t, c.total - 2, c.total + 16) * RESERVED.length);
  const counterP = life(c.total + 4, e.total - 2);

  // the reservation list: no-shows and no reminders; later, after the reminder, its answers
  const noShows: RowStatus[] = rows.map((_, i) => ({ row: i, at: c.cancelled - 4 + i * 3, text: 'No-show', tone: 'grey' }));
  const answers: RowStatus[] = rows.flatMap((_, i) => {
    const released = RELEASED.includes(i);
    return [{ row: i, at: s.release - 30, text: 'Reminded', tone: 'grey' as const },
      { row: i, at: released ? c.two - 4 + RELEASED.indexOf(i) * 4 : c.four - 4 + i * 3, text: released ? 'Table freed' : 'Confirmed ✓', tone: released ? 'accent' as const : 'ok' as const }];
  });
  const listWhy = life(s.why + 2, e.why - 1);
  const listRelease = life(s.release - 2, e.release - 1);

  // the reminder, the morning of
  const phone = life(s.fix + 12, e.fix - 1);
  const dim = Math.max(counterP * 0.9, listWhy, listRelease, phone, t >= s.cta ? lin(t, s.cta, s.cta + 10) * 1.35 : 0);

  const overlay = (
    <>
      {/* hook: on screen from the first frame */}
      <Bubble x={hostHead[0]} y={hostHead[1]} p={t < c.away + 8 ? 1 : 1 - lin(t, c.away + 8, c.away + 14)} from={cast.restaurant} text={cast.host} side="right" width={520} />
      {tags}
      <Chip x={540} y={1590} p={life(c.empty - 2, c.door - 20)} text={`${RESERVED.length} reserved · nobody there`} />
      <Bubble x={nextDoor[0]} y={nextDoor[1]} p={life(c.door - 10, c.never - 8)} from={cast.neighbour.replace(/\b(\w)(\w*)/g, (_, a: string, b: string) => a + b.toLowerCase())} text={cast.neighbourYes} side="left" width={480} />
      <Chip x={540} y={1590} p={life(c.never - 4, e.walk + 4)} text="8:45 PM · still empty" />
      <Dim p={dim} amount={t >= s.cta ? 0.82 : 0.66} />
      <Counter y={1120} p={counterP} value={counted * per} label="that didn't come in tonight" />
      <StatusList p={listWhy} t={t} title={cast.restaurant} kicker="Saturday · reservations" rows={rows} statuses={noShows}
        footer={[{ text: 'Reminders sent: 0', at: c.reminded - 4, accent: true }]} />
      <PhoneInsert p={phone} t={t} title={cast.restaurant} sub="Reservations" messages={[
        { text: cast.reminder, side: 'in', at: c.text - 6, from: `${cast.restaurant} · automatic` },
        { text: cast.guestReply, side: 'out', at: c.free - 2, accent: true },
      ]} />
      <StatusList p={listRelease} t={t} title={cast.restaurant} kicker="Saturday · reservations" rows={rows} statuses={answers}
        footer={[{ text: 'Reminders sent: 6', at: s.release - 30 }, { text: `${RELEASED.length} tables back for walk-ins`, at: c.two + 6, accent: true }]} />
      {/* payoff: the same door, the opposite answer */}
      <Bubble x={hostHead[0]} y={hostHead[1]} p={life(s.payoff + 6, c.table - 4)} from={cast.restaurant} text={cast.hostYes} side="right" width={520} accent />
      {(() => { const p8 = at3(TABLES[8].x + 11, TABLES[8].y + 11, 40); return <PinTag x={p8[0]} y={p8[1]} p={life(c.table + 8, s.cta + 2)} text="The couple from the door" accent />; })()}
      <Chip x={540} y={1590} p={life(e.payoff - 18, s.cta + 4)} text="Every table full" />
      <CommentCard t={t} at={c.comment - 6} word={cast.ctaWord} line={cast.ctaLine} agency={cast.agency} />
    </>
  );
  return { world, overlay, cam, night };
}

export const noShow: StageSequence = {
  anchors,
  cues: CUES,
  cast: CAST,
  roles: ROLES,
  frame,
  sfx: (_plan, raw) => {
    const c = cues(raw);
    const { s } = c;
    const out: [Sfx, number, number][] = [
      ['pop', 2, 0.4],
      ['whoosh', s.reveal, 0.3],
      ...RESERVED.map((_, i) => ['tick', c.six + i * 4, 0.3] as [Sfx, number, number]),
      ['pop', c.door - 10, 0.4], ['tick', c.never - 4, 0.4],
      ['cash', c.total + 4, 0.45],
      ['paper', s.why + 2, 0.4],
      ['whoosh', s.fix, 0.3], ['ding', c.text - 6, 0.45], ['pop', c.free - 2, 0.5],
      ['paper', s.release - 2, 0.35], ['ding', c.two - 4, 0.45],
      ['whoosh', s.payoff, 0.3], ['pop', s.payoff + 6, 0.5],
      ['pop', c.comment - 6, 0.5],
    ];
    return out;
  },
};
