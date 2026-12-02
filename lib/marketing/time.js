import { TIME_ZONE } from './config.js';

/** Local calendar parts for a moment, in the business's time zone. */
export function localParts(date = new Date(), timeZone = TIME_ZONE) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  return { day: `${parts.year}-${parts.month}-${parts.day}`, month: `${parts.year}-${parts.month}`, hour: Number(parts.hour) };
}

/** Days in the local month of `date` (used to spread the monthly cap over each day). */
export function daysInMonth(date = new Date(), timeZone = TIME_ZONE) {
  const [y, m] = localParts(date, timeZone).month.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}
