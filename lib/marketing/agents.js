// The agents. Each one is a plain function: it reads a video, does its step (through the
// spending cap) and returns what changed. The pipeline decides what runs next.
import { randomBytes } from 'node:crypto';
import { askClaude } from './claude.js';
import { BRAND_BRIEF, SERVICES, INDUSTRIES } from './brand.js';
import { MODELS, SITE } from './config.js';
import { ARCS, STORY_ARCS, HOOK_STYLES, SCENE_KINDS, SCENE_GUIDE, figuresCheck, brandPlacementCheck, spoken, cleanScene } from './story.js';

const str = { type: 'string' };
const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const arr = (items) => ({ type: 'array', items });

/** Brand rules first, then the playbook of lessons (both stable between calls, so they cache). */
export const systemWith = (playbook) => (playbook ? `${BRAND_BRIEF}\n\n${playbook}` : BRAND_BRIEF);

/** Short code that ties a video to the leads it brings in, e.g. V7K2QX. */
export function newVideoCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = randomBytes(5);
  return 'V' + [...bytes].map((b) => alphabet[b % alphabet.length]).join('');
}

export const isVideoCode = (s) => /^V[A-Z0-9]{5}$/.test(String(s || ''));

/** The tracked free-audit link for one video on one platform. */
export function auditLink(code, platform) {
  const q = new URLSearchParams({ v: code, utm_source: platform, utm_medium: 'social', utm_campaign: 'aw-videos' });
  return `${SITE}/free-audit/?${q}`;
}

// ---------------------------------------------------------------- Strategist

const IDEAS_SCHEMA = obj({
  ideas: arr(obj({
    title: str,
    service: { type: 'string', enum: SERVICES },
    industry: { type: 'string', enum: INDUSTRIES },
    hook: str,
    shows: str,
    format: str,
    gag: str,
    arc: { type: 'string', enum: ARCS },
    hookStyle: { type: 'string', enum: HOOK_STYLES },
  })),
});

export async function strategist({ budget, count, cartoons = 0, mainStyle = 'story', recentTitles, learnings, playbook = '', client }) {
  const stories = mainStyle === 'story' ? count - cartoons : 0;
  const prompt = [
    `Propose ${count} video ideas for today.`,
    'Each idea: a short title, the service pillar, the industry, the opening line (hook, under 12 words, spoken in the first 2 seconds), what the animation shows step by step (one sentence), the format (for example "35 s animated demo with voiceover"), and the gag: one funny or emotional visual moment from the customer\'s day that the problem causes (for example "the roofer\'s phone slides off the roof into the neighbour\'s pool").',
    'Spread the ideas across the three pillars and across industries, favouring the five main industries.',
    stories > 0 ? [
      `${stories === count ? 'Every idea' : `${stories} of the ideas`} will be made as a story explainer. These are NOT ads: each one is an interesting everyday issue that normal people would watch for its own sake (most viewers are customers, not business owners), like "why your takeout costs more on the app" or "what happens to your call when nobody picks up". It is told as a short story about one fictional local business, and only in the last few seconds does it show how AutomationWorks would fix it. Title and hook are about the issue, never about AutomationWorks or automation. Give each one a story arc and spread the arcs so the day doesn't feel samey (no arc more than 3 times):`,
      ...Object.entries(STORY_ARCS).map(([k, v]) => `- ${k}: ${v}`),
      'The hook is the first thing the narrator says and must stop the scroll in 2 seconds. Vary hookStyle across the day: number (a striking illustrative figure, e.g. "This takeout spot lost $672 on one Friday."), question, pov ("POV: you call your favourite takeout and nobody picks up."), bold_statement, or mistake ("The biggest mistake busy restaurants make on Friday nights.").',
    ].join('\n') : 'Set arc to money_leak and hookStyle to the closest match; they are not used for these videos.',
    cartoons > 0 ? `Order the ideas so the ${cartoons === 1 ? 'first one has' : `first ${cartoons} have`} the strongest, most visual gag: ${cartoons === 1 ? 'it' : 'they'} will be made as animated cartoon episodes (a silent visual gag first, then the narrated fix). The rest become illustrated explainers.` : '',
    recentTitles.length ? `Recent videos (do not repeat these or make near-copies):\n- ${recentTitles.join('\n- ')}` : 'There are no earlier videos yet.',
    learnings ? `What performed best recently, from the Analyst:\n${learnings}` : '',
  ].filter(Boolean).join('\n\n');
  const out = await askClaude({
    budget, client, agent: 'strategist', model: MODELS.strategist, system: systemWith(playbook), prompt,
    schema: IDEAS_SCHEMA, maxTokens: 6000, effort: 'medium', detail: `${count} ideas`,
  });
  return out.ideas.slice(0, count);
}

const RESTORY_SCHEMA = obj({
  ideas: arr(obj({ n: { type: 'integer' }, title: str, hook: str, shows: str, arc: { type: 'string', enum: ARCS }, hookStyle: { type: 'string', enum: HOOK_STYLES } })),
});

/**
 * Rewrites ideas that were planned as product explainers into story ideas on the same topic: an
 * issue-first title and hook anyone would watch, and a story arc spread across the batch so the
 * day doesn't feel samey. The service and industry stay. Returns [{ n, title, hook, shows, arc, hookStyle }].
 */
export async function restoryIdeas({ budget, ideas, playbook = '', client }) {
  const most = Math.max(2, Math.ceil(ideas.length / ARCS.length) + 1);
  const prompt = [
    `Rewrite these ${ideas.length} video ideas as story explainers. They were written as product explainers, so their titles and hooks pitch the fix. Keep each one's topic, service and industry (the problem it is about stays the same), but rewrite it as a story idea.`,
    'A story explainer is NOT an ad: it is an interesting everyday issue that normal people would watch for its own sake (most viewers are customers, not business owners), like "why your takeout costs more on the app" or "what happens to your call when nobody picks up". It is told as a short story about one fictional local business, and only in the last few seconds does it show how AutomationWorks would fix it. Title and hook are about the issue, never about AutomationWorks, automation or the fix.',
    'For each idea: title (short, about the issue), hook (the first thing the narrator says, under 12 words, stops the scroll in 2 seconds), shows (one sentence: the story beat by beat, the fix only at the end), arc and hookStyle.',
    `Story arcs (spread them across the batch: no arc more than ${most} times):\n${Object.entries(STORY_ARCS).map(([k, v]) => `- ${k}: ${v}`).join('\n')}`,
    'Vary hookStyle across the batch: number (a striking illustrative figure, e.g. "This takeout spot lost $672 on one Friday."), question, pov ("POV: you call your favourite takeout and nobody picks up."), bold_statement, or mistake ("The biggest mistake busy restaurants make on Friday nights."). Figures stay small and believable, never a percentage, never a price or result of AutomationWorks.',
    'No two ideas may have the same title or a near-identical hook.',
    `Ideas (return one entry per idea with its number n):\n${ideas.map((d, i) => `${i + 1}. ${d.title} | ${d.service} | ${d.industry} | Hook: ${d.hook} | Shows: ${d.shows}`).join('\n')}`,
  ].join('\n\n');
  const out = await askClaude({
    budget, client, agent: 'strategist', model: MODELS.strategist, system: systemWith(playbook), prompt,
    schema: RESTORY_SCHEMA, maxTokens: 7000, effort: 'medium', detail: `${ideas.length} ideas rewritten as stories`,
  });
  return out.ideas.filter((x) => Number.isInteger(x.n) && x.n >= 1 && x.n <= ideas.length && x.title && x.hook);
}

// ---------------------------------------------------------------- Scriptwriter

/** What the animation can draw for a scene. The video template has one design per type. */
export const VISUAL_TYPES = ['missed_call', 'text_message', 'chat', 'web_form', 'email', 'calendar', 'crm_card', 'notification', 'checklist', 'social_post', 'cta'];

const SCRIPT_SCHEMA = obj({
  durationSeconds: { type: 'integer' },
  scenes: arr(obj({ voiceover: str, onScreen: str, visual: str, visualType: { type: 'string', enum: VISUAL_TYPES }, items: arr(str) })),
  captions: obj({ instagram: str, tiktok: str, youtubeTitle: str, youtubeDescription: str }),
  hashtags: obj({ instagram: arr(str), tiktok: arr(str) }),
});

// A cartoon episode: AI-drawn shots (one storyboard frame per shot, animated for 4 s), a narrator
// over the fix, and the logo end card drawn in code. Text on screens is never drawn by the image
// model (it comes out garbled): it is an overlay picture drawn in code on top of the shot.
export const OVERLAY_TYPES = ['none', ...VISUAL_TYPES.filter((t) => t !== 'cta')];

const CARTOON_SCENE = { voiceover: str, onScreen: str, visual: str, still: str, motion: str, visualType: { type: 'string', enum: OVERLAY_TYPES }, items: arr(str) };
const CARTOON_SCHEMA = obj({
  durationSeconds: { type: 'integer' },
  character: str,
  setting: str,
  scenes: arr(obj(CARTOON_SCENE)),
  cta: str,
  captions: obj({ instagram: str, tiktok: str, youtubeTitle: str, youtubeDescription: str }),
  hashtags: obj({ instagram: arr(str), tiktok: arr(str) }),
});

const CAPTION_RULES = (video) => [
  'Captions: write each one for its platform. Instagram: 1 to 3 short sentences ending with "Book a free audit at the link in our bio." TikTok: one or two lines with the key words people would search, same ending. YouTube: a searchable title under 70 characters, and a description of 2 to 3 sentences that ends with the link below on its own line.',
  `YouTube link: ${auditLink(video.code, 'youtube')}`,
  'Hashtags: 3 to 5 for Instagram, 3 to 5 for TikTok, specific to the industry and automation.',
];

async function cartoonScript({ budget, video, playbook, client, fixes }) {
  const d = video.data;
  const prompt = [
    'Write the shot list for this approved idea as a short flat 2D cartoon episode (vertical 9:16).',
    `Title: ${video.title}\nService: ${video.service}\nIndustry: ${video.industry}\nHook: ${d.hook}\nGag: ${d.gag || '(make one up from the hook)'}\nWhat it shows: ${d.shows}`,
    'Structure: 2 or 3 shots of a silent visual gag first (the customer\'s problem, funny or emotional, with a clear stakes moment in the first 2 seconds), then 2 or 3 narrated shots of the fix (the automation working concretely on a phone or screen), then the relief. 4 to 6 shots in total, each exactly one beat and about 4 seconds long. The punchline gets its own close shot.',
    'character: one sentence describing the main character so every frame draws the same person (age, build, hair, clothes with colours, one prop). setting: one sentence for the place and light.',
    'For each shot: voiceover (empty for silent gag shots; otherwise one short narrated line that fits in about 4 seconds, under 14 words), onScreen (a short subtitle-style caption under 8 words, or empty), visual (one sentence of what happens), still (the storyboard frame for the image model: the exact moment, the character\'s pose and expression, framing such as close-up or wide, and the struggle described explicitly. No words, letters or logos anywhere in the frame; phone and computer screens stay blank or glowing), motion (what moves during the 4 seconds and how the camera moves, one beat only, no cuts), visualType and items (the screen text drawn on top in code: missed_call, text_message, chat, web_form, email, calendar, crm_card, notification, checklist or social_post with the same item rules as always, or "none" with no items).',
    'items are short (under 40 characters each), realistic but generic: no real names, phone numbers, emails, prices, percentages or results.',
    'cta: the narrator\'s closing line over the logo end card. It must end with "Book a free audit at the link in our bio."',
    'Set durationSeconds to about 4 per shot plus 3 for the end card.',
    ...CAPTION_RULES(video),
    fixes.length ? `Fix these problems from the last review:\n${fixes.join('\n')}` : '',
  ].filter(Boolean).join('\n\n');
  const out = await askClaude({
    budget, client, agent: 'scriptwriter', model: MODELS.scriptwriter, system: systemWith(playbook), prompt,
    schema: CARTOON_SCHEMA, maxTokens: 6000, effort: 'medium', videoId: video.id, detail: 'cartoon shot list and captions',
  });
  return { ...out, scenes: out.scenes.slice(0, 7).map((s) => ({ ...s, items: s.visualType === 'none' ? [] : s.items })) };
}

export async function scriptwriter({ budget, video, playbook = '', client }) {
  const d = video.data;
  if (d.style === 'cartoon' || d.style === 'story') {
    const notes = (d.notes || []).filter((n) => n.forScript).map((n) => `- ${n.from}: ${n.text}`);
    return (d.style === 'story' ? storyScript : cartoonScript)({ budget, video, playbook, client, fixes: notes });
  }
  const fixes = (d.notes || []).filter((n) => n.forScript).map((n) => `- ${n.from}: ${n.text}`);
  const prompt = [
    `Write the script for this approved idea.`,
    `Title: ${video.title}\nService: ${video.service}\nIndustry: ${video.industry}\nHook: ${d.hook}\nWhat it shows: ${d.shows}\nFormat: ${d.format}`,
    'Return 4 to 6 scenes. Each scene: the voiceover line, the short on-screen text (under 8 words), a one-sentence description of what the animation shows, the visualType, and items. The first scene is the hook. The last scene is the call to action and uses visualType "cta".',
    'visualType picks the animated picture: missed_call (a phone with a missed call; items: [caller or business type]), text_message (an SMS thread; items: the messages in order, customer first), chat (a website or social chat; items: the messages in order), web_form (a form being filled; items: field labels), email (an email arriving; items: [subject, first line]), calendar (a booking appearing; items: [booking label, day and time like "Thu 2:30 pm"]), crm_card (a contact card; items: [contact type, then 1 to 3 tags]), notification (phone notifications; items: 1 to 3 notification lines), checklist (steps ticking off; items: 2 to 4 steps), social_post (a social post with comments; items: [post line, then 1 to 2 comments]), cta (the closing card; items: []).',
    'items are short (under 40 characters each), realistic but generic: no real names, phone numbers, emails, prices, percentages or results.',
    'Total 20 to 45 seconds of speech (about 2.5 words per second). Set durationSeconds to your estimate.',
    'Captions: write each one for its platform. Instagram: 1 to 3 short sentences ending with "Book a free audit at the link in our bio." TikTok: one or two lines with the key words people would search, same ending. YouTube: a searchable title under 70 characters, and a description of 2 to 3 sentences that ends with the link below on its own line.',
    `YouTube link: ${auditLink(video.code, 'youtube')}`,
    'Hashtags: 3 to 5 for Instagram, 3 to 5 for TikTok, specific to the industry and automation.',
    fixes.length ? `Fix these problems from the last review:\n${fixes.join('\n')}` : '',
  ].filter(Boolean).join('\n\n');
  return askClaude({
    budget, client, agent: 'scriptwriter', model: MODELS.scriptwriter, system: systemWith(playbook), prompt,
    schema: SCRIPT_SCHEMA, maxTokens: 6000, effort: 'medium', videoId: video.id, detail: 'script and captions',
  });
}

// A story explainer: a short story about one fictional business, one beat per scene, each scene drawn
// in code from a small library (story.js). The narrator reads each scene's line; key words in
// [brackets] are boxed in orange in the captions.
const STORY_LINE = obj({ text: str, amount: { type: 'number' }, flag: { type: 'string', enum: ['', 'bad', 'good', 'highlight'] } });
const STORY_SCENE = { kind: { type: 'string', enum: SCENE_KINDS }, voiceover: str, label: str, lines: arr(STORY_LINE), count: { type: 'integer' }, amount: { type: 'number' } };
const STORY_SCHEMA = obj({
  durationSeconds: { type: 'integer' },
  business: str,
  scenes: arr(obj(STORY_SCENE)),
  captions: obj({ instagram: str, tiktok: str, youtubeTitle: str, youtubeDescription: str }),
  hashtags: obj({ instagram: arr(str), tiktok: arr(str) }),
});

const STORY_RULES = [
  'This is not an ad. It is an interesting everyday issue told as a story that anyone would watch to the end, even someone who has never run a business. Write it for curious customers: surprising details, a little tension, a clear payoff.',
  'Structure: scene 1 is the hook: its voiceover starts with the opening line, and its picture must grab attention from the very first frame (a big number, a phone ringing out, tickets piling up), not a slow establishing shot. Then the issue unfolds as small concrete beats with something new in every scene, building to the consequence. Only then the turn ("At AutomationWorks, we set up..."), the fix shown working, and the close.',
  'AutomationWorks, automation and any fix may NOT appear in the first two thirds of the scenes (the code checks this). The company gets the last 2 or 3 scenes only.',
  'The last scene is either a share scene ("Know someone who runs a [restaurant]? Send this to them before their next Friday rush.") or a fix or printout scene ending with "Book a free audit at the link in our bio." The logo end card with the free audit is added after it automatically.',
  '7 to 11 scenes, one beat each. Each voiceover is 4 to 16 words, spoken at about 2.6 words a second; 30 to 50 seconds in total. Set durationSeconds to your estimate.',
  'In every voiceover, put square brackets around the one or two key words the viewer should see highlighted, for example "Every cook is [buried] in tickets." Write money amounts in digits with a dollar sign ("$600"), never in words.',
  'Use at least 5 different scene kinds, never the same kind twice in a row, and at most 3 phone scenes (search, call, checkout, texts, share) in a row.',
  'Figures: only if the arc needs them. Keep them small and believable and consistent: a tally shows count × amount and the total is worked out for you (do not write it). Every dollar amount the narrator says must match a figure on screen ("more than $600" is fine when the tally makes $672). Never a percentage. Never a price of AutomationWorks or a result AutomationWorks achieved.',
  'Screen text: label under 32 characters; each line under 40 characters. Realistic but generic: the business is fictional with a plain made-up name, no real businesses, people\'s first names only, phone numbers only as (555) numbers, no emails, no percentages.',
  'Set amount and count to 0 where a kind does not use them, and lines to [] where it has none.',
];

async function storyScript({ budget, video, playbook, client, fixes }) {
  const d = video.data;
  const prompt = [
    'Write this approved idea as a story explainer (vertical 9:16).',
    `Title: ${video.title}\nService: ${video.service}\nIndustry: ${video.industry}\nOpening line (hook): ${d.hook}\nWhat it shows: ${d.shows}\nStory arc: ${STORY_ARCS[d.arc] || STORY_ARCS.money_leak}`,
    'The story is about ONE fictional local business in this industry. business: its plain, believable made-up name.',
    ...STORY_RULES,
    SCENE_GUIDE,
    ...CAPTION_RULES(video),
    fixes.length ? `Fix these problems from the last review:\n${fixes.join('\n')}` : '',
  ].filter(Boolean).join('\n\n');
  const out = await askClaude({
    budget, client, agent: 'scriptwriter', model: MODELS.scriptwriter, system: systemWith(playbook), prompt,
    schema: STORY_SCHEMA, maxTokens: 8000, effort: 'medium', videoId: video.id, detail: 'story script and captions',
  });
  return { ...out, business: String(out.business || '').slice(0, 40), scenes: out.scenes.slice(0, 12).map(cleanScene) };
}

/** One line per scene for prompts: what it shows and what it says. */
export const describeScene = (s, i) => (s.kind
  ? `${i + 1}. [${s.kind}] Voiceover: ${s.voiceover} | Label: ${s.label} | Screen text: ${(s.lines || []).map((l) => `${l.text}${l.amount ? ` (${l.amount})` : ''}${l.flag ? ` [${l.flag}]` : ''}`).join(' | ')}${s.count ? ` | count ${s.count}` : ''}${s.amount ? ` | amount ${s.amount}` : ''}`
  : `${i + 1}. Voiceover: ${s.voiceover}\n   On screen: ${s.onScreen}\n   Shows: ${s.visual}\n   Animation text: ${(s.items || []).join(' | ')}`);

// ---------------------------------------------------------------- Compliance

// Fast checks that need no AI. Anything they catch fails the video outright.
const HARD_RULES = [
  [/\$\s?\d|\b\d+\s?(dollars|bucks|cad|usd)\b/i, 'Mentions a price or dollar amount'],
  [/\b\d+(\.\d+)?\s?%/, 'Uses a percentage (an unverified result)'],
  [/\b(cheap|affordable|low[- ]cost|pricing|price|fees?|per month|starting at)\b/i, 'Talks about price or cost'],
  [/\b(guarantee[sd]?|100 ?percent|never miss (a|another) (lead|call|customer) again)\b/i, 'Makes a guarantee'],
  [/\b(testimonial|our clients? (say|said|love)|case study|reviews? from|rated #?1|number one|#1)\b/i, 'Claims clients, testimonials or rankings'],
  [/\b(\d+x|\d+ times) (more|faster|better)|\b(doubled?|tripled?|in half)\b/i, 'Claims a result or comparison'],
  [/\b(save[sd]?|saving) \d+|\b\d+ (hours|minutes) (saved|a week|every week)/i, 'Claims time or money saved'],
];

/** Story scenes may show illustrative figures (checked by figuresCheck), but never AutomationWorks' own prices. */
const STORY_SKIPS = new Set([HARD_RULES[0][1], HARD_RULES[2][1]]);
const OWN_PRICE = /automation ?works[^.!?]{0,80}(\$\s?\d|\bprice|\bcosts?\b|\bfees?\b|per month)/i;

export function hardCheck(video) {
  const d = video.data;
  const story = d.style === 'story';
  const sceneText = (d.scenes || []).flatMap((s, i) => (story
    ? [[`Scene ${i + 1} voiceover`, spoken(s.voiceover)], [`Scene ${i + 1} label`, s.label], ...(s.lines || []).map((l) => [`Scene ${i + 1} screen text`, l.text])]
    : [[`Scene ${i + 1} voiceover`, s.voiceover], [`Scene ${i + 1} on-screen text`, s.onScreen], ...(s.items || []).map((it) => [`Scene ${i + 1} animation text`, it])]));
  const problems = [];
  if (story) {
    for (const [where, text] of sceneText) {
      for (const [re, rule] of HARD_RULES) {
        if (STORY_SKIPS.has(rule)) continue;
        const m = String(text || '').match(re);
        if (m) problems.push({ where, quote: m[0], rule });
      }
      const own = String(text || '').match(OWN_PRICE);
      if (own) problems.push({ where, quote: own[0], rule: 'Mentions a price of AutomationWorks' });
    }
    problems.push(...figuresCheck(d.scenes || []), ...brandPlacementCheck(d.scenes || []));
  }
  const pieces = [
    ['Title', video.title], ['Hook', story ? '' : d.hook],
    ...(story ? [] : sceneText),
    ['End card line', d.cta],
    ['Instagram caption', d.captions?.instagram], ['TikTok caption', d.captions?.tiktok],
    ['YouTube title', d.captions?.youtubeTitle],
    ['YouTube description', String(d.captions?.youtubeDescription || '').replace(/https?:\/\/\S+/g, '')],
  ];
  for (const [where, text] of pieces) {
    for (const [re, rule] of HARD_RULES) {
      const m = String(text || '').match(re);
      if (m) problems.push({ where, quote: m[0], rule });
    }
  }
  return problems;
}

/** Word-overlap similarity between two titles (0 to 1). */
export function similarity(a, b) {
  const words = (s) => new Set(String(s).toLowerCase().match(/[a-z]{4,}/g) || []);
  const A = words(a), B = words(b);
  if (!A.size || !B.size) return 0;
  let shared = 0;
  for (const w of A) if (B.has(w)) shared++;
  return shared / Math.min(A.size, B.size);
}

const REVIEW_SCHEMA = obj({
  pass: { type: 'boolean' },
  problems: arr(obj({ where: str, quote: str, rule: str, fix: str })),
});

export async function compliance({ budget, video, recentTitles, playbook = '', client }) {
  const problems = hardCheck(video);
  const near = recentTitles.filter((t) => t !== video.title && similarity(t, video.title) >= 0.75);
  if (near.length) problems.push({ where: 'Title', quote: video.title, rule: `Too similar to a recent video: "${near[0]}"`, fix: 'Change the angle, industry or automation.' });
  if (problems.length) return { pass: false, problems, checkedBy: 'rules' };

  const d = video.data;
  const prompt = [
    'Check this video against the rules. Fail it if ANY rule is broken, quoting the exact words. Do not fail it for style preferences.',
    `Title: ${video.title}\nService: ${video.service}\nIndustry: ${video.industry}`,
    d.style === 'story' ? `This is a story explainer about a fictional business${d.business ? ` ("${d.business}")` : ''}. Its illustrative figures are allowed under the exception in the rules, and the code has already checked that they add up; fail it only if a figure is presented as a real statistic, a result AutomationWorks achieved or an AutomationWorks price, or if the story misdescribes what AutomationWorks offers.` : '',
    `Scenes:\n${(d.scenes || []).map(describeScene).join('\n')}`,
    `Captions:\nInstagram: ${d.captions?.instagram}\nTikTok: ${d.captions?.tiktok}\nYouTube title: ${d.captions?.youtubeTitle}\nYouTube description: ${d.captions?.youtubeDescription}`,
  ].filter(Boolean).join('\n\n');
  const review = await askClaude({
    budget, client, agent: 'compliance', model: MODELS.compliance, system: systemWith(playbook), prompt,
    schema: REVIEW_SCHEMA, maxTokens: 2000, effort: 'low', videoId: video.id, detail: 'rules check',
  });
  return { pass: review.pass && review.problems.length === 0, problems: review.problems, checkedBy: 'rules and Claude' };
}

// ---------------------------------------------------------------- Quality check (after rendering)

/** What the quality check looks for. Each failed shot is logged under one or more of these. */
export const QC_CATEGORIES = ['garbled_text', 'wrong_action', 'character_drift', 'continuity', 'other'];
export const QC_CATEGORY_NAMES = {
  garbled_text: 'Garbled or cut-off text', wrong_action: 'Wrong or missing action', character_drift: 'Character or object drift',
  continuity: 'Continuity jump', other: 'Other defect',
};

const QC_SCHEMA = obj({
  shots: arr(obj({ scene: { type: 'integer' }, pass: { type: 'boolean' }, problems: arr(obj({ category: { type: 'string', enum: QC_CATEGORIES }, detail: str })) })),
});

/**
 * Look at sampled frames of every shot and pass or fail each one.
 * @param {object} o
 * @param {{ scene: number, frames: string[] }[]} o.shots  scene numbers start at 1; frames are image URLs
 */
export async function qcShots({ budget, video, shots, playbook = '', client }) {
  const scenes = video.data.scenes || [];
  const content = [{
    type: 'text',
    text: [
      `Check the finished video "${video.title}" before the owner reviews it. Below are frames from each shot (near its start, middle and end), with what the shot is meant to show.`,
      'For each shot, pass it or fail it. Fail it only for defects a viewer would notice, and quote what you see:',
      '- garbled_text: text that is misspelled, scrambled, made-up lettering, cut off, overlapping or unreadable. Compare with the intended text.',
      '- wrong_action: the picture does not show what the shot is meant to show, or a described action or beat is missing.',
      '- character_drift: a person, mascot or object changes look (face, clothes, colours, proportions) between frames or shots.',
      '- continuity: props, positions, layout or setting jump between frames or shots, or something appears or vanishes without reason.',
      '- other: anything else clearly broken (blank or black frame, glitch, cropped logo, off-brand colours, a picture still sliding in or half off screen where the shot should have settled).',
      'Do not fail a shot for taste or style. Also check the playbook lessons that can be seen in a picture.',
    ].join('\n'),
  }];
  for (const shot of shots) {
    const s = scenes[shot.scene - 1] || {};
    content.push({ type: 'text', text: s.kind
      ? `Shot ${shot.scene} (a "${s.kind}" scene). Heading: "${s.label || ''}". Screen text: ${(s.lines || []).map((l) => `"${l.text}"`).join(', ') || 'none'}. Caption at the top (from the voiceover): "${spoken(s.voiceover)}".`
      : `Shot ${shot.scene}. On-screen text: "${s.onScreen || ''}". Animation text: ${(s.items || []).map((x) => `"${x}"`).join(', ') || 'none'}. Voiceover: "${s.voiceover || ''}". Should show: ${s.visual || ''}` });
    for (const url of shot.frames) content.push({ type: 'image', source: { type: 'url', url } });
  }
  const out = await askClaude({
    budget, client, agent: 'compliance', service: 'qc', model: MODELS.qc, system: systemWith(playbook), prompt: content,
    schema: QC_SCHEMA, maxTokens: 2500, effort: 'low', videoId: video.id, detail: `shot check (${shots.length} shots)`,
  });
  // Only answers about shots that were actually sent count; a shot with problems is a fail.
  const sent = new Set(shots.map((x) => x.scene));
  return out.shots.filter((x) => sent.has(x.scene)).map((x) => ({ ...x, pass: x.pass && x.problems.length === 0 }));
}

const FIX_SCHEMA = obj({
  scenes: arr(obj({ scene: { type: 'integer' }, voiceover: str, onScreen: str, visual: str, visualType: { type: 'string', enum: VISUAL_TYPES }, items: arr(str) })),
});
const CARTOON_FIX_SCHEMA = obj({ scenes: arr(obj({ scene: { type: 'integer' }, ...CARTOON_SCENE })) });
const STORY_FIX_SCHEMA = obj({ scenes: arr(obj({ scene: { type: 'integer' }, ...STORY_SCENE })) });

/** Rewrite only the shots that failed the quality check (the rest of the approved script stays). */
export async function fixScenes({ budget, video, failures, playbook = '', client }) {
  const scenes = video.data.scenes || [];
  const cartoon = video.data.style === 'cartoon';
  const story = video.data.style === 'story';
  const prompt = [
    'The quality check found problems in these shots of a finished video. Rewrite ONLY these scenes so the problem cannot happen again, keeping the meaning, the order of the story and the rules. Keep text short so nothing is cut off.',
    `Title: ${video.title}`,
    `Whole script for context:\n${story ? scenes.map(describeScene).join('\n') : scenes.map((s, i) => `${i + 1}. [${s.visualType}] Voiceover: ${s.voiceover} | On screen: ${s.onScreen} | Shows: ${s.visual} | Animation text: ${(s.items || []).join(' | ')}${s.still ? ` | Frame: ${s.still} | Motion: ${s.motion}` : ''}`).join('\n')}`,
    story ? `This is a story explainer. Keep the scene's kind unless the kind itself caused the problem, keep [brackets] around key words, and keep every figure consistent with the rest of the story.\n\n${SCENE_GUIDE}` : '',
    cartoon ? `This is a cartoon episode. Main character: ${video.data.character || ''}. Keep the same character and place. The frame description (still) must not ask for any words or letters; screen text goes in items. One beat per shot.` : '',
    `Shots to fix:\n${failures.map((f) => `Shot ${f.scene}: ${f.problems.map((p) => `${p.category}: ${p.detail}`).join('; ')}`).join('\n')}`,
    story ? 'Return one entry per shot to fix, with its scene number and every field of the new scene (label under 32 characters, each line under 40 characters).'
      : 'Return one entry per shot to fix, with its scene number and every field of the new scene (same field rules as the original script: on-screen text under 8 words, animation text under 40 characters each, no names, numbers, prices or results).',
  ].filter(Boolean).join('\n\n');
  const out = await askClaude({
    budget, client, agent: 'scriptwriter', model: MODELS.scriptwriter, system: systemWith(playbook), prompt,
    schema: cartoon ? CARTOON_FIX_SCHEMA : story ? STORY_FIX_SCHEMA : FIX_SCHEMA, maxTokens: 3000, effort: 'medium', videoId: video.id, detail: 'redo failed shots',
  });
  const wanted = new Set(failures.map((f) => f.scene));
  return out.scenes.filter((x) => wanted.has(x.scene) && x.scene >= 1 && x.scene <= scenes.length).map((x) => (story ? { scene: x.scene, ...cleanScene(x) } : x));
}

// ---------------------------------------------------------------- Lessons from your notes

const LESSON_SCHEMA = obj({ general: { type: 'boolean' }, lesson: str, reason: str });

/** Turn one review note into a short general lesson for the playbook (or say there is none). */
export async function proposeLesson({ budget, note, stage, video, playbook = '', client }) {
  const d = video?.data || {};
  const prompt = [
    `Turn the owner's review note into a lesson for the playbook. The owner ${stage === 'final_review' ? 'sent the finished video back' : 'rejected the idea'} with this note:\n"${note}"`,
    video ? `The video: ${video.title} (${video.service}, ${video.industry}). Hook: ${d.hook || ''}. Shows: ${d.shows || ''}.${d.scenes ? `\nScript: ${d.scenes.map((s, i) => `${i + 1}. ${s.voiceover} [on screen: ${s.onScreen}]`).join(' ')}` : ''}` : '',
    'Write ONE short, general lesson (one or two sentences, under 250 characters, an instruction) that would help the team avoid the same kind of mistake on future, different videos.',
    'Set general to false, with an empty lesson, if the note only concerns this one video and teaches nothing general, if the playbook already covers it, or if following it would break the brand rules. Do not invent facts the note does not support. Give a one-sentence reason either way.',
  ].filter(Boolean).join('\n\n');
  const out = await askClaude({
    budget, client, agent: 'analyst', model: MODELS.analyst, system: systemWith(playbook), prompt,
    schema: LESSON_SCHEMA, maxTokens: 1200, effort: 'low', videoId: video?.id, detail: 'lesson from your note',
  });
  return { general: Boolean(out.general && out.lesson.trim()), lesson: out.lesson.trim(), reason: out.reason.trim() };
}

// ---------------------------------------------------------------- Analyst

/** Every number written in a text, e.g. "3 videos, 1.5 leads" -> ['3', '1.5']. */
export const numbersIn = (text) => String(text).match(/\d+(?:[.,]\d+)*/g)?.map((n) => n.replace(/,/g, '')) || [];

const ANALYST_SCHEMA = obj({ learnings: arr(str) });

/**
 * Write what performed best, using only the real numbers in `rows`. Any learning that quotes a
 * number not present in the data is dropped, so nothing invented reaches the Strategist.
 */
export async function analyst({ budget, rows, playbook = '', client }) {
  const table = JSON.stringify(rows);
  const prompt = [
    `Here is real performance data for the ${rows.length} most recent posted videos (JSON). "leads" counts free-audit requests that came from that video's tracked link. "metrics" holds platform numbers where the Publisher could read them; a missing number means it is unknown, not zero.`,
    table,
    'Write 3 to 6 short learnings for the Strategist about which topics, industries, services, hooks and formats did better or worse. Use only these numbers and quote them exactly; never estimate, round or compute new numbers (no percentages or averages). If the data is too thin to tell, say so plainly in one learning.',
  ].join('\n\n');
  const out = await askClaude({
    budget, client, agent: 'analyst', model: MODELS.analyst, system: systemWith(playbook), prompt,
    schema: ANALYST_SCHEMA, maxTokens: 1500, effort: 'low', detail: 'what performed best',
  });
  const known = new Set([...numbersIn(table), String(rows.length)]);
  const kept = [], dropped = [];
  for (const l of out.learnings.map((x) => x.trim()).filter(Boolean).slice(0, 6)) (numbersIn(l).every((n) => known.has(n)) ? kept : dropped).push(l);
  return { learnings: kept, dropped };
}

// ---------------------------------------------------------------- Producer and Publisher

/**
 * Connections the Producer and Publisher need. Until a key is saved in Vercel, that step waits
 * (status "waiting_setup") and nothing is spent.
 *   voice:  FAL_KEY (Kokoro on fal)          render: VIDEOS_READ_WRITE_TOKEN (public Blob store for videos;
 *   clips:  FAL_KEY (optional background)            rendering itself runs free on GitHub Actions)
 *   posting: COMPOSIO_API_KEY
 */
export function connections(env = process.env) {
  return {
    voice: Boolean(env.FAL_KEY),
    clips: Boolean(env.FAL_KEY),
    render: Boolean(env.VIDEOS_READ_WRITE_TOKEN),
    posting: Boolean(env.COMPOSIO_API_KEY),
  };
}
