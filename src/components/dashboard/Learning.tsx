/**
 * "Lessons and shot checks": the playbook every agent reads, lessons the Analyst drafted from your
 * review notes (they wait for your approval), the shot-check failures by kind, and the Analyst's
 * learnings from real posts.
 */
import { useState } from 'react';
import type { Lesson } from './types';
import { timeAgo } from './types';
import type { ViewProps } from './shared';

const card = 'rounded-2xl border border-line bg-card';
const btn = 'min-h-11 rounded-full px-4 text-sm font-semibold disabled:opacity-60';
const input = 'w-full rounded-xl border-2 border-line bg-white px-4 py-3 text-[16px] focus-visible:border-ink focus-visible:outline-none';
const SOURCE: Record<Lesson['source'], string> = { seed: 'From the first videos', review: 'From your note', you: 'Written by you' };

function useLessonAction(act: ViewProps['act']) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (body: Record<string, unknown>) => {
    setBusy(true); setError('');
    try { await act('lessons', body); return true; } catch (err) { setError((err as Error).message); return false; } finally { setBusy(false); }
  };
  return { busy, error, run };
}

function Proposed({ lesson, act }: { lesson: Lesson; act: ViewProps['act'] }) {
  const [text, setText] = useState(lesson.text);
  const { busy, error, run } = useLessonAction(act);
  const id = `lesson-${lesson.id}`;
  return (
    <li className="flex flex-col gap-2 rounded-xl border border-orange/40 bg-brand-soft/30 p-4">
      <p className="text-sm text-muted">Your note: “{lesson.note}”</p>
      <label htmlFor={id} className="text-xs font-bold uppercase tracking-wider text-orange-deep">Proposed lesson</label>
      <textarea id={id} rows={2} maxLength={300} value={text} onChange={(e) => setText(e.target.value)} className={input} />
      {lesson.reason && <p className="text-xs text-subtle">Why: {lesson.reason}</p>}
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => run({ op: 'approve', id: lesson.id, text })} className={`${btn} bg-ink text-ivory`}>Add to playbook</button>
        <button type="button" disabled={busy} onClick={() => run({ op: 'dismiss', id: lesson.id })} className={`${btn} border-2 border-ink`}>Dismiss</button>
      </div>
    </li>
  );
}

function Skipped({ lesson, act }: { lesson: Lesson; act: ViewProps['act'] }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const { busy, error, run } = useLessonAction(act);
  const id = `skipped-${lesson.id}`;
  return (
    <li className="flex flex-col gap-2 rounded-xl bg-ivory p-3 text-sm">
      <p>“{lesson.note}”</p>
      <p className="text-xs text-subtle">{lesson.reason}</p>
      {open ? (
        <>
          <label htmlFor={id} className="text-xs font-semibold text-muted">Lesson for every future video</label>
          <textarea id={id} rows={2} maxLength={300} value={text} onChange={(e) => setText(e.target.value)} className={input} />
          {error && <p className="text-danger" role="alert">{error}</p>}
          <div className="flex gap-2">
            <button type="button" disabled={busy} onClick={() => run({ op: 'approve', id: lesson.id, text })} className={`${btn} bg-ink text-ivory`}>Add to playbook</button>
            <button type="button" onClick={() => setOpen(false)} className={`${btn} text-muted`}>Cancel</button>
          </div>
        </>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className={`${btn} self-start border-2 border-ink`}>Write a lesson from this</button>
      )}
    </li>
  );
}

function Active({ lesson, n, act }: { lesson: Lesson; n: number; act: ViewProps['act'] }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(lesson.text);
  const { busy, error, run } = useLessonAction(act);
  const id = `active-${lesson.id}`;
  return (
    <li className="flex flex-col gap-2 border-t border-line py-3 first:border-t-0">
      {editing ? (
        <>
          <label htmlFor={id} className="sr-only">Lesson {n}</label>
          <textarea id={id} rows={3} maxLength={300} value={text} onChange={(e) => setText(e.target.value)} className={input} />
          {error && <p className="text-sm text-danger" role="alert">{error}</p>}
          <div className="flex gap-2">
            <button type="button" disabled={busy} onClick={async () => { if (await run({ op: 'edit', id: lesson.id, text })) setEditing(false); }} className={`${btn} bg-ink text-ivory`}>Save</button>
            <button type="button" onClick={() => { setEditing(false); setText(lesson.text); }} className={`${btn} text-muted`}>Cancel</button>
          </div>
        </>
      ) : (
        <div className="flex items-start gap-3">
          <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-ivory-2 text-xs font-bold" aria-hidden="true">{n}</span>
          <div className="min-w-0 flex-1">
            <p className="text-[15px]">{lesson.text}</p>
            <p className="text-xs text-subtle">{SOURCE[lesson.source]}</p>
            {error && <p className="text-sm text-danger" role="alert">{error}</p>}
          </div>
          <div className="flex shrink-0 gap-1">
            <button type="button" onClick={() => setEditing(true)} className="min-h-11 rounded-full px-3 text-sm font-semibold text-muted hover:text-ink" aria-label={`Edit lesson ${n}`}>Edit</button>
            <button type="button" disabled={busy} onClick={() => run({ op: 'retire', id: lesson.id })} className="min-h-11 rounded-full px-3 text-sm font-semibold text-muted hover:text-danger" aria-label={`Retire lesson ${n}`}>Retire</button>
          </div>
        </div>
      )}
    </li>
  );
}

function AddLesson({ act }: { act: ViewProps['act'] }) {
  const [text, setText] = useState('');
  const { busy, error, run } = useLessonAction(act);
  return (
    <form className="flex flex-col gap-2" onSubmit={async (e) => { e.preventDefault(); if (await run({ op: 'add', text })) setText(''); }}>
      <label htmlFor="new-lesson" className="text-sm font-semibold">Add a lesson</label>
      <textarea id="new-lesson" rows={2} maxLength={300} value={text} onChange={(e) => setText(e.target.value)} placeholder="Show the phone screen up close whenever a message arrives." className={input} />
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
      <button type="submit" disabled={busy || text.trim().length < 10} className={`${btn} self-start bg-ink text-ivory`}>Add to playbook</button>
    </form>
  );
}

const rate = (s: { shots: number; failed: number }) => (s.shots ? `${s.failed} of ${s.shots} shots failed` : 'No shots checked');

export default function Learning({ state, act }: Pick<ViewProps, 'state' | 'act'>) {
  const L = state.learning;
  const { busy, run } = useLessonAction(act);
  const proposed = L.lessons.filter((l) => l.status === 'proposed');
  const active = L.lessons.filter((l) => l.status === 'active');
  const skipped = L.lessons.filter((l) => l.status === 'skipped').slice(-5).reverse();
  const old = L.lessons.filter((l) => (l.status === 'retired' || l.status === 'dismissed') && l.text);
  return (
    <section id="learning" aria-labelledby="learning-title" className={`${card} flex flex-col gap-6 p-5`}>
      <div>
        <h2 id="learning-title" className="text-xl">Lessons and shot checks</h2>
        <p className="text-sm text-muted">Every agent reads the playbook before it works. When you reject or send back a video with a note, the Analyst drafts a lesson; it joins the playbook only after you approve it.</p>
      </div>

      {(proposed.length > 0 || L.drafting > 0) && (
        <div className="flex flex-col gap-3">
          <h3 className="text-base font-semibold">Waiting for your OK</h3>
          {L.drafting > 0 && <p className="text-sm text-muted" role="status">The Analyst is drafting {L.drafting === 1 ? 'a lesson' : `${L.drafting} lessons`} from your notes.</p>}
          <ul className="flex flex-col gap-3">{proposed.map((l) => <Proposed key={l.id} lesson={l} act={act} />)}</ul>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <h3 className="text-base font-semibold">Playbook <span className="font-normal text-muted">({active.length})</span></h3>
        {active.length === 0 ? <p className="text-sm text-muted">No lessons yet.</p> : (
          <ol className="flex flex-col">{active.map((l, i) => <Active key={l.id} lesson={l} n={i + 1} act={act} />)}</ol>
        )}
        <AddLesson act={act} />
      </div>

      {skipped.length > 0 && (
        <details className="rounded-xl border border-line p-4">
          <summary className="cursor-pointer text-sm font-semibold">Notes with no general lesson ({skipped.length})</summary>
          <ul className="mt-3 flex flex-col gap-2">{skipped.map((l) => <Skipped key={l.id} lesson={l} act={act} />)}</ul>
        </details>
      )}
      {old.length > 0 && (
        <details className="rounded-xl border border-line p-4">
          <summary className="cursor-pointer text-sm font-semibold">Retired and dismissed ({old.length})</summary>
          <ul className="mt-3 flex flex-col gap-2">
            {old.map((l) => (
              <li key={l.id} className="flex items-start gap-3 text-sm">
                <span className="flex-1 text-muted">{l.text}</span>
                <button type="button" disabled={busy} onClick={() => run({ op: 'restore', id: l.id })} className="min-h-11 shrink-0 rounded-full px-3 font-semibold text-muted hover:text-ink">Restore</button>
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="flex flex-col gap-3">
        <div>
          <h3 className="text-base font-semibold">Shot checks</h3>
          <p className="text-sm text-muted">Claude looks at frames of every finished shot before your review. A failed shot is redone once, within the spending cap. This week: {rate(L.qc.thisWeek)}. Last week: {rate(L.qc.lastWeek)}.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-sm">
            <caption className="sr-only">Failed shots by kind of problem</caption>
            <thead><tr className="text-left text-muted"><th scope="col" className="py-2 font-semibold">Problem</th><th scope="col" className="py-2 text-right font-semibold">This week</th><th scope="col" className="py-2 text-right font-semibold">Last week</th><th scope="col" className="py-2 text-right font-semibold">30 days</th></tr></thead>
            <tbody>
              {L.qc.categories.map((c) => (
                <tr key={c.key} className="border-t border-line"><td className="py-2.5 font-semibold">{c.name}</td><td className="py-2.5 text-right tabular-nums">{c.thisWeek}</td><td className="py-2.5 text-right tabular-nums">{c.lastWeek}</td><td className="py-2.5 text-right tabular-nums">{c.last30}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        {L.qc.recent.length > 0 && (
          <ul className="flex flex-col gap-2">
            {L.qc.recent.map((f, i) => (
              <li key={i} className="text-sm"><strong>{f.title || 'A video'}, shot {f.scene}{f.attempt > 1 ? ' (after redo)' : ''}:</strong> {f.detail} <span className="text-subtle">· {timeAgo(f.at, state.now)}</span></li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="text-base font-semibold">What performed best</h3>
        {L.analyst.learnings ? (
          <>
            <p className="whitespace-pre-line rounded-xl bg-ivory p-4 text-[15px]">{L.analyst.learnings}</p>
            <p className="text-xs text-subtle">Written by the Analyst from real posts and audit requests{L.analyst.updatedAt ? `, updated ${timeAgo(L.analyst.updatedAt, state.now)}` : ''}. The Strategist reads this each morning.</p>
          </>
        ) : <p className="text-sm text-muted">The Analyst starts once enough videos have been posted for a couple of days. It only uses real numbers.</p>}
      </div>
    </section>
  );
}
