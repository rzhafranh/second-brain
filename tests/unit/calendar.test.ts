import { expect, test } from 'vitest';
import { actualGaps, calendarDates, dayGeometry, dragRange, minuteInstant, navigateDate } from '../../apps/web/src/lib/time/calendar';
import { localToUtc } from '../../apps/web/src/lib/time/clock';
const tz = 'Asia/Jakarta', date = '2026-12-02';
const time = (minute: number) => minuteInstant(date, minute, tz);
test('calendar ranges, custom week start and month navigation', () => {
  expect(calendarDates(date, 'day')).toEqual([date]);
  expect(calendarDates(date, 'week')[0]).toBe('2026-11-30');
  expect(calendarDates(date, 'week', 6)[0]).toBe('2026-11-29');
  expect(calendarDates(date, 'month')).toHaveLength(42);
  expect(navigateDate('2026-01-31', 'month', 1)).toBe('2026-02-28');
});
test('drag clips neighbors and Actual cutoff, supports reverse direction', () => {
  const occupied = [{ id: 'a', tag_id: 'tag', layer: 'actual' as const, start_at: time(600), end_at: time(660) }];
  expect(dragRange(date, 540, 700, 'actual', occupied, time(900), tz)).toEqual({ start_at: time(540), end_at: time(600) });
  expect(dragRange(date, 700, 900, 'actual', occupied, time(746), tz)?.end_at).toBe(time(740));
  expect(dragRange(date, 750, 900, 'actual', [], time(746), tz)).toBeNull();
  expect(dragRange(date, 600, 540, 'plan', [], time(746), tz)).toEqual({ start_at: time(540), end_at: time(600) });
});
test('midnight coordinates and gaps clipped to now', () => {
  expect(time(1440)).toBe(localToUtc('2026-12-03T00:00'));
  const b = { id: '', tag_id: '', layer: 'actual' as const, start_at: time(1320), end_at: time(1440) };
  expect(dayGeometry(b, date, tz)).toEqual({ start: 1320, end: 1440 });
  expect(actualGaps(date, [], time(600), tz)).toEqual([{ start_at: time(0), end_at: time(600) }]);
});
