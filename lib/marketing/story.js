// The "story explainer": the main video format. A short story about one fictional local business,
// told on a dark grid with one camera gliding from scene to scene, word-by-word captions at the top
// (key words boxed in orange), phone screens, receipts and tickets drawn in code, and the
// AutomationWorks fix. Everything on screen is drawn by the video template (free); the only paid
// parts are the writing, the narrator and, once per industry, a couple of pictures.
//
// This file holds what the agents and the checks share: the scene kinds, the story arcs, the
// figures rules (every number on screen is illustrative and must add up) and the picture pack.

/** Scene kinds the template can draw. Each one reads the same small set of fields (see SCENE_GUIDE). */
export const SCENE_KINDS = [
  'street', 'place', 'moment', 'number', 'search', 'call', 'call_log', 'pile', 'checkout', 'receipt', 'tally',
  'chat', 'texts', 'calendar', 'checklist', 'split', 'fix', 'printout', 'share',
];

/** Scene kinds that never show a story picture behind them (they have their own picture or the logo). */
const NO_BACKDROP = new Set(['street', 'place', 'fix', 'printout', 'share']);

/** At most this many different story pictures are drawn for one story (each costs one picture). */
export const MAX_BACKDROPS = 5;

/**
 * The story pictures a script asks for: its different backdrop sentences, in order of first use,
 * at most MAX_BACKDROPS (moments first, so a moment always has its picture).
 */
export function storyBackdrops(scenes = []) {
  const all = [];
  for (const s of scenes) if (s?.backdrop && !all.includes(s.backdrop)) all.push(s.backdrop);
  const moments = all.filter((b) => scenes.some((s) => s.kind === 'moment' && s.backdrop === b));
  const keep = new Set([...moments, ...all].slice(0, MAX_BACKDROPS));
  return all.filter((b) => keep.has(b));
}

/** One look for every story picture, so the whole video reads as one world. */
export const backdropPrompt = (description, industry) => `${String(description).trim().replace(/\.$/, '')}. Setting: a ${String(industry || 'local business').toLowerCase()} story in a Canadian town. Cinematic realistic photo, evening light with warm practical lights and muted teal shadows, gentle film grain, shallow depth of field, vertical 9:16 composition with the subject in the middle third. People only from behind, at a distance or out of focus, no close-up faces. No text, no readable signs or screens, no logos, no brand names.`;

/** Scene kinds that show the industry's picture (drawn once per industry, then reused). */
export const PICTURE_KINDS = { street: 'street', place: 'place' };

/** How the scriptwriter fills each kind. label: a short heading. lines: rows of text with optional amount and flag. */
export const SCENE_GUIDE = `Scene kinds (pick the one that shows the beat best; every one is drawn in code):
- street: establishing shot of the neighbourhood at dusk with glowing map pins and a card for the business. label: the business name. lines: [one line under the name, e.g. "Thai takeout · Fri 7:00 PM"].
- place: the business itself (a 3D cut-away picture) with small status cards. label: card heading (e.g. "Right now"). lines: 2 to 3 status rows (text: who or what, e.g. "Cook: plating 6 orders"; flag "bad" for a problem).
- moment: a full-screen picture of a real moment in the story, drawn for this story (see backdrop below), with a slow camera glide: the customer on the couch at 9 PM, a delivery driver waiting outside a dark storefront, a moving truck in a driveway, the owner alone in the office after close. label: a short card heading or "" for none (e.g. "Thursday · 9:04 PM"). lines: 0 to 2 short status rows (flag "bad" for a problem). Its backdrop is required.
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

backdrop (every scene has the field): a one-sentence description of a real-world picture that sits behind the scene, so the phones, receipts and numbers float in front of the actual place where the beat happens (the living room where the customer is texting, the kitchen where tickets pile up, the parking lot where the van is idling). Describe the place, the time of day, what is happening and one or two concrete details; people seen from behind, at a distance or busy with their hands (no close-up faces); never any readable text, signs, screens with words, brand names or logos. Use the exact same sentence again for scenes that happen in the same place, so the picture is reused. "" means no picture: always "" for street, place, fix, printout and share scenes.`;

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

/** Industry pictures for the street and place scenes: drawn once per industry, then reused. */
const PLACES = {
  'Restaurants and takeout': ['a busy neighbourhood street with a small takeout restaurant on the corner', 'a small busy takeout restaurant kitchen and front counter with cooks, order tickets and bags'],
  'Real estate': ['a quiet suburban street with a house for sale', 'a small real estate office with a desk, listing photos on the wall and a phone'],
  Engineering: ['a small office park with an engineering firm', 'a small engineering office with drawings, a plotter and two desks'],
  'Shipping and logistics': ['an industrial area with a small warehouse and trucks at the loading dock', 'a small warehouse with pallets, a loading dock and a dispatch desk'],
  'Construction and contracting': ['a street of houses with a roof being repaired and a work van outside', 'a contractor\'s yard and small office with a work van, ladders and materials'],
  'Home services': ['a suburban street with a plumber\'s van outside a house', 'a home-services workshop with a van, tools and a dispatch desk'],
  'Property management': ['a street with a few small apartment buildings', 'a small property management office with keys on a board and a desk'],
  Accounting: ['a small main street with an accounting office', 'a small accounting office with desks, folders and a printer'],
  'Salons and beauty': ['a small main street with a hair salon', 'a small hair salon with chairs, mirrors and a front desk'],
  'Fitness studios': ['a small main street with a fitness studio', 'a small fitness studio with mats, weights and a front desk'],
  'Auto detailing': ['a small street with an auto detailing shop', 'a small auto detailing bay with a car, hoses and a front desk'],
};
export const picturePrompt = (industry, kind) => {
  const [street, place] = PLACES[industry] || [`a small street with a ${String(industry).toLowerCase()} business`, `a small ${String(industry).toLowerCase()} business inside`];
  return kind === 'street'
    ? `Cinematic top-down drone photo at dusk of ${street}, warm street lights and lit windows, muted teal shadows, realistic, vertical 9:16, no text, no signs with words, no logos, no people visible.`
    : `Isometric 3D cut-away diorama of ${place}, at evening, warm interior lights, tiny figures busy working, clean stylised render with soft shadows, isolated on a plain very dark charcoal background, vertical 9:16, no text, no words, no logos.`;
};

/** Pictures that ship with the template (made for the first sample), so these cost nothing. */
export const BUILT_IN_PICTURES = {
  'Restaurants and takeout': {
    street: 'static:story/street-restaurants.jpg', place: 'static:story/place-restaurants.jpg',
    // The same pictures online, so they can be animated into living pictures like any other.
    streetSource: 'https://cdn.creativeclaw.co/u/53727f5c/images/33556f99-0614-4e69-9d7e-16950cf14b23.jpg',
    placeSource: 'https://cdn.creativeclaw.co/u/53727f5c/images/09cb044c-a2ca-41ce-be38-03b09e644fee.jpg',
  },
};

/** How each picture moves when it is animated (once per industry) into a living picture. */
export const PICTURE_MOTION = {
  street: 'Slow gentle drone drift over the street at dusk, car headlights moving along the roads, a few lights flickering on in windows. Realistic, calm, one continuous shot, no cuts, no text.',
  place: 'The tiny figures inside move about busily, steam rises from the kitchen, lights flicker warmly, very slow gentle camera orbit. One continuous shot, no cuts, no text.',
};
export const isPictureRef = (s) => /^https:\/\/[^\s"'<>]{4,500}$/.test(String(s || '')) || /^static:story\/[a-z0-9-]+\.jpg$/.test(String(s || ''));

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
  };
}
