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
    arc: 'A whole story about a quote that went quiet: the owner losing jobs (hook) → the customer\'s problem → the quote → the customer says yes → nobody follows up → a competitor checks in and gets it → the owner blames price → it keeps happening (a running total) → it was silence, not price → an automatic check-in → this time the yes comes back to the owner.',
    fits: 'Any trade that quotes before booking: plumbers, roofers, electricians, landscapers, renovators, cleaners. The story must follow this arc closely, one script scene per role.',
    beats: 11,
    roles: {
      hook: 'Opening question: the owner alone by his van at night while yeses fly past him.',
      problem: "The customer's trouble at home (shown as a leaking water heater in the kitchen).",
      quote: "The owner's van pulls up and the written quote lands on the kitchen table (the quote's items and total are shown).",
      yes: 'The customer and partner agree; the quote folds into a paper plane and flies off to the owner.',
      unseen: 'It reaches the owner\'s van while he is busy on another job; nobody sees it.',
      rival: 'A competitor texts to check in; the plane hops to his van and becomes a booking.',
      misread: 'That night the owner stamps the quote with the wrong reason (e.g. "Too expensive").',
      tally: 'It happened more than once: one plane per lost job flies to other vans while a total counts up.',
      reframe: 'Wide on the quiet town: the reason was silence, not price.',
      fix: "The owner's automatic check-in text goes out; the customer replies yes and the plane flies again.",
      share: "It lands on the owner's van this time and becomes a booking (the opening, resolved); the call to share.",
    },
    anchors: ['van', 'vanClose', 'heater', 'house', 'sheet', 'table', 'tableClose', 'town', 'townWide', 'lane', 'job', 'street', 'samAlone'],
    cues: ['leak', 'quoted', 'ask', 'yes', 'wait', 'busy', 'unseen', 'texts', 'check', 'book', 'marks', 'one', 'two', 'three', 'silence', 'checkin', 'send'],
    cueGuide: 'leak (problem: the trouble starts), quoted (quote: the price is said), ask (yes: the couple talk), yes (yes: the word yes), wait (yes: waiting for the call), busy (unseen: the owner is on another job), unseen (unseen: the phone out of reach), texts (rival: the competitor messages), check (rival: checking in), book (rival: booking him), marks (misread: the wrong reason), one, two, three (tally: three words spread across the line, one per lost job), silence (reframe: the real reason), checkin (fix: the check-in), send (share: the call to send it on)',
    cast: ['business', 'competitor', 'competitorName', 'partner', 'ask', 'yes', 'checkIn', 'booked', 'reply', 'quoteRef', 'lostReason'],
    castGuide: 'business (the owner\'s company, as on his van), competitor (the rival company), competitorName (the rival\'s first name), partner (the customer\'s partner\'s first name), ask (the partner\'s message asking whether to go with the owner, under 10 words), yes (the customer\'s reply saying yes, under 8 words), checkIn (the check-in text, under 9 words), booked (the booking, e.g. "Friday · 9:00 AM"), reply (the customer\'s yes to the check-in, under 7 words), quoteRef (e.g. "Quote #204"), lostReason (the wrong reason the owner records, 1 to 3 words)',
    needs: ['quote', 'tally'],
    recurring: "The customer's yes: a paper plane carrying an accent tick. It misses the owner in the story and reaches him at the end.",
  },
};

export const MOVES = ['follow', 'reveal', 'transform', 'accumulate', 'scale', 'hold'];
export const COMPOSITIONS = ['close', 'medium', 'wide'];

const str = { type: 'string' };
const num = { type: 'number' };
const treatment = { type: 'object', additionalProperties: false, required: ['name', 'metaphor', 'opening', 'payoff', 'score'], properties: {
  name: str, metaphor: str, opening: str, payoff: str,
  score: { type: 'object', additionalProperties: false, required: ['clarity', 'originality', 'payoff'], properties: { clarity: num, originality: num, payoff: num } },
} };
const beat = { type: 'object', additionalProperties: false, required: ['id', 'scene', 'narration', 'subject', 'action', 'assets', 'composition', 'camera', 'carry', 'transition', 'interest'], properties: {
  id: str, scene: { type: 'integer' }, narration: str, subject: str, action: str,
  assets: { type: 'array', items: str },
  composition: { type: 'string', enum: COMPOSITIONS },
  camera: { type: 'object', additionalProperties: false, required: ['from', 'to'], properties: { from: str, to: str } },
  carry: { type: 'array', items: str },
  transition: { type: 'object', additionalProperties: false, required: ['move', 'how'], properties: { move: { type: 'string', enum: MOVES }, how: str } },
  interest: str,
  tag: str,
} };

/** What the creative-direction step answers with (timing is added from the narration take afterwards). */
export const VISUAL_PLAN_SCHEMA = { type: 'object', additionalProperties: false, required: ['sequence', 'treatment', 'alternatives', 'cast', 'cues', 'beats'], properties: {
  // "none" when no sequence fits the story (it is then made with the scene template instead)
  sequence: { type: 'string', enum: [...Object.keys(STAGE_SEQUENCES), 'none'] },
  title: str,
  treatment, alternatives: { type: 'array', items: treatment },
  cast: { type: 'object', additionalProperties: str },
  quote: { type: 'object', additionalProperties: false, required: ['job', 'items'], properties: { job: str, items: { type: 'array', items: { type: 'array', items: { type: ['string', 'number'] } } } } },
  tally: { type: 'object', additionalProperties: false, required: ['count', 'each'], properties: { count: { type: 'integer' }, each: num } },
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
  if (beats.length !== seq.beats) out.push(`${plan.sequence} takes ${seq.beats} beats, the plan has ${beats.length}.`);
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
  }
  if (!plan.treatment || (plan.alternatives || []).length < 2) out.push('Three treatments are needed: the chosen one and two alternatives.');
  for (const b of beats) {
    for (const k of ['narration', 'subject', 'action', 'interest']) if (!String(b[k] || '').trim()) out.push(`Beat ${b.id}: ${k} is missing.`);
    if (!COMPOSITIONS.includes(b.composition)) out.push(`Beat ${b.id}: composition must be close, medium or wide.`);
    for (const end of ['from', 'to']) if (!seq.anchors.includes(b.camera?.[end])) out.push(`Beat ${b.id}: camera ${end} "${b.camera?.[end]}" isn't a framing of ${plan.sequence}.`);
    if (!MOVES.includes(b.transition?.move)) out.push(`Beat ${b.id}: transition must follow, reveal, transform, accumulate, scale or hold.`);
    if (b.tag && (!TIME_TAG.test(b.tag) || b.tag.split(/\s+/).length > 4)) out.push(`Beat ${b.id}: the tag "${b.tag}" should be a short day or time, not a description.`);
    if (b.audio && !(b.audio.to > b.audio.from)) out.push(`Beat ${b.id}: its narration timing is empty.`);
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
