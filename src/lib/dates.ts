/**
 * Calendar helpers. Dates are YYYY-MM-DD strings and months YYYY-MM strings.
 * "Today" follows the timezone chosen in Settings, not the phone's timezone.
 */

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const pad = (value: number) => String(value).padStart(2, '0');

export function isDateString(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/** Today's calendar date in the given IANA timezone (falls back to the phone's date). */
export function todayIn(timeZone?: string | null): string {
  const now = new Date();
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(now);
      const part = (type: string) => parts.find((p) => p.type === type)?.value;
      const year = part('year');
      const month = part('month');
      const day = part('day');
      if (year && month && day) return `${year}-${month}-${day}`;
    } catch {
      // Unknown timezone or missing Intl support: use the phone's date below.
    }
  }
  return toDateString(now);
}

export function currentMonthIn(timeZone?: string | null): string {
  return todayIn(timeZone).slice(0, 7);
}

/** Shifts a YYYY-MM month by `delta` months. */
export function addMonths(month: string, delta: number): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const index = year * 12 + (monthNumber - 1) + delta;
  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`;
}

/** "2026-12" -> "December 2026" (or "Dec 2026" when short). */
export function formatMonth(month: string, short = false): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const name = MONTHS[monthNumber - 1] ?? month;
  return `${short ? name.slice(0, 3) : name} ${year}`;
}

/** "2026-12-05" -> "5 Dec 2026". Accepts longer timestamps by reading the date part. */
export function formatDate(date: string | null | undefined): string {
  if (!date) return '';
  const value = date.slice(0, 10);
  if (!isDateString(value)) return date;
  const [year, month, day] = value.split('-').map(Number);
  return `${day} ${MONTHS[month - 1].slice(0, 3)} ${year}`;
}

/** Local noon on the given calendar date, so pickers never shift it across a day boundary. */
export function parseDate(date: string): Date {
  const [year, month, day] = date.slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

export function toDateString(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Reads the calendar-date part of an API value that may carry a time. */
export function dateOnly(value: string | null | undefined): string | null {
  return value ? value.slice(0, 10) : null;
}
