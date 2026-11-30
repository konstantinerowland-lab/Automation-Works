/** Shared form pieces for the consultation and free-audit forms. */
import { AlertCircle } from 'lucide-react';

export const INDUSTRY_OPTIONS = [
  ['restaurants', 'Restaurant or takeout'], ['real-estate', 'Real estate'], ['engineering', 'Engineering'],
  ['logistics', 'Shipping & logistics'], ['construction', 'Construction or contracting'],
  ['home-services', 'Home services'], ['property-management', 'Property management'], ['accounting', 'Accounting'],
  ['salons', 'Salon or beauty'], ['fitness', 'Fitness studio'], ['auto-detailing', 'Auto detailing'], ['other', 'Another industry'],
] as const;


export const inputClass =
  'block w-full rounded-xl border-2 border-line bg-white px-4 py-3 text-[16px] text-ink placeholder:text-[#7b7468] focus-visible:border-ink focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange/30 aria-[invalid=true]:border-danger';

export function Label({ htmlFor, children, optional }: { htmlFor: string; children: string; optional?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold text-ink">
      {children} {optional && <span className="font-normal text-subtle">(optional)</span>}
    </label>
  );
}

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 flex items-center gap-1.5 text-sm text-danger">
      <AlertCircle aria-hidden="true" className="size-4 shrink-0" />{message}
    </p>
  );
}

