// How story videos choose their music. The owner's brief (Dec 2, 2026), with "Locrian Dominant" by
// aloboitunes as the reference sound: dark, hypnotic, detuned saw-wave synths (thick buzzing layers,
// an ominous repeating melody, deep bass, an eerie cinematic atmosphere) under a narrator. The
// texture and mood matter more than the genre label. Agents use `judgeTrack` before a track goes
// into the story music list, and `STORY_MUSIC_PROMPT` when a new bed is generated.

/** The rule in words, for agents' prompts and the dashboard. */
export const STORY_MUSIC_RULE = {
  sound: 'Dark detuned saw-wave synth texture: thick buzzing layers, deep bass, an eerie cinematic atmosphere.',
  mustHave: [
    'Dark, detuned saw or supersaw synths carry the track (texture over genre label).',
    'A memorable, ominous melody or motif that repeats.',
    'A strong opening: the main texture is there within the first 3 seconds (or a later start point is given).',
    'Space for speech: steady, not busy in the voice range, so the narrator stays clear.',
    'Instrumental.',
  ],
  avoid: [
    'Long intros (more than 3 seconds before the texture arrives).',
    'Sung or spoken vocals (wordless pads only if they stay in the background).',
    'Bright festival EDM drops, big-room builds.',
    'Happy, corporate, playful or "free stock music" beds (ukulele, pizzicato, whistling, claps).',
  ],
  license: 'Only tracks licensed for a business account, monetized posts and paid ads on Instagram, TikTok, YouTube (Shorts), Facebook and LinkedIn are used. Anything else is a reference only.',
};

/** The prompt for generating a new bed that follows the rule (Lyria 3.5 or similar). */
export const STORY_MUSIC_PROMPT = [
  'Sixty-second dark, hypnotic synth underscore for a narrated short-form story video.',
  'Dark synthwave with a cinematic, eerie feel, 80 to 95 BPM, 4/4, minor key with a Locrian colour (flat second, flat fifth).',
  'Thick, detuned analog saw-wave and supersaw layers that buzz, a deep pulsing sub bass, a soft side-chained kick, long dark reverb.',
  'An ominous four-note saw-lead motif that repeats and stays memorable.',
  'Start immediately with the full saw texture and the motif, no intro. Build slowly; around the two-thirds mark, lift into a bittersweet, slightly hopeful progression.',
  'End with one sustained chord and a clean reverb tail.',
  'A narrator speaks throughout: keep the voice range clear (restrained upper mids), the motif low in the mix.',
  'Instrumental only, no vocals, no vocal chops, no drops, no trap hi-hats, no bright or happy pop, no ukulele or pizzicato.',
].join(' ');

/**
 * The story music beds, all made with Lyria 3.5 from the rule above (Dec 2, 2026): the same dark
 * detuned saw-wave family, each with its own tempo, key and motif, so videos don't all share one
 * soundtrack. Each starts at full texture within the first second and sits at about -14.5 dB.
 * They ship with the video template (video/public/story/). New tracks go at the end.
 */
export const STORY_MUSIC_TRACKS = [
  { url: 'static:story/music-clock.mp3', name: 'Ticking clock', feel: 'tense sixteenth-note saw arpeggio, 100 BPM, D minor' },
  { url: 'static:story/music-ache.mp3', name: 'Ache', feel: 'slow, melancholic saw pads and a lonely saw lead, 76 BPM, F minor' },
  { url: 'static:story/music-drive.mp3', name: 'Night drive', feel: 'driving outrun saw bass and gated chords, 108 BPM, A minor' },
  { url: 'static:story/music-hypnotic.mp3', name: 'Hypnotic', feel: 'eerie three-note saw ostinato, 90 BPM, E minor' },
  { url: 'static:story/music-dark.mp3', name: 'Dark bed', feel: 'aching saw lead over a pulsing saw bass, 85 BPM, Locrian colour' },
];

/** How many recent picks are remembered (newest first) to keep the rotation going. */
export const RECENT_TRACKS_KEPT = STORY_MUSIC_TRACKS.length;

/**
 * Picks the next story's music: a track none of the recent stories used, else the one used longest
 * ago, so the same bed never plays twice in a row and each comes round once every few videos.
 * `recent` is the list of recent picks, newest first.
 */
export function pickStoryTrack(recent = [], tracks = STORY_MUSIC_TRACKS) {
  const urls = tracks.map((t) => t.url);
  const seen = Array.isArray(recent) ? recent : [];
  return urls.find((u) => !seen.includes(u)) || urls.reduce((best, u) => (seen.indexOf(u) > seen.indexOf(best) ? u : best), urls[0]);
}

/** A track the template can play: one from the list, or an https link. */
export const isStoryTrack = (url) => STORY_MUSIC_TRACKS.some((t) => t.url === url) || /^https:\/\//.test(String(url || ''));

/** Platforms a track's licence must cover before it's used. */
export const STORY_MUSIC_PLATFORMS = ['instagram', 'tiktok', 'youtube', 'facebook', 'linkedin'];

const TEXTURE = /\b(saw|sawtooth|supersaw|detuned|analog|analogue|synth|synths|synthwave|darkwave|darksynth|retrowave|outrun|analog horror|modular)\b/i;
const MOOD = /\b(dark|ominous|eerie|hypnotic|sinister|suspense|suspenseful|tense|tension|haunting|brooding|menacing|creepy|mysterious|noir|dystopian|cinematic)\b/i;
const WRONG = /\b(festival|big room|edm drop|happy|uplifting|upbeat pop|corporate|ukulele|pizzicato|whistl\w*|tropical|kids|children|comedy|quirky|cheerful|bouncy)\b/i;

/**
 * Judges one track against the rule from what is known about it:
 * { tags: string[] | string, introSeconds?, startAt?, vocals?: 'none'|'wordless'|'lyrics', drop?: boolean,
 *   motif?: boolean, bpm?, license?: { business, monetized, ads, platforms: string[] } }
 * Returns { verdict: 'use' | 'reference-only' | 'needs-listening' | 'reject', reasons: string[] }.
 * Unknowns (motif, intro, vocals) are not guessed: they make the verdict 'needs-listening'.
 */
export function judgeTrack(t = {}) {
  const tags = (Array.isArray(t.tags) ? t.tags : [t.tags]).filter(Boolean).join(' ');
  const reasons = [];
  const hard = [];
  const unknown = [];

  if (!TEXTURE.test(tags)) hard.push('no dark synth or saw texture in its description');
  if (!MOOD.test(tags)) hard.push('not described as dark, ominous, eerie or hypnotic');
  const wrong = tags.match(WRONG);
  if (wrong) hard.push(`described as "${wrong[0]}", which the rule avoids`);
  if (t.vocals === 'lyrics') hard.push('has sung or spoken vocals');
  if (t.drop === true) hard.push('has an EDM-style drop');

  const opening = Number.isFinite(Number(t.startAt)) ? 0 : Number(t.introSeconds);
  if (t.introSeconds === undefined && t.startAt === undefined) unknown.push('how soon the texture arrives');
  else if (opening > 3) hard.push(`its intro runs ${opening} s before the texture arrives (give a start point instead)`);
  if (t.motif === undefined) unknown.push('whether it has a repeating motif');
  else if (t.motif === false) hard.push('no memorable repeating motif');
  if (t.vocals === undefined) unknown.push('whether it has vocals');
  else if (t.vocals === 'wordless') reasons.push('wordless vocals: keep them in the background');
  const bpm = Number(t.bpm);
  if (bpm && (bpm < 70 || bpm > 120)) reasons.push(`${bpm} BPM is outside the usual 70–120 for a narrated story`);

  if (hard.length) return { verdict: 'reject', reasons: [...hard, ...reasons] };
  if (unknown.length) return { verdict: 'needs-listening', reasons: [...unknown.map((u) => `check by ear: ${u}`), ...reasons] };

  const l = t.license || {};
  const platforms = new Set((l.platforms || []).map((p) => String(p).toLowerCase()));
  const missing = STORY_MUSIC_PLATFORMS.filter((p) => !platforms.has(p));
  if (!l.business || !l.monetized || !l.ads || missing.length) {
    const gaps = [!l.business && 'a business account', !l.monetized && 'monetized posts', !l.ads && 'paid ads', missing.length && missing.join(', ')].filter(Boolean);
    return { verdict: 'reference-only', reasons: [`the licence doesn't cover ${gaps.join('; ')}`, ...reasons] };
  }
  return { verdict: 'use', reasons };
}
