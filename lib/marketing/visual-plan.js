// Visual plans: how a story is directed for the stage template (video/src/stage). A creative-direction
// step writes three treatments, picks the strongest (clarity, originality, payoff) and fills one of
// the reusable sequences below, beat by beat. This file holds the sequence catalog, the JSON schema
// for that step's answer, and the checks run in code before a plan is rendered.
//
// Kept in step with video/src/stage/sequences/*.tsx (npm test compares anchors, cues and cast).

/** Reusable sequences the template can play, with what a plan must give each one. */
export const STAGE_SEQUENCES = {
  'quote-goes-cold': {
    arc: 'Enquiry → quote → the customer says yes → silence from the business → another provider checks in and gets the job.',
    fits: 'Any trade that quotes before booking: plumbers, roofers, electricians, landscapers, renovators, cleaners.',
    beats: 3,
    anchors: ['sheet', 'table', 'tableClose', 'town', 'job', 'van', 'street', 'samAlone'],
    cues: ['ask', 'yes', 'wait', 'busy', 'unseen', 'rival', 'texts', 'check', 'book'],
    cast: ['business', 'competitor', 'competitorName', 'partner', 'ask', 'yes', 'checkIn', 'booked'],
    recurring: "The customer's yes: the quote folded into a paper plane that carries an accent tick.",
  },
  'quiet-yes': {
    arc: 'A whole story about a quote that went quiet: an opening conflict (hook) → the customer\'s problem → the quote → the customer says yes → nobody follows up → a competitor checks in and gets it → the owner blames price → it keeps happening (accepted quotes add up) → it was silence, not price → an automatic check-in → this time the yes comes back to the owner.',
    fits: 'Any trade that quotes before booking: plumbers, roofers, electricians, landscapers, renovators, cleaners. The story must follow this arc closely, one script scene per role.',
    beats: 11,
    roles: {
      hook: 'The opening conflict, chosen with `opening` (see Openings): it must show something the story then explains.',
      problem: "Close on the customer's trouble at home (a leaking water heater): water spreads and the customer reacts.",
      quote: 'The call as a message thread, the van pulls up, then the written quote fills the frame (items and total readable) and settles onto the kitchen table.',
      yes: 'The customer and partner agree; the quote folds into a paper plane and flies off to the owner.',
      unseen: "It reaches the owner's van while he's under a sink across town: the yes lands on a locked, unattended phone.",
      rival: "A competitor's check-in on the customer's phone, the customer's reply, then the booking in the competitor's calendar.",
      misread: 'That night the quote fills the frame and gets the wrong reason stamped on it, while the owner\'s phone still holds the unread yes.',
      tally: 'Accepted quotes appear one per spoken cue, combine into the total and travel to the competitor\'s van.',
      reframe: 'The same quote again: the wrong reason is struck out and the real one (no follow-up) written under it.',
      fix: "The same moment with an automatic check-in: it lands on the customer's phone and the customer replies.",
      share: "The reply flies the same route and lands on the owner's van; his calendar books; the van leaves for the job; an end card.",
    },
    openings: {
      'owner-alone': 'The owner alone by his van at night while paper-plane yeses fly past him (for a hook about losing quotes).',
      'unseen-yes': "Close on the customer's phone replying yes; the same yes lands on a locked phone that pulls back to reveal it's in an empty van (for a hook like \"The customer said yes. The plumber never knew.\").",
      misread: 'Close on the quote as the wrong reason is stamped on it, then it tips back as the story rewinds (for a hook like "He marked the quote too expensive. Here\'s what actually happened.").',
      outpaced: "The owner's quote goes out; then a competitor's check-in lands on the customer's phone (for a hook like \"He sent the quote. Someone else sent the follow-up.\").",
    },
    anchors: ['van', 'vanClose', 'heater', 'valve', 'house', 'sheet', 'table', 'tableClose', 'town', 'lane', 'job', 'street', 'samAlone', 'road'],
    cues: ['leak', 'call', 'quoted', 'ask', 'yes', 'wait', 'busy', 'unseen', 'texts', 'check', 'book', 'marks', 'one', 'two', 'three', 'combine', 'went', 'silence', 'checkin', 'after', 'send'],
    cueGuide: 'leak (problem: the trouble starts), call (quote: the customer gets in touch), quoted (quote: the price is said), ask (yes: the couple talk), yes (yes: the word yes), wait (yes: waiting for the call), busy (unseen: the owner is on another job), unseen (unseen: the phone out of reach), texts (rival: the competitor messages), check (rival: checking in), book (rival: booking him), marks (misread: the wrong reason), one, two, three (tally: three words spread across the first sentence, one card each), combine (tally: the word before the total, e.g. "That\'s"), went (tally: the money leaving, e.g. "went"), silence (reframe: the real reason), checkin (fix: the check-in), after (fix: when it goes out), send (share: the call to send it on)',
    cast: ['business', 'owner', 'competitor', 'competitorName', 'customer', 'partner', 'ask', 'yes', 'accept', 'checkIn', 'booked', 'bookedDay', 'reply', 'quoteRef', 'lostReason', 'realReason', 'agency', 'endLine', 'endAction'],
    castGuide: 'business (the owner\'s company, as on his van), owner (his first name), competitor (the rival company), competitorName (the rival\'s first name), customer (the customer\'s first name), partner (the customer\'s partner\'s first name), ask (the partner\'s question about going with the owner, under 10 words), yes (the customer\'s answer to the partner, under 8 words), accept (the customer\'s text to the owner accepting the quote, under 6 words), checkIn (the check-in text, under 9 words), booked (the booking, e.g. "Friday · 9:00 AM"), bookedDay (its day, e.g. "Friday"), reply (the customer\'s yes to the check-in, under 7 words), quoteRef (e.g. "Quote #204"), lostReason (the wrong reason the owner records, 1 to 3 words), realReason (the real one, e.g. "No follow-up"), agency ("AutomationWorks"), endLine (what AutomationWorks does here, under 8 words, no prices or results), endAction (the next step, e.g. "Free consultation · link in bio")',
    needs: ['quote', 'tally'],
    recurring: "The customer's yes: a paper plane carrying an accent tick, plus the quote document and the customer's phone. The plane misses the owner in the story and reaches him at the end; the quote is stamped wrong and later corrected.",
  },
  'editorial-demand': {
    arc: 'An original business mechanism explained through dimensional objects, places and a clear handoff; the opening object returns with a changed outcome.',
    fits: 'Fence and backyard gate enquiry, estimate and booking stories. Use this for the editorial 3D profile. The procedural kit currently depicts fences and backyards. Return none for unrelated trades, restaurants or logistics.',
    beatRange: [6, 14],
    anchors: ['macro', 'object', 'world', 'district', 'mechanism', 'end'],
    cues: [], cast: ['business', 'agency', 'ctaWord', 'ctaLine'],
    shots: ['product', 'neighbourhood', 'triggers', 'district', 'yard-sign', 'handoff', 'phone', 'flow', 'calendar', 'payoff', 'cta'],
    recurring: 'The same physical product, homeowner request and booking reappear at different scales. An illustrative mechanism, never an invented agency client result.',
  },
};

export const MOVES = ['follow', 'reveal', 'transform', 'accumulate', 'scale', 'hold'];

/**
 * How stories are directed on the stage (given to the creative director; the sequences in
 * video/src/stage follow the same rules). Learned from reviewing the first full renders: a connected
 * world kept every shot wide, and the actions that mattered stayed small.
 */
export const DIRECTING_RULES = [
  'The town is the foundation, not the frame for everything: whenever an object carries the story (a phone, the quote, a calendar, the money), lift it out and show it large and readable over the dimmed town.',
  'Connect shots through recurring objects and actions (the same phone, the same quote, the same paper plane), not only through one continuous wide view.',
  'Every camera move has a purpose: follow the object, reveal information, establish scale, or show a consequence. No drifting.',
  'Make the important actions large: the problem and the person reacting to it, a message reaching an unattended phone, a competitor following up, a customer booking, the owner misreading the silence.',
  'Show more than the narration says, and plant something early that pays off later (an unread message still waiting that night).',
  'Rhythm: alternate action, reveals and readable holds. Give a beat a short hold (0 to 1.5 s) when something needs reading.',
  'The ending repeats the failure with the same objects and a changed outcome, then a short invitation to share or enquire.',
  'Every figure shown adds up with what is said: line items to the quote, accepted quotes to the total; label an average as an average.',
  'On-screen labels carry story information only (a day, a name, "Unread"); never production descriptions.',
];
export const COMPOSITIONS = ['close', 'medium', 'wide'];

const str = { type: 'string' };
const num = { type: 'number' };
const treatment = { type: 'object', additionalProperties: false, required: ['name', 'metaphor', 'opening', 'payoff', 'score'], properties: {
  name: str, metaphor: str, opening: str, payoff: str,
  score: { type: 'object', additionalProperties: false, required: ['clarity', 'originality', 'payoff'], properties: { clarity: num, originality: num, payoff: num } },
} };
const beat = { type: 'object', additionalProperties: false, required: ['id', 'scene', 'narration', 'subject', 'action', 'assets', 'composition', 'camera', 'carry', 'transition', 'interest'], properties: {
  id: str, scene: { type: 'integer' }, narration: str, subject: str, action: str,
  shot: { type: 'string', enum: STAGE_SEQUENCES['editorial-demand'].shots },
  screen: { type: 'object', additionalProperties: false, required: ['title', 'body'], properties: { title: str, body: str, detail: str, next: str } },
  assets: { type: 'array', items: str },
  composition: { type: 'string', enum: COMPOSITIONS },
  camera: { type: 'object', additionalProperties: false, required: ['from', 'to'], properties: { from: str, to: str } },
  carry: { type: 'array', items: str },
  transition: { type: 'object', additionalProperties: false, required: ['move', 'how'], properties: { move: { type: 'string', enum: MOVES }, how: str } },
  interest: str,
  tag: str,
  // seconds the picture holds after the line (0 to 1.5) when something needs reading
  hold: num,
} };
const hook = { type: 'object', additionalProperties: false, required: ['line', 'opening', 'score'], properties: { line: str, opening: str, score: num } };

/** What the creative-direction step answers with (timing is added from the narration take afterwards). */
export const VISUAL_PLAN_SCHEMA = { type: 'object', additionalProperties: false, required: ['sequence', 'treatment', 'alternatives', 'cast', 'cues', 'beats'], properties: {
  // "none" when no sequence fits the story (it is then made with the scene template instead)
  sequence: { type: 'string', enum: [...Object.keys(STAGE_SEQUENCES), 'none'] },
  title: str,
  treatment, alternatives: { type: 'array', items: treatment },
  cast: { type: 'object', additionalProperties: str },
  quote: { type: 'object', additionalProperties: false, required: ['job', 'items'], properties: { job: str, items: { type: 'array', items: { type: 'array', items: { type: ['string', 'number'] } } } } },
  tally: { type: 'object', additionalProperties: false, required: ['count', 'each'], properties: {
    count: { type: 'integer' }, each: num,
    // the accepted quotes behind the total, one per lost job; they add up to count × each (each is their average)
    cards: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['job', 'amount'], properties: { job: str, amount: num } } },
  } },
  // the hook beat's opening picture (one of the sequence's openings), and five hooks written for the
  // story, each matched to an opening and scored; the three strongest become opening variants
  opening: str,
  hooks: { type: 'array', items: hook },
  cues: { type: 'object', additionalProperties: str },
  beats: { type: 'array', items: beat },
} };

const TIME_TAG = /\b(mon|tues|wednes|thurs|fri|satur|sun)day\b|\b(morning|afternoon|evening|night|tonight|today|tomorrow|week|weekend|month|days?|hours?|later)\b|\b\d{1,2}(:\d\d)?\s?(am|pm)\b/i;
const words = (t) => String(t || '').replace(/[[\]]/g, '').toLowerCase().split(/\s+/).map((w) => w.replace(/[^a-z0-9$']/g, '')).filter(Boolean);

/**
 * Problems with a plan, in plain words (empty when it can be rendered). Checks the sequence exists,
 * every beat is fully directed, cameras use the sequence's framings, every cue the sequence needs
 * points at a word actually spoken in that beat, the cast is complete, tags carry story information
 * only (a day or a time, never a production note), there are three treatments, and timings are sane.
 */
export function checkVisualPlan(plan, { scenes } = {}) {
  const out = [];
  const seq = STAGE_SEQUENCES[plan?.sequence];
  if (!seq) return [`Unknown sequence "${plan?.sequence}".`];
  const beats = Array.isArray(plan.beats) ? plan.beats : [];
  if (seq.beatRange ? beats.length < seq.beatRange[0] || beats.length > seq.beatRange[1] : beats.length !== seq.beats) out.push(`${plan.sequence} takes ${seq.beatRange ? seq.beatRange.join(' to ') : seq.beats} beats, the plan has ${beats.length}.`);
  if (seq.shots) {
    if (new Set(beats.map((b) => b.id)).size !== beats.length || beats.some((b) => !String(b.id || '').trim())) out.push('Editorial beat ids must be present and unique.');
    if (new Set(beats.map((b) => b.shot)).size < 4) out.push('Editorial stories need at least four distinct shot types.');
    if (!beats.some((b) => b.composition === 'close') || !beats.some((b) => b.composition === 'wide')) out.push('Editorial stories need both close and wide compositions.');
    if (beats[beats.length - 1]?.shot !== 'cta') out.push('The last editorial shot must deliver the CTA.');
    for (const [i, b] of beats.entries()) {
      if (!seq.shots.includes(b.shot)) out.push(`Beat ${b.id}: choose a supported editorial shot.`);
      if (i > 1 && b.shot === beats[i - 1].shot && b.shot === beats[i - 2].shot) out.push(`Beat ${b.id}: three consecutive identical shot types.`);
      if (['phone', 'handoff', 'flow', 'calendar', 'yard-sign'].includes(b.shot) && (!String(b.screen?.title || '').trim() || !String(b.screen?.body || '').trim())) out.push(`Beat ${b.id}: this shot needs readable screen title and body.`);
      if (b.shot === 'flow' && !String(b.screen?.next || '').trim()) out.push(`Beat ${b.id}: flow needs screen.next for its final step.`);
      for (const [key, limit] of [['title', 55], ['body', 125], ['detail', 110], ['next', 125]]) if (String(b.screen?.[key] || '').length > limit) out.push(`Beat ${b.id}: screen ${key} exceeds ${limit} characters.`);
    }
    if (scenes && (beats.length !== scenes.length || new Set(beats.map((b) => b.scene)).size !== scenes.length)) out.push('Editorial direction must cover every narrated scene exactly once.');
  }
  if (seq.roles) {
    const roles = Object.keys(seq.roles);
    if (beats.map((b) => b.id).join() !== roles.slice(0, beats.length).join()) out.push(`Beat ids must be the roles in order: ${roles.join(', ')}.`);
  }
  if (scenes) {
    // each beat plays one script scene, in story order, and says that scene's line
    let last = -1;
    for (const b of beats) {
      const sc = scenes[b.scene];
      if (!Number.isInteger(b.scene) || !sc) { out.push(`Beat ${b.id}: scene ${b.scene} doesn't exist.`); continue; }
      if (b.scene <= last) out.push(`Beat ${b.id}: scenes must run in story order, each used once.`);
      last = b.scene;
      if (words(b.narration).join(' ') !== words(sc.voiceover).join(' ')) out.push(`Beat ${b.id}: its narration must be scene ${b.scene}'s line word for word.`);
    }
  }
  for (const need of seq.needs || []) if (!plan[need]) out.push(`${plan.sequence} needs a ${need}.`);
  const amounts = (t) => (String(t || '').match(/\$\s?\d[\d,]*/g) || []).map((m) => Number(m.replace(/[$,\s]/g, '')));
  if (plan.quote?.items?.length) {
    const total = plan.quote.items.reduce((n, [, v]) => n + Number(v || 0), 0);
    const said = beats.flatMap((b) => amounts(b.narration));
    const quoteBeat = beats.find((b) => b.id === 'quote');
    if (quoteBeat && amounts(quoteBeat.narration).length && !amounts(quoteBeat.narration).includes(total)) out.push(`The quote's items add up to $${total}, but the quote beat says ${amounts(quoteBeat.narration).map((n) => `$${n}`).join(', ')}.`);
    else if (!quoteBeat && said.length && !said.includes(total)) out.push(`The quote's items add up to $${total}, which is never said.`);
  }
  if (plan.tally) {
    const { count, each } = plan.tally;
    if (!(Number.isInteger(count) && count > 0 && count <= 5 && each > 0)) out.push('The tally needs a count from 1 to 5 and a positive amount each.');
    const tallyBeat = beats.find((b) => b.id === 'tally');
    if (tallyBeat && amounts(tallyBeat.narration).length && !amounts(tallyBeat.narration).includes(count * each)) out.push(`The tally adds up to $${count * each}, but the tally beat says ${amounts(tallyBeat.narration).map((n) => `$${n}`).join(', ')}.`);
    const cards = plan.tally.cards;
    if (cards) {
      const sum = cards.reduce((n, c) => n + Number(c.amount || 0), 0);
      if (cards.length !== count) out.push(`The tally has ${count} lost jobs but ${cards.length} quote cards.`);
      if (sum !== count * each) out.push(`The tally's quote cards add up to $${sum}, not $${count * each} (${count} × $${each} average).`);
      if (cards.some((c) => !(c.amount > 0) || !String(c.job || '').trim())) out.push('Every tally card needs a job and a positive amount.');
    }
  }
  if (plan.opening !== undefined && seq.openings && !seq.openings[plan.opening]) out.push(`Opening "${plan.opening}" isn't one of ${Object.keys(seq.openings).join(', ')}.`);
  for (const h of plan.hooks || []) if (seq.openings && !seq.openings[h.opening]) out.push(`Hook "${h.line}": opening "${h.opening}" isn't one of ${plan.sequence}'s openings.`);
  if (!plan.treatment || (plan.alternatives || []).length < 2) out.push('Three treatments are needed: the chosen one and two alternatives.');
  for (const b of beats) {
    for (const k of ['narration', 'subject', 'action', 'interest']) if (!String(b[k] || '').trim()) out.push(`Beat ${b.id}: ${k} is missing.`);
    if (!COMPOSITIONS.includes(b.composition)) out.push(`Beat ${b.id}: composition must be close, medium or wide.`);
    for (const end of ['from', 'to']) if (!seq.anchors.includes(b.camera?.[end])) out.push(`Beat ${b.id}: camera ${end} "${b.camera?.[end]}" isn't a framing of ${plan.sequence}.`);
    if (!MOVES.includes(b.transition?.move)) out.push(`Beat ${b.id}: transition must follow, reveal, transform, accumulate, scale or hold.`);
    if (b.tag && (!TIME_TAG.test(b.tag) || b.tag.split(/\s+/).length > 4)) out.push(`Beat ${b.id}: the tag "${b.tag}" should be a short day or time, not a description.`);
    if (b.audio && !(b.audio.to > b.audio.from)) out.push(`Beat ${b.id}: its narration timing is empty.`);
    if (b.hold !== undefined && !(b.hold >= 0 && b.hold <= 1.5)) out.push(`Beat ${b.id}: hold must be 0 to 1.5 seconds.`);
  }
  for (const name of seq.cues) {
    const ref = plan.cues?.[name];
    if (!ref) { out.push(`Cue "${name}" is missing.`); continue; }
    const [id, word] = ref.split(':');
    const b = beats.find((x) => x.id === id);
    if (!b) out.push(`Cue "${name}" points at beat "${id}", which doesn't exist.`);
    else if (word && !words(b.narration).includes(word.toLowerCase())) out.push(`Cue "${name}": "${word}" isn't spoken in beat ${id}.`);
  }
  for (const k of seq.cast) if (!String(plan.cast?.[k] || '').trim()) out.push(`Cast "${k}" is missing.`);
  if (plan.quote) {
    const bad = (plan.quote.items || []).filter(([, n]) => !(Number(n) > 0));
    if (bad.length) out.push('Every quote line needs a positive amount.');
  }
  return out;
}

/**
 * Times a plan from the recorded narration: each beat plays its script scene's stretch of audio
 * (the one-take file, or the scene's own line when lines were recorded one by one). Phrase timings
 * are left to the template, which spreads them over each beat. Null when a scene has no audio.
 */
export function timePlan(plan, scenes) {
  const beats = [];
  for (const b of plan.beats) {
    const s = scenes[b.scene];
    if (!s?.audioUrl || !(s.voiceSeconds > 0)) return null;
    const from = Number(s.audioFrom) || 0;
    beats.push({ ...b, audio: { from, to: Math.round((from + s.voiceSeconds) * 1000) / 1000 }, audioUrl: s.audioUrl });
  }
  return { ...plan, audioUrl: beats[0]?.audioUrl || '', beats };
}
