/**
 * Live floor: the same data as the Professional view, drawn as an office. Agents stand in their
 * rooms and only walk when a real event arrives: they carry the work to the room of the stage the
 * video moved to, then walk back. Bubbles show each agent's current task from the server.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Video } from './types';
import { money, timeAgo, AGENT_LOOK } from './types';
import { ViewToggle, type ViewProps } from './shared';

type RoomKey = 'ideas' | 'review1' | 'script' | 'studio' | 'compliance' | 'review2' | 'dock' | 'lab';
const ROOMS: { key: RoomKey; title: string; sub: string; you?: boolean; dock?: boolean }[] = [
  { key: 'ideas', title: 'Strategy desk', sub: 'Strategist plans ideas' },
  { key: 'review1', title: 'Your review 1', sub: 'Confirm the idea', you: true },
  { key: 'script', title: 'Writers’ room', sub: 'Scripts and captions' },
  { key: 'compliance', title: 'Rules check', sub: 'Rules, then every shot' },
  { key: 'studio', title: 'Studio', sub: 'Animation and voiceover' },
  { key: 'review2', title: 'Your review 2', sub: 'Confirm the look', you: true },
  { key: 'dock', title: 'Publishing dock', sub: 'Schedules each platform', dock: true },
  { key: 'lab', title: 'Results lab', sub: 'What’s working, lessons' },
];
// Positions in % of the floor. Wide: a loop of 4 + 4. Narrow (phones): a 2-column path.
const WIDE: Record<RoomKey, [number, number]> = { ideas: [13, 22], review1: [37.5, 22], script: [62, 22], compliance: [86.5, 22], studio: [86.5, 72], review2: [62, 72], dock: [37.5, 72], lab: [13, 72] };
const NARROW: Record<RoomKey, [number, number]> = { ideas: [26, 11], review1: [74, 11], script: [74, 35], compliance: [26, 35], studio: [26, 59], review2: [74, 59], dock: [74, 85], lab: [26, 85] };

const HOME: Record<string, RoomKey> = { strategist: 'ideas', scriptwriter: 'script', compliance: 'compliance', producer: 'studio', publisher: 'dock', analyst: 'lab' };
const STAGE_ROOM: Record<Video['stage'], RoomKey> = { idea_review: 'review1', script: 'script', compliance: 'compliance', produce: 'studio', qc: 'compliance', final_review: 'review2', scheduled: 'dock', posted: 'dock', rejected: 'ideas', failed: 'compliance' };
const CARRY: Partial<Record<Video['stage'], string>> = { idea_review: 'Idea', script: 'Notes', compliance: 'Script', produce: 'Script', qc: 'Video', final_review: 'Video', scheduled: 'Video' };

const OUTFIT: Record<string, { shirt: string; sleeve: string; pants: string; skin: string; hair: string }> = {
  strategist: { shirt: '#6D4FD6', sleeve: '#6D4FD6', pants: '#2B2350', skin: '#F1C7A3', hair: '#3B2A20' },
  scriptwriter: { shirt: '#2F5BFF', sleeve: '#2F5BFF', pants: '#23304F', skin: '#8D5A3B', hair: '#1B1B1B' },
  producer: { shirt: '#0E97A6', sleeve: '#0B7C88', pants: '#233040', skin: '#E8B48A', hair: '#C0662A' },
  compliance: { shirt: '#F26B21', sleeve: '#F26B21', pants: '#2E2A33', skin: '#F3D2B5', hair: '#6B4A2E' },
  publisher: { shirt: '#1F9A5A', sleeve: '#1F9A5A', pants: '#2B3A30', skin: '#C68B5E', hair: '#2A1A12' },
  analyst: { shirt: '#EEF1F6', sleeve: '#EEF1F6', pants: '#3A4252', skin: '#F0C9A8', hair: '#A7AFBE' },
};

function Accessory({ k }: { k: string }) {
  switch (k) {
    case 'strategist': return <><path d="M18.2 22h3.6l-.6 2.5 1.6 9-2.8 2.5-2.8-2.5 1.6-9z" fill="#FFB547" /><path d="M14 22l6 6 6-6" fill="none" stroke="#fff" strokeWidth="1.4" /><rect x="31" y="30" width="8" height="11" rx="1.2" fill="#F4EBD8" stroke="#8A6A3A" strokeWidth=".8" /><path d="M32.5 34h5M32.5 36.5h5M32.5 39h3" stroke="#8A6A3A" strokeWidth=".7" /></>;
    case 'scriptwriter': return <><ellipse cx="18.5" cy="6" rx="9.5" ry="3.6" fill="#D63B4B" /><circle cx="18" cy="2.6" r="1.3" fill="#D63B4B" /><path d="M11 28h18M11 33h18M11 38h18" stroke="#fff" strokeWidth="1.6" opacity=".85" /><rect x="27" y="9" width="2" height="9" rx=".8" fill="#FFC93C" transform="rotate(25 28 13)" /></>;
    case 'producer': return <><path d="M11 13a9 9 0 0 1 18 0" fill="none" stroke="#15151C" strokeWidth="2" /><rect x="9" y="11" width="4" height="6.5" rx="1.8" fill="#15151C" /><rect x="27" y="11" width="4" height="6.5" rx="1.8" fill="#15151C" /><rect x="29" y="33" width="10" height="7" rx="1.5" fill="#2A2F3A" /><circle cx="34" cy="36.5" r="2.4" fill="#5FD6E3" stroke="#15151C" strokeWidth=".8" /></>;
    case 'compliance': return <><path d="M11.5 10a8.5 8.5 0 0 1 17 0z" fill="#FFC93C" /><rect x="9.5" y="9.3" width="21" height="2.4" rx="1.2" fill="#E0A800" /><rect x="14" y="26" width="5.5" height="4" rx="1" fill="#fff" /><path d="M15.2 28l1.2 1.1 2-2.2" fill="none" stroke="#17663F" strokeWidth=".9" /><circle cx="35" cy="33" r="3.6" fill="#DCEBFF" fillOpacity=".5" stroke="#E6EAF2" strokeWidth="1.3" /><path d="M32.6 35.6l-2 3" stroke="#E6EAF2" strokeWidth="1.6" strokeLinecap="round" /></>;
    case 'publisher': return <><path d="M12 9.5a8 8 0 0 1 16 0z" fill="#145C38" /><path d="M26 9.2h7a1.2 1.2 0 0 1 0 2.4h-7z" fill="#145C38" /><path d="M12 23l15 17" stroke="#8A5A2B" strokeWidth="2" /><rect x="24" y="36" width="10" height="8" rx="2" fill="#B57A3E" /></>;
    case 'analyst': return <><path d="M20 22v21" stroke="#AEB6C6" strokeWidth="1" /><path d="M15 22l5 7 5-7" fill="#6B7DB3" /><circle cx="17" cy="14" r="2.6" fill="none" stroke="#15151C" strokeWidth=".9" /><circle cx="23" cy="14" r="2.6" fill="none" stroke="#15151C" strokeWidth=".9" /><path d="M19.6 14h.8" stroke="#15151C" strokeWidth=".9" /></>;
    default: return null;
  }
}

function Person({ k }: { k: string }) {
  const o = OUTFIT[k];
  return (
    <div className="person" aria-hidden="true">
      <svg width="44" height="70" viewBox="0 0 40 64">
        <ellipse cx="20" cy="60" rx="11" ry="2.6" fill="#000" opacity=".35" />
        <g className="legL"><rect x="14" y="40" width="5" height="16" rx="2" fill={o.pants} /><rect x="12.5" y="54" width="7.5" height="4" rx="2" fill="#15151C" /></g>
        <g className="legR"><rect x="21" y="40" width="5" height="16" rx="2" fill={o.pants} /><rect x="20.5" y="54" width="7.5" height="4" rx="2" fill="#15151C" /></g>
        <g className="armL"><rect x="6.5" y="23" width="5" height="15" rx="2.5" fill={o.sleeve} /><circle cx="9" cy="38.5" r="2.4" fill={o.skin} /></g>
        <rect x="11" y="22" width="18" height="21" rx="6" fill={o.shirt} />
        <g className="armR"><rect x="28.5" y="23" width="5" height="15" rx="2.5" fill={o.sleeve} /><circle cx="31" cy="38.5" r="2.4" fill={o.skin} /></g>
        <rect x="17.5" y="18" width="5" height="5" fill={o.skin} />
        <circle cx="20" cy="13" r="8" fill={o.skin} />
        <path d="M12 13c0-6 3.5-9.5 8-9.5s8 3.5 8 9.5c-2-3.2-5-4.4-8-4.4s-6 1.2-8 4.4z" fill={o.hair} />
        <circle cx="17" cy="14" r="1" fill="#15151C" /><circle cx="23" cy="14" r="1" fill="#15151C" />
        <path d="M18 17.2c1.2.9 2.8.9 4 0" fill="none" stroke="#15151C" strokeWidth=".8" strokeLinecap="round" />
        <Accessory k={k} />
      </svg>
    </div>
  );
}

interface Trip { room: RoomKey; carry: string; phase: 'out' | 'there' | 'back' }

export default function LiveView({ state, act, view, switchView, signOut }: ViewProps) {
  const [narrow, setNarrow] = useState(false);
  const [trips, setTrips] = useState<Record<string, Trip | undefined>>({});
  const [flash, setFlash] = useState<RoomKey | null>(null);
  const [launch, setLaunch] = useState(false);
  const lastSeen = useRef<string | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 760px)');
    const on = () => setNarrow(mq.matches);
    on(); mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  // Turn new events into walks. Old events (before this view opened) don't animate.
  useEffect(() => {
    const newest = state.events[0]?.at || null;
    if (lastSeen.current === null) { lastSeen.current = newest || ''; return; }
    const fresh = state.events.filter((e) => e.at > (lastSeen.current || '')).reverse();
    if (!fresh.length) return;
    lastSeen.current = newest;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const e of fresh) {
      const video = state.videos.find((v) => v.id === e.videoId);
      if (e.agent === 'you') {
        setFlash(/idea/i.test(e.text) ? 'review1' : 'review2');
        setTimeout(() => setFlash(null), 1700);
        continue;
      }
      if (e.agent === 'publisher' && video?.stage === 'scheduled') { setLaunch(true); setTimeout(() => setLaunch(false), 2500); }
      const home = HOME[e.agent];
      const dest = e.agent === 'strategist' && !video ? 'review1' : video ? STAGE_ROOM[video.stage] : null;
      if (!home || !dest || dest === home || reduce) continue;
      const carry = (e.agent === 'strategist' ? 'Ideas' : video && CARRY[video.stage]) || '';
      setTrips((t) => ({ ...t, [e.agent]: { room: dest, carry, phase: 'out' } }));
      setTimeout(() => setTrips((t) => (t[e.agent] ? { ...t, [e.agent]: { ...t[e.agent]!, phase: 'there' } } : t)), 1800);
      setTimeout(() => setTrips((t) => (t[e.agent] ? { ...t, [e.agent]: { ...t[e.agent]!, carry: '', phase: 'back' } } : t)), 3000);
      setTimeout(() => setTrips((t) => ({ ...t, [e.agent]: undefined })), 4800);
    }
  }, [state.events, state.videos]);

  const pos = narrow ? NARROW : WIDE;
  const counts = useMemo(() => {
    const c: Record<RoomKey, number> = { ideas: 0, review1: 0, script: 0, compliance: 0, studio: 0, review2: 0, dock: 0, lab: 0 };
    for (const v of state.videos) if (v.stage !== 'rejected' && v.stage !== 'failed') c[STAGE_ROOM[v.stage]]++;
    return c;
  }, [state.videos]);
  const waiting = counts.review1 + counts.review2;
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date(state.now));
  const scheduledToday = state.videos.filter((v) => (v.stage === 'scheduled' || v.stage === 'posted') && v.slot?.startsWith(today)).length;
  const occupied: Record<string, number> = {};

  return (
    <div className="min-h-dvh bg-ink px-4 py-5 text-ivory sm:px-6">
      <header className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-3">
        <div className="mr-auto">
          <h1 className="text-2xl leading-tight">Live floor</h1>
          <p className="flex items-center gap-2 text-sm text-fog"><span className="inline-block size-2 rounded-full bg-[#3CCB8A]" aria-hidden="true" />Agents move only when they report real work</p>
        </div>
        <ViewToggle view={view} switchView={switchView} dark />
        <button type="button" onClick={() => act('settings', { paused: !state.paused })} className="min-h-11 rounded-full border-2 border-ivory/40 px-4 text-sm font-semibold hover:border-ivory">{state.paused ? 'Resume agents' : 'Pause agents'}</button>
        <button type="button" onClick={signOut} className="min-h-11 rounded-full px-3 text-sm font-semibold text-fog hover:text-ivory">Sign out</button>
      </header>

      <div className="mx-auto mt-5 flex max-w-[1500px] flex-wrap items-start gap-5">
        <div className="min-w-0 flex-[999_1_700px]">
          <div className={`live-floor ${narrow ? 'narrow h-[880px]' : 'h-[620px]'}`} role="img" aria-label={`Office view. ${state.agents.map((a) => `${a.name}: ${a.task}`).join('. ')}`}>
            {ROOMS.map((r) => (
              <div key={r.key} className={`room${r.you ? ' you' : ''}${flash === r.key ? ' flash' : ''}`} style={{ left: `${pos[r.key][0]}%`, top: `${pos[r.key][1]}%` }}>
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[13px] font-semibold ${r.you ? 'text-[#FFD08A]' : 'text-ivory'}`}>{r.title}</span>
                  {r.key !== 'ideas' && r.key !== 'lab' && <span className={`rounded-full px-2 text-[11px] ${r.you ? 'bg-[#3A2C10] text-[#FFD08A]' : 'bg-ink-3 text-ivory'}`}>{counts[r.key]}</span>}
                </div>
                <span className="text-[11px] text-fog">{r.sub}</span>
                {r.dock && (
                  <div className="mt-1.5 flex gap-1.5">
                    <span className={`pad${launch ? ' on' : ''}`}>Instagram</span><span className={`pad${launch ? ' on' : ''}`}>TikTok</span><span className={`pad${launch ? ' on' : ''}`}>YouTube</span>
                  </div>
                )}
              </div>
            ))}
            {state.agents.map((a) => {
              const trip = trips[a.key];
              const room = trip && trip.phase !== 'back' ? trip.room : HOME[a.key];
              const n = (occupied[room] = (occupied[room] || 0) + 1);
              const [x, y] = pos[room];
              const walking = trip && trip.phase !== 'there';
              const cls = walking ? 'walk' : a.status === 'working' ? 'work' : '';
              const bubble = trip?.phase === 'out' ? `Bringing the ${trip.carry.toLowerCase() || 'work'}` : a.status === 'idle' ? '' : a.task;
              return (
                <div key={a.key} className={`agent ${cls}`} style={{ left: `${x - (narrow ? 8 : 4) + (n - 1) * 6}%`, top: `${y + (narrow ? 3.5 : 6.5)}%` }}>
                  {bubble && <span className="bubble">{bubble}</span>}
                  <div className="relative">
                    <Person k={a.key} />
                    {trip?.carry && trip.phase !== 'back' && <span className="carry">{trip.carry}</span>}
                  </div>
                  <span className="tag">{a.name}</span>
                </div>
              );
            })}
          </div>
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
