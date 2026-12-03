// The first visual plan: three beats from "The Quotes That Quietly Went Cold" (Northside Plumbing),
// the prototype for the stage system. Narration is the story's real one-take recording; phrase
// timings were measured from that file's silences. The plan itself is plain JSON (plumber.json), the
// same shape the creative-direction step will write, so npm test can check it too.
import type { VisualPlan } from '../plan';
import plan from './plumber.json';

export const PLUMBER_PLAN = plan as unknown as VisualPlan;
