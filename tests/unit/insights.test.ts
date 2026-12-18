import { expect, test } from 'vitest';
import { insightRange, pairsSchema, csv } from '../../apps/web/src/lib/insights/domain';
test('Insights presets exclude today and use complete inclusive days', () => {
  expect(insightRange('2026-12-04', '7')).toEqual({ from: '2026-11-27', to: '2026-12-03' });
  expect(insightRange('2026-12-04', 'yesterday')).toEqual({ from: '2026-12-03', to: '2026-12-03' });
  expect(insightRange('2026-12-04', '30')).toEqual({ from: '2026-11-04', to: '2026-12-03' });
  expect(insightRange('2026-12-04', 'month')).toEqual({ from: '2026-12-01', to: '2026-12-03' });
  expect(insightRange('2026-12-01', 'month')).toBeNull();
});
test('custom date range rejects today future reverse invalid and excessive periods', () => {
  for (const [from, to] of [['2026-12-01', '2026-12-04'], ['2026-12-03', '2026-12-01'], ['invalid', '2026-12-01'], ['2000-01-01', '2026-12-01']]) expect(insightRange('2026-12-04', 'custom', from, to)).toBeNull();
  expect(insightRange('2026-12-04', 'custom', '2026-11-01', '2026-12-01')).toEqual({ from: '2026-11-01', to: '2026-12-01' });
});
test('correlation pair input validates known metric syntax and caps stored pairs', () => { expect(pairsSchema.safeParse({ pairs: [{ x: 'mood', y: 'tasks_done' }] }).success).toBe(true); expect(pairsSchema.safeParse({ pairs: [{ x: 'sql:drop', y: 'mood' }] }).success).toBe(false); expect(pairsSchema.safeParse({ pairs: Array.from({ length: 31 }, () => ({ x: 'mood', y: 'tasks_done' })) }).success).toBe(false); });
test('CSV quotes Unicode values nested fields and mitigates spreadsheet formulas', () => { const text = csv([{ name: '=CMD()', value: 'a,"b"\n', detail: { minutes: 10 } }]); expect(text).toContain('"\'=CMD()"'); expect(text).toContain('"a,""b""\n"'); expect(text).toContain('minutes'); });
