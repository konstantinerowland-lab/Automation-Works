// The agents. Each one is a plain function: it reads a video, does its step (through the
// spending cap) and returns what changed. The pipeline decides what runs next.
import { randomBytes } from 'node:crypto';
import { askClaude } from './claude.js';
import { BRAND_BRIEF, SERVICES, INDUSTRIES } from './brand.js';
import { MODELS, SITE } from './config.js';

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
  })),
});

export async function strategist({ budget, count, cartoons = 0, recentTitles, learnings, playbook = '', client }) {
  const prompt = [
    `Propose ${count} video ideas for today.`,
    'Each idea: a short title, the service pillar, the industry, the opening line (hook, under 12 words, spoken in the first 2 seconds), what the animation shows step by step (one sentence), the format (for example "35 s animated demo with voiceover"), and the gag: one funny or emotional visual moment from the customer\'s day that the problem causes (for example "the roofer\'s phone slides off the roof into the neighbour\'s pool").',
    'Spread the ideas across the three pillars and across industries, favouring the five main industries.',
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
  if (d.style === 'cartoon') {
    const notes = (d.notes || []).filter((n) => n.forScript).map((n) => `- ${n.from}: ${n.text}`);
    return cartoonScript({ budget, video, playbook, client, fixes: notes });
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

export function hardCheck(video) {
  const d = video.data;
  const pieces = [
    ['Title', video.title], ['Hook', d.hook],
    ...(d.scenes || []).flatMap((s, i) => [[`Scene ${i + 1} voiceover`, s.voiceover], [`Scene ${i + 1} on-screen text`, s.onScreen], ...(s.items || []).map((it) => [`Scene ${i + 1} animation text`, it])]),
    ['End card line', d.cta],
    ['Instagram caption', d.captions?.instagram], ['TikTok caption', d.captions?.tiktok],
    ['YouTube title', d.captions?.youtubeTitle],
    ['YouTube description', String(d.captions?.youtubeDescription || '').replace(/https?:\/\/\S+/g, '')],
  ];
  const problems = [];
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
    `Scenes:\n${(d.scenes || []).map((s, i) => `${i + 1}. Voiceover: ${s.voiceover}\n   On screen: ${s.onScreen}\n   Shows: ${s.visual}\n   Animation text: ${(s.items || []).join(' | ')}`).join('\n')}`,
    `Captions:\nInstagram: ${d.captions?.instagram}\nTikTok: ${d.captions?.tiktok}\nYouTube title: ${d.captions?.youtubeTitle}\nYouTube description: ${d.captions?.youtubeDescription}`,
  ].join('\n\n');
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
      '- other: anything else clearly broken (blank or black frame, glitch, cropped logo, off-brand colours).',
      'Do not fail a shot for taste or style. Also check the playbook lessons that can be seen in a picture.',
    ].join('\n'),
  }];
  for (const shot of shots) {
    const s = scenes[shot.scene - 1] || {};
    content.push({ type: 'text', text: `Shot ${shot.scene}. On-screen text: "${s.onScreen || ''}". Animation text: ${(s.items || []).map((x) => `"${x}"`).join(', ') || 'none'}. Voiceover: "${s.voiceover || ''}". Should show: ${s.visual || ''}` });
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

/** Rewrite only the shots that failed the quality check (the rest of the approved script stays). */
export async function fixScenes({ budget, video, failures, playbook = '', client }) {
  const scenes = video.data.scenes || [];
  const cartoon = video.data.style === 'cartoon';
  const prompt = [
    'The quality check found problems in these shots of a finished video. Rewrite ONLY these scenes so the problem cannot happen again, keeping the meaning, the order of the story and the rules. Keep text short so nothing is cut off.',
    `Title: ${video.title}`,
    `Whole script for context:\n${scenes.map((s, i) => `${i + 1}. [${s.visualType}] Voiceover: ${s.voiceover} | On screen: ${s.onScreen} | Shows: ${s.visual} | Animation text: ${(s.items || []).join(' | ')}${s.still ? ` | Frame: ${s.still} | Motion: ${s.motion}` : ''}`).join('\n')}`,
    cartoon ? `This is a cartoon episode. Main character: ${video.data.character || ''}. Keep the same character and place. The frame description (still) must not ask for any words or letters; screen text goes in items. One beat per shot.` : '',
    `Shots to fix:\n${failures.map((f) => `Shot ${f.scene}: ${f.problems.map((p) => `${p.category}: ${p.detail}`).join('; ')}`).join('\n')}`,
    'Return one entry per shot to fix, with its scene number and every field of the new scene (same field rules as the original script: on-screen text under 8 words, animation text under 40 characters each, no names, numbers, prices or results).',
  ].filter(Boolean).join('\n\n');
  const out = await askClaude({
    budget, client, agent: 'scriptwriter', model: MODELS.scriptwriter, system: systemWith(playbook), prompt,
    schema: cartoon ? CARTOON_FIX_SCHEMA : FIX_SCHEMA, maxTokens: 3000, effort: 'medium', videoId: video.id, detail: 'redo failed shots',
  });
  const wanted = new Set(failures.map((f) => f.scene));
  return out.scenes.filter((x) => wanted.has(x.scene) && x.scene >= 1 && x.scene <= scenes.length);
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
