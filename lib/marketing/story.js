// The "story explainer": the main video format. A short story about one fictional local business,
// told in an illustrated side-on world drawn in code (video/src/World.tsx), cutting between places
// in it, with word-by-word captions at the top (key words boxed in orange), phone screens, receipts
// and tickets floating over it, and the AutomationWorks fix. Everything on screen is drawn by the
// video template (free); the only paid parts are the writing and the narrator.
//
// This file holds what the agents and the checks share: the scene kinds, the story arcs, the
// figures rules (every number on screen is illustrative and must add up).
import { SET_GUIDE, SET_IDS } from './story-sets.js';

/** Scene kinds the template can draw. Each one reads the same small set of fields (see SCENE_GUIDE). */
export const SCENE_KINDS = [
  'street', 'place', 'moment', 'number', 'search', 'call', 'call_log', 'pile', 'checkout', 'receipt', 'tally',
  'chat', 'texts', 'calendar', 'checklist', 'split', 'fix', 'printout', 'share',
];

/** Scene kinds that take no backdrop sentence (the template frames them itself). */
const NO_BACKDROP = new Set(['street', 'place', 'fix', 'printout', 'share']);

/** At most this many different places (backdrop sentences) in one story, so it stays one small world. */
export const MAX_BACKDROPS = 5;

/** How the scriptwriter fills each kind. label: a short heading. lines: rows of text with optional amount and flag. */
export const SCENE_GUIDE = `Scene kinds (pick the one that shows the beat best; every one is drawn in code):
- street: establishing shot of the street (the business, the houses, the traffic) with glowing pins and a card for the business. label: the business name. lines: [one line under the name, e.g. "Thai takeout · Fri 7:00 PM"].
- place: inside the business (its front opens up like a dollhouse to show the staff at work) with a small status card. label: card heading (e.g. "Right now"). lines: 2 to 3 status rows (text: who or what, e.g. "Cook: plating 6 orders"; flag "bad" for a problem).
- moment: a real moment in the story, shown in the illustrated world at the place and time its backdrop names (see backdrop below), cutting between two framings: the customer on the couch at 9 PM, a delivery driver waiting outside a dark storefront, a moving truck in a driveway, the owner alone in the office after close. label: a short card heading or "" for none (e.g. "Thursday · 9:04 PM"). lines: 0 to 2 short status rows (flag "bad" for a problem). Its backdrop is required.
- number: one huge animated number for a hook or payoff. Use amount for money OR count for a count, and label for what it is (e.g. "missed calls tonight"). It must equal a figure shown elsewhere in the story.
- search: a hand holding a phone, typing a search, results appear, the first result is the business. label: the search typed (e.g. "takeout near me"). lines: 3 results (text: a fictional business name; the first is the story's business).
- call: a hand holding a phone calling the business. label: the business name. lines: [the outcome, e.g. "No answer" with flag "bad", or "Answered by assistant" with flag "good"]. amount: the order value shown on the call screen, or 0.
- call_log: the business's call log. label: heading (e.g. "Calls tonight"). lines: 3 to 5 calls (text: a time like "7:12 PM"; flag "bad" for missed, "" for answered). The missed count is counted for you.
- pile: tickets, jobs or emails piling up on a rail. label: the counter (e.g. "Orders waiting"). lines: 4 to 8 tickets (text: "#1041 · 2× Pad thai", short). The count is counted for you.
- checkout: a hand holding a phone with a checkout or booking screen that gets placed. label: the screen title (e.g. "Checkout · delivery app"). lines: 2 to 4 items with amount. The total is added up for you.
- receipt: a paper slip (payout, invoice, quote). label: the heading (e.g. "Delivery app payout"). lines: 2 to 4 rows with amount; one row may be negative with flag "highlight" (what was lost, e.g. "Kept by the app" -14.40). The total is added up for you.
- tally: paper that adds up what the problem costs. count: how many times it happened; amount: the value each time; lines: exactly 3 labels [what is counted, what each one is worth, what the total means] (e.g. ["Missed calls", "Average order", "Walked out the door"]). The total (count × amount) is worked out for you.
- chat: a conversation (call transcript, website chat or social DMs). label: heading (e.g. "Incoming call · 7:38 PM"). lines: 2 to 4 messages in order (flag "" = the customer, "highlight" = the business's own staff, "good" = the AutomationWorks assistant, which only belongs in the fix at the end).
- texts: the same as chat but as text messages on a phone in a hand. label: the contact name. lines: 2 to 4 messages (same flags as chat).
- calendar: a booking appearing in a calendar. label: the day (e.g. "Thursday"). lines: 2 to 4 bookings (text: "2:30 PM · Deck repair quote"); flag "highlight" on the one that is booked just now.
- checklist: steps ticking off. label: heading. lines: 2 to 4 steps.
- split: before and after side by side. label: "Before|After" style heading pair separated by "|". lines: 2 to 3 rows with flag "bad" (before) and 2 to 3 with flag "good" (after).
- fix: the AutomationWorks logo with what the automation does, step by step. label: the automation's name (e.g. "Missed-call assistant"). lines: 2 to 4 steps.
- printout: a new ticket, job card or confirmation printing out, made by the automation. label: its number or title (e.g. "#1048"). lines: 2 to 3 rows (the last one is who made it, e.g. "VIA ASSISTANT").
- share: a phone share sheet sending this video to a friend in the same trade. label: the friend's first name. lines: [].

backdrop (every scene has the field): one sentence saying where the beat happens and when, which picks the place in the illustrated world behind the scene and its time of day: inside the business (office, desk, kitchen, front desk, warehouse), at the customer's home (kitchen table, couch, bedroom, backyard), at a job site or parking lot (trench, lumber, trucks), or out on the street; and morning, afternoon, evening or night. Add one or two concrete details. Use the exact same sentence again for scenes that happen in the same place. Always "" for street, place, fix, printout and share scenes.

set (every scene has the field): the drawn picture the scene plays in front of. Pick the one that shows literally what the line is about (for "your backyard is dug up for a retaining wall", backyard_dig; for "the phone rings in an empty shop", phone_empty_shop). The kind's card (a phone, a receipt, a chat) sits on top of it. When nothing fits exactly, pick the closest one; a world_* set shows the illustrated street. Street scenes use world_street, fix and printout scenes world_business, share scenes world_home.

also (every scene has the field): up to two more sets that show the same line from another side, which the picture cuts to during the line ("Dave can't hold his crew" → crew_morning, also truck_cab and job_site_framing). Only sets that fit the line; [] when none do, and always [] for street, fix, printout and share scenes. The sets:
${SET_GUIDE}`;

/**
 * Story arcs the Strategist spreads across the day, so ten videos a day don't feel the same.
 * Every arc is curiosity first: an interesting everyday issue anyone would watch (most viewers are
 * customers, not owners), told as a story; AutomationWorks only appears at the very end.
 */
export const STORY_ARCS = {
  money_leak: 'Where the money goes: an everyday moment (ordering takeout, booking a repair) hides a surprising cost for the business; follow the money with simple illustrative figures until it adds up. AutomationWorks appears only at the end.',
  customer_view: 'The other side of the counter: what really happens behind the scenes when you call, order or book, and why nobody picks up. Told from the customer\'s side. AutomationWorks appears only at the end.',
  three_signs: '3 things you never noticed: three surprising details about how a kind of local business really runs, one scene each. AutomationWorks appears only at the end.',
  myth_fact: 'You probably believe this: a common belief (for example "if it\'s important they\'ll call back"), shown wrong in a small story. AutomationWorks appears only at the end.',
  before_after: 'Same hour, two endings: the same busy moment plays out twice, the second time with one small change at the end (the automation, shown last).',
  day_in_life: 'A day behind the counter: a local owner\'s day at a few clock times, the same small problem quietly costing them each time. AutomationWorks appears only at the end.',
};

/** Share of the story (from the start) in which AutomationWorks and automation may not be mentioned yet. */
export const BRAND_FREE_SHARE = 0.65;
const BRAND = /automation ?works|\bautomat(e|ed|es|ion|ing)\b|\bour (team|company|assistant)\b/i;

/** The story must hook with the issue, not the pitch: no brand or automation talk in its first part. */
export function brandPlacementCheck(scenes = []) {
  const n = scenes.length;
  const firstBrand = scenes.findIndex((s) => s.kind === 'fix' || (['chat', 'texts'].includes(s.kind) && (s.lines || []).some((l) => l.flag === 'good')) || BRAND.test(`${s.voiceover} ${s.label} ${(s.lines || []).map((l) => l.text).join(' ')}`));
  if (n < 4 || firstBrand === -1 || firstBrand >= Math.ceil(n * BRAND_FREE_SHARE)) return [];
  return [{ where: `Scene ${firstBrand + 1}`, quote: (scenes[firstBrand].voiceover || scenes[firstBrand].label).slice(0, 80), rule: `AutomationWorks or automation appears too early (scene ${firstBrand + 1} of ${n}); the story must stay on the everyday issue for the first two thirds`, fix: 'Move the company and the fix to the last 2 or 3 scenes.' }];
}
export const ARCS = Object.keys(STORY_ARCS);

/** Kinds of opening line, so the Analyst can learn which ones keep people watching. */
export const HOOK_STYLES = ['number', 'question', 'pov', 'bold_statement', 'mistake'];

/** The voiceover text without the [key word] markers (what the narrator reads). */
export const spoken = (text) => String(text || '').replace(/[[\]]/g, '').replace(/\s+/g, ' ').trim();

const round2 = (n) => Math.round(n * 100) / 100;

const CLOCK = /\b\d{1,2}:\d{2}\b/g;           // "2:00 PM" is a time, not a figure
const TEXT_MONEY = /\$\s?(\d[\d,]*(?:\.\d+)?)/g;
const TEXT_COUNT = /(^|[^$\d.,])(\d[\d,]*)(?![\d.,]*\d)/g;

/**
 * The figures a story shows, worked out from its scenes (totals are always computed, never written).
 * Besides the tallies, receipts, call logs and piles, a number written in a card's text counts too
 * ("Update emails so far today: 9", "$720"), and so does the number of entries on a calendar. The
 * big number scenes themselves don't count, so one can't vouch for itself.
 */
export function storyFigures(scenes = []) {
  const money = new Set(), counts = new Set();
  const add = (set, n) => { if (Number.isFinite(n) && n !== 0) set.add(round2(Math.abs(n))); };
  for (const s of scenes) {
    const lines = s.lines || [];
    if (s.kind !== 'number') {
      for (const raw of [s.label, ...lines.map((l) => l.text)]) {
        const text = String(raw || '').replace(CLOCK, ' ');
        for (const m of text.matchAll(TEXT_MONEY)) add(money, Number(m[1].replace(/,/g, '')));
        for (const m of text.replace(TEXT_MONEY, ' ').matchAll(TEXT_COUNT)) add(counts, Number(m[2].replace(/,/g, '')));
      }
    }
    if (s.kind === 'calendar') add(counts, lines.length);
    if (s.kind === 'tally') { add(counts, s.count); add(money, s.amount); add(money, s.count * s.amount); }
    if (s.kind === 'call') add(money, s.amount);
    if (['checkout', 'receipt'].includes(s.kind)) {
      for (const l of lines) add(money, l.amount);
      add(money, lines.reduce((n, l) => n + (Number(l.amount) || 0), 0));
    }
    if (s.kind === 'call_log') add(counts, lines.filter((l) => l.flag === 'bad').length);
    if (s.kind === 'pile') add(counts, lines.length);
  }
  return { money, counts };
}

/** Totals a scene shows, worked out in code. */
export const sceneTotal = (s) => (s.kind === 'tally' ? round2((s.count || 0) * (s.amount || 0))
  : ['checkout', 'receipt'].includes(s.kind) ? round2((s.lines || []).reduce((n, l) => n + (Number(l.amount) || 0), 0)) : null);

const MONEY = /(more than|over|almost|nearly|about|around)?\s*\$\s?(\d[\d,]*(?:\.\d+)?)/gi;

/**
 * Rules for the numbers in a story, checked in code before any money is spent:
 * every figure is small and plain, totals add up, and every dollar amount the narrator says or the
 * captions show matches a figure on screen ("more than $600" is fine when the tally says $672).
 * Returns problems in the same shape as the other rules checks.
 */
export function figuresCheck(scenes = []) {
  const problems = [];
  const { money, counts } = storyFigures(scenes);
  scenes.forEach((s, i) => {
    const where = `Scene ${i + 1}`;
    for (const l of s.lines || []) {
      const a = Number(l.amount) || 0;
      if (Math.abs(a) > 20000 || round2(a) !== a) problems.push({ where, quote: String(l.amount), rule: 'Figures must be small, plain amounts (at most 2 decimals, under $20,000)', fix: 'Use a simple, believable amount.' });
    }
    if (s.kind === 'tally' && !(s.count > 0 && s.amount > 0)) problems.push({ where, quote: `${s.count} × ${s.amount}`, rule: 'A tally needs a count and an amount each time', fix: 'Set count and amount.' });
    if (s.kind === 'tally' && (s.count > 500 || s.amount > 5000)) problems.push({ where, quote: `${s.count} × ${s.amount}`, rule: 'Tally figures must stay small and believable', fix: 'Use a smaller count or amount.' });
    if (s.kind === 'number') {
      const ok = s.amount > 0 ? money.has(round2(s.amount)) : s.count > 0 ? counts.has(s.count) : false;
      if (!ok) problems.push({ where, quote: String(s.amount || s.count), rule: 'The big number must equal a figure shown elsewhere in the story', fix: 'Use the tally total, the order value or the counted calls.' });
    }
    // Key-word markers are dropped first, so "more than [$600]" reads as a hedge.
    for (const text of [spoken(s.voiceover), s.label, ...(s.lines || []).map((l) => l.text)]) {
      if (/\b(hundred|thousand)\s+dollars\b/i.test(text || '')) problems.push({ where, quote: String(text).match(/\w+\s+(hundred|thousand)\s+dollars/i)?.[0] || 'dollars', rule: 'Write money amounts in digits (for example "$600") so they can be checked', fix: 'Use digits.' });
      for (const m of String(text || '').matchAll(MONEY)) {
        const said = Number(m[2].replace(/,/g, ''));
        const hedge = (m[1] || '').toLowerCase();
        const fits = [...money].some((f) => (hedge === 'more than' || hedge === 'over' ? said <= f && said >= f * 0.75
          : hedge === 'almost' || hedge === 'nearly' ? said >= f && said <= f * 1.25
            : hedge ? Math.abs(said - f) <= f * 0.1 : round2(said) === f));
        if (!fits) problems.push({ where, quote: m[0].trim(), rule: 'Every dollar amount must match a figure on screen', fix: `Use one of: ${[...money].map((f) => `$${f}`).join(', ') || 'no figures yet'}.` });
      }
    }
  });
  return problems;
}

/** Friends in the same trade for the share scene (fictional first names). */
export const SHARE_TRADES = {
  'Restaurants and takeout': ['Thai place', 'Pizzeria', 'Café', 'Diner', 'Food truck', 'Bakery'],
  'Real estate': ['Realtor', 'Broker', 'Stager', 'Mortgage', 'Realtor', 'Inspector'],
  Engineering: ['Civil', 'Structural', 'Surveyor', 'Drafting', 'Mechanical', 'Electrical'],
  'Shipping and logistics': ['Dispatch', 'Freight', 'Courier', 'Warehouse', 'Trucking', 'Customs'],
  'Construction and contracting': ['Roofer', 'Electrician', 'Plumber', 'Framer', 'Painter', 'Landscaper'],
};

/** A scene from the model, cleaned: known kind, short text, plain numbers. */
export function cleanScene(s) {
  const kind = SCENE_KINDS.includes(s?.kind) ? s.kind : 'checklist';
  const num = (n) => (Number.isFinite(Number(n)) ? round2(Number(n)) : 0);
  return {
    kind,
    voiceover: String(s?.voiceover || '').trim().slice(0, 300),
    label: String(s?.label || '').trim().slice(0, 48),
    lines: (Array.isArray(s?.lines) ? s.lines : []).slice(0, 8).map((l) => ({
      text: String(l?.text || '').trim().slice(0, 48),
      amount: num(l?.amount),
      flag: ['bad', 'good', 'highlight'].includes(l?.flag) ? l.flag : '',
    })),
    count: Math.max(0, Math.round(Number(s?.count) || 0)),
    amount: Math.max(0, num(s?.amount)),
    backdrop: NO_BACKDROP.has(kind) ? '' : String(s?.backdrop || '').replace(/\s+/g, ' ').trim().slice(0, 260),
    set: SET_IDS.includes(s?.set) ? s.set : '',
    also: [...new Set((Array.isArray(s?.also) ? s.also : []).filter((id) => SET_IDS.includes(id) && id !== s?.set))].slice(0, 2),
  };
}
