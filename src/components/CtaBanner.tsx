/**
 * Adapted from 21st.dev "Gradient CTA Banner" (shadcnspace/cta-01).
 * Kept: bordered rounded panel with a soft blurred gradient wash, centred headline,
 * copy and the sliding-arrow pill button.
 * Changed: brand colours (steel blue → mist), the motion/react entrance is a CSS
 * animation, and the button is a real link so it works without JavaScript.
 */
export default function CtaBanner({
  eyebrow = 'Let’s talk about your business',
  title,
  body,
  href = '/consultation/',
  label = 'Book a free consultation',
  note = 'No charge. No obligation.',
}: { eyebrow?: string; title: string; body: string; href?: string; label?: string; note?: string }) {
  return (
    <section className="py-16 sm:py-20" aria-labelledby="cta-heading">
      <div className="wrap">
        <div className="relative isolate flex min-h-[22rem] items-center justify-center overflow-hidden rounded-3xl border border-line bg-white px-6 py-14 before:absolute before:left-0 before:top-20 before:-z-10 before:h-4/5 before:w-full before:rounded-full before:bg-gradient-to-r before:from-[#dbe9f4] before:from-15% before:via-white before:via-55% before:to-[#e8eef2] before:to-90% before:blur-3xl">
          <div className="fade-up mx-auto flex max-w-2xl flex-col items-center gap-6 text-center">
            <span className="eyebrow">{eyebrow}</span>
            <h2 id="cta-heading" className="text-3xl font-semibold tracking-[-0.035em] md:text-5xl">{title}</h2>
            <p className="text-lg leading-relaxed text-muted">{body}</p>
            <a
              href={href}
              className="group relative inline-flex h-12 w-fit items-center overflow-hidden rounded-full bg-brand pe-14 ps-6 text-[15px] font-semibold text-white no-underline transition-all duration-500 hover:bg-brand-dark hover:pe-6 hover:ps-14 motion-reduce:transition-none"
            >
              <span className="relative z-10">{label}</span>
              <span aria-hidden="true" className="absolute right-1 grid size-10 place-items-center rounded-full bg-white text-brand transition-all duration-500 group-hover:right-[calc(100%-44px)] group-hover:rotate-45 motion-reduce:transition-none">
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17 17 7M7 7h10v10" /></svg>
              </span>
            </a>
            {note && <span className="text-sm text-muted">{note}</span>}
          </div>
        </div>
      </div>
    </section>
  );
}
