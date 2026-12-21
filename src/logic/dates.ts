// Dates are stored as "YYYY-MM-DD" strings in the user's local time.
// Strings like this sort correctly ("2026-12-01" < "2026-12-21"),
// so comparing two dates is just comparing two strings.

/** Today's date as "YYYY-MM-DD", in the user's own time zone. */
export function todayISO(now: Date = new Date()): string {
  // toISOString() would use UTC, which can give tomorrow's or yesterday's
  // date late at night, so we build the string from local parts instead.
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** True if the text is a real calendar date written as "YYYY-MM-DD". */
export function isValidISODate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const [year, month, day] = text.split('-').map(Number);
  // new Date() quietly "rolls over" bad dates (Feb 30 becomes Mar 2),
  // so we check the parts still match after converting.
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

/** Adds (or with a negative number, subtracts) whole days from a "YYYY-MM-DD" date. */
export function addDays(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  // Building the date from local parts avoids daylight-saving surprises.
  return todayISO(new Date(year, month - 1, day + days));
}

/** Shows a date the friendly way, e.g. "20 Dec 2026". */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** A short date for chart labels, e.g. "7 Dec". */
export function formatDayMonth(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/** Whole days from one "YYYY-MM-DD" date to another (later date minus earlier). */
export function daysBetween(from: string, to: string): number {
  const toTime = (iso: string) => {
    const [year, month, day] = iso.split('-').map(Number);
    return Date.UTC(year, month - 1, day); // UTC avoids daylight-saving hours
  };
  return Math.round((toTime(to) - toTime(from)) / 86_400_000); // ms in a day
}
