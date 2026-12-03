// Close-up inserts: objects lifted out of the world and shown large enough to read on a phone (a
// phone screen, the quote, a calendar, a stack of accepted quotes). They sit over a dimmed world, so
// the place stays present while the thing that matters fills the frame. Every insert enters, holds
// for reading and leaves on its own `life` (0 → 1 → 0), and anything inside it appears at a frame.
import type React from 'react';
import { ACCENT } from './look';
import { clamp01, easeInOut, easeOut, lin, settle } from './iso';

const font = 'DM Sans';
const display = 'Bricolage Grotesque';
const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const pop = (t: number, at: number) => (t < at ? 0 : Math.min(1.08, settle(t, at, 10)));

/** Darkens the world behind an insert (the world stays visible: it's the same place). */
export const Dim = ({ p, amount = 0.62 }: { p: number; amount?: number }) =>
  p > 0.001 ? <div style={{ position: 'absolute', inset: 0, background: `rgba(6,7,9,${amount * clamp01(p)})` }} /> : null;

/** Entry/exit wrapper: rises and scales in, scales down and fades out. */
function Lift({ x, y, p, children, origin = '50% 50%' }: { x: number; y: number; p: number; children: React.ReactNode; origin?: string }) {
  if (p <= 0.001) return null;
  const k = Math.min(1.04, p);
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%, 0) translateY(${(1 - easeOut(clamp01(p))) * 60}px) scale(${0.86 + 0.14 * k})`, transformOrigin: origin, opacity: clamp01(p * 2.2), fontFamily: font }}>
      {children}
    </div>
  );
}

// ------------------------------------------------------------------ phone

export interface PhoneMessage { text: string; side: 'in' | 'out'; at: number; accent?: boolean; from?: string }

/**
 * A phone, front on: a message thread, or (when nobody's holding it) a dark lock screen where a
 * notification lands and waits. `unread` draws a badge; `glow` lights the screen edge in the accent.
 */
export function PhoneInsert({ x = 540, y = 560, p, t, title, sub, messages = [], locked = false, notification, unread = 0, glow = 0, typingAt, scale = 1, clock = '2:14', day = 'Wednesday' }: {
  x?: number; y?: number; p: number; t: number; title?: string; sub?: string; messages?: PhoneMessage[]; locked?: boolean; clock?: string; day?: string;
  notification?: { from: string; text: string; at: number; accent?: boolean; stale?: number }; unread?: number; glow?: number; typingAt?: [number, number]; scale?: number;
}) {
  const W = 500 * scale, H = 900 * scale;
  const shown = messages.filter((m) => t >= m.at - 2);
  return (
    <Lift x={x} y={y} p={p}>
      <div style={{ position: 'relative', width: W, height: H, borderRadius: 64 * scale, background: '#0d0e10', padding: 14 * scale, boxShadow: `0 40px 90px rgba(0,0,0,0.75), 0 0 0 2px #2c2f34, 0 0 ${80 * glow}px ${ACCENT}${glow > 0 ? '66' : '00'}` }}>
        {/* side buttons and a soft glint across the glass */}
        <div style={{ position: 'absolute', left: -5, top: 200 * scale, width: 5, height: 90 * scale, borderRadius: 3, background: '#2a2d31' }} />
        <div style={{ position: 'absolute', right: -5, top: 240 * scale, width: 5, height: 130 * scale, borderRadius: 3, background: '#2a2d31' }} />
        <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: 52 * scale, overflow: 'hidden', background: locked ? 'linear-gradient(170deg,#1b2027 0%,#0e1115 100%)' : '#f3efe7' }}>
          <div style={{ position: 'absolute', left: '50%', top: 14 * scale, width: 120 * scale, height: 34 * scale, borderRadius: 20, background: '#000', transform: 'translateX(-50%)' }} />
          {locked ? (
            <>
              <div style={{ position: 'absolute', top: 120 * scale, width: '100%', textAlign: 'center', color: '#d8dde4', fontFamily: display, fontSize: 112 * scale, fontWeight: 600, letterSpacing: -3 }}>{clock}</div>
              <div style={{ position: 'absolute', top: 250 * scale, width: '100%', textAlign: 'center', color: '#8a929c', fontSize: 28 * scale, fontWeight: 600 }}>{day}</div>
              {notification && t >= notification.at - 2 && (
                <div style={{ position: 'absolute', left: 22 * scale, right: 22 * scale, top: 330 * scale, transform: `translateY(${(1 - easeOut(lin(t, notification.at - 2, notification.at + 8))) * -60}px) scale(${0.9 + 0.1 * Math.min(1, pop(t, notification.at - 2))})`, opacity: lin(t, notification.at - 2, notification.at + 4) * (1 - 0.45 * (notification.stale ?? 0)), background: 'rgba(240,236,228,0.94)', borderRadius: 30 * scale, padding: `${22 * scale}px ${26 * scale}px`, boxShadow: '0 20px 40px rgba(0,0,0,0.5)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 * scale, fontSize: 24 * scale, fontWeight: 700, color: '#565b62' }}>
                    <div style={{ width: 34 * scale, height: 34 * scale, borderRadius: 9 * scale, background: notification.accent ? ACCENT : '#4ec46a' }} />
                    MESSAGES · now
                  </div>
                  <div style={{ fontSize: 32 * scale, fontWeight: 800, color: '#15161a', marginTop: 8 * scale }}>{notification.from}</div>
                  <div style={{ fontSize: 32 * scale, color: '#25272b', marginTop: 4 * scale, lineHeight: 1.25 }}>{notification.text}</div>
                </div>
              )}
              {unread > 0 && <div style={{ position: 'absolute', bottom: 120 * scale, width: '100%', textAlign: 'center', color: '#8a929c', fontSize: 26 * scale, fontWeight: 600 }}>{unread} unread</div>}
            </>
          ) : (
            <>
              <div style={{ paddingTop: 66 * scale, textAlign: 'center', borderBottom: '1.5px solid #ddd6ca', paddingBottom: 18 * scale, background: '#ebe6dc' }}>
                <div style={{ width: 70 * scale, height: 70 * scale, borderRadius: 35 * scale, background: '#b9b2a6', margin: '0 auto', display: 'grid', placeItems: 'center', fontSize: 32 * scale, fontWeight: 800, color: '#f6f2ea' }}>{(title || '?')[0]}</div>
                <div style={{ fontSize: 30 * scale, fontWeight: 800, color: '#16171a', marginTop: 10 * scale }}>{title}</div>
                {sub && <div style={{ fontSize: 22 * scale, color: '#6b6f74', marginTop: 2 }}>{sub}</div>}
              </div>
              <div style={{ padding: `${26 * scale}px ${22 * scale}px`, display: 'flex', flexDirection: 'column', gap: 16 * scale }}>
                {shown.map((m, i) => {
                  const k = pop(t, m.at - 2);
                  const bg = m.accent ? ACCENT : m.side === 'out' ? '#2f6fd6' : '#e1dbcf';
                  return (
                    <div key={i} style={{ alignSelf: m.side === 'out' ? 'flex-end' : 'flex-start', maxWidth: '82%', transform: `scale(${0.6 + 0.4 * k})`, transformOrigin: m.side === 'out' ? '100% 100%' : '0 100%', opacity: clamp01(k * 2) }}>
                      {m.from && <div style={{ fontSize: 20 * scale, fontWeight: 700, color: '#80848a', margin: `0 ${10 * scale}px ${4 * scale}px` }}>{m.from}</div>}
                      <div style={{ background: bg, color: m.accent || m.side === 'out' ? '#fff' : '#16171a', fontSize: 34 * scale, lineHeight: 1.22, fontWeight: 600, padding: `${18 * scale}px ${24 * scale}px`, borderRadius: 30 * scale, borderBottomRightRadius: m.side === 'out' ? 8 : 30 * scale, borderBottomLeftRadius: m.side === 'in' ? 8 : 30 * scale }}>{m.text}</div>
                    </div>
                  );
                })}
                {typingAt && t >= typingAt[0] && t < typingAt[1] && (
                  <div style={{ alignSelf: 'flex-start', background: '#e1dbcf', borderRadius: 26 * scale, padding: `${16 * scale}px ${22 * scale}px`, display: 'flex', gap: 8 * scale }}>
                    {[0, 1, 2].map((d) => <div key={d} style={{ width: 12 * scale, height: 12 * scale, borderRadius: 6 * scale, background: '#80848a', opacity: 0.4 + 0.6 * Math.abs(Math.sin((t + d * 5) / 6)) }} />)}
                  </div>
                )}
              </div>
            </>
          )}
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(125deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 38%)', pointerEvents: 'none' }} />
        </div>
      </div>
    </Lift>
  );
}

// ------------------------------------------------------------------ the quote, as a document

/**
 * The quote on paper, large: business, job, line items, total. `stamp` lands a mark on it: the
 * customer's accepted tick (accent) or the owner's wrong reason (grey), which can later be struck
 * through and corrected (`correction`).
 */
export function QuoteDoc({ x = 540, y = 600, p, t, business, job, items, total, refNo, accepted, lostStamp, correction, tilt = -2 }: {
  x?: number; y?: number; p: number; t: number; business: string; job: string; items: [string, number][]; total: number; refNo?: string;
  accepted?: number; lostStamp?: { text: string; at: number }; correction?: { text: string; at: number }; tilt?: number;
}) {
  return (
    <Lift x={x} y={y} p={p}>
      <div style={{ position: 'relative', width: 640, transform: `rotate(${tilt}deg)` }}>
        {/* a second sheet underneath, so the paper has an edge and a thickness */}
        <div style={{ position: 'absolute', inset: 0, transform: 'translate(10px, 12px) rotate(1.5deg)', background: '#d9d2c4', borderRadius: 6, boxShadow: '0 30px 70px rgba(0,0,0,0.65)' }} />
        <div style={{ position: 'relative', background: '#f4efe6', borderRadius: 6, padding: '44px 48px 40px', boxShadow: 'inset 0 -3px 0 #e3dccf' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <div style={{ fontFamily: display, fontSize: 44, fontWeight: 800, color: '#16171a' }}>{business}</div>
            {refNo && <div style={{ fontSize: 24, color: '#80848a', fontWeight: 600 }}>{refNo}</div>}
          </div>
          <div style={{ fontSize: 24, letterSpacing: 2, color: '#6b6f74', fontWeight: 700, textTransform: 'uppercase', marginTop: 6 }}>Quote · {job}</div>
          <div style={{ height: 2, background: '#d6cfc2', margin: '24px 0 18px' }} />
          {items.map(([a, n], i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 32, color: '#25272b', padding: '7px 0' }}><span>{a}</span><span>{money(n)}</span></div>
          ))}
          <div style={{ height: 3, background: '#16171a', margin: '16px 0 12px' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 40, fontWeight: 800, color: '#16171a' }}><span>Total</span><span>{money(total)}</span></div>
          {accepted !== undefined && accepted > 0 && (
            <div style={{ position: 'absolute', right: 40, top: 128, transform: `rotate(-10deg) scale(${2 - Math.min(1, settle(accepted * 12, 0, 12))})`, opacity: clamp01(accepted * 3), border: `6px solid ${ACCENT}`, color: ACCENT, borderRadius: 14, padding: '6px 20px', fontSize: 40, fontWeight: 800, letterSpacing: 2, display: 'flex', alignItems: 'center', gap: 10 }}>
              <svg width="34" height="34" viewBox="0 0 30 30"><path d="M6 15.5 L12.5 22 L24 8.5" stroke={ACCENT} strokeWidth="4.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>YES
            </div>
          )}
          {lostStamp && t >= lostStamp.at && (
            <div style={{ position: 'absolute', right: 30, top: 150, transform: `rotate(-12deg) scale(${2.2 - 1.2 * Math.min(1, settle(t, lostStamp.at, 10))})`, opacity: lin(t, lostStamp.at, lostStamp.at + 3), border: '6px solid #5b5f66', color: '#4a4e55', borderRadius: 12, padding: '6px 20px', fontSize: 42, fontWeight: 800, letterSpacing: 2, textTransform: 'uppercase', background: 'rgba(244,239,230,0.85)', whiteSpace: 'nowrap' }}>
              {lostStamp.text}
              {correction && t >= correction.at && <div style={{ position: 'absolute', left: -8, right: -8, top: '50%', height: 6, background: ACCENT, transformOrigin: '0 50%', transform: `scaleX(${easeOut(lin(t, correction.at, correction.at + 8))})` }} />}
            </div>
          )}
          {correction && t >= correction.at + 6 && (
            // the real reason, written under the page where it can't be missed
            <div style={{ position: 'absolute', left: '50%', top: '100%', marginTop: 34, transform: `translateX(-50%) rotate(-3deg) scale(${Math.min(1.05, settle(t, correction.at + 6, 10))})`, background: ACCENT, color: '#fff', borderRadius: 14, padding: '14px 30px', fontFamily: display, fontSize: 50, fontWeight: 800, whiteSpace: 'nowrap', boxShadow: '0 20px 40px rgba(0,0,0,0.55)' }}>
              <span style={{ fontFamily: font, fontSize: 26, fontWeight: 700, letterSpacing: 1.5, textTransform: 'uppercase', opacity: 0.85, marginRight: 14 }}>Real reason</span>{correction.text}
            </div>
          )}
        </div>
      </div>
    </Lift>
  );
}

// ------------------------------------------------------------------ calendar

/** A day in a calendar: hour rows, and a booking that slides into its slot (accent when it's ours). */
export function CalendarInsert({ x = 540, y = 600, p, t, day, at, title, time, accent = false, slot = 1 }: {
  x?: number; y?: number; p: number; t: number; day: string; at: number; title: string; time: string; accent?: boolean; slot?: number;
}) {
  const hours = ['8 AM', '9 AM', '10 AM', '11 AM', '12 PM'];
  const k = easeOut(lin(t, at, at + 12));
  return (
    <Lift x={x} y={y} p={p}>
      <div style={{ width: 620, background: '#f4efe6', borderRadius: 34, overflow: 'hidden', boxShadow: '0 40px 90px rgba(0,0,0,0.7)' }}>
        <div style={{ background: '#1d2024', color: '#f4efe6', padding: '26px 34px', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <div style={{ fontFamily: display, fontSize: 46, fontWeight: 800 }}>{day}</div>
          <div style={{ fontSize: 24, color: '#a7abb1', fontWeight: 600, letterSpacing: 1.5 }}>CALENDAR</div>
        </div>
        <div style={{ position: 'relative', padding: '10px 0' }}>
          {hours.map((h) => (
            <div key={h} style={{ height: 92, display: 'flex', alignItems: 'flex-start', borderTop: '1.5px solid #ddd6ca', paddingLeft: 30 }}><span style={{ fontSize: 24, color: '#80848a', fontWeight: 600, marginTop: 8, width: 90 }}>{h}</span></div>
          ))}
          {t >= at && (
            <div style={{ position: 'absolute', left: 130, right: 26, top: 12 + slot * 94, height: 150, borderRadius: 18, background: accent ? ACCENT : '#5d6670', color: '#fff', padding: '18px 24px', transform: `translateX(${(1 - k) * 420}px)`, opacity: clamp01(k * 2), boxShadow: '0 16px 30px rgba(0,0,0,0.3)' }}>
              <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: 1.5, opacity: 0.85 }}>BOOKED · {time}</div>
              <div style={{ fontSize: title.length > 16 ? 32 : 38, fontWeight: 800, marginTop: 6, lineHeight: 1.1, overflowWrap: 'anywhere' }}>{title}</div>
            </div>
          )}
        </div>
      </div>
    </Lift>
  );
}

// ------------------------------------------------------------------ accumulation: accepted quotes into a total

export interface StackCard { job: string; amount: number; at: number }

/**
 * Accepted quotes accumulating (one card per cue, fanned out), then combining into one total card
 * at `combineAt`, then (at `sendAt`) the total travels to `to` (a point on screen: whoever checked in)
 * and shrinks into it, turning from the accent to grey: the money left.
 */
export function QuoteStack({ t, cards, combineAt, sendAt, sendEnd, to, label, sub, at = [540, 1020] }: {
  t: number; cards: StackCard[]; combineAt: number; sendAt: number; sendEnd: number; to: [number, number]; label: string; sub: string;
  /** Where the cards fan out and combine (screen); leave room between here and `to` so the move reads. */
  at?: [number, number];
}) {
  const [ax, ay] = at;
  const combine = easeInOut(lin(t, combineAt, combineAt + 16));
  const send = easeInOut(lin(t, sendAt, sendEnd));
  const total = cards.reduce((n, c) => n + c.amount, 0);
  const landed = cards.filter((c) => t >= c.at).length;
  const counted = cards.filter((c) => t >= c.at + 8);
  const running = counted.reduce((n, c) => n + c.amount, 0);
  const cx = ax + (to[0] - ax) * send, cy = ay + (to[1] - ay) * send;
  const shrink = 1 - 0.85 * send;
  const fanX = (i: number) => (i - (cards.length - 1) / 2) * 300;
  if (landed === 0) return null;
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: font, opacity: 1 - lin(t, sendEnd - 4, sendEnd + 2) }}>
      {/* the running total above the cards */}
      {/* the running sum, kept small: the total itself is revealed when the cards combine */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: ay - 300, textAlign: 'center', opacity: (1 - combine) * clamp01(counted.length) }}>
        <div style={{ fontSize: 30, fontWeight: 700, color: '#b9b4aa', letterSpacing: 1.6, textTransform: 'uppercase' }}>{counted.length} of {cards.length} said yes</div>
        <div style={{ fontFamily: display, fontSize: 76, fontWeight: 800, color: '#f6f2ea', letterSpacing: -2 }}>{money(running)}</div>
      </div>
      {cards.map((c, i) => {
        if (t < c.at) return null;
        const k = pop(t, c.at);
        const x = ax + fanX(i) * (1 - combine) + (cx - ax) * combine;
        const y = ay + Math.abs(i - 1) * 30 * (1 - combine) + (cy - ay) * combine - i * 8 * combine;
        const r = (i - 1) * 7 * (1 - combine);
        return (
          <div key={i} style={{ position: 'absolute', left: x, top: y, width: 270, transform: `translate(-50%,-50%) rotate(${r}deg) scale(${(0.6 + 0.4 * k) * (1 - 0.1 * combine) * shrink})`, opacity: clamp01(k * 2) * (1 - lin(combine, 0.55, 0.9)) }}>
            <div style={{ background: '#f4efe6', borderRadius: 10, padding: '22px 22px 18px', boxShadow: '0 24px 50px rgba(0,0,0,0.6)', borderTop: `8px solid ${ACCENT}` }}>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#6b6f74', letterSpacing: 1.2, textTransform: 'uppercase' }}>Quote</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: '#16171a', marginTop: 4, lineHeight: 1.1 }}>{c.job}</div>
              <div style={{ fontFamily: display, fontSize: 52, fontWeight: 800, color: '#16171a', marginTop: 10 }}>{money(c.amount)}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, color: ACCENT, fontWeight: 800, fontSize: 24 }}>
                <svg width="24" height="24" viewBox="0 0 30 30"><path d="M6 15.5 L12.5 22 L24 8.5" stroke={ACCENT} strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>Customer said yes
              </div>
            </div>
          </div>
        );
      })}
      {/* the combined total card: forms, holds, then leaves for the competitor */}
      {combine > 0.5 && (
        <div style={{ position: 'absolute', left: cx, top: cy, transform: `translate(-50%,-50%) scale(${Math.min(1.04, settle(t, combineAt + 7, 10)) * shrink})`, width: 520 }}>
          <div style={{ background: send > 0 ? `color-mix(in srgb, #f4efe6 ${Math.round((1 - send) * 100)}%, #8d939b)` : '#f4efe6', borderRadius: 16, padding: '30px 36px', boxShadow: '0 30px 70px rgba(0,0,0,0.7)', borderTop: `10px solid ${send > 0.4 ? '#5d6670' : ACCENT}`, textAlign: 'center' }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#6b6f74', letterSpacing: 1.6, textTransform: 'uppercase' }}>{label}</div>
            <div style={{ fontFamily: display, fontSize: 120, fontWeight: 800, color: '#16171a', lineHeight: 1.05 }}>{money(total)}</div>
            <div style={{ fontSize: 26, fontWeight: 600, color: '#55585e' }}>{sub}</div>
          </div>
        </div>
      )}
    </div>
  );
}

/** The closing card: who made it and the one thing to do next (no prices, no claims). */
export function EndCard({ p, title, line, action }: { p: number; title: string; line: string; action: string }) {
  if (p <= 0.001) return null;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 1240, display: 'flex', justifyContent: 'center', opacity: clamp01(p * 2), transform: `translateY(${(1 - easeOut(clamp01(p))) * 40}px)`, fontFamily: font }}>
      <div style={{ width: 820, background: '#f4efe6', borderRadius: 22, padding: '34px 44px', boxShadow: '0 30px 70px rgba(0,0,0,0.6)', borderTop: `10px solid ${ACCENT}`, textAlign: 'center' }}>
        <div style={{ fontFamily: display, fontSize: 52, fontWeight: 800, color: '#16171a', letterSpacing: -1 }}>{title}</div>
        <div style={{ fontSize: 32, fontWeight: 600, color: '#45484e', marginTop: 8 }}>{line}</div>
        <div style={{ display: 'inline-block', marginTop: 22, background: '#16171a', color: '#f4efe6', borderRadius: 999, padding: '14px 34px', fontSize: 30, fontWeight: 800 }}>{action}</div>
      </div>
    </div>
  );
}

/** A short story label in the frame (not production notes): "3 quiet yeses", "Unread". */
export function Chip({ x, y, p, text, accent = false }: { x: number; y: number; p: number; text: string; accent?: boolean }) {
  if (p <= 0.001) return null;
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${0.7 + 0.3 * Math.min(1, p)})`, opacity: clamp01(p * 2), background: accent ? ACCENT : '#1d2024', color: accent ? '#fff' : '#ece8e0', border: accent ? 'none' : '1.5px solid #3a3e44', borderRadius: 999, padding: '12px 26px', fontFamily: font, fontSize: 30, fontWeight: 800, letterSpacing: 1, whiteSpace: 'nowrap', boxShadow: '0 14px 30px rgba(0,0,0,0.5)' }}>{text}</div>
  );
}

// ------------------------------------------------------------------ a list that changes: bookings, jobs, orders

export interface ListRow { name: string; detail: string; time: string; note?: string }
/** A row's status from a frame on: text, and how it's drawn (grey stamp, dark tick, accent). */
export interface RowStatus { row: number; at: number; text: string; tone: 'grey' | 'ok' | 'accent' }

/**
 * A list on paper (reservations, jobs, orders) whose right-hand status column changes at frames:
 * the same document can show a problem (every row "No-show") and later the fix (confirmed,
 * released). `footer` is one summary line that can change too ("Reminders sent: 0" → "6").
 */
export function StatusList({ x = 540, y = 600, p, t, title, kicker, rows, statuses, footer }: {
  x?: number; y?: number; p: number; t: number; title: string; kicker: string; rows: ListRow[]; statuses: RowStatus[];
  footer?: { text: string; at: number; accent?: boolean }[];
}) {
  const foot = [...(footer || [])].reverse().find((f) => t >= f.at);
  return (
    <Lift x={x} y={y} p={p}>
      <div style={{ width: 920, background: '#f4efe6', borderRadius: 30, overflow: 'hidden', boxShadow: '0 40px 90px rgba(0,0,0,0.7)' }}>
        <div style={{ background: '#1d2024', color: '#f4efe6', padding: '24px 36px', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <div style={{ fontFamily: display, fontSize: 46, fontWeight: 800 }}>{title}</div>
          <div style={{ fontSize: 24, color: '#a7abb1', fontWeight: 700, letterSpacing: 1.5 }}>{kicker.toUpperCase()}</div>
        </div>
        {rows.map((r, i) => {
          const st = [...statuses].reverse().find((s) => s.row === i && t >= s.at);
          const k = st ? pop(t, st.at) : 0;
          const tone = st?.tone || 'grey';
          const box: React.CSSProperties = tone === 'accent'
            ? { background: ACCENT, color: '#fff', border: `3px solid ${ACCENT}` }
            : tone === 'ok' ? { background: '#1d2024', color: '#f4efe6', border: '3px solid #1d2024' }
            : { background: 'transparent', color: '#5b5f66', border: '3px solid #8d9197' };
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', padding: '18px 36px', borderTop: i ? '1.5px solid #ddd6ca' : 'none', fontSize: 32, color: '#25272b' }}>
              <div style={{ width: 140, fontWeight: 800, fontSize: 34 }}>{r.time}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 800 }}>{r.name} <span style={{ fontWeight: 600, color: '#6b6f74' }}>· {r.detail}</span></div>
                {r.note && <div style={{ fontSize: 24, color: '#80848a', fontWeight: 600, marginTop: 2 }}>{r.note}</div>}
              </div>
              <div style={{ width: 250, display: 'flex', justifyContent: 'flex-end' }}>
                {st && <div style={{ ...box, borderRadius: 12, padding: '6px 16px', fontSize: 26, fontWeight: 800, letterSpacing: 1, textTransform: 'uppercase', whiteSpace: 'nowrap', transform: `rotate(${tone === 'grey' ? -4 : 0}deg) scale(${(tone === 'grey' ? 1.8 - 0.8 * Math.min(1, k) : 0.6 + 0.4 * Math.min(1.05, k))})`, opacity: clamp01(k * 2.5) }}>{st.text}</div>}
              </div>
            </div>
          );
        })}
        {foot && (
          <div style={{ padding: '20px 36px', background: foot.accent ? ACCENT : '#e6dfd2', color: foot.accent ? '#fff' : '#25272b', fontSize: 30, fontWeight: 800, letterSpacing: 0.5, transform: `scale(${Math.min(1.03, 0.94 + 0.06 * settle(t, foot.at, 10))})` }}>{foot.text}</div>
        )}
      </div>
    </Lift>
  );
}

/** A small label pinned to a screen point (a table, a door): "Reserved", "$140". It can glide (x, y move) and shrink. */
export function PinTag({ x, y, p, text, accent = false, scale = 1 }: { x: number; y: number; p: number; text: string; accent?: boolean; scale?: number }) {
  if (p <= 0.001) return null;
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-100%) scale(${(0.6 + 0.4 * Math.min(1.08, p)) * scale})`, transformOrigin: '50% 100%', opacity: clamp01(p * 2.5), fontFamily: font }}>
      <div style={{ background: accent ? ACCENT : '#f4efe6', color: accent ? '#fff' : '#1d2024', borderRadius: 10, padding: '7px 14px', fontSize: 25, fontWeight: 800, letterSpacing: 1.2, textTransform: 'uppercase', whiteSpace: 'nowrap', boxShadow: '0 12px 26px rgba(0,0,0,0.55)' }}>{text}</div>
      <div style={{ width: 0, height: 0, margin: '0 auto', borderLeft: '9px solid transparent', borderRight: '9px solid transparent', borderTop: `10px solid ${accent ? ACCENT : '#f4efe6'}` }} />
    </div>
  );
}

/**
 * The end card, short: one action in the accent (comment the word) and one line of what it gets
 * you, with the agency's name small underneath. Details (booking link, what to expect) belong in
 * the post caption and the promised message, not here.
 */
export function CommentCard({ t, at, word, line, agency }: { t: number; at: number; word: string; line: string; agency: string }) {
  const a = t >= at ? Math.min(1.06, settle(t, at, 10)) : 0;
  const b = t >= at + 10 ? Math.min(1, settle(t, at + 10, 12)) : 0;
  if (a <= 0.001) return null;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 760, display: 'flex', flexDirection: 'column', alignItems: 'center', fontFamily: font }}>
      <div style={{ transform: `scale(${0.8 + 0.2 * a})`, opacity: Math.min(1, a * 2), display: 'flex', alignItems: 'center', gap: 24, background: ACCENT, color: '#fff', borderRadius: 999, padding: '30px 60px', boxShadow: `0 24px 60px rgba(0,0,0,0.55), 0 0 90px ${ACCENT}55` }}>
        <svg width="70" height="70" viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A2.5 2.5 0 0 1 4 13.5z" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round" /></svg>
        <div style={{ fontFamily: display, fontSize: 88, fontWeight: 800, letterSpacing: -1, lineHeight: 1 }}>COMMENT <span style={{ background: '#fff', color: ACCENT, borderRadius: 18, padding: '2px 20px' }}>{word}</span></div>
      </div>
      <div style={{ marginTop: 44, opacity: Math.min(1, b * 2), transform: `translateY(${(1 - b) * 30}px)`, textAlign: 'center' }}>
        <div style={{ fontFamily: display, fontSize: 64, fontWeight: 800, color: '#f6f2ea', lineHeight: 1.1, maxWidth: 860 }}>{line}</div>
        <div style={{ marginTop: 34, display: 'inline-flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 58, height: 58, borderRadius: 29, background: '#f4efe6', color: '#111214', fontFamily: display, fontWeight: 800, fontSize: 26, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>AW</div>
          <div style={{ fontSize: 34, fontWeight: 700, color: '#c9c5bd' }}>{agency}</div>
        </div>
      </div>
    </div>
  );
}
