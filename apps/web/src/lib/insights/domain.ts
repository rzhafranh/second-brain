import { z } from 'zod';
import { addDays } from '../time/clock';
export const ranges = ['yesterday', '7', '30', 'month', 'custom'] as const;
export function insightRange(today: string, preset: typeof ranges[number], from?: string, to?: string) {
  const yesterday = addDays(today, -1);
  const end = preset === 'custom' ? to ?? yesterday : yesterday;
  const start = preset === 'custom' ? from ?? addDays(yesterday, -6) : preset === 'month' ? `${today.slice(0, 7)}-01` : addDays(yesterday, -(preset === 'yesterday' ? 0 : Number(preset) - 1));
  if (!z.iso.date().safeParse(start).success || !z.iso.date().safeParse(end).success || end > yesterday || start > end || (Date.parse(end) - Date.parse(start)) / 86400000 > 3660) return null;
  return { from: start, to: end };
}
export const metricSchema = z.string().regex(/^(mood|sleep_prev_night|productive_min|habit_progress|expenses|tasks_done|(?:tag|category):[0-9A-HJKMNP-TV-Z]{26})$/);
export const pairsSchema = z.object({ pairs: z.array(z.object({ x: metricSchema, y: metricSchema }).strict()).max(30) }).strict().refine(({ pairs }) => pairs.every(p => p.x !== p.y) && new Set(pairs.map(p => [p.x, p.y].sort().join('|'))).size === pairs.length, 'Pasangan harus berbeda dan unik.');
export function csv(rows: Record<string, unknown>[]) {
  const keys = [...new Set(rows.flatMap(r => Object.keys(r)))];
  const quote = (v: unknown) => { const text = typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v ?? ''); return `"${(/^[=+@\-\t\r]/.test(text) ? "'" : '') + text.replaceAll('"', '""')}"`; };
  return '\uFEFF' + [keys.map(quote).join(','), ...rows.map(r => keys.map(k => quote(r[k])).join(','))].join('\r\n');
}
