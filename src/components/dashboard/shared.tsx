import type { DashState } from './types';

export async function api<T = unknown>(action: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api/marketing/${action}/`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: 'same-origin',
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || `Request failed (${res.status})`), { status: res.status, data });
  return data as T;
}

export interface ViewProps {
  state: DashState;
  act: (action: string, body: unknown, thenWork?: boolean) => Promise<void>;
  view: 'pro' | 'live';
  switchView: (v: 'pro' | 'live') => void;
  signOut: () => void;
}

export function ViewToggle({ view, switchView, dark = false }: { view: 'pro' | 'live'; switchView: (v: 'pro' | 'live') => void; dark?: boolean }) {
  const base = 'min-h-11 whitespace-nowrap rounded-full px-3 text-sm font-semibold transition sm:px-4';
  const on = dark ? 'bg-ivory text-ink' : 'bg-ink text-ivory';
  const off = dark ? 'text-ivory/80 hover:text-ivory' : 'text-ink/70 hover:text-ink';
  return (
    <div role="group" aria-label="View" className={`flex gap-1 rounded-full p-1 ${dark ? 'bg-ink-2 ring-1 ring-ink-3' : 'bg-ivory-2'}`}>
      <button type="button" aria-pressed={view === 'pro'} onClick={() => switchView('pro')} className={`${base} ${view === 'pro' ? on : off}`}>Professional</button>
      <button type="button" aria-pressed={view === 'live'} onClick={() => switchView('live')} className={`${base} ${view === 'live' ? on : off}`}>Live floor</button>
    </div>
  );
}
