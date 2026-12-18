import { Temporal } from '@js-temporal/polyfill';
export type Flow = 'income' | 'outcome' | 'reserved';
export interface FinanceRow { date: string; flow: Flow; amount_idr: number; is_auto_reserved: boolean; deleted_at?: string | null; primary_category_id?: string }
export function nextMonth(month: string) { return Temporal.PlainYearMonth.from(month).add({ months: 1 }).toString(); }
export function monthTotals(rows: FinanceRow[], month: string) {
  const relevant = rows.filter(r => !r.deleted_at && r.date.startsWith(month));
  const sum = (flow: Flow, manual = false) => relevant.filter(r => r.flow === flow && (!manual || !r.is_auto_reserved)).reduce((s, r) => s + r.amount_idr, 0);
  const income = sum('income'), outcome = sum('outcome'), reserved_manual = sum('reserved', true), reserved = sum('reserved');
  return { income, outcome, reserved_manual, reserved, available: income - outcome - reserved_manual };
}
export function categoryUsage(rows: FinanceRow[], month: string, category: string, budget: number | null) {
  const used = rows.filter(r => !r.deleted_at && r.date.startsWith(month) && r.primary_category_id === category && r.flow !== 'income').reduce((s, r) => s + r.amount_idr, 0);
  const ratio = budget === null || budget === 0 ? null : used / budget;
  return { used, budget, ratio, indicator: budget !== null && used >= budget ? 'danger' as const : ratio !== null && ratio >= .8 ? 'warning' as const : 'normal' as const };
}
export function outcomeDonut(rows: FinanceRow[], month: string) { const totals = new Map<string, number>(); for (const row of rows) if (!row.deleted_at && row.date.startsWith(month) && row.flow === 'outcome' && row.primary_category_id) totals.set(row.primary_category_id, (totals.get(row.primary_category_id) ?? 0) + row.amount_idr); return [...totals].map(([category_id, amount_idr]) => ({ category_id, amount_idr })); }
