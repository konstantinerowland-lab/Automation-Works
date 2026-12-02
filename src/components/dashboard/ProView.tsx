import { useMemo, useState } from 'react';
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
  paused_cap: 'Paused: spending cap', sent_back: 'Sent back for a rewrite', done: '',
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
  const choose = async (style: 'cartoon' | 'explainer') => {
    if (style === video.style) return;
    if (video.stage !== 'idea_review' && !window.confirm('Switching rewrites the script for the new style. Continue?')) return;
    setBusy(true); setError('');
    try { await act('style', { videoId: video.id, style }, video.stage !== 'idea_review'); } catch (err) { setError((err as Error).message); }
    setBusy(false);
  };
  const cost = { cartoon: p.quality === '720p' ? p.perStyle.cartoon720 : p.perStyle.cartoon480, explainer: p.perStyle.explainer };
  return (
    <div className="flex flex-col gap-2">
      <p id={`style-${video.id}`} className="text-sm font-semibold">Style</p>
      <div role="radiogroup" aria-labelledby={`style-${video.id}`} className="grid grid-cols-2 gap-2">
        {(['cartoon', 'explainer'] as const).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={video.style === k} disabled={busy || !editable} onClick={() => choose(k)}
            className={`flex min-h-14 flex-col items-start rounded-xl px-3 py-2 text-left disabled:cursor-not-allowed ${video.style === k ? 'bg-ink text-ivory' : 'border-2 border-line bg-white hover:border-ink/50'} ${!editable && video.style !== k ? 'opacity-50' : ''}`}>
            <span className="text-sm font-semibold">{k === 'cartoon' ? 'Cartoon episode' : 'Illustrated explainer'}</span>
            <span className={`text-xs ${video.style === k ? 'text-ivory/80' : 'text-muted'}`}>about {money(video.style === k ? video.estimate : cost[k])}</span>
          </button>
        ))}
      </div>
      <p className="text-xs text-subtle">{editable ? `Left to spend today: ${money(left)}.` : 'Already being made in this style.'}</p>
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
    </div>
  );
}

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
  const decide = async (decision: 'approve' | 'reject') => {
    setBusy(true); setError('');
    try { await act('decide', { videoId: video.id, decision, note }, true); setNote(''); }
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
          <p className="mt-1"><strong>Shows:</strong> {video.shows}</p>
          <p className="mt-1"><strong>Format:</strong> {video.format}</p>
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
            {video.scenes.map((s, i) => (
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

export default function ProView({ state, act, view, switchView, signOut }: ViewProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date(state.now));
  const select = (id: string) => {
    setSelected(id);
    // When the details sit below the board (phones, narrow windows), bring them into view.
    setTimeout(() => {
      const el = document.getElementById('detail-title');
      if (el && el.getBoundingClientRect().top > window.innerHeight * 0.6) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };
  const byStage = useMemo(() => {
    const m: Record<string, Video[]> = {};
    // The shot check sits inside Production on the board.
    for (const v of state.videos) (m[v.stage === 'qc' ? 'produce' : v.stage] ||= []).push(v);
    return m;
  }, [state.videos]);
  const waiting = (byStage.idea_review?.length || 0) + (byStage.final_review?.length || 0);
  const inProduction = (byStage.script?.length || 0) + (byStage.compliance?.length || 0) + (byStage.produce?.length || 0);
  const scheduledToday = state.videos.filter((v) => (v.stage === 'scheduled' || v.stage === 'posted') && v.slot?.startsWith(today)).length;
  const sel = state.videos.find((v) => v.id === selected) || null;
  const needsYou = [...(byStage.final_review || []), ...(byStage.idea_review || [])];
  const lessonsWaiting = state.learning.lessons.filter((l) => l.status === 'proposed').length;
  const missing = Object.entries(state.connections).filter(([, ok]) => !ok).map(([k]) => ({ voice: 'voice (Kokoro)', clips: 'clips (fal)', render: 'rendering (AWS)', posting: 'posting (Composio)' } as Record<string, string>)[k]);

  return (
    <div className="min-h-dvh bg-ivory text-ink">
      <header className="sticky top-0 z-20 border-b border-line bg-ivory/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          <div className="mr-auto">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">{new Date(state.now).toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
            <h1 className="text-2xl leading-tight">Marketing dashboard</h1>
          </div>
          <ViewToggle view={view} switchView={switchView} />
          <button type="button" onClick={() => act('settings', { paused: !state.paused })} className="min-h-11 rounded-full border-2 border-ink px-4 text-sm font-semibold">{state.paused ? 'Resume agents' : 'Pause agents'}</button>
          <button type="button" onClick={signOut} className="min-h-11 rounded-full px-3 text-sm font-semibold text-muted hover:text-ink">Sign out</button>
        </div>
      </header>

      <main className="mx-auto flex max-w-[1400px] flex-col gap-6 px-4 py-6 sm:px-6">
        {state.paused && <p className="rounded-xl border border-orange/50 bg-brand-soft/50 p-4 text-[15px]" role="status">Agents are paused. Nothing new will be made, spent or posted until you resume.</p>}
        {missing.length > 0 && <p className="rounded-xl border border-line bg-paper p-4 text-[15px]">Ideas, scripts and rules checks are running. Still to connect before videos can be made and posted: {missing.join(', ')}.</p>}

        <section aria-label="Today at a glance" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className={`${card} p-4`}><p className="text-sm font-semibold text-muted">Scheduled today</p><p className="mt-1 text-3xl font-semibold">{scheduledToday} <span className="text-base text-muted">of {state.dailyTarget}</span></p></div>
          <a href="#needs-you" className={`${card} p-4 no-underline ${waiting ? 'border-orange bg-brand-soft/30' : ''}`}><p className="text-sm font-semibold text-muted">Waiting on you</p><p className="mt-1 text-3xl font-semibold">{waiting}</p></a>
          <div className={`${card} p-4`}><p className="text-sm font-semibold text-muted">In production</p><p className="mt-1 text-3xl font-semibold">{inProduction}</p></div>
          <a href="#spending" className={`${card} p-4 no-underline`}><p className="text-sm font-semibold text-muted">Spent today</p><p className="mt-1 text-3xl font-semibold">{money(state.spend.today)}</p><p className="text-sm text-muted">of {money(state.spend.dailyCap)}</p></a>
        </section>

        <div className="flex flex-wrap items-start gap-6">
          <div className="flex min-w-0 flex-[999_1_640px] flex-col gap-6">
            <section id="needs-you" aria-labelledby="needs-title">
              <h2 id="needs-title" className="mb-3 text-xl">Needs you</h2>
              {lessonsWaiting > 0 && <a href="#learning" className="mb-3 block rounded-xl border border-orange/50 bg-brand-soft/40 p-3 text-[15px] font-semibold">{lessonsWaiting === 1 ? '1 lesson' : `${lessonsWaiting} lessons`} from your notes waiting for your OK</a>}
              {needsYou.length === 0 ? <p className="text-muted">{lessonsWaiting ? 'No videos to review right now.' : 'Nothing to review right now.'}</p> : (
                <ul className="grid gap-3 sm:grid-cols-2">
                  {needsYou.map((v) => (
                    <li key={v.id}>
                      <button type="button" onClick={() => select(v.id)} aria-pressed={selected === v.id}
                        className={`${card} flex w-full flex-col items-start gap-1.5 p-4 text-left ${selected === v.id ? 'ring-2 ring-orange' : 'hover:border-ink/40'}`}>
                        <span className="flex flex-wrap items-center gap-1.5">
                          <span className={`${pill} ${v.stage === 'final_review' ? 'bg-ink text-ivory' : 'bg-brand-soft text-orange-deep'}`}>{v.stage === 'final_review' ? 'Review 2 · finished video' : 'Review 1 · idea'}</span>
                          <StyleBadge video={v} withCost={v.stage === 'idea_review'} />
                        </span>
                        <span className="font-semibold leading-snug">{v.title}</span>
                        <span className="text-sm text-muted">{v.industry} · {v.service}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-labelledby="agents-title">
              <h2 id="agents-title" className="mb-3 text-xl">Agents</h2>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {state.agents.map((a) => {
                  const look = AGENT_LOOK[a.key];
                  return (
                    <li key={a.key} className={`${card} flex flex-col gap-2.5 p-4`}>
                      <div className="flex items-center gap-3">
                        <span className="grid size-10 place-items-center rounded-xl text-sm font-bold" style={{ background: look.color, color: look.ink }} aria-hidden="true">{look.initials}</span>
                        <div><p className="font-semibold">{a.name}</p><p className="text-xs text-muted">{a.role}</p></div>
                        <span className={`${pill} ml-auto ${a.status === 'working' ? 'bg-ink text-ivory' : a.status === 'waiting' ? 'bg-brand-soft text-orange-deep' : a.status === 'error' || a.status === 'paused' ? 'bg-danger-soft text-danger' : 'bg-ivory-2 text-ink'}`}>{STATUS_LABEL[a.status] || a.status}</span>
                      </div>
                      <p className="min-h-10 text-sm">{a.task}</p>
                      <Bar value={a.progress} max={100} tone={a.status === 'working' ? 'bg-orange' : 'bg-sand'} />
                      <p className="text-xs text-subtle">{a.updatedAt ? `Updated ${timeAgo(a.updatedAt, state.now)}` : 'Not started yet'}</p>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section aria-labelledby="pipe-title">
              <h2 id="pipe-title" className="mb-3 text-xl">Pipeline</h2>
              <div className="overflow-x-auto pb-2">
                <div className="grid min-w-[1260px] grid-cols-7 gap-3">
                  {COLUMNS.map((c) => {
                    const list = byStage[c.stage] || [];
                    return (
                      <div key={c.stage} className={`flex min-h-64 flex-col gap-2 rounded-2xl p-2.5 ${c.you ? 'border border-dashed border-orange/60 bg-brand-soft/25' : 'bg-ivory-2'}`}>
                        <div className="flex items-center justify-between px-1 pb-1"><div><p className="text-sm font-semibold">{c.title}</p><p className="text-xs text-muted">{c.sub}</p></div><span className={`${pill} bg-card`}>{list.length}</span></div>
                        {list.map((v) => (
                          <button key={v.id} type="button" onClick={() => select(v.id)} aria-pressed={selected === v.id}
                            className={`flex flex-col gap-1 rounded-xl bg-card p-3 text-left ${selected === v.id ? 'ring-2 ring-orange' : 'border border-line hover:border-ink/40'}`}>
                            <span className="flex items-center justify-between gap-1"><span className="text-xs font-semibold text-orange-deep">{v.service.replace(' automation', '')}</span><StyleBadge video={v} /></span>
                            <span className="text-sm font-semibold leading-snug">{v.title}</span>
                            <span className="text-xs text-muted">{v.industry}</span>
                            <span className={`text-xs font-semibold ${v.status === 'paused_cap' || v.status === 'sent_back' || v.status === 'waiting_budget' ? 'text-danger' : 'text-muted'}`}>{v.stage === 'scheduled' && v.slot ? `Posting ${v.slot.slice(11)}` : v.stage === 'qc' ? 'Checking each shot' : NOTE[v.status]}</span>
                          </button>
                        ))}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            <VideoMix state={state} act={act} />

            <Learning state={state} act={act} />

            <Spending state={state} act={act} />
          </div>

          <aside className="flex min-w-0 flex-[1_1_360px] flex-col gap-6 xl:sticky xl:top-24 xl:max-w-[460px]" aria-label="Details and activity">
            {sel ? <Detail key={sel.id} video={sel} act={act} onClose={() => setSelected(null)} now={state.now} state={state} /> : (
              <p className={`${card} p-5 text-muted`}>Select a video to see its script, captions, cost and history.</p>
            )}
            <section aria-labelledby="activity-title" className={`${card} p-5`}>
              <h2 id="activity-title" className="text-xl">Activity</h2>
              <ol className="mt-3 flex flex-col gap-3">
                {state.events.length === 0 && <li className="text-sm text-muted">Nothing yet. The Strategist proposes ideas each morning.</li>}
                {state.events.slice(0, 15).map((e, i) => {
                  const look = AGENT_LOOK[e.agent] || AGENT_LOOK.you;
                  return (
                    <li key={i} className="flex gap-3 text-sm">
                      <span className="grid size-7 shrink-0 place-items-center rounded-lg text-[10px] font-bold" style={{ background: look.color, color: look.ink }} aria-hidden="true">{look.initials}</span>
                      <span><strong>{e.agent === 'you' ? 'You' : e.agent[0].toUpperCase() + e.agent.slice(1)}:</strong> {e.text}{e.title ? <span className="text-muted"> · {e.title}</span> : null} <span className="text-subtle">· {timeAgo(e.at, state.now)}</span></span>
                    </li>
                  );
                })}
              </ol>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}
