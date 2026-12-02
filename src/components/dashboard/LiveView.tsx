/**
 * Live floor ("Studio floor"): the same data as the Professional view, drawn as a detailed studio.
 * Agents work at their own desks while the server says they are working. They only carry work
 * between rooms when a real event arrives (new since this view opened): they walk the video card
 * through the doors and hallway to the room of the stage it moved to, hand it over, and walk back.
 * Idle agents may wander to the coffee machine or water cooler; that is decoration, never work.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Video } from './types';
import { money, timeAgo, AGENT_LOOK, STATUS_LABEL } from './types';
import { ViewToggle, type ViewProps } from './shared';
import { ROOMS, HOME, STAGE_ROOM, CARRY, WIDE, NARROW, route, seatOf, dropOf, trayOf, hallSpot, at, type Layout, type Loc, type Pt, type RoomKey } from './live/layout';
import { FloorBack, FloorFront, type Sky } from './live/Rooms';
import { Person } from './live/Agent';

type Step = { kind: 'go'; loc: Loc; pt: () => Pt } | { kind: 'walk'; loc: Loc; pts: Pt[] } | { kind: 'wait'; ms: number } | { kind: 'do'; fn: () => void };
interface Runner { x: number; y: number; loc: Loc; facing: 1 | -1; moving: boolean; atSeat: boolean; steps: Step[]; busy: 'trip' | 'idle' | null }
interface Trip { carry: string; title: string; style: Video['style'] | null; dest: RoomKey; phase: 'out' | 'there' }

const ROOM_TITLE = Object.fromEntries(ROOMS.map((r) => [r.key, r.title])) as Record<RoomKey, string>;
const STYLE_NAME: Record<Video['style'], string> = { story: 'Story', cartoon: 'Cartoon', explainer: 'Explainer' };
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

function skyAt(now: string): Sky {
  const h = Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', hour: 'numeric', hourCycle: 'h23' }).format(new Date(now)));
  if (h >= 7 && h < 17) return 'day';
  if ((h >= 17 && h < 20) || (h >= 5 && h < 7)) return 'dusk';
  return 'night';
}

function useMedia(query: string) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const set = () => setOn(mq.matches);
    set(); mq.addEventListener('change', set);
    return () => mq.removeEventListener('change', set);
  }, [query]);
  return on;
}

export default function LiveView({ state, act, view, switchView, signOut }: ViewProps) {
  const narrow = useMedia('(max-width: 760px)');
  const reduce = useMedia('(prefers-reduced-motion: reduce)');
  const L: Layout = narrow ? NARROW : WIDE;

  const [trips, setTrips] = useState<Record<string, Trip | undefined>>({});
  const [idle, setIdle] = useState<Record<string, 'walk' | 'sip' | undefined>>({});
  const [flash, setFlash] = useState<RoomKey | null>(null);
  const [pulse, setPulse] = useState<RoomKey | null>(null);
  const [launch, setLaunch] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [openStack, setOpenStack] = useState<RoomKey | null>(null);

  const runners = useRef<Record<string, Runner>>({});
  const els = useRef<Record<string, HTMLButtonElement | null>>({});
  const layout = useRef(L);
  const raf = useRef<number | null>(null);
  const last = useRef(0);
  const lastSeen = useRef<string | null>(null);
  const latest = useRef(state);
  latest.current = state;
  layout.current = L;

  const seat = useCallback((key: string) => seatOf(layout.current, HOME[key]), []);

  const runner = useCallback((key: string): Runner => {
    if (!runners.current[key]) { const p = seat(key); runners.current[key] = { ...p, loc: HOME[key], facing: 1, moving: false, atSeat: true, steps: [], busy: null }; }
    return runners.current[key];
  }, [seat]);

  /** Write one agent's position and pose straight to the DOM (no React render per frame). */
  const place = useCallback((key: string) => {
    const el = els.current[key];
    const r = runners.current[key];
    if (!el || !r) return;
    const Lc = layout.current;
    el.style.left = pct(r.x, Lc.W);
    el.style.top = pct(r.y, Lc.H);
    el.style.zIndex = String(r.atSeat ? 1 : 10 + Math.round(r.y));
    el.dataset.moving = r.moving ? '1' : '0';
    el.dataset.face = String(r.facing);
    el.dataset.at = r.atSeat ? 'seat' : 'away';
    el.dataset.edge = r.x / Lc.W < 0.17 ? 'l' : r.x / Lc.W > 0.83 ? 'r' : '';
  }, []);

  const advance = useCallback((r: Runner, dtIn: number) => {
    let dt = dtIn;
    const speed = layout.current.speed;
    while (dt > 0 && r.steps.length) {
      const s = r.steps[0];
      if (s.kind === 'do') { r.steps.shift(); s.fn(); continue; }
      if (s.kind === 'wait') { r.moving = false; const use = Math.min(dt, s.ms); s.ms -= use; dt -= use; if (s.ms <= 0) r.steps.shift(); continue; }
      if (s.kind === 'go') { r.steps[0] = { kind: 'walk', loc: s.loc, pts: route(layout.current, r.loc, r, s.loc, s.pt()) }; r.atSeat = false; continue; }
      const target = s.pts[0];
      if (!target) { r.loc = s.loc; r.moving = false; r.steps.shift(); continue; }
      const dx = target.x - r.x, dy = target.y - r.y, dist = Math.hypot(dx, dy), stepLen = (speed * dt) / 1000;
      if (Math.abs(dx) > 0.5) r.facing = dx < 0 ? -1 : 1;
      r.moving = true;
      if (dist <= stepLen) { r.x = target.x; r.y = target.y; dt -= (dist / speed) * 1000; s.pts.shift(); if (!s.pts.length) { r.loc = s.loc; r.moving = false; r.steps.shift(); } }
      else { r.x += (dx / dist) * stepLen; r.y += (dy / dist) * stepLen; dt = 0; }
    }
  }, []);

  /** One animation loop for everyone; it stops when nobody has anything to do or the tab is hidden. */
  const kick = useCallback(() => {
    if (raf.current !== null || document.visibilityState === 'hidden') return;
    last.current = performance.now();
    const frame = (t: number) => {
      const dt = Math.min(64, t - last.current);
      last.current = t;
      let active = false;
      for (const [key, r] of Object.entries(runners.current)) {
        if (r.steps.length || r.moving) { advance(r, dt); place(key); }
        if (r.steps.length) active = true;
      }
      raf.current = active && document.visibilityState !== 'hidden' ? requestAnimationFrame(frame) : null;
    };
    raf.current = requestAnimationFrame(frame);
  }, [advance, place]);

  useEffect(() => {
    const vis = () => { if (document.visibilityState === 'visible') kick(); };
    document.addEventListener('visibilitychange', vis);
    return () => { document.removeEventListener('visibilitychange', vis); if (raf.current !== null) cancelAnimationFrame(raf.current); raf.current = null; };
  }, [kick]);

  // A new layout (phone <-> wide) or reduced motion: everyone back at their desk.
  useLayoutEffect(() => {
    for (const key of Object.keys(runners.current)) {
      const p = seat(key);
      runners.current[key] = { ...p, loc: HOME[key], facing: 1, moving: false, atSeat: true, steps: [], busy: null };
      place(key);
    }
    setTrips({}); setIdle({});
  }, [L, reduce, seat, place]);

  const backToDesk = (key: string): Step[] => [
    { kind: 'go', loc: HOME[key], pt: () => seat(key) },
    { kind: 'do', fn: () => { const r = runners.current[key]; r.atSeat = true; r.facing = 1; } },
  ];

  // Turn new events into walks. Events from before this view opened don't animate.
  useEffect(() => {
    const newest = state.events[0]?.at || null;
    if (lastSeen.current === null) { lastSeen.current = newest || ''; return; }
    const fresh = state.events.filter((e) => e.at > (lastSeen.current || '')).reverse();
    if (!fresh.length) return;
    lastSeen.current = newest;
    for (const e of fresh) {
      const video = state.videos.find((v) => v.id === e.videoId);
      if (e.agent === 'you') {
        setFlash(/idea/i.test(e.text) ? 'review1' : 'review2');
        setTimeout(() => setFlash(null), 1800);
        continue;
      }
      if (e.agent === 'publisher' && video?.stage === 'scheduled') { setLaunch(true); setTimeout(() => setLaunch(false), 2600); }
      const home = HOME[e.agent];
      const dest: RoomKey | null = e.agent === 'strategist' && !video ? 'review1' : video ? STAGE_ROOM[video.stage] : null;
      if (!home || !dest || dest === home) continue;
      if (reduce) { setPulse(dest); setTimeout(() => setPulse(null), 1400); continue; }
      const key = e.agent;
      const r = runner(key);
      if (r.busy === 'idle') { r.steps = []; setIdle((s) => ({ ...s, [key]: undefined })); }
      r.busy = 'trip';
      const trip: Trip = { carry: (e.agent === 'strategist' && !video ? 'ideas' : video && CARRY[video.stage]) || 'work', title: video?.title || 'Today’s ideas', style: video?.style || null, dest, phase: 'out' };
      r.steps.push(
        { kind: 'do', fn: () => setTrips((t) => ({ ...t, [key]: trip })) },
        { kind: 'go', loc: dest, pt: () => dropOf(layout.current, dest) },
        { kind: 'do', fn: () => { setTrips((t) => (t[key] ? { ...t, [key]: { ...t[key]!, phase: 'there' } } : t)); } },
        { kind: 'wait', ms: 1100 },
        { kind: 'do', fn: () => { setTrips((t) => ({ ...t, [key]: undefined })); setPulse(dest); setTimeout(() => setPulse(null), 1400); } },
        ...backToDesk(key),
        { kind: 'do', fn: () => { if (!runners.current[key].steps.some((s) => s.kind === 'go')) runners.current[key].busy = null; } },
      );
      kick();
    }
  }, [state.events, state.videos, reduce, runner, kick, seat]);

  // Idle agents now and then fetch a coffee or some water. Purely decorative.
  useEffect(() => {
    if (reduce) return;
    const id = window.setInterval(() => {
      const s = latest.current;
      if (s.paused || document.visibilityState === 'hidden') return;
      for (const a of s.agents) {
        if (a.status !== 'idle' || !HOME[a.key]) continue;
        const r = runner(a.key);
        if (r.busy || !r.atSeat || Math.random() > 0.06) continue;
        const which = Math.random() < 0.5 ? 'coffee' : 'cooler';
        r.busy = 'idle';
        r.steps.push(
          { kind: 'do', fn: () => setIdle((m) => ({ ...m, [a.key]: 'walk' })) },
          { kind: 'go', loc: 'hall', pt: () => hallSpot(layout.current, which) },
          { kind: 'do', fn: () => { runners.current[a.key].facing = 1; setIdle((m) => ({ ...m, [a.key]: 'sip' })); } },
          { kind: 'wait', ms: 3600 },
          { kind: 'do', fn: () => setIdle((m) => ({ ...m, [a.key]: 'walk' })) },
          ...backToDesk(a.key),
          { kind: 'do', fn: () => { runners.current[a.key].busy = null; setIdle((m) => ({ ...m, [a.key]: undefined })); } },
        );
        kick();
      }
    }, 5000);
    return () => window.clearInterval(id);
  }, [reduce, runner, kick, seat]);

  // Close popovers with Escape.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (selected) { const k = selected; setSelected(null); els.current[k]?.focus(); }
      setOpenStack(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);
  const closeBtn = useRef<HTMLButtonElement | null>(null);
  useEffect(() => { if (selected) closeBtn.current?.focus(); }, [selected]);

  const byRoom = useMemo(() => {
    const m: Record<RoomKey, Video[]> = { ideas: [], review1: [], script: [], compliance: [], studio: [], review2: [], dock: [], lab: [] };
    for (const v of state.videos) if (v.stage !== 'rejected' && v.stage !== 'failed' && v.stage !== 'posted') m[STAGE_ROOM[v.stage]].push(v);
    return m;
  }, [state.videos]);
  const waiting = byRoom.review1.length + byRoom.review2.length;
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date(state.now));
  const scheduledToday = state.videos.filter((v) => (v.stage === 'scheduled' || v.stage === 'posted') && v.slot?.startsWith(today)).length;
  const sky = skyAt(state.now);
  const working = useMemo(() => Object.fromEntries(state.agents.map((a) => [a.key, a.status === 'working' && !state.paused])), [state.agents, state.paused]);
  const summary = `Studio floor${state.paused ? ', agents paused' : ''}. ${state.agents.map((a) => `${a.name}: ${STATUS_LABEL[a.status] || a.status}${a.task ? `, ${a.task}` : ''}`).join('. ')}.`;
  const sel = state.agents.find((a) => a.key === selected) || null;

  return (
    <div className="min-h-dvh bg-ink px-4 py-5 text-ivory sm:px-6">
      <header className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-3">
        <div className="mr-auto">
          <h1 className="text-2xl leading-tight">Live floor</h1>
          <p className="flex items-center gap-2 text-sm text-fog"><span className="inline-block size-2 rounded-full bg-[#3CCB8A]" aria-hidden="true" />Agents carry work only when they report real progress</p>
        </div>
        <ViewToggle view={view} switchView={switchView} dark />
        <button type="button" onClick={() => act('settings', { paused: !state.paused })} className="min-h-11 rounded-full border-2 border-ivory/40 px-4 text-sm font-semibold hover:border-ivory">{state.paused ? 'Resume agents' : 'Pause agents'}</button>
        <button type="button" onClick={signOut} className="min-h-11 rounded-full px-3 text-sm font-semibold text-fog hover:text-ivory">Sign out</button>
      </header>

      <div className="mx-auto mt-5 flex max-w-[1500px] flex-wrap items-start gap-5">
        <div className="min-w-0 flex-[999_1_700px]">
          <div className={`sa-floor${narrow ? ' narrow' : ''}${reduce ? ' still' : ''}`} style={{ aspectRatio: `${L.W} / ${L.H}` }}>
            <svg className="sa-layer" viewBox={`0 0 ${L.W} ${L.H}`} preserveAspectRatio="none" role="img" aria-label={summary}>
              <FloorBack L={L} live={{ working, launch, flash, sky }} />
            </svg>
            <svg className="sa-layer sa-front" viewBox={`0 0 ${L.W} ${L.H}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <FloorFront L={L} />
            </svg>

            {ROOMS.map((room) => {
              const r = L.rooms[room.key];
              return (
                <div key={room.key} className={`sa-label${room.you ? ' you' : ''}`} style={{ left: pct(r.x + 8, L.W), top: pct(r.y + (narrow ? 3 : 5), L.H), maxWidth: pct(r.w * (r.doorSide === 'top' ? 0.44 : narrow ? 0.64 : 0.6), L.W) }}>
                  <span className="sa-label-title">{room.title}</span>
                  {!narrow && <span className="sa-label-sub">{room.sub}</span>}
                </div>
              );
            })}

            {(['review1', 'script', 'compliance', 'studio', 'review2', 'dock'] as RoomKey[]).map((k) => {
              const list = byRoom[k];
              if (!list.length) return null;
              const p = trayOf(L, k);
              const titles = list.slice(0, 3).map((v) => `${v.title} (${STYLE_NAME[v.style] || 'Explainer'})`);
              const label = `${ROOM_TITLE[k]}: ${list.length} video${list.length === 1 ? '' : 's'}. ${titles.join('; ')}${list.length > 3 ? `; and ${list.length - 3} more` : ''}`;
              const open = openStack === k;
              return (
                <div key={k} className={`sa-stack-wrap${pulse === k ? ' pulse' : ''}`} style={{ left: pct(p.x, L.W), top: pct(p.y, L.H) }}>
                  <button type="button" className="sa-stack" aria-label={label} aria-expanded={open} onClick={() => setOpenStack(open ? null : k)}>
                    {list.slice(0, 3).map((v, i) => <span key={v.id} className={`sa-mini ${v.style === 'cartoon' ? 'cartoon' : 'explainer'}`} style={{ transform: `translate(${i * 3}px, ${-i * 4}px) rotate(${(i - 1) * 4}deg)` }} />)}
                    <span className="sa-count">{list.length}</span>
                  </button>
                  <div className={`sa-tip${open ? ' open' : ''}`} aria-hidden="true">
                    <p className="font-semibold">{ROOM_TITLE[k]}</p>
                    <ul>{list.slice(0, 3).map((v) => <li key={v.id}><span className={`sa-badge ${v.style}`}>{STYLE_NAME[v.style] || 'Explainer'}</span>{v.title}</li>)}</ul>
                    {list.length > 3 && <p className="text-fog">and {list.length - 3} more</p>}
                  </div>
                </div>
              );
            })}

            {(narrow ? ['IG', 'TT', 'YT'] : ['Instagram', 'TikTok', 'YouTube']).map((name, i) => {
              const p = at(L.rooms.dock, { x: [52, 117, 182][i], y: 186 });
              return <span key={name} className={`sa-padlabel${launch ? ' on' : ''}`} style={{ left: pct(p.x, L.W), top: pct(p.y, L.H) }}>{name}</span>;
            })}

            {state.agents.filter((a) => HOME[a.key]).map((a, i) => {
              const trip = trips[a.key];
              const sitting = a.status === 'working' || state.paused;
              const away = idle[a.key];
              let bubble = '';
              if (trip?.phase === 'out') bubble = `Taking the ${trip.carry} to ${ROOM_TITLE[trip.dest]}`;
              else if (trip?.phase === 'there') bubble = 'Here you go';
              else if (!away && !state.paused && a.status !== 'idle') bubble = a.task || STATUS_LABEL[a.status] || '';
              return (
                <button
                  key={a.key}
                  type="button"
                  ref={(el) => { els.current[a.key] = el; if (el) { runner(a.key); place(a.key); } }}
                  className={`sa-agent k-${a.key} st-${state.paused ? 'paused' : a.status}${sitting ? ' pose-sit' : ''}${away === 'sip' ? ' sip' : ''}`}
                  style={{ '--blink': `${i * 0.7}s` } as CSSProperties}
                  aria-label={`${a.name}, ${a.role}. ${STATUS_LABEL[a.status] || a.status}${a.task ? `: ${a.task}` : ''}. Show details`}
                  aria-haspopup="dialog"
                  onClick={() => setSelected(selected === a.key ? null : a.key)}
                >
                  {bubble && <span className={`sa-bubble${a.status === 'waiting' && !trip ? ' wait' : ''}`}>{bubble}</span>}
                  {a.status === 'waiting' && !trip && !state.paused && <span className="sa-waiticon" aria-hidden="true">!</span>}
                  <Person k={a.key} />
                  <span className="sa-mug" aria-hidden="true" />
                  {trip && trip.phase === 'out' && (
                    <span className={`sa-card ${trip.style === 'cartoon' ? 'cartoon' : 'explainer'}`} aria-hidden="true">
                      {trip.style && <b>{STYLE_NAME[trip.style]}</b>}
                      <span>{trip.title}</span>
                    </span>
                  )}
                  <span className="sa-tag">{a.name}</span>
                </button>
              );
            })}

            {state.paused && <div className="sa-paused" role="status">Paused. The agents are sitting tight until you resume.</div>}

            {sel && (() => {
              const r = L.rooms[HOME[sel.key]];
              const cx = L.narrow ? L.W / 2 : Math.min(Math.max(r.x + r.w / 2, L.W * 0.16), L.W * 0.84);
              return (
                <div className="sa-pop" role="dialog" aria-labelledby="sa-pop-title" style={{ left: pct(cx, L.W), top: pct(r.y + r.h * 0.18, L.H) }}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p id="sa-pop-title" className="text-base font-semibold">{sel.name}</p>
                      <p className="text-xs text-fog">{sel.role}</p>
                    </div>
                    <button ref={closeBtn} type="button" className="sa-close" aria-label="Close" onClick={() => { setSelected(null); els.current[sel.key]?.focus(); }}>×</button>
                  </div>
                  <p className="mt-2"><span className={`sa-status st-${state.paused ? 'paused' : sel.status}`}>{state.paused ? STATUS_LABEL.paused : STATUS_LABEL[sel.status] || sel.status}</span></p>
                  <p className="mt-2 text-sm">{sel.task || 'Nothing to do right now.'}</p>
                  {sel.status === 'working' && sel.progress > 0 && (
                    <div className="mt-2" role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={sel.progress}>
                      <div className="h-1.5 rounded-full bg-ink-3"><div className="h-1.5 rounded-full bg-orange" style={{ width: `${Math.min(100, sel.progress)}%` }} /></div>
                    </div>
                  )}
                  {sel.updatedAt && <p className="mt-2 text-xs text-fog">Updated {timeAgo(sel.updatedAt, state.now)}</p>}
                </div>
              );
            })()}
          </div>
          <p className="mt-2 text-xs text-fog">Tap an agent for details, or a stack of cards to see the videos in each room. Orange cards are cartoon episodes, light cards are stories and explainers.</p>
        </div>

        <aside aria-label="Live activity" className="flex flex-[1_1_300px] flex-col gap-4 rounded-2xl bg-ink-2 p-5 ring-1 ring-ink-3 xl:max-w-[420px]">
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-ink p-3"><p className="text-xs text-fog">Waiting on you</p><p className="text-2xl font-semibold text-[#FFB547]">{waiting}</p></div>
            <div className="rounded-xl bg-ink p-3"><p className="text-xs text-fog">Scheduled today</p><p className="text-2xl font-semibold">{scheduledToday}<span className="text-sm text-fog"> / {state.dailyTarget}</span></p></div>
            <div className="rounded-xl bg-ink p-3"><p className="text-xs text-fog">Spent today</p><p className="text-lg font-semibold">{money(state.spend.today)}</p><p className="text-[11px] text-fog">of {money(state.spend.dailyCap)}</p></div>
          </div>
          {waiting > 0 && <button type="button" onClick={() => switchView('pro')} className="button w-full">Review {waiting} item{waiting === 1 ? '' : 's'}</button>}
          <h2 className="text-lg">Activity</h2>
          <ol className="flex flex-col gap-2.5">
            {state.events.length === 0 && <li className="text-sm text-fog">Nothing yet. The Strategist proposes ideas each morning.</li>}
            {state.events.slice(0, 10).map((e, i) => {
              const look = AGENT_LOOK[e.agent] || AGENT_LOOK.you;
              return (
                <li key={i} className="flex gap-2.5 text-sm" style={{ opacity: Math.max(0.5, 1 - i * 0.06) }}>
                  <span className="grid size-6 shrink-0 place-items-center rounded-md text-[9px] font-bold" style={{ background: look.color, color: look.ink }} aria-hidden="true">{look.initials}</span>
                  <span>{e.text}{e.title ? <span className="text-fog"> · {e.title}</span> : null} <span className="text-fog">· {timeAgo(e.at, state.now)}</span></span>
                </li>
              );
            })}
          </ol>
        </aside>
      </div>
    </div>
  );
}
