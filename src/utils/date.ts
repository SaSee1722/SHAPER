import type { ISODate, HHMM, EnergyPeriod } from '@/types';

const pad = (n: number) => String(n).padStart(2, '0');

export function toISODate(d: Date = new Date()): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function today(): ISODate {
  return toISODate(new Date());
}

export function parseISODate(date: ISODate): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(date: ISODate, days: number): ISODate {
  const d = parseISODate(date);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function weekday(date: ISODate): number {
  return parseISODate(date).getDay();
}

export function daysBetween(a: ISODate, b: ISODate): number {
  return Math.round((parseISODate(b).getTime() - parseISODate(a).getTime()) / 86_400_000);
}

export function dateRange(start: ISODate, end: ISODate): ISODate[] {
  const out: ISODate[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) out.push(d);
  return out;
}

export function isValidHHMM(v: unknown): v is HHMM {
  return typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
}

export function isValidISODate(v: unknown): v is ISODate {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(parseISODate(v).getTime());
}

/** Accepts '7', '7:30', '07:30', '7am', '7:30 pm', '19.30' and returns 'HH:MM' or null. */
export function normalizeTime(input: string | null | undefined): HHMM | null {
  if (!input) return null;
  const s = String(input).trim().toLowerCase().replace(/\s+/g, '');
  const m = s.match(/^(\d{1,2})(?:[:.](\d{2}))?(am|pm)?$/);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2] ?? 0);
  if (m[3] === 'pm' && h < 12) h += 12;
  if (m[3] === 'am' && h === 12) h = 0;
  if (h > 23 || min > 59) return null;
  return `${pad(h)}:${pad(min)}`;
}

export function toMinutes(t: HHMM): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

export function fromMinutes(total: number): HHMM {
  const t = ((Math.round(total) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
}

export function addMinutes(t: HHMM, minutes: number): HHMM {
  return fromMinutes(toMinutes(t) + minutes);
}

export function nowHHMM(): HHMM {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatTime(t: HHMM | null | undefined): string {
  if (!t) return 'Anytime';
  const [h, m] = t.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad(m)} ${suffix}`;
}

export function formatDuration(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export function formatLongDate(date: ISODate): string {
  return parseISODate(date).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
}

export function formatShortDate(date: ISODate): string {
  return parseISODate(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function weekdayShort(date: ISODate): string {
  return parseISODate(date).toLocaleDateString(undefined, { weekday: 'short' });
}

export function greetingFor(date = new Date()): string {
  const h = date.getHours();
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export const PERIOD_RANGES: Record<EnergyPeriod, [number, number]> = {
  early_morning: [5 * 60, 8 * 60],
  morning: [8 * 60, 12 * 60],
  afternoon: [12 * 60, 17 * 60],
  evening: [17 * 60, 21 * 60],
  night: [21 * 60, 24 * 60],
};

export function periodOf(t: HHMM): EnergyPeriod {
  const m = toMinutes(t);
  for (const [p, [a, b]] of Object.entries(PERIOD_RANGES) as [EnergyPeriod, [number, number]][]) {
    if (m >= a && m < b) return p;
  }
  return 'night';
}

export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
