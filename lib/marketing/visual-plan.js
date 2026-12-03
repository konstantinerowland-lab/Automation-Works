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
};

export const MOVES = ['follow', 'reveal', 'transform', 'accumulate', 'scale', 'hold'];
export const COMPOSITIONS = ['close', 'medium', 'wide'];

const str = { type: 'string' };
const num = { type: 'number' };
const treatment = { type: 'object', additionalProperties: false, required: ['name', 'metaphor', 'opening', 'payoff', 'score'], properties: {
  name: str, metaphor: str, opening: str, payoff: str,
  score: { type: 'object', additionalProperties: false, required: ['clarity', 'originality', 'payoff'], properties: { clarity: num, originality: num, payoff: num } },
} };
const beat = { type: 'object', additionalProperties: false, required: ['id', 'narration', 'subject', 'action', 'assets', 'composition', 'camera', 'carry', 'transition', 'interest'], properties: {
  id: str, narration: str, subject: str, action: str,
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
  sequence: { type: 'string', enum: Object.keys(STAGE_SEQUENCES) },
  treatment, alternatives: { type: 'array', items: treatment },
  cast: { type: 'object', additionalProperties: str },
  quote: { type: 'object', additionalProperties: false, required: ['job', 'items'], properties: { job: str, items: { type: 'array', items: { type: 'array', items: { type: ['string', 'number'] } } } } },
  cues: { type: 'object', additionalProperties: str },
  beats: { type: 'array', items: beat },
} };

const TIME_TAG = /\b(mon|tues|wednes|thurs|fri|satur|sun)day\b|\b(morning|afternoon|evening|night|tonight|today|tomorrow|week|weekend|month)\b|\b\d{1,2}(:\d\d)?\s?(am|pm)\b/i;
const words = (t) => String(t || '').replace(/[[\]]/g, '').toLowerCase().split(/\s+/).map((w) => w.replace(/[^a-z0-9$']/g, '')).filter(Boolean);

/**
 * Problems with a plan, in plain words (empty when it can be rendered). Checks the sequence exists,
 * every beat is fully directed, cameras use the sequence's framings, every cue the sequence needs
 * points at a word actually spoken in that beat, the cast is complete, tags carry story information
 * only (a day or a time, never a production note), there are three treatments, and timings are sane.
 */
export function checkVisualPlan(plan) {
  const out = [];
  const seq = STAGE_SEQUENCES[plan?.sequence];
  if (!seq) return [`Unknown sequence "${plan?.sequence}".`];
  const beats = Array.isArray(plan.beats) ? plan.beats : [];
  if (beats.length !== seq.beats) out.push(`${plan.sequence} takes ${seq.beats} beats, the plan has ${beats.length}.`);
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

/** Fold the take's word timings into a plan: each beat's stretch of audio and its phrase timings. */
export function timePlan(plan, beatsAudio) {
  return { ...plan, beats: plan.beats.map((b, i) => ({ ...b, ...beatsAudio[i] })) };
}
