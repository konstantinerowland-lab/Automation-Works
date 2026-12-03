// The visual plan: how a story is directed, beat by beat. It replaces keyword matching as the way
// pictures are chosen. A creative-direction step writes it (one of three treatments, chosen for
// clarity, originality and payoff); the template plays it through a reusable sequence.
//
// What belongs where:
//   plan (story-specific, data) — narration and timing, the cast and their words, which sequence,
//     and for each beat: subject, action, assets, composition, camera, carry-over, transition, and
//     why the moment is interesting. Cues tie object behaviour to spoken words.
//   sequence (reusable, code)  — the world layout, the camera anchors, object behaviours and
//     transitions for one kind of story arc (e.g. enquiry → quote → silence → competitor).

export type Composition = 'close' | 'medium' | 'wide';
/** Transitions must explain something: they follow, reveal, transform, accumulate or change scale. */
export type Move = 'follow' | 'reveal' | 'transform' | 'accumulate' | 'scale' | 'hold';

export interface Phrase { text: string; at: number; end: number }

export interface Beat {
  id: string;
  /** Editorial shot selected by the director; actual geometry and camera are reused across stories. */
  shot?: 'product' | 'neighbourhood' | 'triggers' | 'district' | 'yard-sign' | 'handoff' | 'phone' | 'flow' | 'calendar' | 'payoff' | 'cta';
  screen?: { title: string; body: string; detail?: string; next?: string };
  /** Spoken line; [brackets] mark key words (boxed in the captions). */
  narration: string;
  /** The script scene (0-based) whose narration this beat plays. */
  scene?: number;
  /** Seconds in the narration take this beat plays. */
  audio: { from: number; to: number };
  /** This beat's own recording, when lines were recorded one by one (else the plan's audioUrl). */
  audioUrl?: string;
  /** Seconds the picture holds after the line ends (a readable beat before the next one), 0 to 1.5. */
  hold?: number;
  /** Phrase timings in seconds from the beat's start (from the take's word timings). Optional: when
   *  missing, phrases are split at punctuation and spread over the beat by word length and pauses. */
  phrases?: Phrase[];
  subject: string;
  action: string;
  assets: string[];
  composition: Composition;
  /** Camera anchors from the sequence (e.g. 'table', 'town'), start and end of the beat. */
  camera: { from: string; to: string };
  /** Objects that stay on screen from the previous beat (keeps them identifiable across shots). */
  carry: string[];
  /** How this beat hands over to the next. */
  transition: { move: Move; how: string };
  /** What makes the moment worth watching. */
  interest: string;
  /** Story information shown on screen ("Wednesday night"); never production notes. */
  tag?: string;
}

export interface Treatment { name: string; metaphor: string; opening: string; payoff: string; score?: { clarity: number; originality: number; payoff: number } }

export interface VisualPlan extends Record<string, unknown> {
  title: string;
  sequence: string;
  /** The chosen treatment, and the two it beat (kept for the record). */
  treatment: Treatment;
  alternatives?: Treatment[];
  /** Story content the sequence draws: names, messages, the quote. All fictional, all consistent. */
  cast: Record<string, string>;
  quote?: { job: string; items: [string, number][] };
  /** An accumulating figure: lost jobs (each a quote that was a yes) adding up to what's said. `each` is their average. */
  tally?: { count: number; each: number; cards?: { job: string; amount: number }[] };
  /** Which opening the hook beat plays (a sequence may offer several); variants share the rest. */
  opening?: string;
  /** Cue name → a word in a beat ("beatId:word"); sequences time object behaviour from these. */
  cues: Record<string, string>;
  audioUrl: string;
  music?: { url: string; volume?: number } | null;
  /** Beats whose captions are hidden because the picture already says the words (an end card). */
  quiet?: string[];
  beats: Beat[];
}

export const FPS = 30;
/** A short hold after the last word so the final image can land. */
export const TAIL = 14;

export interface Timed { start: number; frames: number }

/** Frames for each beat: its stretch of the take, back to back. */
export function timeBeats(plan: Pick<VisualPlan, 'beats'>): Timed[] {
  let at = 0;
  return plan.beats.map((b) => {
    const frames = Math.round((b.audio.to - b.audio.from + Math.min(1.5, Math.max(0, b.hold || 0))) * FPS);
    const t = { start: at, frames };
    at += frames;
    return t;
  });
}

export const planFrames = (plan: Pick<VisualPlan, 'beats'>) => timeBeats(plan).reduce((n, t) => n + t.frames, 0) + TAIL;

/** Phrases for a beat: its own, or split from the narration at punctuation and spread by weight. */
export function phrasesOf(b: Pick<Beat, 'narration' | 'audio' | 'phrases'>): Phrase[] {
  if (b.phrases?.length) return b.phrases;
  const parts = b.narration.match(/(?:[^,.;:?!]|[,.](?=\d))+[,.;:?!]*/g)?.map((p) => p.trim()).filter(Boolean) || [b.narration];
  const words = (p: string) => p.replace(/[[\]]/g, '').split(/\s+/).filter(Boolean);
  const pause = (p: string) => (/[.?!]$/.test(p) ? 7 : /[,;:]$/.test(p) ? 3 : 0);
  const weight = (p: string) => words(p).reduce((n, w) => n + w.length + 2, 0);
  const total = parts.reduce((n, p, i) => n + weight(p) + (i < parts.length - 1 ? pause(p) : 0), 0);
  const span = Math.max(0.3, b.audio.to - b.audio.from - 0.25);
  let at = 0.08;
  return parts.map((text, i) => {
    const len = (weight(text) / total) * span;
    const ph = { text, at, end: at + len };
    at += len + (i < parts.length - 1 ? (pause(text) / total) * span : 0);
    return ph;
  });
}

export interface CapWord { text: string; key: boolean; at: number; phrase: number }

/** Every spoken word with its frame, spread inside its phrase by length. */
export function planWords(plan: Pick<VisualPlan, 'beats'>): CapWord[] {
  const timed = timeBeats(plan);
  const words: CapWord[] = [];
  let phrase = 0, open = false;
  plan.beats.forEach((b, i) => {
    for (const ph of phrasesOf(b)) {
      phrase++;
      const tokens = ph.text.split(/\s+/).filter(Boolean).map((raw) => {
        if (raw.startsWith('[')) open = true;
        const tok = { text: raw.replace(/[[\]]/g, ''), key: open };
        if (/\][^\w]*$/.test(raw)) open = false;
        return tok;
      });
      const weight = (w: string) => w.length + 2;
      const total = tokens.reduce((n, w) => n + weight(w.text), 0);
      let s = ph.at;
      for (const tk of tokens) {
        words.push({ ...tk, at: timed[i].start + Math.round(s * FPS), phrase });
        s += (weight(tk.text) / total) * (ph.end - ph.at);
      }
    }
  });
  return words;
}

/** Frame of a cue ("beatId:word", first match of the word in that beat; "beatId" alone = the beat's start). */
export function cueFrames(plan: VisualPlan): Record<string, number> {
  const timed = timeBeats(plan);
  const words = planWords(plan);
  const out: Record<string, number> = {};
  const beatOf = (w: CapWord) => timed.findIndex((t) => w.at >= t.start && w.at < t.start + t.frames);
  for (const [name, ref] of Object.entries(plan.cues)) {
    const [id, word] = ref.split(':');
    const bi = plan.beats.findIndex((b) => b.id === id);
    if (bi < 0) continue;
    if (!word) { out[name] = timed[bi].start; continue; }
    const hit = words.find((w) => beatOf(w) === bi && w.text.toLowerCase().replace(/[^a-z0-9$']/g, '') === word.toLowerCase());
    out[name] = hit ? hit.at : timed[bi].start;
  }
  plan.beats.forEach((b, i) => { out[`${b.id}.start`] = timed[i].start; out[`${b.id}.end`] = timed[i].start + timed[i].frames; });
  out.end = planFrames(plan);
  return out;
}
