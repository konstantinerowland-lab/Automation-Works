// The kinds of video the team can make, and what each one costs.
//  - "story": the story explainer (the main format, see story.js). A short story drawn in code with a
//    narrator; pictures are drawn once per industry. Cents.
//  - "explainer": the code-drawn illustrated explainer (Remotion template v2, like Sample B). Pennies.
//  - "cartoon": an AI-animated flat 2D cartoon episode (like Episode 1): storyboard frames drawn
//    by an image model, each shot animated by a video model, a narrator voice and music. Dollars.
// The owner picks how many cartoons a day and can switch any video's style before it is made.
// Prices are fal's published rates (read December 2, 2026) and can be overridden with env vars.
import { MODELS, DAILY_TARGET } from './config.js';
import { claudeMaxMicros, imageMaxMicros } from './budget.js';
import { QC, qcMaxTokens } from './config.js';

export const STYLES = ['story', 'explainer', 'cartoon'];
export const STYLE_NAMES = { story: 'Story explainer', explainer: 'Illustrated explainer', cartoon: 'Cartoon episode' };
/** Styles a day's non-cartoon videos can be made in. */
export const MAIN_STYLES = ['story', 'explainer'];
export const QUALITIES = ['480p', '720p'];

const num = (name, fallback) => {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && v > 0 ? v : fallback;
};

/** fal models used for cartoon episodes (and the explainer's illustrated character). */
export const CARTOON = {
  shots: { min: 4, max: 7, typical: 6 },
  shotSeconds: 4,                                        // each AI shot is a 4 s clip
  imageModel: 'fal-ai/nano-banana-2/edit',               // storyboard frames + the character sheet
  imageUsd: num('MARKETING_CARTOON_IMAGE_USD', 0.08),    // per 1K image
  clipModel: 'bytedance/seedance-2.0/us/image-to-video', // animates each storyboard frame
  clipUsdPerSecond: {
    '480p': num('MARKETING_CARTOON_CLIP_480_USD_S', 0.1406),
    '720p': num('MARKETING_CARTOON_CLIP_720_USD_S', 0.3024),
  },
  voiceModel: 'fal-ai/minimax/speech-2.8-hd',            // "Voice 4" from Episode 1
  voiceId: process.env.MARKETING_CARTOON_VOICE || 'Wise_Woman',
  voiceUsdPerKChars: 0.1,
  musicModel: 'fal-ai/lyria2',                           // used only when no house track is set
  musicUsd: 0.1,
  musicPrompt: 'Light sitcom-style comedy underscore: pizzicato strings, bassoon, woodblock, playful and bouncy, instrumental, no vocals, clean ending.',
};

/** Links the owner sets on the dashboard (or in env vars): the look every cartoon copies, and a house music track. */
export const LOOK_SETTINGS = {
  styleRef: { setting: 'cartoon_style_ref', env: 'MARKETING_CARTOON_STYLE_REF' },
  music: { setting: 'cartoon_music_url', env: 'MARKETING_CARTOON_MUSIC_URL' },
};
export const isHttpsUrl = (s) => /^https:\/\/[^\s"'<>]{4,500}$/.test(String(s || ''));

/**
 * The story explainer: its narrator and a picture pack per industry. The narrator is ElevenLabs
 * Eleven v4 "Hale" (a smooth, confident American male) on fal, recorded as one continuous take,
 * exactly like the first "Friday night" mock the owner picked. Eleven v3 sounded different to them.
 * MARKETING_STORY_VOICE_ENGINE=minimax switches back to MiniMax "Voice 4" (Wise_Woman).
 */
const STORY_ENGINE = process.env.MARKETING_STORY_VOICE_ENGINE === 'minimax' ? 'minimax' : 'elevenlabs';
export const STORY = {
  voiceEngine: STORY_ENGINE,
  voiceModel: STORY_ENGINE === 'minimax' ? 'fal-ai/minimax/speech-2.8-hd' : 'elevenlabs/tts/eleven-v4',
  voiceId: process.env.MARKETING_STORY_VOICE || (STORY_ENGINE === 'minimax' ? CARTOON.voiceId : 'dXtC3XhB9GtPusIpNtQx'),
  voiceUsdPerKChars: STORY_ENGINE === 'minimax' ? 0.1 : 0.08, // per 1,000 characters (fal, Dec 2 2026)
  pictureModel: 'fal-ai/nano-banana-2',                  // street and place pictures, once per industry
  pictureUsd: num('MARKETING_STORY_PICTURE_USD', 0.08),
  // Story pictures drawn for each story (its moments and backdrops): FLUX.2 [dev] at 1024×1792 is
  // $0.012 per megapixel on fal (Dec 2 2026), about 2 to 3 cents a picture.
  backdropModel: 'fal-ai/flux-2',
  backdropUsd: num('MARKETING_STORY_BACKDROP_USD', 0.03),
  backdropsPerStory: 5,
  typicalChars: 1000,                                    // about 65 s of narration
  // Living pictures: each industry's street and place pictures are animated once (4 s at 480p) and
  // reused. Only started when today's budget keeps this much room for the day's videos afterwards.
  clipSeconds: 4,
  clipReserveUsd: num('MARKETING_STORY_CLIP_RESERVE_USD', 3),
  // The story music: a dark saw-wave synth bed that ships with the video template (the owner found
  // the playful cartoon track too "free music"). Each story takes its own bed from the rotation in
  // music.js (STORY_MUSIC_TRACKS); this one is the fallback. An https link in
  // MARKETING_STORY_MUSIC_URL replaces every bed.
  music: 'static:story/music-dark.mp3',
  musicVolume: 0.3,                                      // about 14 dB under the narrator while he speaks
};

export const EXPLAINER = {
  castModel: 'fal-ai/recraft/v3/text-to-image',          // one illustrated character per industry, made once
  castUsd: 0.08,                                         // vector illustration
};

/** Who the illustrated explainer shows for each industry (drawn once, then reused). */
export const CAST_PEOPLE = {
  'Home services': 'a friendly plumber in a navy work shirt holding a phone',
  'Restaurants and takeout': 'a busy restaurant owner in a black apron holding a phone',
  'Real estate': 'a real estate agent in a blazer holding a phone',
  Engineering: 'an engineer in a light blue shirt and safety glasses holding a phone',
  'Shipping and logistics': 'a dispatcher in a hi-vis vest with a headset holding a phone',
  'Construction and contracting': 'a roofer with a short beard, orange hi-vis vest and work boots holding a phone',
};
export const castPrompt = (industry) => `Flat vector illustration of ${CAST_PEOPLE[industry] || `a small business owner in ${String(industry).toLowerCase()} holding a phone`}, full body, standing, friendly, clean modern editorial style, warm skin tones, accents of orange #ff5b1f, plain white background, no text.`;

const micros = (usd) => Math.ceil(usd * 1e6);

/** Writing and checking a script (typical, not worst case): Sonnet script + Haiku rules check. */
const WRITING_USD = 0.05;
/** A story: the Opus draft plus one or two story-editor rounds (about $0.15 to $0.20 each), and the checks. */
const STORY_WRITING_USD = 0.5;

/**
 * Typical cost to make one video in a style, in micro-dollars, with the parts.
 * `music` false means a house track is set, so no music is generated.
 */
export function estimate(style, { quality = '480p', shots = CARTOON.shots.typical, music = true, lines = 4, newCast = false, newPictures = 0, chars = STORY.typicalChars } = {}) {
  if (style === 'story') {
    const parts = {
      writing: micros(STORY_WRITING_USD),                   // Opus writes it, the story editor scores and rewrites it
      voice: micros(chars / 1000 * STORY.voiceUsdPerKChars),
      pictures: micros(newPictures * STORY.pictureUsd),     // only the first story in an industry draws its pictures
      backdrops: micros(STORY.backdropsPerStory * STORY.backdropUsd), // the pictures drawn for this story
      check: micros(0.01),
    };
    return { total: Object.values(parts).reduce((a, b) => a + b, 0), parts };
  }
  if (style === 'cartoon') {
    const clipRate = CARTOON.clipUsdPerSecond[quality] ?? CARTOON.clipUsdPerSecond['480p'];
    const parts = {
      writing: micros(WRITING_USD + 0.02),
      frames: micros((shots + 1) * CARTOON.imageUsd),        // one frame per shot + the character sheet
      shots: micros(shots * CARTOON.shotSeconds * clipRate),
      voice: micros(lines * 90 / 1000 * CARTOON.voiceUsdPerKChars),
      music: music ? micros(CARTOON.musicUsd) : 0,
      check: micros(0.01),
    };
    return { total: Object.values(parts).reduce((a, b) => a + b, 0), parts };
  }
  const parts = {
    writing: micros(WRITING_USD),
    voice: micros(lines * 90 / 1000 * 0.02),                 // Kokoro
    character: newCast ? micros(EXPLAINER.castUsd) : 0,
    check: micros(0.005),
  };
  return { total: Object.values(parts).reduce((a, b) => a + b, 0), parts };
}

/** Worst case still to be spent on making a cartoon whose assets are partly done (reserved before it starts). */
export function cartoonRemainingMaxMicros(video, { quality = '480p', music = true } = {}) {
  const d = video.data;
  const scenes = d.scenes || [];
  const clipRate = CARTOON.clipUsdPerSecond[quality] ?? CARTOON.clipUsdPerSecond['480p'];
  let usd = 0;
  const c = d.cartoon || {};
  // Parts already made, or already sent (their cost is reserved), are not counted again.
  const todo = (h, name) => !h[`${name}Url`] && !h[`${name}Job`];
  if (todo(c, 'sheet')) usd += CARTOON.imageUsd;
  for (const s of scenes) {
    if (todo(s, 'still')) usd += CARTOON.imageUsd;
    if (todo(s, 'clip')) usd += CARTOON.shotSeconds * clipRate;
    if (s.voiceover && todo(s, 'audio')) usd += s.voiceover.length / 1000 * CARTOON.voiceUsdPerKChars;
  }
  if (d.cta && todo(c, 'cta')) usd += d.cta.length / 1000 * CARTOON.voiceUsdPerKChars;
  if (music && todo(c, 'music')) usd += CARTOON.musicUsd;
  return Math.ceil(usd * 1e6) + 1;
}

/** Worst case for redoing `count` cartoon shots (new frame + new clip + voice), on top of the writing. */
export function cartoonRedoMaxMicros(count, quality = '480p') {
  const clipRate = CARTOON.clipUsdPerSecond[quality] ?? CARTOON.clipUsdPerSecond['480p'];
  return micros(count * (CARTOON.imageUsd + CARTOON.shotSeconds * clipRate + 0.04))
    + claudeMaxMicros(MODELS.qc, 14000, qcMaxTokens(count)) + imageMaxMicros(MODELS.qc, count * QC.framesPerShot, QC.imageMaxTokens);
}

/**
 * The owner's mix: the main style for the day's videos, how many are cartoons instead, and at what
 * sharpness. The story explainer is the main format; cartoons stay off until the owner adds some.
 */
export const DEFAULT_PLAN = { mainStyle: 'story', videosPerDay: DAILY_TARGET, cartoonsPerDay: 0, quality: '480p' };
/** The owner can run 1 to 20 videos a day (the posting schedule has 20 slots). */
export const MAX_VIDEOS_PER_DAY = 20;

export function cleanPlan(raw) {
  const p = raw && typeof raw === 'object' ? raw : {};
  const n = Math.round(Number(p.cartoonsPerDay));
  const perDay = Math.round(Number(p.videosPerDay));
  return {
    mainStyle: MAIN_STYLES.includes(p.mainStyle) ? p.mainStyle : DEFAULT_PLAN.mainStyle,
    videosPerDay: Number.isFinite(perDay) && perDay > 0 ? Math.min(MAX_VIDEOS_PER_DAY, perDay) : DEFAULT_PLAN.videosPerDay,
    cartoonsPerDay: Number.isFinite(n) ? Math.min(20, Math.max(0, n)) : DEFAULT_PLAN.cartoonsPerDay,
    quality: QUALITIES.includes(p.quality) ? p.quality : DEFAULT_PLAN.quality,
  };
}
