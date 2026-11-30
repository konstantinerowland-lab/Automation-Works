/**
 * Adapted from 21st.dev "Hero with text and two button" (tommyjepsen/hero-with-text-and-two-button).
 * Kept: small badge above, large tight headline, relaxed lead, two side-by-side buttons.
 * Changed: brand fonts/colours, left-aligned on desktop to match the existing
 * AutomationWorks hero, buttons are links, and a reassurance line sits underneath.
 */
import type { ReactNode } from 'react';

export default function PageHero({
  badge,
  title,
  lead,
  primary,
  secondary,
  note,
  aside,
}: {
  badge: string;
  title: string[];
  lead: string;
  primary: { label: string; href: string };
  secondary: { label: string; href: string };
  note?: string;
  aside?: ReactNode;
}) {
  return (
    <section className="wrap" aria-labelledby="hero-heading">
      <div className={`grid items-center gap-12 py-16 sm:py-20 lg:py-24 ${aside ? 'lg:grid-cols-[1fr_1.05fr]' : ''}`}>
        <div className="fade-up flex flex-col gap-7">
          <span className="w-fit rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-brand">{badge}</span>
          <h1 id="hero-heading" className="max-w-3xl text-[clamp(2.4rem,5.2vw,4.1rem)] font-semibold leading-[1.06] tracking-[-0.045em]">
            {title.map((line, i) => (
              <span key={line}>{i > 0 && <br />}{line}</span>
            ))}
          </h1>
          <p className="max-w-2xl text-lg leading-relaxed text-muted md:text-xl">{lead}</p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <a href={primary.href} className="button button-lg">
              {primary.label}
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
            </a>
            <a href={secondary.href} className="button button-lg button-outline">{secondary.label}</a>
          </div>
          {note && <p className="text-sm text-subtle">{note}</p>}
        </div>
        {aside && <div className="min-w-0">{aside}</div>}
      </div>
    </section>
  );
}
