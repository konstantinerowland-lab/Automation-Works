// The whole one-minute story ("The Quotes That Quietly Went Cold") as a visual plan for the
// quiet-yes sequence: eleven beats, one per story role, on the story's real one-take narration.
// Three beats carry phrase timings measured from the take; the rest are spread automatically.
//
// Opening variants: the same story with a different hook beat (its own line, recorded separately
// in the same voice, and its own opening picture). Everything after the hook is identical, so the
// variants can be compared on retention alone.
import type { Beat, VisualPlan } from '../plan';
import plan from './plumber-full.json';
import short from './plumber-short.json';

export const PLUMBER_FULL_PLAN = plan as unknown as VisualPlan;

export interface Hook { opening: string; hold: number; narration: string; audioUrl: string; duration: number; phrases: Beat['phrases']; subject: string; action: string; interest: string }

/** Replaces the hook beat (line, recording, picture); the rest of the story stays as it is. */
export function withOpening(base: VisualPlan, hook: Hook): VisualPlan {
  return {
    ...base,
    opening: hook.opening,
    beats: base.beats.map((b) => b.id !== 'hook' ? b : {
      ...b, narration: hook.narration, audioUrl: hook.audioUrl, audio: { from: 0, to: hook.duration }, phrases: hook.phrases,
      subject: hook.subject, action: hook.action, interest: hook.interest, hold: hook.hold,
    }),
  };
}

/** The three strongest of five written hooks (Hale, recorded line by line). */
export const PLUMBER_HOOKS: Hook[] = [
  {
    opening: 'unseen-yes',
    hold: 1.0,
    narration: 'The customer said [yes]. The plumber never knew.',
    audioUrl: 'https://cdn.creativeclaw.co/u/53727f5c/audio/ca840c98-d5ed-4212-bdf7-6baec269fe98.mp3',
    duration: 3.63,
    phrases: [{ text: 'The customer said [yes].', at: 0.05, end: 1.46 }, { text: 'The plumber never knew.', at: 2.0, end: 3.45 }],
    subject: "The customer's phone, then the plumber's",
    action: 'Close on the customer replying yes; the same yes lands on a locked phone that shrinks back onto the dashboard of an empty van',
    interest: 'A yes and nobody to receive it: the conflict is visible before anything is explained',
  },
  {
    opening: 'misread',
    hold: 0.4,
    narration: 'He marked the quote [too expensive]. Here\'s what actually happened.',
    audioUrl: 'https://cdn.creativeclaw.co/u/53727f5c/audio/f48ab90a-97c4-4aea-9b79-f8ed2cff01e0.mp3',
    duration: 4.44,
    phrases: [{ text: 'He marked the quote', at: 0.05, end: 1.03 }, { text: '[too expensive].', at: 1.27, end: 2.27 }, { text: "Here's what actually happened.", at: 2.77, end: 4.23 }],
    subject: 'The quote, stamped with the wrong reason',
    action: 'The quote fills the frame; the stamp lands on "too expensive"; the page tips back as the story rewinds to Monday',
    interest: 'The viewer is told the stamp is wrong before they know why',
  },
  {
    opening: 'outpaced',
    hold: 0.6,
    narration: 'He sent the quote. Someone else sent the [follow-up].',
    audioUrl: 'https://cdn.creativeclaw.co/u/53727f5c/audio/7f0846a6-2a33-4d0f-bd73-2152f442cd1d.mp3',
    duration: 3.08,
    phrases: [{ text: 'He sent the quote.', at: 0.05, end: 0.9 }, { text: 'Someone else sent the [follow-up].', at: 1.32, end: 2.87 }],
    subject: "Sam's quote, then a competitor's message",
    action: "Sam's quote goes out; a competitor's check-in lands on the customer's phone, with a reply already being typed",
    interest: 'Two businesses, one customer: the second message wins',
  },
];

export const PLUMBER_VARIANTS = PLUMBER_HOOKS.map((h) => withOpening(PLUMBER_FULL_PLAN, h));

/** The tightened cut (about 40 s): opens on the yes, one development per beat, ends on the offer. */
export const PLUMBER_SHORT_PLAN = short as unknown as VisualPlan;
/** The same cut for platforms that can't DM a commenter (TikTok, YouTube): the link in the profile. */
export const PLUMBER_SHORT_LINK_PLAN: VisualPlan = {
  ...PLUMBER_SHORT_PLAN,
  cast: { ...PLUMBER_SHORT_PLAN.cast, ctaMode: 'link' },
  beats: PLUMBER_SHORT_PLAN.beats.map((b) => b.id !== 'cta' ? b : {
    ...b,
    narration: 'Losing jobs between the quote and the follow-up? Tap the [link] in our profile to book your free business automation audit.',
    audioUrl: 'https://cdn.creativeclaw.co/u/53727f5c/audio/06eb20ae-bbf0-4bdc-a5e5-d8dfc3597063.mp3',
    audio: { from: 0, to: 6.65 },
  }),
};
