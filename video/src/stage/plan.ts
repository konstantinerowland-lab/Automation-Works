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
  /** Spoken line; [brackets] mark key words (boxed in the captions). */
  narration: string;
  /** Seconds in the narration take this beat plays. */
  audio: { from: number; to: number };
  /** Phrase timings in seconds from the beat's start (from the take's word timings). */
  phrases: Phrase[];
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
  /** Cue name → a word in a beat ("beatId:word"); sequences time object behaviour from these. */
  cues: Record<string, string>;
  audioUrl: string;
  music?: { url: string; volume?: number } | null;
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
    const frames = Math.round((b.audio.to - b.audio.from) * FPS);
    const t = { start: at, frames };
    at += frames;
    return t;
  });
}

export const planFrames = (plan: Pick<VisualPlan, 'beats'>) => timeBeats(plan).reduce((n, t) => n + t.frames, 0) + TAIL;

export interface CapWord { text: string; key: boolean; at: number; phrase: number }

/** Every spoken word with its frame, spread inside its phrase by length. */
export function planWords(plan: Pick<VisualPlan, 'beats'>): CapWord[] {
  const timed = timeBeats(plan);
  const words: CapWord[] = [];
  let phrase = 0, open = false;
  plan.beats.forEach((b, i) => {
    for (const ph of b.phrases) {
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
