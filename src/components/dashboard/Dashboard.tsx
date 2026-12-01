/**
 * Marketing dashboard (private, /dashboard/). Signs in by emailed link, then polls
 * /api/marketing/state/ every few seconds. Two views of the same data: Professional and Live floor.
 */
import { useCallback, useEffect, useRef, useState, type ComponentProps } from 'react';
import type { DashState } from './types';
import { api } from './shared';
import ProView from './ProView';
import LiveView from './LiveView';
import './dashboard.css';

type Load =
  | { kind: 'loading' }
  | { kind: 'signin'; message?: string }
  | { kind: 'setup'; message: string; email?: string }
  | { kind: 'ready'; state: DashState }
  | { kind: 'error'; message: string };

function SignIn({ message }: { message?: string }) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit: NonNullable<ComponentProps<'form'>['onSubmit']> = async (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError('Enter your email address.'); return; }
    setBusy(true); setError('');
    try { await api('login', { email }); setSent(true); } catch (err) { setError((err as Error).message); }
    setBusy(false);
  };
  return (
    <main className="grid min-h-dvh place-items-center bg-ink px-5 text-ivory">
      <div className="w-full max-w-md">
        <p className="eyebrow text-fog">AutomationWorks</p>
        <h1 className="mt-4 text-4xl">Marketing dashboard</h1>
        {sent ? (
          <p className="mt-6 text-lg text-ivory/85" role="status">If that address can sign in, a link is on its way. Open it on this device within 15 minutes.</p>
        ) : (
          <form onSubmit={submit} className="mt-8 flex flex-col gap-4" noValidate>
            {message && <p className="rounded-xl bg-ink-3 p-4 text-sm text-ivory/85" role="status">{message}</p>}
            <label htmlFor="dash-email" className="text-sm font-semibold">Email</label>
            <input id="dash-email" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }}
              placeholder="sales@automationworks.ca" aria-invalid={!!error} aria-describedby={error ? 'dash-email-error' : undefined}
              className="min-h-12 rounded-xl border-2 border-ink-3 bg-ink-2 px-4 text-[16px] text-ivory placeholder:text-fog focus-visible:border-orange focus-visible:outline-none" />
            {error && <p id="dash-email-error" className="text-sm text-orange-hot">{error}</p>}
            <button type="submit" disabled={busy} className="button w-full disabled:opacity-70">{busy ? 'Sending…' : 'Email me a sign-in link'}</button>
          </form>
        )}
      </div>
    </main>
  );
}

function Setup({ message, email }: { message: string; email?: string }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-ivory px-5 text-ink">
      <div className="w-full max-w-lg rounded-3xl bg-paper p-8 shadow-xl shadow-black/5">
        <p className="eyebrow text-orange-deep">Almost ready</p>
        <h1 className="mt-4 text-3xl">The dashboard isn’t connected yet</h1>
        <p className="mt-4 text-muted">{message}</p>
        {email && <p className="mt-4 text-sm text-subtle">Signed in as {email}.</p>}
      </div>
    </main>
  );
}

export default function Dashboard() {
  const [load, setLoad] = useState<Load>({ kind: 'loading' });
  const [view, setView] = useState<'pro' | 'live'>('pro');
  const timer = useRef<number | undefined>(undefined);

  const refresh = useCallback(async () => {
    try {
      const state = await api<DashState>('state');
      setLoad({ kind: 'ready', state });
    } catch (err) {
      const e = err as Error & { status?: number; data?: { email?: string } };
      if (e.status === 401) {
        const expired = new URLSearchParams(location.search).get('signin') === 'expired';
        setLoad({ kind: 'signin', message: expired ? 'That sign-in link expired. Ask for a new one.' : undefined });
      } else if (e.status === 503) setLoad({ kind: 'setup', message: e.message, email: e.data?.email });
      else setLoad((cur) => (cur.kind === 'ready' ? cur : { kind: 'error', message: e.message }));
    }
  }, []);

  useEffect(() => {
    try { const saved = localStorage.getItem('aw_dash_view'); if (saved === 'live' || saved === 'pro') setView(saved); } catch { /* ignore */ }
    refresh();
    const poll = () => { if (document.visibilityState === 'visible') refresh(); };
    timer.current = window.setInterval(poll, 5000);
    document.addEventListener('visibilitychange', poll);
    return () => { window.clearInterval(timer.current); document.removeEventListener('visibilitychange', poll); };
  }, [refresh]);

  const switchView = (v: 'pro' | 'live') => { setView(v); try { localStorage.setItem('aw_dash_view', v); } catch { /* ignore */ } };

  /** Run an action, then refresh. After a decision, ask the agents to pick it up right away. */
  const act = useCallback(async (action: string, body: unknown, thenWork = false) => {
    await api(action, body);
    await refresh();
    if (thenWork) api('work', {}).then(refresh).catch(() => refresh());
  }, [refresh]);

  const signOut = async () => { await api('logout', {}).catch(() => {}); setLoad({ kind: 'signin' }); };

  if (load.kind === 'loading') return <main className="grid min-h-dvh place-items-center bg-ivory text-muted" role="status">Loading the dashboard…</main>;
  if (load.kind === 'signin') return <SignIn message={load.message} />;
  if (load.kind === 'setup') return <Setup message={load.message} email={load.email} />;
  if (load.kind === 'error') return <Setup message={load.message} />;

  const props = { state: load.state, act, view, switchView, signOut };
  return view === 'live' ? <LiveView {...props} /> : <ProView {...props} />;
}
