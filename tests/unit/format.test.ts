import { expect, test } from 'vitest';
import { formatClock, formatDate, formatDuration, formatRupiah } from '../../apps/web/src/lib/format';
test('duration rounds at display boundary and never shows fractional minutes', () => { for (const [input, output] of [[0, '0m'], [45, '45m'], [60, '1j'], [190, '3j10m'], [984.0482, '16j24m'], [59.7, '1j']] as const) expect(formatDuration(input)).toBe(output); expect(formatDuration(NaN)).toBe('0m'); });
test('shared Indonesian currency date and clock formats', () => { expect(formatRupiah(1250000)).toBe('Rp 1.250.000'); expect(formatDate('2026-12-03')).toBe('03 Des 2026'); expect(formatDate('2026-12-02T18:00:00Z')).toBe('03 Des 2026'); expect(formatClock(420)).toBe('07.00'); expect(formatClock(1440)).toBe('24.00'); });
