import { Temporal } from '@js-temporal/polyfill';
export const DEFAULT_TZ = 'Asia/Jakarta';
export const instant = (value: string) => Temporal.Instant.from(value);
export const canonical = (value: string) => instant(value).toString({ smallestUnit: 'millisecond' });
export function localToUtc(value: string, timezone = DEFAULT_TZ) {
  return Temporal.PlainDateTime.from(value).toZonedDateTime(timezone, { disambiguation: 'reject' }).toInstant().toString({ smallestUnit: 'millisecond' });
}
export function localDate(value: string, timezone = DEFAULT_TZ) { return instant(value).toZonedDateTimeISO(timezone).toPlainDate().toString(); }
export function addDays(date: string, days: number) { return Temporal.PlainDate.from(date).add({ days }).toString(); }
export function dayStart(date: string, timezone = DEFAULT_TZ) { return Temporal.PlainDate.from(date).toZonedDateTime(timezone).toInstant().toString({ smallestUnit: 'millisecond' }); }
export function snap(value: string, mode: 'floor' | 'nearest' = 'nearest', timezone = DEFAULT_TZ) {
  const zoned = instant(value).toZonedDateTimeISO(timezone);
  return zoned.round({ smallestUnit: 'minute', roundingIncrement: 10, roundingMode: mode === 'floor' ? 'floor' : 'halfExpand' }).toInstant().toString({ smallestUnit: 'millisecond' });
}
export function boundaryLabel(value: string, timezone = DEFAULT_TZ) { const z = instant(value).toZonedDateTimeISO(timezone); return `${String(z.hour).padStart(2, '0')}.${String(z.minute).padStart(2, '0')}`; }
export const ms = (value: string) => instant(value).epochMilliseconds;
export const duration = (span: { start_at: string; end_at: string }) => (ms(span.end_at) - ms(span.start_at)) / 60000;
