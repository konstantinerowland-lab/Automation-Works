/**
 * Adapted from 21st.dev "Vertical How It Works Timeline" (ln-dev7/how-it-works-02).
 * Kept: dashed connecting rail, numbered nodes, icon per step in a bordered card.
 * Changed: brand tokens; on large screens the rail runs horizontally so three
 * steps sit side by side; heading lives in the page so levels stay correct.
 */
import Icon, { type IconName } from './Icon';

export interface Step { icon: IconName; title: string; body: string }

export default function ProcessSteps({ steps }: { steps: Step[] }) {
  return (
    <ol className="relative mt-12 flex flex-col gap-6 border-l border-dashed border-[#b9c3cb] pl-10 sm:pl-12 lg:grid lg:grid-cols-3 lg:gap-8 lg:border-l-0 lg:border-t lg:pl-0 lg:pt-12">
      {steps.map((s, i) => (
        <li key={s.title} className="relative">
          <span className="absolute -left-[3.65rem] top-1 grid size-9 place-items-center rounded-full border border-line bg-white font-mono text-xs font-semibold text-ink shadow-sm shadow-black/5 sm:-left-[4.15rem] lg:-top-[4.15rem] lg:left-0">
            {String(i + 1).padStart(2, '0')}
          </span>
          <div className="flex h-full items-start gap-4 rounded-xl border border-line bg-white p-5 sm:p-6">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand"><Icon name={s.icon} /></span>
            <div className="flex flex-col gap-1.5">
              <h3 className="text-lg font-semibold tracking-[-0.02em] text-ink">{s.title}</h3>
              <p className="text-[15px] leading-relaxed text-muted">{s.body}</p>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
