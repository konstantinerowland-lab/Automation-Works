/**
 * "Video mix and budget": choose the main style (story explainers, or the older illustrated
 * explainers), how many of each day's videos are cartoon episodes (AI-animated, dollars each), see
 * what that mix costs against the spending cap, and set the links the cartoons need.
 */
import { useState } from 'react';
import type { Video } from './types';
import { money } from './types';
import type { ViewProps } from './shared';

const card = 'rounded-2xl border border-line bg-card';
const btn = 'min-h-11 rounded-full px-4 text-sm font-semibold disabled:opacity-60';
const input = 'min-h-11 w-full rounded-xl border-2 border-line bg-white px-3 text-[16px] focus-visible:border-ink focus-visible:outline-none';

const BADGE: Record<Video['style'], { icon: string; name: string; tone: string }> = {
  story: { icon: '▶', name: 'Story', tone: 'bg-ink text-ivory' },
  cartoon: { icon: '✦', name: 'Cartoon', tone: 'bg-orange text-ink' },
  explainer: { icon: '◧', name: 'Explainer', tone: 'bg-ivory-2 text-ink' },
};

export function StyleBadge({ video, withCost = false }: { video: Pick<Video, 'style' | 'estimate'>; withCost?: boolean }) {
  const b = BADGE[video.style] || BADGE.explainer;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${b.tone}`}>
      <span aria-hidden="true">{b.icon}</span>{b.name}{withCost ? ` · about ${money(video.estimate)}` : ''}
    </span>
  );
}

function Dot({ on }: { on: boolean }) {
  return <span aria-hidden="true" className={`grid size-4 shrink-0 place-items-center rounded-full border-2 ${on ? 'border-ink' : 'border-subtle'}`}>{on && <span className="size-2 rounded-full bg-ink" />}</span>;
}

export default function VideoMix({ state, act }: Pick<ViewProps, 'state' | 'act'>) {
  const p = state.videoPlan;
  const [main, setMain] = useState(p.mainStyle);
  const [direction, setDirection] = useState<'scenes' | 'editorial'>(p.storyDirection || 'scenes');
  const [target, setTarget] = useState(p.videosPerDay);
  const [count, setCount] = useState(p.cartoonsPerDay);
  const [quality, setQuality] = useState(p.quality);
  const [styleRef, setStyleRef] = useState(p.look.styleRef);
  const [music, setMusic] = useState(p.look.music);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const cartoonEach = quality === '720p' ? p.perStyle.cartoon720 : p.perStyle.cartoon480;
  const cartoons = Math.min(count, target);
  const storyEach = direction === 'editorial' ? (p.perStyle.editorial ?? p.perStyle.story) : p.perStyle.story;
  const mainEach = main === 'story' ? storyEach : p.perStyle[main];
  const mainName = main === 'story' ? 'stor' : 'explainer';
  const plural = (n: number) => (main === 'story' ? `${n} stor${n === 1 ? 'y' : 'ies'}` : `${n} explainer${n === 1 ? '' : 's'}`);
  const perDay = cartoons * cartoonEach + (target - cartoons) * mainEach;
  const days = Math.round(p.perMonth / Math.max(1, p.perDay)) || 30;
  const perMonth = perDay * days;
  const fit = Math.max(0, Math.floor((state.spend.dailyCap - target * mainEach) / Math.max(1, cartoonEach - mainEach)));
  const over = perDay > state.spend.dailyCap;
  const changed = main !== p.mainStyle || direction !== (p.storyDirection || 'scenes') || target !== p.videosPerDay || count !== p.cartoonsPerDay || quality !== p.quality;
  const lookReady = Boolean(p.look.styleRef || p.look.styleRefFromEnv);

  const run = async (body: Record<string, unknown>, ok: string) => {
    setBusy(true); setMsg('');
    try { await act('settings', body); setMsg(ok); } catch (err) { setMsg((err as Error).message); }
    setBusy(false);
  };

  return (
    <section id="video-mix" aria-labelledby="mix-title" className={`${card} flex flex-col gap-5 p-5`}>
      <div>
        <h2 id="mix-title" className="text-xl">Video mix and budget</h2>
        <p className="text-sm text-muted">Choose the main style and how many of each day’s videos are cartoon episodes. You can also switch any single video before it’s made. Costs are typical estimates; real charges show under Spending.</p>
      </div>

      <div role="radiogroup" aria-label="Main style" className="grid gap-3 sm:grid-cols-2">
        <button type="button" role="radio" aria-checked={main === 'story'} onClick={() => setMain('story')}
          className={`flex flex-col gap-1.5 rounded-xl p-4 text-left ${main === 'story' ? 'border-2 border-ink bg-white' : 'border-2 border-line bg-ivory hover:border-ink/50'}`}>
          <span className="flex w-full items-center justify-between gap-2"><span className="flex items-center gap-2 font-semibold"><Dot on={main === 'story'} />Story explainers</span><span className="text-sm font-semibold">about {money(storyEach)} each</span></span>
          <span className="text-sm text-muted">An everyday problem told as a story in an illustrated street: the business and the customer’s home open up to show who’s inside, vans drive by, and phones, receipts and tickets float over it, with a new cut every few seconds and word-by-word captions. AutomationWorks only shows up at the end.</span>
          <span className="text-xs text-subtle">The whole world is drawn by the video template, so a story only pays for its writing and narration.</span>
        </button>
        <button type="button" role="radio" aria-checked={main === 'explainer'} onClick={() => setMain('explainer')}
          className={`flex flex-col gap-1.5 rounded-xl p-4 text-left ${main === 'explainer' ? 'border-2 border-ink bg-white' : 'border-2 border-line bg-ivory hover:border-ink/50'}`}>
          <span className="flex w-full items-center justify-between gap-2"><span className="flex items-center gap-2 font-semibold"><Dot on={main === 'explainer'} />Illustrated explainers</span><span className="text-sm font-semibold">about {money(p.perStyle.explainer)} each</span></span>
          <span className="text-sm text-muted">Like Sample B: an illustrated character beside the phone screens, word-by-word headlines, voiceover and captions.</span>
          <span className="text-xs text-subtle">Each industry’s character is drawn once (about 8 cents) and reused.</span>
        </button>
      </div>

      {main === 'story' && <fieldset className="rounded-xl border border-line p-4">
        <legend className="px-2 text-sm font-semibold">Story direction</legend>
        <div className="flex flex-wrap gap-2">
          {([['scenes', 'Scene drawings'], ['editorial', 'Editorial 3D']] as const).map(([value, label]) => <button key={value} type="button" aria-pressed={direction === value} onClick={() => setDirection(value)} className={`${btn} ${direction === value ? 'bg-ink text-ivory' : 'border-2 border-line bg-white'}`}>{label}</button>)}
        </div>
        <p className="mt-2 text-sm text-muted">Editorial 3D uses product close-ups, neighbourhoods and connected phone-to-booking sequences. The first asset kit covers fencing and backyards; other industries keep scene drawings. Its estimate includes a direction allowance; actual usage stays in the spending log. Both idea and finished-video reviews stay in place.</p>
      </fieldset>}

      <div className="flex flex-col gap-4 rounded-xl bg-ivory p-4">
        <div className="flex flex-wrap items-center gap-3">
          <span id="mix-total-label" className="text-sm font-semibold">Videos a day</span>
          <div className="flex items-center gap-1" role="group" aria-labelledby="mix-total-label">
            <button type="button" onClick={() => setTarget((n) => Math.max(1, n - 1))} disabled={target <= 1} className="grid size-11 place-items-center rounded-full border-2 border-ink text-lg font-bold disabled:opacity-40" aria-label="One fewer video a day">−</button>
            <output aria-live="polite" className="w-10 text-center text-2xl font-semibold tabular-nums">{target}</output>
            <button type="button" onClick={() => setTarget((n) => Math.min(20, n + 1))} disabled={target >= 20} className="grid size-11 place-items-center rounded-full border-2 border-ink text-lg font-bold disabled:opacity-40" aria-label="One more video a day">+</button>
          </div>
          <span className="text-sm text-muted">Ideas arrive each morning ({target + 2}, so you can reject a couple). Posts are spread through the day.</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="flex items-center gap-3">
            <span id="mix-count-label" className="text-sm font-semibold">Cartoon episodes a day <span className="font-normal text-muted">(about {money(cartoonEach)} each)</span></span>
            <div className="flex items-center gap-1" role="group" aria-labelledby="mix-count-label">
              <button type="button" onClick={() => setCount((n) => Math.max(0, n - 1))} disabled={count <= 0} className="grid size-11 place-items-center rounded-full border-2 border-ink text-lg font-bold disabled:opacity-40" aria-label="One fewer cartoon a day">−</button>
              <output aria-live="polite" className="w-10 text-center text-2xl font-semibold tabular-nums">{count}</output>
              <button type="button" onClick={() => setCount((n) => Math.min(target, n + 1))} disabled={count >= target} className="grid size-11 place-items-center rounded-full border-2 border-ink text-lg font-bold disabled:opacity-40" aria-label="One more cartoon a day">+</button>
            </div>
            <span className="text-sm text-muted">of {target}</span>
          </div>
          <div className="flex items-center gap-2" role="radiogroup" aria-label="Cartoon sharpness">
            {(['480p', '720p'] as const).map((q) => (
              <button key={q} type="button" role="radio" aria-checked={quality === q} onClick={() => setQuality(q)}
                className={`${btn} ${quality === q ? 'bg-ink text-ivory' : 'border-2 border-line bg-white'}`}>
                {q === '480p' ? 'Standard 480p' : 'Sharper 720p'} · {money(q === '720p' ? p.perStyle.cartoon720 : p.perStyle.cartoon480)}
              </button>
            ))}
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div><dt className="text-xs font-semibold text-muted">Mix</dt><dd className="font-semibold">{plural(target - cartoons)}{cartoons ? ` + ${cartoons} cartoon${cartoons === 1 ? '' : 's'}` : ''}</dd></div>
          <div><dt className="text-xs font-semibold text-muted">Per day</dt><dd className={`font-semibold ${over ? 'text-danger' : ''}`}>about {money(perDay)}</dd></div>
          <div><dt className="text-xs font-semibold text-muted">A month</dt><dd className="font-semibold">about {money(perMonth)}</dd></div>
          <div><dt className="text-xs font-semibold text-muted">Your cap</dt><dd className="font-semibold">{money(state.spend.dailyCap)} a day · {money(state.spend.monthlyCap)} a month</dd></div>
        </dl>
        {over ? (
          <p className="rounded-lg border border-danger/30 bg-danger-soft p-3 text-sm text-danger" role="status">
            This mix costs more than one day’s share of the cap. {fit === 0 ? 'No cartoon fits' : `Only ${fit} cartoon${fit === 1 ? '' : 's'} fit`} at today’s cap; the rest wait for budget until you switch them to {mainName === 'stor' ? 'stories' : 'explainers'} or raise the cap under Spending (about {money(Math.ceil(perMonth / 1e7) * 1e7)} a month covers this mix).
          </p>
        ) : (
          <p className="text-sm text-ok" role="status">This mix fits inside your cap.</p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" disabled={busy || !changed} onClick={() => run({ plan: { mainStyle: main, storyDirection: direction, videosPerDay: target, cartoonsPerDay: Math.min(count, target), quality } }, 'Mix saved. Tomorrow’s ideas follow it.')} className={`${btn} bg-ink text-ivory`}>Save the mix</button>
          {changed && <button type="button" onClick={() => { setMain(p.mainStyle); setDirection(p.storyDirection || 'scenes'); setTarget(p.videosPerDay); setCount(p.cartoonsPerDay); setQuality(p.quality); }} className={`${btn} text-muted`}>Undo</button>}
          <span role="status" className="text-sm text-muted">{msg}</span>
        </div>
      </div>

      <details className="rounded-xl border border-line p-4" open={!lookReady && p.cartoonsPerDay > 0}>
        <summary className="cursor-pointer text-sm font-semibold">Cartoon look and music {lookReady ? '' : <span className="ml-1 font-normal text-danger">· a look picture is needed before cartoons can be made</span>}</summary>
        <form className="mt-3 flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); run({ look: { styleRef, music } }, 'Links saved.'); }}>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="look-ref" className="text-sm font-semibold">Look picture link</label>
            <input id="look-ref" type="url" inputMode="url" value={styleRef} onChange={(e) => setStyleRef(e.target.value)} placeholder="https://… (a character sheet in the cartoon style)" className={input} />
            <p className="text-xs text-subtle">Every cartoon copies its drawing style from this picture, for example Episode 1’s roofer character sheet.{p.look.styleRefFromEnv && !p.look.styleRef ? ' One is set in Vercel and is used while this is empty.' : ''}</p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="look-music" className="text-sm font-semibold">House music track link <span className="font-normal text-subtle">(optional)</span></label>
            <input id="look-music" type="url" inputMode="url" value={music} onChange={(e) => setMusic(e.target.value)} placeholder="https://… (an MP3 or WAV)" className={input} />
            <p className="text-xs text-subtle">With a house track (for example the sitcom track you picked), no music is generated: saves about 10 cents a cartoon. Stories and explainers use it too, quietly under the voice.</p>
          </div>
          <button type="submit" disabled={busy || (styleRef === p.look.styleRef && music === p.look.music)} className={`${btn} self-start bg-ink text-ivory`}>Save links</button>
        </form>
      </details>

      {p.pictures.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold">Story pictures drawn so far</p>
          <ul className="flex flex-wrap gap-3">
            {p.pictures.map((c) => (
              <li key={`${c.industry}-${c.kind}`} className="flex w-24 flex-col items-center gap-1 text-center text-xs text-muted">
                <img src={c.url} alt={`${c.kind === 'street' ? 'Street' : 'Inside'} picture for ${c.industry}`} loading="lazy" className="h-28 w-24 rounded-xl bg-ink object-cover" />
                {c.industry} · {c.kind === 'street' ? 'street' : 'inside'}
              </li>
            ))}
          </ul>
        </div>
      )}

      {p.cast.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold">Explainer characters drawn so far</p>
          <ul className="flex flex-wrap gap-3">
            {p.cast.map((c) => (
              <li key={c.industry} className="flex w-24 flex-col items-center gap-1 text-center text-xs text-muted">
                <img src={c.url} alt={`Character for ${c.industry}`} loading="lazy" className="h-28 w-24 rounded-xl bg-white object-contain" />
                {c.industry}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
