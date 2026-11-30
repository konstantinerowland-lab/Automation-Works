/**
 * Adapted from 21st.dev "Feature Grid Spotlight Cards"
 * (mohammadshehadeh/feature-08, MIT, Hirael blocks).
 * Kept: hairline rails, corner crosshair marks, icon + title + description cards.
 * Changed: brand tokens instead of shadcn tokens; the pointer-follow spotlight is a
 * CSS-only hover glow (`.spotlight`) so the cards render as static HTML with no JS.
 */
import Icon, { type IconName } from './Icon';

export interface FeatureItem {
  icon: IconName;
  title: string;
  body: string;
  eyebrow?: string;
  href?: string;
  cta?: string;
  /** Visually emphasise one card (e.g. the core offer). */
  featured?: boolean;
}

const CrossDecor = ({ position }: { position: 'top-start' | 'bottom-end' }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1"
    strokeLinecap="round"
    className={
      'pointer-events-none absolute z-10 size-3.5 text-[#9aa4ad] ' +
      (position === 'top-start' ? 'left-0 top-0 -translate-x-1/2 -translate-y-1/2' : 'bottom-0 right-0 translate-x-1/2 translate-y-1/2')
    }
  >
    <path d="M5 12h14" />
    <path d="M12 5v14" />
  </svg>
);

export default function FeatureGrid({ items, columns = 3, headingLevel = 3 }: { items: FeatureItem[]; columns?: 2 | 3; headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? 'h2' : 'h3';
  const cols = columns === 2 ? 'md:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3';
  return (
    <div className={`grid w-full grid-cols-1 gap-8 overflow-x-clip px-4 py-4 ${cols}`}>
      {items.map((item) => (
        <div
          key={item.title}
          className={
            'spotlight group relative flex h-full flex-col gap-5 px-6 pb-7 pt-8 ' +
            (item.featured ? 'bg-[radial-gradient(60%_90%_at_20%_0%,#e7f0f8,#fff)]' : 'bg-white')
          }
        >
          <CrossDecor position="top-start" />
          <CrossDecor position="bottom-end" />
          <div aria-hidden="true" className="absolute -inset-y-4 -left-px w-px bg-line" />
          <div aria-hidden="true" className="absolute -inset-y-4 -right-px w-px bg-line" />
          <div aria-hidden="true" className="absolute -inset-x-4 -top-px h-px bg-line" />
          <div aria-hidden="true" className="absolute -inset-x-4 -bottom-px h-px bg-line" />

          <div className="relative z-10 flex w-fit items-center justify-center rounded-md border border-line bg-[#f6f8fa] p-3 text-brand transition-colors duration-300 group-hover:border-brand/40">
            <Icon name={item.icon} />
          </div>
          <div className="relative z-10 flex flex-1 flex-col gap-2">
            {item.eyebrow && <span className="eyebrow">{item.eyebrow}</span>}
            <H className="text-xl font-semibold leading-snug tracking-[-0.02em] text-ink">{item.title}</H>
            <p className="text-[15px] leading-relaxed text-muted">{item.body}</p>
          </div>
          {item.href && (
            <a href={item.href} className="text-link relative z-10 mt-1 inline-flex items-center gap-1.5 text-[15px] after:absolute after:inset-0 after:content-['']">
              {item.cta ?? 'Learn more'}
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
            </a>
          )}
        </div>
      ))}
    </div>
  );
}
