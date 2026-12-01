/**
 * Free website & automation audit request. Uses the same private backend as the
 * consultation form (/api/consultations/): the request is saved to Blob storage and
 * emailed to sales. Audit-specific answers are folded into the `challenge` field, and
 * `package` is "Free website & automation audit" so the email subject says so.
 */
import { useEffect, useState, type ComponentProps } from 'react';
import { AlertCircle, ArrowRight, Clock, CreditCard, ShieldCheck } from 'lucide-react';
import { inputClass, Label, FieldError, INDUSTRY_OPTIONS } from './form-ui';

const FOCUS = ['Website', 'Social media', 'Inquiries & follow-up', 'Admin & workflows'] as const;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VIDEO_CODE = /^V[A-Z0-9]{5}$/;
type Field = 'name' | 'email' | 'business' | 'industry' | 'focus' | 'consent';

/** The marketing video that sent this visitor, from the tracked link (?v=CODE). Kept for the visit. */
function useSourceVideo() {
  const [code, setCode] = useState('');
  useEffect(() => {
    try {
      const fromUrl = new URLSearchParams(window.location.search).get('v') || '';
      if (VIDEO_CODE.test(fromUrl)) sessionStorage.setItem('aw_source_video', fromUrl);
      const saved = sessionStorage.getItem('aw_source_video') || '';
      if (VIDEO_CODE.test(saved)) setCode(saved);
    } catch {
      /* storage blocked: attribution is optional */
    }
  }, []);
  return code;
}

export default function AuditForm() {
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const sourceVideo = useSourceVideo();

  const onSubmit: NonNullable<ComponentProps<'form'>['onSubmit']> = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const get = (k: string) => String(data.get(k) ?? '').trim();
    const focus = data.getAll('focus').map(String);
    const e: Partial<Record<Field, string>> = {};
    if (!get('name')) e.name = 'Please enter your name.';
    if (!get('email')) e.email = 'Please enter your work email.';
    else if (!EMAIL.test(get('email'))) e.email = 'Please enter a valid email address, like you@yourbusiness.com.';
    if (!get('business')) e.business = 'Please enter your business name.';
    if (!get('industry')) e.industry = 'Please choose your industry.';
    if (!focus.length) e.focus = 'Pick at least one area to look at.';
    if (data.get('consent') !== 'on') e.consent = 'Please confirm we can contact you about your audit.';
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) {
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    const challenge = [
      'FREE AUDIT REQUEST',
      `Website: ${get('website') || 'Not given'}`,
      `Social media: ${get('social') || 'Not given'}`,
      `Look at: ${focus.join(', ')}`,
      '',
      get('notes') ? `Notes: ${get('notes')}` : 'Notes: none',
    ].join('\n').slice(0, 3000);

    setSending(true);
    setError('');
    try {
      const response = await fetch('/api/consultations/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: get('name'), email: get('email'), business: get('business'), industry: get('industry'),
          package: 'Free website & automation audit', budget: '', availability: '', challenge,
          consent: true, website_url: String(data.get('website_url') ?? ''),
          ...(sourceVideo ? { source_video: sourceVideo } : {}),
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'We couldn’t save your request. Please try again.');
      const qs = new URLSearchParams({ ref: String(result.reference || ''), name: get('name').split(' ')[0], type: 'audit' });
      window.location.assign(`/thank-you/?${qs}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send. Please try again.');
      setSending(false);
    }
  };

  const by = (f: Field) => (errors[f] ? `${f}-error` : undefined);

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6 rounded-[28px] bg-paper p-5 text-ink shadow-2xl shadow-black/10 sm:p-9" aria-describedby="audit-intro">
      <p id="audit-intro" className="text-sm text-muted">All fields are required unless marked optional.</p>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="af-name">Your name</Label>
          <input id="af-name" name="name" maxLength={100} autoComplete="name" className={inputClass} aria-invalid={!!errors.name} aria-describedby={by('name')} />
          <FieldError id="name-error" message={errors.name} />
        </div>
        <div>
          <Label htmlFor="af-email">Work email</Label>
          <input id="af-email" name="email" type="email" maxLength={254} autoComplete="email" inputMode="email" placeholder="you@yourbusiness.com" className={inputClass} aria-invalid={!!errors.email} aria-describedby={by('email')} />
          <FieldError id="email-error" message={errors.email} />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="af-business">Business name</Label>
          <input id="af-business" name="business" maxLength={150} autoComplete="organization" className={inputClass} aria-invalid={!!errors.business} aria-describedby={by('business')} />
          <FieldError id="business-error" message={errors.business} />
        </div>
        <div>
          <Label htmlFor="af-industry">Industry</Label>
          <select id="af-industry" name="industry" defaultValue="" className={inputClass} aria-invalid={!!errors.industry} aria-describedby={by('industry')}>
            <option value="" disabled>Choose your industry</option>
            {INDUSTRY_OPTIONS.map(([, label]) => <option key={label} value={label}>{label}</option>)}
          </select>
          <FieldError id="industry-error" message={errors.industry} />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="af-website" optional>Your website</Label>
          <input id="af-website" name="website" maxLength={300} inputMode="url" placeholder="yourbusiness.com" className={inputClass} />
        </div>
        <div>
          <Label htmlFor="af-social" optional>Social media pages</Label>
          <input id="af-social" name="social" maxLength={300} placeholder="@yourbusiness on Instagram, Facebook…" className={inputClass} />
        </div>
      </div>

      <fieldset aria-describedby={by('focus')}>
        <legend className="mb-2 text-sm font-semibold text-ink">What should we look at?</legend>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {FOCUS.map((f) => (
            <label key={f} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-2 border-line bg-white px-4 py-3 text-[15px] font-medium transition has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-ivory has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-orange/30">
              <input type="checkbox" name="focus" value={f} defaultChecked={f === 'Website'} className="size-4 accent-[#ff5b1f]" />
              {f}
            </label>
          ))}
        </div>
        <FieldError id="focus-error" message={errors.focus} />
      </fieldset>

      <div>
        <Label htmlFor="af-notes" optional>Anything we should know?</Label>
        <textarea id="af-notes" name="notes" rows={3} maxLength={2000} placeholder="e.g. we get lots of website visits but few inquiries" className={inputClass} />
      </div>

      <div className="hidden" aria-hidden="true">
        <label htmlFor="af-hp">Leave this field empty</label>
        <input id="af-hp" name="website_url" tabIndex={-1} autoComplete="off" />
      </div>

      <div>
        <label className="flex cursor-pointer items-start gap-3 text-[15px] text-ink">
          <input type="checkbox" name="consent" className="mt-1 size-4 shrink-0 accent-[#ff5b1f]" aria-invalid={!!errors.consent} aria-describedby={by('consent')} />
          You can use these details to contact me about my free audit.
        </label>
        <FieldError id="consent-error" message={errors.consent} />
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-3 rounded-lg border border-danger/30 bg-danger-soft p-4 text-[15px] text-danger">
          <AlertCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0" /><span>{error}</span>
        </div>
      )}

      <button type="submit" disabled={sending} className="button button-lg w-full disabled:cursor-wait disabled:opacity-70">
        {sending ? 'Sending your request…' : 'Get my free audit'}
        {!sending && <ArrowRight aria-hidden="true" className="size-4" />}
      </button>
      <p className="sr-only" role="status">{sending ? 'Sending your request' : ''}</p>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line pt-4 text-sm text-muted">
        <span className="inline-flex items-center gap-1.5"><Clock aria-hidden="true" className="size-4" />No call required</span>
        <span className="inline-flex items-center gap-1.5"><CreditCard aria-hidden="true" className="size-4" />No payment details</span>
        <span className="inline-flex items-center gap-1.5"><ShieldCheck aria-hidden="true" className="size-4 text-ok" />Kept private</span>
      </div>
    </form>
  );
}
