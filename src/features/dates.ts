import { strings } from '@/strings';

// Due dates are stored as Postgres `date` values ("2027-01-22"), without a time
// zone. They are read and written in the phone's local time, never through UTC.

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export function toDateString(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseDateString(value: string): Date {
  const match = DATE_PATTERN.exec(value);
  if (!match) throw new Error(`Invalid date string: ${value}`);
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

// "22.01.2027", the format of the date field.
export function formatFieldDate(value: string): string {
  const date = parseDateString(value);
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`;
}

// Whole calendar days, counted in UTC so a daylight saving change cannot shift the result.
function daysBetween(from: Date, to: Date): number {
  const fromDay = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const toDay = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((toDay - fromDay) / MS_PER_DAY);
}

// "Azi", "Mâine", "Ieri" or "22 ian.". The year is added only when it is not the current one.
export function formatDay(value: string, now: Date = new Date()): string {
  const date = parseDateString(value);
  const difference = daysBetween(now, date);
  if (difference === 0) return strings.dates.today;
  if (difference === 1) return strings.dates.tomorrow;
  if (difference === -1) return strings.dates.yesterday;

  const day = `${date.getDate()} ${strings.dates.months[date.getMonth()]}`;
  return date.getFullYear() === now.getFullYear() ? day : `${day} ${date.getFullYear()}`;
}
