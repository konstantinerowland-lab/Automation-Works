// One animated picture per scene type. Everything is drawn in code (no stock footage), using
// only the short, generic text the Scriptwriter supplies in `items`.
import type { CSSProperties, ReactNode } from 'react';
import { Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { C } from './theme';
import type { VisualType } from './ServiceDemo';

const sans: CSSProperties = { fontFamily: 'DM Sans' };

/** A short sound effect starting `at` frames into the scene. */
export function Sfx({ name, at = 0, volume = 0.45 }: { name: 'pop' | 'tick' | 'ding' | 'buzz' | 'whoosh' | 'rise'; at?: number; volume?: number }) {
  return (
    <Sequence from={Math.max(0, Math.round(at))} durationInFrames={45} layout="none">
      <Audio src={staticFile(`sfx/${name}.wav`)} volume={volume} />
    </Sequence>
  );
}
const pick = (items: string[], i: number, fallback: string) => (items[i] && items[i].trim()) || fallback;

/** 0 → 1 pop-in starting at `delay` frames. */
function usePop(delay = 0) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping: 14, stiffness: 160 } });
}

function Pop({ delay = 0, children, style }: { delay?: number; children: ReactNode; style?: CSSProperties }) {
  const p = usePop(delay);
  return <div style={{ ...style, opacity: Math.min(1, p * 1.4), transform: `translateY(${(1 - p) * 40}px) scale(${0.92 + p * 0.08})` }}>{children}</div>;
}

function Phone({ children, light = false }: { children: ReactNode; light?: boolean }) {
  const p = usePop(0);
  return (
    <div style={{ width: 600, height: 780, borderRadius: 64, background: C.ink2, border: `6px solid ${C.ink3}`, padding: 22, transform: `translateY(${(1 - p) * 80}px)`, opacity: p }}>
      <div style={{ width: '100%', height: '100%', borderRadius: 44, background: light ? C.paper : '#16181c', overflow: 'hidden', position: 'relative', padding: '64px 34px 34px', boxSizing: 'border-box' }}>
        <div style={{ position: 'absolute', top: 18, left: '50%', marginLeft: -60, width: 120, height: 30, borderRadius: 15, background: C.ink }} />
        {children}
      </div>
    </div>
  );
}

function Card({ children, width = 880 }: { children: ReactNode; width?: number }) {
  const p = usePop(0);
  return (
    <div style={{ width, borderRadius: 40, background: C.paper, padding: 48, boxSizing: 'border-box', boxShadow: '0 40px 80px rgba(0,0,0,0.45)', transform: `translateY(${(1 - p) * 80}px)`, opacity: p, ...sans, color: C.ink }}>
      {children}
    </div>
  );
}

function Badge({ text, delay, tone = 'ok' }: { text: string; delay: number; tone?: 'ok' | 'orange' }) {
  return (
    <>
    <Sfx name="ding" at={delay} volume={0.3} />
    <Pop delay={delay} style={{ display: 'inline-flex', alignItems: 'center', gap: 14, marginTop: 28, padding: '14px 26px', borderRadius: 999, background: tone === 'ok' ? C.okSoft : C.orange, color: tone === 'ok' ? C.ok : C.ink, fontSize: 34, fontWeight: 700, ...sans }}>
      <span style={{ fontWeight: 900 }}>✓</span>{text}
    </Pop>
    </>
  );
}

function Bubbles({ items, light }: { items: string[]; light?: boolean }) {
  const msgs = (items.length ? items : ['Hi, are you open today?', 'Yes! Here’s a link to book.']).slice(0, 4);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {msgs.map((m, i) => {
        const mine = i % 2 === 1;
        return (
          <Pop key={i} delay={10 + i * 22} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '82%' }}>
            <Sfx name="pop" at={10 + i * 22} volume={0.4} />
            <div style={{ ...sans, fontSize: 34, lineHeight: 1.3, padding: '20px 26px', borderRadius: 30, background: mine ? C.orange : light ? '#e9e3d8' : C.ink3, color: mine ? C.ink : light ? C.ink : C.ivory, fontWeight: mine ? 600 : 500 }}>{m}</div>
          </Pop>
        );
      })}
    </div>
  );
}

export function Visual({ type, items, frames }: { type: VisualType; items: string[]; frames: number }) {
  const frame = useCurrentFrame();
  const late = Math.max(20, Math.round(frames * 0.55));

  switch (type) {
    case 'missed_call': {
      const ring = Math.sin(frame / 3) * (frame < late ? 6 : 0);
      return (
        <Phone>
          <Sfx name="buzz" at={2} volume={0.5} />
          <div style={{ ...sans, color: C.ivory, textAlign: 'center', marginTop: 60 }}>
            <div style={{ width: 170, height: 170, borderRadius: '50%', margin: '0 auto', background: frame < late ? C.ink3 : '#3a1612', display: 'grid', placeItems: 'center', transform: `rotate(${ring}deg)` }}><svg width={86} height={86} viewBox="0 0 24 24" fill="none" stroke={frame < late ? C.ivory : C.danger} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8.1 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.8 2z" /></svg></div>
            <div style={{ fontSize: 46, fontWeight: 700, marginTop: 36 }}>{pick(items, 0, 'New customer')}</div>
            <div style={{ fontSize: 34, color: frame < late ? C.fog : C.danger, marginTop: 12, fontWeight: 600 }}>{frame < late ? 'Incoming call…' : 'Missed call'}</div>
            {frame >= late ? <Badge text="Text sent automatically" delay={late + 8} tone="orange" /> : null}
          </div>
        </Phone>
      );
    }
    case 'text_message':
      return <Phone><div style={{ ...sans, color: C.fog, fontSize: 28, textAlign: 'center', marginBottom: 26 }}>Text message</div><Bubbles items={items} /></Phone>;
    case 'chat':
      return (
        <Card width={820}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 30 }}>
            <div style={{ width: 22, height: 22, borderRadius: '50%', background: C.ok }} />
            <div style={{ fontSize: 34, fontWeight: 700 }}>Chat · replies instantly</div>
          </div>
          <Bubbles items={items} light />
        </Card>
      );
    case 'web_form': {
      const fields = (items.length ? items : ['Name', 'Email', 'What do you need?']).slice(0, 4);
      const sent = frame > late;
      return (
        <Card>
          <div style={{ fontSize: 44, fontWeight: 800, marginBottom: 30, fontFamily: 'Bricolage Grotesque' }}>Request a quote</div>
          {fields.map((f, i) => {
            const fill = interpolate(frame, [12 + i * 14, 30 + i * 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return (
              <div key={i} style={{ marginBottom: 24 }}>
                <div style={{ fontSize: 28, fontWeight: 600, color: C.muted, marginBottom: 10 }}>{f}</div>
                <div style={{ height: 70, borderRadius: 18, border: `3px solid ${C.line}`, background: '#fff', position: 'relative', overflow: 'hidden' }}>
                  <div style={{ position: 'absolute', left: 22, top: 25, height: 20, borderRadius: 10, background: C.ink3, width: `${fill * 60}%` }} />
                </div>
              </div>
            );
          })}
          <div style={{ marginTop: 12, height: 84, borderRadius: 999, background: sent ? C.ok : C.orange, color: sent ? '#fff' : C.ink, display: 'grid', placeItems: 'center', fontSize: 36, fontWeight: 800 }}>{sent ? '✓ Sent, reply on its way' : 'Send'}</div>
        </Card>
      );
    }
    case 'email':
      return (
        <Card>
          <div style={{ fontSize: 30, fontWeight: 700, color: C.muted, marginBottom: 24 }}>Inbox</div>
          {[0, 1].map((i) => <div key={i} style={{ height: 26, borderRadius: 13, background: '#ece6dc', marginBottom: 22, width: `${80 - i * 18}%` }} />)}
          <Pop delay={14} style={{ borderRadius: 26, border: `4px solid ${C.orange}`, padding: 30, background: '#fff' }}>
            <div style={{ fontSize: 26, fontWeight: 700, color: C.orangeDeep }}>NEW · just now</div>
            <div style={{ fontSize: 40, fontWeight: 800, marginTop: 10 }}>{pick(items, 0, 'New inquiry')}</div>
            <div style={{ fontSize: 32, color: C.muted, marginTop: 10 }}>{pick(items, 1, 'Thanks for reaching out!')}</div>
          </Pop>
          <Badge text="Replied automatically" delay={late} />
        </Card>
      );
    case 'calendar': {
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
      const when = pick(items, 1, 'Thu 2:30 pm');
      const col = Math.max(0, days.findIndex((d) => when.toLowerCase().startsWith(d.toLowerCase())));
      const p = usePop(late - 10);
      return (
        <Card>
          <Sfx name="pop" at={late - 10} volume={0.5} />
          <div style={{ fontSize: 40, fontWeight: 800, fontFamily: 'Bricolage Grotesque', marginBottom: 26 }}>This week</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 14 }}>
            {days.map((d, i) => (
              <div key={d} style={{ height: 460, borderRadius: 20, background: '#f1ebe1', padding: 12, boxSizing: 'border-box', position: 'relative' }}>
                <div style={{ fontSize: 26, fontWeight: 700, color: C.muted, textAlign: 'center' }}>{d}</div>
                {i === col ? (
                  <div style={{ position: 'absolute', left: 8, right: 8, top: 170, height: 170, borderRadius: 16, background: C.orange, padding: 12, boxSizing: 'border-box', transform: `scale(${p})`, opacity: p }}>
                    <div style={{ fontSize: 22, fontWeight: 800, lineHeight: 1.2 }}>{pick(items, 0, 'Booking')}</div>
                    <div style={{ fontSize: 20, marginTop: 6 }}>{when.replace(/^\w+\s*/, '')}</div>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
          <Badge text="Booked, details saved" delay={late + 10} />
        </Card>
      );
    }
    case 'crm_card': {
      const tags = items.slice(1, 4);
      return (
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
            <div style={{ width: 120, height: 120, borderRadius: '50%', background: C.orange, display: 'grid', placeItems: 'center', fontSize: 50, fontWeight: 800 }}>+</div>
            <div>
              <div style={{ fontSize: 28, fontWeight: 700, color: C.orangeDeep }}>NEW LEAD</div>
              <div style={{ fontSize: 46, fontWeight: 800 }}>{pick(items, 0, 'New inquiry')}</div>
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 36 }}>
            {(tags.length ? tags : ['Website form', 'Follow up today']).map((t, i) => (
              <Pop key={i} delay={14 + i * 12}><div style={{ fontSize: 32, fontWeight: 700, padding: '14px 24px', borderRadius: 999, background: '#ece6dc' }}>{t}</div></Pop>
            ))}
          </div>
          <Badge text="Assigned and saved" delay={late} />
        </Card>
      );
    }
    case 'notification':
      return (
        <Phone>
          <div style={{ ...sans, color: C.ivory, fontSize: 86, fontWeight: 300, textAlign: 'center', marginTop: 10 }}>9:41</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20, marginTop: 40 }}>
            {(items.length ? items : ['New booking received']).slice(0, 3).map((n, i) => (
              <Pop key={i} delay={12 + i * 22}>
                <Sfx name="ding" at={12 + i * 22} volume={0.25} />
                <div style={{ ...sans, borderRadius: 28, background: 'rgba(255,255,255,0.12)', padding: '24px 26px', color: C.ivory }}>
                  <div style={{ fontSize: 24, color: C.fog, fontWeight: 700 }}>AUTOMATIONWORKS · now</div>
                  <div style={{ fontSize: 34, fontWeight: 600, marginTop: 8 }}>{n}</div>
                </div>
              </Pop>
            ))}
          </div>
        </Phone>
      );
    case 'checklist': {
      const steps = (items.length ? items : ['Inquiry received', 'Reply sent', 'Follow-up booked']).slice(0, 4);
      const per = Math.max(14, Math.floor((frames - 20) / (steps.length + 1)));
      return (
        <Card>
          {steps.map((_, i) => <Sfx key={`t${i}`} name="tick" at={17 + (i + 1) * per} volume={0.5} />)}
          {steps.map((s, i) => {
            const done = frame > 16 + (i + 1) * per;
            return (
              <Pop key={i} delay={8 + i * 8} style={{ display: 'flex', alignItems: 'center', gap: 26, padding: '22px 0', borderBottom: i < steps.length - 1 ? `2px solid ${C.line}` : 'none' }}>
                <div style={{ width: 70, height: 70, borderRadius: 20, border: `4px solid ${done ? C.ok : C.line}`, background: done ? C.ok : '#fff', color: '#fff', display: 'grid', placeItems: 'center', fontSize: 44, fontWeight: 800 }}>{done ? '✓' : ''}</div>
                <div style={{ fontSize: 40, fontWeight: 700, color: done ? C.ink : C.muted }}>{s}</div>
              </Pop>
            );
          })}
        </Card>
      );
    }
    case 'social_post':
      return (
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <div style={{ width: 80, height: 80, borderRadius: '50%', background: C.ink3 }} />
            <div style={{ fontSize: 34, fontWeight: 800 }}>Your business</div>
          </div>
          <div style={{ fontSize: 38, marginTop: 24, lineHeight: 1.3 }}>{pick(items, 0, 'Open this weekend!')}</div>
          <div style={{ height: 300, borderRadius: 24, background: '#ece6dc', marginTop: 24 }} />
          {items.slice(1, 3).map((c, i) => (
            <Pop key={i} delay={16 + i * 20} style={{ marginTop: 20, fontSize: 32, background: '#f1ebe1', borderRadius: 22, padding: '18px 22px' }}><span style={{ fontWeight: 800, color: C.orangeDeep }}>Comment: </span>{c}</Pop>
          ))}
          <Badge text="Answered and sent to your inbox" delay={late} />
        </Card>
      );
    case 'cta':
    default: {
      const p = usePop(4);
      return (
        <div style={{ textAlign: 'center', padding: 80, transform: `scale(${0.9 + p * 0.1})`, opacity: p }}>
          <Sfx name="ding" at={6} volume={0.4} />
          <svg width={180} height={180} viewBox="0 0 48 48" aria-hidden="true">
            <rect width="48" height="48" rx="10" fill={C.orange} />
            <g transform="translate(6 8)" fill={C.ink}><path d="M1 29 13 3h7L8 29z" /><path d="m13 18 5 11h7L36 3h-8l-7 17-4-9z" /></g>
          </svg>
          <div style={{ fontFamily: 'Bricolage Grotesque', fontWeight: 800, fontSize: 120, lineHeight: 1, letterSpacing: -4, color: C.ivory, marginTop: 60 }}>Book a free audit</div>
          <div style={{ fontFamily: 'Instrument Serif', fontStyle: 'italic', fontSize: 84, color: C.orange, marginTop: 24 }}>link in bio</div>
          <div style={{ ...sans, fontSize: 40, color: C.fog, marginTop: 60, fontWeight: 600 }}>automationworks.ca</div>
        </div>
      );
    }
  }
}
