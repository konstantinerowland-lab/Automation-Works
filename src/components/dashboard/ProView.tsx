import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Video } from './types';
import { money, timeAgo, AGENT_LOOK, STATUS_LABEL } from './types';
import { ViewToggle, type ViewProps } from './shared';
import Learning from './Learning';
import VideoMix, { StyleBadge } from './VideoMix';

const COLUMNS: { stage: Video['stage']; title: string; sub: string; you?: boolean }[] = [
  { stage: 'idea_review', title: 'Your review 1', sub: 'Confirm the idea', you: true },
  { stage: 'script', title: 'Script', sub: 'Scriptwriter' },
  { stage: 'compliance', title: 'Compliance', sub: 'Rules check' },
  { stage: 'produce', title: 'Production', sub: 'Producer' },
  { stage: 'final_review', title: 'Your review 2', sub: 'Confirm the look', you: true },
  { stage: 'scheduled', title: 'Scheduled', sub: 'Publisher' },
  { stage: 'posted', title: 'Posted', sub: 'Last 3 days' },
];

const NOTE: Record<string, string> = {
  queued: 'Queued', working: 'Working on it', waiting_you: 'Needs your OK', waiting_setup: 'Waiting for setup',
  paused_cap: 'Paused: spending cap', sent_back: 'Sent back for a rewrite', held: 'On hold', done: '',
  render_queued: 'Waiting for the render', rendering: 'Rendering the video', waiting_budget: 'Waiting for budget',
};

/** Whether a video's style can still change (before anything is made for it). */
const styleEditable = (v: Video) => v.stage === 'idea_review'
  || (['script', 'compliance'].includes(v.stage) && v.status !== 'working')
  || (v.stage === 'produce' && ['waiting_budget', 'waiting_setup'].includes(v.status));

function StylePicker({ video, state, act }: { video: Video; state: ViewProps['state']; act: ViewProps['act'] }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const p = state.videoPlan;
  const editable = styleEditable(video);
  const left = Math.max(0, Math.min(state.spend.dailyCap - state.spend.today, state.spend.monthlyCap - state.spend.month));
  const choose = async (style: Video['style']) => {
    if (style === video.style) return;
    if (video.stage !== 'idea_review' && !window.confirm('Switching rewrites the script for the new style. Continue?')) return;
    setBusy(true); setError('');
    try { await act('style', { videoId: video.id, style }, video.stage !== 'idea_review'); } catch (err) { setError((err as Error).message); }
    setBusy(false);
  };
  const cost = { story: p.perStyle.story, cartoon: p.quality === '720p' ? p.perStyle.cartoon720 : p.perStyle.cartoon480, explainer: p.perStyle.explainer };
  const names = { story: 'Story explainer', cartoon: 'Cartoon episode', explainer: 'Illustrated explainer' };
  return (
    <div className="flex flex-col gap-2">
      <p id={`style-${video.id}`} className="text-sm font-semibold">Style</p>
      <div role="radiogroup" aria-labelledby={`style-${video.id}`} className="grid grid-cols-3 gap-2">
        {(['story', 'cartoon', 'explainer'] as const).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={video.style === k} disabled={busy || !editable} onClick={() => choose(k)}
            className={`flex min-h-14 flex-col items-start rounded-xl px-3 py-2 text-left disabled:cursor-not-allowed ${video.style === k ? 'bg-ink text-ivory' : 'border-2 border-line bg-white hover:border-ink/50'} ${!editable && video.style !== k ? 'opacity-50' : ''}`}>
            <span className="text-sm font-semibold">{names[k]}</span>
            <span className={`text-xs ${video.style === k ? 'text-ivory/80' : 'text-muted'}`}>about {money(video.style === k ? video.estimate : cost[k])}</span>
          </button>
        ))}
      </div>
      <p className="text-xs text-subtle">{editable ? `Left to spend today: ${money(left)}.` : 'Already being made in this style.'}</p>
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
    </div>
  );
}

/** Plain names for the story scene kinds (see lib/marketing/story.js). */
const SCENE_KIND: Record<string, string> = {
  street: 'Street view', place: 'Inside the business', number: 'Big number', search: 'Phone search', call: 'Phone call', call_log: 'Missed calls',
  pile: 'Pile of orders', checkout: 'Checkout', receipt: 'Receipt', tally: 'Adding it up', chat: 'Chat', texts: 'Text messages', calendar: 'Calendar',
  checklist: 'Checklist', split: 'Side by side', fix: 'The fix', printout: 'Printout', share: 'Send this to…',
};

const pill = 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold';
const card = 'rounded-2xl border border-line bg-card';

function Bar({ value, max, tone = 'bg-orange' }: { value: number; max: number; tone?: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-ivory-2" role="img" aria-label={`${pct} percent used`}>
      <div className={`h-full rounded-full ${tone}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

function Detail({ video, act, onClose, now, state }: { video: Video; act: ViewProps['act']; onClose: () => void; now: string; state: ViewProps['state'] }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const review = video.stage === 'idea_review' || video.stage === 'final_review';
  const decide = async (decision: 'approve' | 'reject' | 'rerender') => {
    setBusy(true); setError('');
    try { await act('decide', { videoId: video.id, decision, note }, true); setNote(''); onClose(); }
    catch (err) { setError((err as Error).message); }
    setBusy(false);
  };
  return (
    <section aria-labelledby="detail-title" className={`${card} flex flex-col gap-4 p-5`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <StyleBadge video={video} />
          <span className={`${pill} bg-ivory-2 text-ink`}>{video.service}</span>
          <span className={`${pill} bg-ivory-2 text-ink`}>{video.industry}</span>
        </div>
        <button type="button" onClick={onClose} className="min-h-11 rounded-full px-3 text-sm font-semibold text-muted hover:text-ink" aria-label="Close details">Close</button>
      </div>
      <div>
        <h2 id="detail-title" className="text-2xl leading-tight">{video.title}</h2>
        <p className="mt-1 text-sm text-muted">Stage: <strong className="text-ink">{video.stageName}</strong>{NOTE[video.status] ? ` · ${NOTE[video.status]}` : ''}</p>
      </div>
      <div className="grid grid-cols-3 gap-2 text-sm">
        <div className="rounded-xl bg-ivory p-3"><p className="text-xs font-semibold text-muted">Spent</p><p className="font-semibold">{money(video.cost)}</p></div>
        <div className="rounded-xl bg-ivory p-3"><p className="text-xs font-semibold text-muted">Audit requests</p><p className="font-semibold">{video.leads}</p></div>
        <div className="rounded-xl bg-ivory p-3"><p className="text-xs font-semibold text-muted">Code</p><p className="font-mono font-semibold">{video.code}</p></div>
      </div>

      {video.stage === 'idea_review' && (
        <div className="rounded-xl border border-orange/40 bg-brand-soft/40 p-4 text-[15px]">
          <p className="text-xs font-bold uppercase tracking-wider text-orange-deep">Review 1 · confirm the idea</p>
          <p className="mt-2"><strong>Hook:</strong> {video.hook}</p>
          {video.thesis ? (
            <>
              {/* The story's spine: what the editor checked and what the script is written from. */}
              <p className="mt-1"><strong>The hidden loss:</strong> {video.thesis}</p>
              {video.beats && <p className="mt-1"><strong>The story, beat by beat:</strong> {video.beats}</p>}
              {video.twist && <p className="mt-1"><strong>The twist:</strong> {video.twist}</p>}
              {video.payoff && <p className="mt-1"><strong>The line people repeat:</strong> {video.payoff}</p>}
              <p className="mt-1"><strong>About the fix:</strong> {video.shows}</p>
              {typeof video.editorScore === 'number' && <p className="mt-2 text-sm text-muted">{video.editorScore >= 8 ? `The story editor scored it ${video.editorScore}/10 and kept it.` : `The story editor scored the first version ${video.editorScore}/10 and rewrote it.`}</p>}
            </>
          ) : (
            <>
              <p className="mt-1"><strong>Shows:</strong> {video.shows}</p>
              <p className="mt-1"><strong>Format:</strong> {video.format}</p>
            </>
          )}
          {video.gag && <p className="mt-1"><strong>Gag:</strong> {video.gag}</p>}
        </div>
      )}

      {video.status === 'waiting_budget' && (
        <p className="rounded-xl border border-orange/50 bg-brand-soft/40 p-4 text-[15px]" role="status">
          This cartoon needs about {money(video.budgetNeed)} and today’s budget can’t cover it yet. It starts on its own when the budget allows, or switch it to an explainer below.
        </p>
      )}

      {!['posted', 'rejected', 'failed', 'scheduled', 'final_review', 'qc'].includes(video.stage) && <StylePicker video={video} state={state} act={act} />}

      {video.previewUrl && (
        <video src={video.previewUrl} controls playsInline className="mx-auto aspect-[9/16] w-full max-w-xs rounded-2xl bg-ink" />
      )}

      {video.scenes && (
        <details open={video.stage === 'final_review'} className="rounded-xl bg-ivory p-4 text-[15px]">
          <summary className="cursor-pointer font-semibold">Script ({video.durationSeconds} s)</summary>
          <ol className="mt-3 flex flex-col gap-3">
            {video.scenes.map((s, i) => video.style === 'story' ? (
              <li key={i}>
                <p className="text-xs font-semibold text-muted">Scene {i + 1} · {SCENE_KIND[s.kind || ''] || s.kind}{s.label ? ` · “${s.label}”` : ''}</p>
                <p>{(s.voiceover || '').replace(/[[\]]/g, '')}</p>
                {!!s.lines?.length && <p className="text-sm text-subtle">{s.lines.map((l) => (l.amount ? `${l.text} (${money(Math.round(Math.abs(l.amount) * 1e6))})` : l.text)).join(' · ')}</p>}
              </li>
            ) : (
              <li key={i}><p className="text-xs font-semibold text-muted">{video.style === 'cartoon' ? 'Shot' : 'Scene'} {i + 1}{s.onScreen ? ` · on screen: “${s.onScreen}”` : ''}</p><p>{s.voiceover || <span className="italic text-muted">No narration (visual gag)</span>}</p><p className="text-sm text-subtle">{s.visual}</p></li>
            ))}
          </ol>
        </details>
      )}

      {video.captions && (
        <details className="rounded-xl bg-ivory p-4 text-[15px]">
          <summary className="cursor-pointer font-semibold">Captions and links</summary>
          <dl className="mt-3 flex flex-col gap-3">
            <div><dt className="text-xs font-semibold text-muted">Instagram</dt><dd>{video.captions.instagram}<br /><span className="text-sm text-subtle">{video.hashtags?.instagram.join(' ')}</span></dd></div>
            <div><dt className="text-xs font-semibold text-muted">TikTok</dt><dd>{video.captions.tiktok}<br /><span className="text-sm text-subtle">{video.hashtags?.tiktok.join(' ')}</span></dd></div>
            <div><dt className="text-xs font-semibold text-muted">YouTube</dt><dd><strong>{video.captions.youtubeTitle}</strong><br /><span className="whitespace-pre-line">{video.captions.youtubeDescription}</span></dd></div>
            {video.links && <div><dt className="text-xs font-semibold text-muted">Free audit link</dt><dd className="break-all font-mono text-xs">{video.links.youtube}</dd></div>}
          </dl>
        </details>
      )}

      {video.qc?.shots?.some((s) => !s.pass) && !video.qc.redoing ? (
        <div className="rounded-xl border border-danger/30 bg-danger-soft p-4 text-[15px] text-danger">
          <p className="font-semibold">Shot check found{video.qc.attempt > 1 ? ' (after one redo)' : ''}:</p>
          <ul className="mt-1 list-disc pl-5">{video.qc.shots.filter((s) => !s.pass).map((s) => <li key={s.scene}>Shot {s.scene}: {s.problems.map((p) => p.detail).join('; ')}</li>)}</ul>
        </div>
      ) : video.qc?.pass ? <p className="text-sm text-ok">Every shot passed the shot check{video.qc.attempt > 1 ? ' after one redo' : ''}.</p> : null}

      {video.compliance && !video.compliance.pass && video.compliance.problems?.length ? (
        <div className="rounded-xl border border-danger/30 bg-danger-soft p-4 text-[15px] text-danger">
          <p className="font-semibold">Compliance found:</p>
          <ul className="mt-1 list-disc pl-5">{video.compliance.problems.map((p, i) => <li key={i}>{p.where}: “{p.quote}”. {p.rule}</li>)}</ul>
        </div>
      ) : null}

      {review && (
        <div className="flex flex-col gap-3">
          <label htmlFor="decision-note" className="text-sm font-semibold">Note for the agents <span className="font-normal text-subtle">(optional)</span></label>
          <textarea id="decision-note" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Make the hook shorter"
            className="rounded-xl border-2 border-line bg-white px-4 py-3 text-[16px] focus-visible:border-ink focus-visible:outline-none" />
          {error && <p className="text-sm text-danger" role="alert">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => decide('approve')} className="min-h-12 flex-1 rounded-full bg-ink px-5 font-semibold text-ivory disabled:opacity-60">
              {video.stage === 'idea_review' ? 'Approve idea' : 'Approve and schedule'}
            </button>
            <button type="button" disabled={busy} onClick={() => decide('reject')} className="min-h-12 flex-1 rounded-full border-2 border-ink px-5 font-semibold disabled:opacity-60">
              {video.stage === 'idea_review' ? 'Reject' : 'Send back'}
            </button>
            {video.stage === 'final_review' && (
              <button type="button" disabled={busy} onClick={() => decide('rerender')} title="Same script, pictures and voice, rendered again with the latest video template. Free; no rewrite."
                className="min-h-12 w-full rounded-full px-5 text-sm font-semibold text-muted underline-offset-4 hover:text-ink hover:underline disabled:opacity-60">
                Render again with the latest template (free)
              </button>
            )}
          </div>
        </div>
      )}

      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-muted">History</p>
        <ol className="mt-2 flex flex-col gap-2">
          {video.history.slice().reverse().map((h, i) => (
            <li key={i} className="text-sm"><strong>{h.agent === 'you' ? 'You' : h.agent[0].toUpperCase() + h.agent.slice(1)}</strong> {h.text.charAt(0).toLowerCase() + h.text.slice(1)} <span className="text-subtle">· {timeAgo(h.at, now)}</span></li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Spending({ state, act }: Pick<ViewProps, 'state' | 'act'>) {
  const s = state.spend;
  const [cap, setCap] = useState(String(s.monthlyCapUsd));
  const [editing, setEditing] = useState(false);
  const [msg, setMsg] = useState('');
  const saveCap = async () => {
    try { await act('settings', { monthlyCapUsd: Number(cap) }); setEditing(false); setMsg('Cap saved'); }
    catch (err) { setMsg((err as Error).message); }
  };
  return (
    <section id="spending" aria-labelledby="spend-title" className={`${card} flex flex-col gap-5 p-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="spend-title" className="text-xl">Spending</h2>
          <p className="text-sm text-muted">Every charge is recorded as it happens. Agents stop at the cap.</p>
        </div>
        <span className={`${pill} ${s.monthlyStopped || s.dailyStopped ? 'bg-danger-soft text-danger' : s.warning ? 'bg-brand-soft text-orange-deep' : 'bg-ok-soft text-ok'}`}>
          {s.monthlyStopped ? 'Monthly cap reached' : s.dailyStopped ? 'Daily cap reached' : s.warning ? 'Over 80% of the month' : 'Under cap'}
        </span>
      </div>
      <div className="grid gap-5 sm:grid-cols-3">
        <div className="flex flex-col gap-2">
          <div className="flex justify-between text-sm"><span className="font-semibold text-muted">Today</span><span><strong>{money(s.today)}</strong> of {money(s.dailyCap)}</span></div>
          <Bar value={s.today} max={s.dailyCap} tone={s.dailyStopped ? 'bg-danger' : 'bg-orange'} />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex justify-between text-sm"><span className="font-semibold text-muted">This month</span><span><strong>{money(s.month)}</strong> of {money(s.monthlyCap)}</span></div>
          <Bar value={s.month} max={s.monthlyCap} tone={s.monthlyStopped ? 'bg-danger' : 'bg-orange'} />
        </div>
        <div className="rounded-xl bg-ivory p-3">
          <p className="text-xs font-semibold text-muted">Average per posted video (7 days)</p>
          <p className="text-2xl font-semibold">{money(s.averagePerVideo)}</p>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-sm">
          <thead><tr className="text-left text-muted"><th scope="col" className="py-2 font-semibold">Service</th><th scope="col" className="py-2 font-semibold">Used for</th><th scope="col" className="py-2 text-right font-semibold">Today</th><th scope="col" className="py-2 text-right font-semibold">This month</th></tr></thead>
          <tbody>
            {s.services.map((r) => (
              <tr key={r.key} className="border-t border-line"><td className="py-2.5 font-semibold">{r.name}</td><td className="py-2.5 text-muted">{r.use}</td><td className="py-2.5 text-right tabular-nums">{money(r.today)}</td><td className="py-2.5 text-right tabular-nums">{money(r.month)}</td></tr>
            ))}
            <tr className="border-t-2 border-ink/20 font-semibold"><td className="py-2.5">Total</td><td /><td className="py-2.5 text-right tabular-nums">{money(s.today)}</td><td className="py-2.5 text-right tabular-nums">{money(s.month)}</td></tr>
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        {editing ? (
          <>
            <label htmlFor="cap-input" className="font-semibold">Monthly cap (USD)</label>
            <input id="cap-input" inputMode="decimal" value={cap} onChange={(e) => setCap(e.target.value)} className="min-h-11 w-28 rounded-xl border-2 border-line bg-white px-3 text-[16px]" />
            <button type="button" onClick={saveCap} className="min-h-11 rounded-full bg-ink px-4 font-semibold text-ivory">Save</button>
            <button type="button" onClick={() => setEditing(false)} className="min-h-11 rounded-full px-3 font-semibold text-muted">Cancel</button>
          </>
        ) : (
          <button type="button" onClick={() => setEditing(true)} className="min-h-11 rounded-full border-2 border-ink px-4 font-semibold">Change the cap</button>
        )}
        <span role="status" className="text-muted">{msg}</span>
      </div>
    </section>
  );
}

type Tab = 'today' | 'pipeline' | 'budget' | 'lessons';
const TABS: { key: Tab; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'pipeline', label: 'Pipeline' },
  { key: 'budget', label: 'Budget' },
  { key: 'lessons', label: 'Lessons' },
];
const tabFromHash = (): Tab => {
  const h = window.location.hash.slice(1);
  return (TABS.some((t) => t.key === h) ? h : 'today') as Tab;
};

const agentName = (key: string) => (key === 'you' ? 'You' : key[0].toUpperCase() + key.slice(1));

/** One row of the "Needs you" inbox: what it is, and the one or two things you can do about it. */
function InboxRow({ video, act, open }: { video: Video; act: ViewProps['act']; open: (id: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const idea = video.stage === 'idea_review';
  const approve = async () => {
    setBusy(true); setError('');
    try { await act('decide', { videoId: video.id, decision: 'approve', note: '' }, true); }
    catch (err) { setError((err as Error).message); setBusy(false); }
  };
  return (
    <li className="flex flex-col gap-3 border-t border-line px-4 py-4 sm:flex-row sm:items-center sm:px-5">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <StyleBadge video={video} withCost={idea} />
          <span className="text-xs text-muted">{video.industry} · {video.service}</span>
        </div>
        <p className="mt-1 font-semibold leading-snug">{video.title}</p>
        {idea && video.hook && <p className="mt-0.5 line-clamp-2 text-sm text-muted">Hook: {video.hook}</p>}
        {idea && video.twist && <p className="mt-0.5 line-clamp-2 text-sm text-muted">Twist: {video.twist}</p>}
        {!idea && <p className="mt-0.5 text-sm text-muted">{video.durationSeconds ? `${video.durationSeconds} s video` : 'Finished video'} · passed the rules check{video.qc?.pass ? ' and shot check' : ''}</p>}
        {error && <p className="mt-1 text-sm text-danger" role="alert">{error}</p>}
      </div>
      <div className="flex shrink-0 gap-2">
        {idea ? (
          <>
            <button type="button" disabled={busy} onClick={approve} className="min-h-11 flex-1 rounded-full bg-ink px-4 text-sm font-semibold text-ivory disabled:opacity-60 sm:flex-none">{busy ? 'Approving…' : 'Approve'}</button>
            <button type="button" onClick={() => open(video.id)} className="min-h-11 flex-1 rounded-full border-2 border-ink px-4 text-sm font-semibold sm:flex-none">Open</button>
          </>
        ) : (
          <button type="button" onClick={() => open(video.id)} className="min-h-11 flex-1 rounded-full bg-ink px-4 text-sm font-semibold text-ivory sm:flex-none">Watch and review</button>
        )}
      </div>
    </li>
  );
}

function ApproveAll({ ideas, act }: { ideas: Video[]; act: ViewProps['act'] }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (ideas.length < 2) return null;
  const go = async () => {
    if (!window.confirm(`Approve all ${ideas.length} ideas? Each one is then written and made.`)) return;
    setBusy(true); setError('');
    try { await act('approve-ideas', { videoIds: ideas.map((v) => v.id) }, true); } catch (err) { setError((err as Error).message); }
    setBusy(false);
  };
  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3 sm:px-5">
      <button type="button" disabled={busy} onClick={go} className="min-h-11 rounded-full bg-ink px-4 text-sm font-semibold text-ivory disabled:opacity-60">{busy ? 'Approving…' : `Approve all ${ideas.length} ideas`}</button>
      <span className="text-sm text-muted">Or open one first to reject it or change its style.</span>
      {error && <span className="text-sm text-danger" role="alert">{error}</span>}
    </div>
  );
}

function NeedsYou({ finished, ideas, lessonsWaiting, act, open, goTo }: {
  finished: Video[]; ideas: Video[]; lessonsWaiting: number; act: ViewProps['act']; open: (id: string) => void; goTo: (t: Tab) => void;
}) {
  const total = finished.length + ideas.length + (lessonsWaiting ? 1 : 0);
  const group = (title: string, list: Video[]) => list.length > 0 && (
    <div>
      <h3 className="border-t border-line bg-ivory/60 px-4 py-2 text-xs font-bold uppercase tracking-wider text-muted sm:px-5">{title} · {list.length}</h3>
      <ul>{list.map((v) => <InboxRow key={v.id} video={v} act={act} open={open} />)}</ul>
    </div>
  );
  return (
    <section id="needs-you" aria-labelledby="needs-title" className={`${card} overflow-hidden`}>
      <div className="flex items-center gap-2 px-4 py-4 sm:px-5">
        <h2 id="needs-title" className="text-xl">Needs you</h2>
        {total > 0 && <span className={`${pill} bg-orange text-ink`}>{finished.length + ideas.length + lessonsWaiting}</span>}
      </div>
      {total === 0 && <p className="border-t border-line px-4 py-6 text-muted sm:px-5">You’re all caught up. New ideas arrive each morning.</p>}
      {group('Finished videos to approve', finished)}
      {group('Ideas to approve', ideas)}
      <ApproveAll ideas={ideas} act={act} />
      {lessonsWaiting > 0 && (
        <div className="flex flex-col gap-3 border-t border-line px-4 py-4 sm:flex-row sm:items-center sm:px-5">
          <p className="flex-1"><span className="font-semibold">{lessonsWaiting === 1 ? '1 lesson' : `${lessonsWaiting} lessons`} from your notes</span><span className="block text-sm text-muted">The Analyst turned your review notes into rules for every future video.</span></p>
          <button type="button" onClick={() => goTo('lessons')} className="min-h-11 rounded-full border-2 border-ink px-4 text-sm font-semibold">Review lessons</button>
        </div>
      )}
    </section>
  );
}

function Agents({ state }: { state: ViewProps['state'] }) {
  return (
    <section aria-labelledby="agents-title" className={`${card} overflow-hidden`}>
      <h2 id="agents-title" className="px-4 py-4 text-xl sm:px-5">Agents</h2>
      <ul>
        {state.agents.map((a) => {
          const look = AGENT_LOOK[a.key];
          return (
            <li key={a.key} className="flex items-center gap-3 border-t border-line px-4 py-3 sm:px-5">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl text-xs font-bold" style={{ background: look.color, color: look.ink }} aria-hidden="true">{look.initials}</span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-2"><span className="font-semibold">{a.name}</span><span className="text-xs text-muted">{a.role}</span></p>
                <p className="truncate text-sm text-muted" title={a.task}>{a.task}</p>
                {a.status === 'working' && <div className="mt-1.5"><Bar value={a.progress} max={100} /></div>}
              </div>
              <span className={`${pill} shrink-0 ${a.status === 'working' ? 'bg-ink text-ivory' : a.status === 'waiting' ? 'bg-brand-soft text-orange-deep' : a.status === 'error' || a.status === 'paused' ? 'bg-danger-soft text-danger' : 'bg-ivory-2 text-ink'}`}>{STATUS_LABEL[a.status] || a.status}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Activity({ state }: { state: ViewProps['state'] }) {
  const [all, setAll] = useState(false);
  const list = state.events.slice(0, all ? 30 : 8);
  return (
    <section aria-labelledby="activity-title" className={`${card} p-4 sm:p-5`}>
      <h2 id="activity-title" className="text-xl">Activity</h2>
      <ol className="mt-3 flex flex-col gap-3">
        {state.events.length === 0 && <li className="text-sm text-muted">Nothing yet. The Strategist proposes ideas each morning.</li>}
        {list.map((e, i) => {
          const look = AGENT_LOOK[e.agent] || AGENT_LOOK.you;
          return (
            <li key={i} className="flex gap-3 text-sm">
              <span className="grid size-7 shrink-0 place-items-center rounded-lg text-[10px] font-bold" style={{ background: look.color, color: look.ink }} aria-hidden="true">{look.initials}</span>
              <span><strong>{agentName(e.agent)}:</strong> {e.text}{e.title ? <span className="text-muted"> · {e.title}</span> : null} <span className="text-subtle">· {timeAgo(e.at, state.now)}</span></span>
            </li>
          );
        })}
      </ol>
      {state.events.length > 8 && <button type="button" onClick={() => setAll((x) => !x)} className="mt-3 min-h-11 text-sm font-semibold text-muted underline hover:text-ink">{all ? 'Show less' : 'Show more'}</button>}
    </section>
  );
}

function VideoCard({ v, open }: { v: Video; open: (id: string) => void }) {
  return (
    <button type="button" onClick={() => open(v.id)} className="flex w-full flex-col gap-1 rounded-xl border border-line bg-card p-3 text-left hover:border-ink/40">
      <span className="flex items-center justify-between gap-1"><span className="text-xs font-semibold text-orange-deep">{v.service.replace(' automation', '')}</span><StyleBadge video={v} /></span>
      <span className="text-sm font-semibold leading-snug">{v.title}</span>
      <span className="text-xs text-muted">{v.industry}</span>
      <span className={`text-xs font-semibold ${v.status === 'paused_cap' || v.status === 'sent_back' || v.status === 'waiting_budget' ? 'text-danger' : 'text-muted'}`}>{v.stage === 'scheduled' && v.slot ? `Posting ${v.slot.slice(11)}` : v.stage === 'qc' ? 'Checking each shot' : NOTE[v.status]}</span>
    </button>
  );
}

function Pipeline({ byStage, open }: { byStage: Record<string, Video[]>; open: (id: string) => void }) {
  return (
    <section aria-labelledby="pipe-title" className="flex flex-col gap-3">
      <h2 id="pipe-title" className="text-xl">Pipeline</h2>
      {/* Wide screens: the board. */}
      <div className="hidden overflow-x-auto pb-2 lg:block">
        <div className="grid min-w-[1180px] grid-cols-7 gap-3">
          {COLUMNS.map((c) => {
            const list = byStage[c.stage] || [];
            return (
              <div key={c.stage} className={`flex min-h-64 flex-col gap-2 rounded-2xl p-2.5 ${c.you ? 'border border-dashed border-orange/60 bg-brand-soft/25' : 'bg-ivory-2'}`}>
                <div className="flex items-center justify-between px-1 pb-1"><div><p className="text-sm font-semibold">{c.title}</p><p className="text-xs text-muted">{c.sub}</p></div><span className={`${pill} bg-card`}>{list.length}</span></div>
                {list.map((v) => <VideoCard key={v.id} v={v} open={open} />)}
              </div>
            );
          })}
        </div>
      </div>
      {/* Phones and narrow windows: one list per stage, empty stages folded into a line. */}
      <div className="flex flex-col gap-4 lg:hidden">
        {COLUMNS.map((c) => {
          const list = byStage[c.stage] || [];
          return (
            <div key={c.stage} className={`rounded-2xl p-3 ${c.you ? 'border border-dashed border-orange/60 bg-brand-soft/25' : 'bg-ivory-2'}`}>
              <p className="flex items-center gap-2 text-sm font-semibold">{c.title}<span className="font-normal text-muted">{c.sub}</span><span className={`${pill} ml-auto bg-card`}>{list.length}</span></p>
              {list.length > 0 && <div className="mt-2 grid gap-2 sm:grid-cols-2">{list.map((v) => <VideoCard key={v.id} v={v} open={open} />)}</div>}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** Video details slide in from the side (full screen on phones), so you never scroll to find them. */
function Drawer({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); opener?.focus?.(); };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-labelledby="detail-title">
      <div className="absolute inset-0 bg-ink/45" onClick={onClose} aria-hidden="true" />
      <div ref={panel} tabIndex={-1} className="absolute inset-y-0 right-0 w-full max-w-[560px] overflow-y-auto bg-ivory p-3 shadow-2xl outline-none sm:p-4">
        {children}
      </div>
    </div>
  );
}

export default function ProView({ state, act, view, switchView, signOut }: ViewProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>(tabFromHash);
  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const goTo = (t: Tab) => {
    setTab(t);
    history.replaceState(null, '', t === 'today' ? window.location.pathname : `#${t}`);
    window.scrollTo({ top: 0 });
  };
  const close = useCallback(() => setSelected(null), []);
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date(state.now));
  const byStage = useMemo(() => {
    const m: Record<string, Video[]> = {};
    // The shot check sits inside Production on the board.
    for (const v of state.videos) (m[v.stage === 'qc' ? 'produce' : v.stage] ||= []).push(v);
    return m;
  }, [state.videos]);
  const finished = byStage.final_review || [];
  const ideas = byStage.idea_review || [];
  const lessonsWaiting = state.learning.lessons.filter((l) => l.status === 'proposed').length;
  // Everything waiting on you: finished videos, ideas and lessons drafted from your notes.
  const waiting = finished.length + ideas.length + lessonsWaiting;
  const inProduction = (byStage.script?.length || 0) + (byStage.compliance?.length || 0) + (byStage.produce?.length || 0);
  const scheduledToday = state.videos.filter((v) => (v.stage === 'scheduled' || v.stage === 'posted') && v.slot?.startsWith(today)).length;
  const sel = state.videos.find((v) => v.id === selected) || null;
  const missing = Object.entries(state.connections).filter(([, ok]) => !ok).map(([k]) => ({ voice: 'voice (Kokoro)', clips: 'clips (fal)', render: 'rendering (AWS)', posting: 'posting (Composio)' } as Record<string, string>)[k]);
  const badge: Partial<Record<Tab, number>> = { today: waiting, lessons: lessonsWaiting };
  const tile = `${card} p-3 sm:p-4 text-left`;

  return (
    <div className="min-h-dvh bg-ivory text-ink">
      <header className="border-b border-line bg-ivory">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-3 gap-y-2 px-4 pt-3 sm:px-6">
          <div className="mr-auto">
            <p className="hidden text-xs font-semibold uppercase tracking-wider text-muted sm:block">{new Date(state.now).toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
            <h1 className="text-xl leading-tight sm:text-2xl">Marketing dashboard</h1>
          </div>
          <button type="button" onClick={signOut} className="min-h-11 rounded-full px-3 text-sm font-semibold text-muted hover:text-ink sm:order-last">Sign out</button>
          <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-start">
            <ViewToggle view={view} switchView={switchView} />
            <button type="button" onClick={() => act('settings', { paused: !state.paused })} className="min-h-11 whitespace-nowrap rounded-full border-2 border-ink px-3 text-sm font-semibold sm:px-4">{state.paused ? 'Resume agents' : 'Pause agents'}</button>
          </div>
        </div>
      </header>
      <nav aria-label="Dashboard sections" className="sticky top-0 z-20 border-b border-line bg-ivory/95 backdrop-blur">
        <ul className="mx-auto flex max-w-[1400px] gap-0.5 overflow-x-auto px-3 py-2 sm:gap-1 sm:px-6">
          {TABS.map((t) => (
            <li key={t.key} className="shrink-0">
              <button type="button" onClick={() => goTo(t.key)} aria-current={tab === t.key ? 'page' : undefined}
                className={`flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold sm:px-4 ${tab === t.key ? 'bg-ink text-ivory' : 'text-ink/70 hover:bg-ivory-2 hover:text-ink'}`}>
                {t.label}
                {badge[t.key] ? <span className={`grid min-w-5 place-items-center rounded-full px-1.5 text-xs bg-orange text-ink`}>{badge[t.key]}</span> : null}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <main className="mx-auto flex max-w-[1400px] flex-col gap-5 px-4 py-5 sm:px-6">
        {state.paused && <p className="rounded-xl border border-orange/50 bg-brand-soft/50 p-4 text-[15px]" role="status">Agents are paused. Nothing new will be made, spent or posted until you resume.</p>}
        {missing.length > 0 && tab === 'today' && <p className="rounded-xl border border-line bg-paper p-3 text-sm">Still to connect before videos can be made and posted: {missing.join(', ')}.</p>}

        {tab === 'today' && (
          <>
            <section aria-label="Today at a glance" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <a href="#needs-you" className={`${tile} no-underline ${waiting ? 'border-orange bg-brand-soft/30' : ''}`}><p className="text-sm font-semibold text-muted">Waiting on you</p><p className="mt-1 text-2xl font-semibold sm:text-3xl">{waiting}</p></a>
              <div className={tile}><p className="text-sm font-semibold text-muted">Scheduled today</p><p className="mt-1 text-2xl font-semibold sm:text-3xl">{scheduledToday} <span className="text-base text-muted">of {state.dailyTarget}</span></p></div>
              <button type="button" onClick={() => goTo('pipeline')} className={`${tile} hover:border-ink/40`}><p className="text-sm font-semibold text-muted">In production</p><p className="mt-1 text-2xl font-semibold sm:text-3xl">{inProduction}</p></button>
              <button type="button" onClick={() => goTo('budget')} className={`${tile} hover:border-ink/40`}><p className="text-sm font-semibold text-muted">Spent today</p><p className="mt-1 text-2xl font-semibold sm:text-3xl">{money(state.spend.today)} <span className="text-base font-normal text-muted">of {money(state.spend.dailyCap)}</span></p></button>
            </section>
            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
              <div className="flex min-w-0 flex-col gap-5">
                <NeedsYou finished={finished} ideas={ideas} lessonsWaiting={lessonsWaiting} act={act} open={setSelected} goTo={goTo} />
                <Agents state={state} />
              </div>
              <Activity state={state} />
            </div>
          </>
        )}

        {tab === 'pipeline' && <Pipeline byStage={byStage} open={setSelected} />}

        {tab === 'budget' && (
          <div className="grid grid-cols-1 items-start gap-5 2xl:grid-cols-2">
            <VideoMix state={state} act={act} />
            <Spending state={state} act={act} />
          </div>
        )}

        {tab === 'lessons' && <Learning state={state} act={act} />}
      </main>

      {sel && (
        <Drawer onClose={close}>
          <Detail key={sel.id} video={sel} act={act} onClose={close} now={state.now} state={state} />
        </Drawer>
      )}
    </div>
  );
}
