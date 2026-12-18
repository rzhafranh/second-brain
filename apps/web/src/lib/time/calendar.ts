import { Temporal } from '@js-temporal/polyfill';
import { addDays, dayStart, instant, localDate, localToUtc, ms, snap } from './clock';
import { subtract } from './bulk';
import type { Block, Layer } from './types';
export type CalendarView = 'day' | 'week' | 'month';
export type CalendarLayer = Layer | 'realization';
export function calendarDates(date: string, view: CalendarView, weekStart = 0): string[] {
  const day = Temporal.PlainDate.from(date);
  const beginning = view === 'month' ? day.with({ day: 1 }) : day;
  const start = view === 'day' ? date : beginning.subtract({ days: (beginning.dayOfWeek - 1 - weekStart + 7) % 7 }).toString();
  const count = view === 'day' ? 1 : view === 'week' ? 7 : 42;
  return Array.from({ length: count }, (_, i) => addDays(start, i));
}
export function navigateDate(date: string, view: CalendarView, direction: number) {
  return Temporal.PlainDate.from(date).add(view === 'month' ? { months: direction } : { days: direction * (view === 'week' ? 7 : 1) }).toString();
}
export function minuteOfDay(value: string, timezone: string) { const z = instant(value).toZonedDateTimeISO(timezone); return z.hour * 60 + z.minute + z.second / 60; }
export function minuteInstant(date: string, minute: number, timezone: string) {
  const day = Temporal.PlainDate.from(date).add({ days: Math.floor(minute / 1440) }).toString();
  const remaining = ((minute % 1440) + 1440) % 1440;
  return localToUtc(`${day}T${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(remaining % 60).padStart(2, '0')}`, timezone);
}
export function localInput(value: string, timezone: string) { return instant(value).toZonedDateTimeISO(timezone).toPlainDateTime().toString({ smallestUnit: 'minute' }); }
export function dayGeometry(block: Block, date: string, timezone: string) {
  return { start: localDate(block.start_at, timezone) < date ? 0 : minuteOfDay(block.start_at, timezone), end: localDate(block.end_at, timezone) > date ? 1440 : minuteOfDay(block.end_at, timezone) };
}
export function dragRange(date: string, anchor: number, cursor: number, layer: Layer, blocks: readonly Block[], now: string, timezone: string) {
  const start = minuteInstant(date, Math.max(0, Math.min(anchor, cursor)), timezone);
  let end = minuteInstant(date, Math.min(1440, anchor === cursor ? anchor + 10 : Math.max(anchor, cursor)), timezone);
  if (layer === 'actual') { const boundary = snap(now, 'floor', timezone); if (ms(end) > ms(boundary)) end = boundary; }
  if (ms(end) <= ms(start)) return null;
  const anchorAt = minuteInstant(date, anchor, timezone);
  const parts = subtract({ start_at: start, end_at: end }, blocks.filter(b => b.layer === layer));
  const point = ms(anchorAt) - (cursor < anchor ? 1 : 0);
  return parts.find(part => ms(part.start_at) <= point && ms(part.end_at) > point) ?? null;
}
export function actualGaps(date: string, blocks: readonly Block[], now: string, timezone: string) {
  const start = dayStart(date, timezone), tomorrow = dayStart(addDays(date, 1), timezone);
  const end = ms(tomorrow) > ms(now) ? now : tomorrow;
  if (ms(start) >= ms(end)) return [];
  return subtract({ start_at: start, end_at: end }, blocks.filter(b => b.layer === 'actual'));
}
