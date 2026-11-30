/**
 * Full-page consultation form. Layout adapted from 21st.dev "Centered Contact Form"
 * (ln-dev7/contact-01): labelled two-column fields in a bordered card, full-width
 * submit, reassurance footer with icons.
 *
 * Submission is unchanged from the previous site's dialog (public/consultation.js):
 * POST JSON to /api/consultations with the same keys the existing handler validates
 * (name, email, business, industry, package, budget, availability, challenge,
 * consent, website_url honeypot). The backend stores the request privately in
 * Vercel Blob and returns { ok, reference }.
 */
import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { Clock, CreditCard, Mail, ShieldCheck, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react';

export const SERVICE_OPTIONS = [
  { value: 'Social media & marketing automation', param: 'marketing', aliases: ['social-media'] },
  { value: 'Website redesign & lead capture', param: 'website', aliases: [] },
  { value: 'Operations & workflow automation', param: 'operations', aliases: ['workflow'] },
  { value: 'Not sure yet', param: 'not-sure', aliases: [] },
];
const INDUSTRY_OPTIONS = [
  ['restaurants', 'Restaurant or takeout'], ['real-estate', 'Real estate'], ['engineering', 'Engineering'],
  ['logistics', 'Shipping & logistics'], ['construction', 'Construction or contracting'],
  ['home-services', 'Home services'], ['property-management', 'Property management'], ['accounting', 'Accounting'],
  ['salons', 'Salon or beauty'], ['fitness', 'Fitness studio'], ['auto-detailing', 'Auto detailing'], ['other', 'Another industry'],
] as const;
const BUDGET_OPTIONS = ['Not sure yet', 'Under $2,500', '$2,500–$5,000', '$5,000–$10,000', '$10,000–$25,000', '$25,000+'];

type Field = 'name' | 'email' | 'business' | 'industry' | 'package' | 'challenge' | 'consent';
type Errors = Partial<Record<Field, string>>;
type Status = { kind: 'idle' } | { kind: 'sending' } | { kind: 'success'; reference: string; name: string } | { kind: 'error'; message: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputClass =
  'block w-full rounded-xl border-2 border-line bg-white px-4 py-3 text-[16px] text-ink placeholder:text-[#7b7468] focus-visible:border-ink focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange/30 aria-[invalid=true]:border-danger';

function Label({ htmlFor, children, optional }: { htmlFor: string; children: string; optional?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold text-ink">
      {children} {optional && <span className="font-normal text-subtle">(optional)</span>}
    </label>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 flex items-center gap-1.5 text-sm text-danger">
      <AlertCircle aria-hidden="true" className="size-4 shrink-0" />{message}
    </p>
  );
}

export default function ConsultationForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const [service, setService] = useState('');
  const [industry, setIndustry] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  // Pre-select service (and industry, when linked from an industry page) from the URL.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sp = params.get('service');
    const s = SERVICE_OPTIONS.find((o) => o.param === sp || o.aliases.includes(sp ?? ''));
    if (s) setService(s.value);
    const i = INDUSTRY_OPTIONS.find(([slug]) => slug === params.get('industry'));
    if (i) setIndustry(i[1]);
  }, []);

  useEffect(() => {
    if (status.kind !== 'success' || !successRef.current) return;
    // The form is replaced by a shorter message, so bring it into view explicitly.
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    successRef.current.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    successRef.current.focus({ preventScroll: true });
  }, [status.kind]);

  function validate(data: FormData): Errors {
    const e: Errors = {};
    const get = (k: string) => String(data.get(k) ?? '').trim();
    if (!get('name')) e.name = 'Please enter your name.';
    if (!get('email')) e.email = 'Please enter your work email.';
    else if (!EMAIL.test(get('email'))) e.email = 'Please enter a valid email address, like you@yourbusiness.com.';
    if (!get('business')) e.business = 'Please enter your business name.';
    if (!get('industry')) e.industry = 'Please choose your industry.';
    if (!get('package')) e.package = 'Please choose a service, or “Not sure yet”.';
    if (!get('challenge')) e.challenge = 'Please tell us a little about what you need.';
    if (data.get('consent') !== 'on') e.consent = 'Please confirm we can contact you about this consultation.';
    return e;
  }

  const onSubmit: NonNullable<ComponentProps<'form'>['onSubmit']> = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const found = validate(data);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      setStatus({ kind: 'idle' });
      return;
    }
    const payload: Record<string, unknown> = Object.fromEntries(data);
    payload.consent = data.get('consent') === 'on';
    for (const key of ['name', 'email', 'business', 'challenge', 'availability']) payload[key] = String(payload[key] ?? '').trim();

    setStatus({ kind: 'sending' });
    try {
      const response = await fetch('/api/consultations/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'We couldn’t save your request. Please try again.');
      setStatus({ kind: 'success', reference: result.reference, name: String(payload.name).split(' ')[0] });
      form.reset();
      setService('');
      setIndustry('');
    } catch (error) {
      setStatus({ kind: 'error', message: error instanceof Error ? error.message : 'Unable to send. Please try again.' });
    }
  };

  if (status.kind === 'success') {
    return (
      <div ref={successRef} tabIndex={-1} role="status" className="rounded-[28px] bg-paper p-6 text-center shadow-2xl shadow-black/10 outline-none sm:p-12">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-ok-soft text-ok"><CheckCircle2 aria-hidden="true" className="size-7" /></span>
        <h2 className="mt-5 text-2xl font-semibold">Thanks{status.name ? `, ${status.name}` : ''}. Your request is in.</h2>
        <p className="mx-auto mt-3 max-w-md text-[16px] leading-relaxed text-muted">
          We’ll email you to confirm a time for your free 20-minute call. Your time isn’t booked until we confirm it.
        </p>
        {status.reference && <p className="mt-5 text-sm text-subtle">Reference: <strong className="font-mono text-ink">{status.reference}</strong></p>}
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <a href="/" className="button button-outline">Back to the homepage</a>
          <button type="button" className="button" onClick={() => setStatus({ kind: 'idle' })}>Send another request</button>
        </div>
      </div>
    );
  }

  const describedBy = (f: Field, hint?: string) => [errors[f] ? `${f}-error` : '', hint ?? ''].filter(Boolean).join(' ') || undefined;
  const sending = status.kind === 'sending';

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-6 rounded-[28px] bg-paper p-5 shadow-2xl shadow-black/10 sm:p-9" aria-describedby="form-intro">
      <p id="form-intro" className="text-sm text-muted">All fields are required unless marked optional.</p>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="cf-name">Your name</Label>
          <input id="cf-name" name="name" maxLength={100} autoComplete="name" className={inputClass} aria-invalid={!!errors.name} aria-describedby={describedBy('name')} />
          <FieldError id="name-error" message={errors.name} />
        </div>
        <div>
          <Label htmlFor="cf-email">Work email</Label>
          <input id="cf-email" name="email" type="email" maxLength={254} autoComplete="email" inputMode="email" placeholder="you@yourbusiness.com" className={inputClass} aria-invalid={!!errors.email} aria-describedby={describedBy('email')} />
          <FieldError id="email-error" message={errors.email} />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="cf-business">Business name</Label>
          <input id="cf-business" name="business" maxLength={150} autoComplete="organization" className={inputClass} aria-invalid={!!errors.business} aria-describedby={describedBy('business')} />
          <FieldError id="business-error" message={errors.business} />
        </div>
        <div>
          <Label htmlFor="cf-industry">Industry</Label>
          <select id="cf-industry" name="industry" value={industry} onChange={(e) => setIndustry(e.target.value)} className={inputClass} aria-invalid={!!errors.industry} aria-describedby={describedBy('industry')}>
            <option value="" disabled>Choose your industry</option>
            {INDUSTRY_OPTIONS.map(([, label]) => <option key={label} value={label}>{label}</option>)}
          </select>
          <FieldError id="industry-error" message={errors.industry} />
        </div>
      </div>

      <fieldset aria-describedby={describedBy('package')}>
        <legend className="mb-2 text-sm font-semibold text-ink">Service you’re interested in</legend>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {SERVICE_OPTIONS.map((o) => (
            <label key={o.value} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-2 border-line bg-white px-4 py-3 text-[15px] font-medium transition has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-ivory has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-orange/30">
              <input type="radio" name="package" value={o.value} checked={service === o.value} onChange={() => setService(o.value)} className="size-4 accent-[#ff5b1f]" />
              {o.value}
            </label>
          ))}
        </div>
        <FieldError id="package-error" message={errors.package} />
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="cf-budget" optional>Rough budget range</Label>
          <select id="cf-budget" name="budget" defaultValue="Not sure yet" className={inputClass} aria-describedby="budget-hint">
            {BUDGET_OPTIONS.map((b) => <option key={b}>{b}</option>)}
          </select>
          <p id="budget-hint" className="mt-1.5 text-sm text-subtle">In Canadian dollars. It helps us suggest the right scope.</p>
        </div>
        <div>
          <Label htmlFor="cf-availability" optional>Preferred call times</Label>
          <input id="cf-availability" name="availability" maxLength={200} placeholder="e.g. weekday afternoons, Eastern" className={inputClass} />
        </div>
      </div>

      <div>
        <Label htmlFor="cf-challenge">What would you like help with?</Label>
        <textarea id="cf-challenge" name="challenge" rows={5} maxLength={3000} placeholder="Tell us what’s taking too much time, or what you’d like to improve." className={inputClass} aria-invalid={!!errors.challenge} aria-describedby={describedBy('challenge')} />
        <FieldError id="challenge-error" message={errors.challenge} />
      </div>

      <div className="hidden" aria-hidden="true">
        <label htmlFor="cf-website">Leave this field empty</label>
        <input id="cf-website" name="website_url" tabIndex={-1} autoComplete="off" />
      </div>

      <div>
        <label className="flex cursor-pointer items-start gap-3 text-[15px] text-ink">
          <input type="checkbox" name="consent" className="mt-1 size-4 shrink-0 accent-[#ff5b1f]" aria-invalid={!!errors.consent} aria-describedby={describedBy('consent')} />
          You can use these details to contact me about this consultation.
        </label>
        <FieldError id="consent-error" message={errors.consent} />
      </div>

      {status.kind === 'error' && (
        <div role="alert" className="flex items-start gap-3 rounded-lg border border-danger/30 bg-danger-soft p-4 text-[15px] text-danger">
          <AlertCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <span>{status.message}</span>
        </div>
      )}

      <button type="submit" disabled={sending} className="button button-lg w-full disabled:cursor-wait disabled:opacity-70">
        {sending ? 'Sending your request…' : 'Request my free consultation'}
        {!sending && <ArrowRight aria-hidden="true" className="size-4" />}
      </button>
      <p className="sr-only" role="status">{sending ? 'Sending your request' : ''}</p>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm text-muted">
        <span className="inline-flex items-center gap-1.5"><Clock aria-hidden="true" className="size-4" />Free 20-minute call</span>
        <span className="inline-flex items-center gap-1.5"><CreditCard aria-hidden="true" className="size-4" />No payment details</span>
        <span className="inline-flex items-center gap-1.5"><Mail aria-hidden="true" className="size-4" />We confirm a time by email</span>
        <span className="inline-flex items-center gap-1.5"><ShieldCheck aria-hidden="true" className="size-4 text-ok" />Kept private</span>
      </div>
    </form>
  );
}
