// The playbook: short, general lessons every agent reads before it works, so a mistake the owner
// caught once is less likely to come back. Lessons come from three places:
//   - the seed list below (from the first hand-made videos),
//   - the owner's notes when rejecting or sending back a video (the Analyst drafts a general
//     lesson, and it only joins the playbook once the owner approves it),
//   - lessons the owner writes or edits on the dashboard.
// Models don't learn from use on their own; this list is the memory.
import { LEARNING } from './config.js';

/** Lessons from the Sample D / Episode 1 videos (Dec 2026). Added once, then editable. */
export const SEED_LESSONS = [
  'AI image and video models draw garbled text. Never ask them for readable text: put all text, phone screens, messages, captions and logos in code overlays.',
  'Give each punchline its own close shot. A locked wide shot hides it.',
  'Storyboard each beat as a still first, and describe the attempt or struggle explicitly (for example "he grabs at the phone 3 times"), or the model skips it.',
  'One long multi-cut generation teleports props and characters. Render one shot per beat (with start and end frames where the model supports them) and cut in the edit.',
  'Every video needs subtitles for muted viewing, a stakes hook in the first 2 seconds, the product shown concretely, and the real logo end card.',
];

/** Lesson statuses: drafting (Analyst still to look at the note), proposed (waiting for you),
 *  active (in the playbook), skipped (the note had no general lesson), dismissed, retired. */
export const LESSON_STATUSES = ['drafting', 'proposed', 'active', 'skipped', 'dismissed', 'retired'];

export const cleanLesson = (text) => String(text || '').replace(/\s+/g, ' ').trim().slice(0, LEARNING.maxLessonChars);

/** Add the seed lessons the first time the playbook is read (never again, even if you remove them). */
export async function ensureSeeded(store) {
  if (await store.getSetting('lessons_seeded', false)) return;
  await store.setSetting('lessons_seeded', true);
  for (const text of SEED_LESSONS) await store.addLesson({ text, status: 'active', source: 'seed' });
}

/** Active lessons, oldest first. */
export async function activeLessons(store) {
  await ensureSeeded(store);
  return (await store.listLessons({ statuses: ['active'] })).slice(0, LEARNING.maxActiveLessons);
}

/** The playbook as it goes into every agent's instructions ('' when empty). */
export function playbookText(lessons) {
  if (!lessons.length) return '';
  return [
    'Playbook: lessons learned from earlier videos. Follow every one that applies to your step.',
    ...lessons.map((l, i) => `${i + 1}. ${l.text}`),
  ].join('\n');
}

export async function loadPlaybook(store) {
  return playbookText(await activeLessons(store));
}
