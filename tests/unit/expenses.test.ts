import { afterEach, beforeEach, expect, test } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { connectDatabase } from '../../apps/web/src/db/connection';
import { seedTimeMapping } from '../../apps/web/src/db/seed';
import { ExpenseService } from '../../apps/web/src/lib/expenses/service';
import { autoReservedLog } from '../../apps/web/src/db/schema';
import { categoryUsage, monthTotals, outcomeDonut } from '../../apps/web/src/lib/expenses/domain';
import { proofMime, safeProofName } from '../../apps/web/src/lib/expenses/proof';
import sample from '../../Inputs/sample-data.json';
import expected from '../../Inputs/expected-stats.json';
let connection: ReturnType<typeof connectDatabase>, directory: string, service: ExpenseService, now: string;
beforeEach(() => { directory = mkdtempSync(path.join(process.env.LOCALAPPDATA!, 'Temp', 'opencode', 'expenses-')); connection = connectDatabase(path.join(directory, 'app.db')); migrate(connection.db, { migrationsFolder: path.resolve('apps/web/src/db/migrations') }); seedTimeMapping(connection.db); now = '2026-11-05T12:00:00.000Z'; service = new ExpenseService(connection.db, () => new Date(now)); });
afterEach(() => { connection.sqlite.close(); rmSync(directory, { recursive: true, force: true }); });
const category = (name = 'Shopping') => service.categories().find(c => c.name === name)!.id;
function create(flow: 'income' | 'outcome' | 'reserved', amount_idr: number, date = '2026-11-05') { const id = category(); return service.save({ name: flow, date, flow, amount_idr, category_ids: [id], primary_category_id: id }); }
function edit(row: ReturnType<typeof create>, patch: object) { const { name, date, flow, amount_idr, category_ids, primary_category_id, description, project_id, area_id, time_block_id } = row; return service.save({ name, date, flow, amount_idr, category_ids, primary_category_id, description, project_id, area_id, time_block_id, ...patch }, row.id); }
test('EX-01 usage includes manual Reserved and EX-02 donut only Outcome', () => { service.saveBudget({ category_id: category(), year_month: '2026-11', amount_idr: 500000 }); create('outcome', 300000); create('reserved', 100000); const o = service.overview('2026-11'); expect(o.budgets.find(c => c.id === category())).toMatchObject({ used: 400000, ratio: .8, indicator: 'warning' }); expect(o.donut).toEqual([{ category_id: category(), amount_idr: 300000 }]); });
test('EX-03 old month frozen default update preserves override and applies next month', () => { service.saveBudget({ category_id: category(), year_month: null, amount_idr: 2650000 }); service.saveBudget({ category_id: category(), year_month: '2026-12', amount_idr: 2850000 }); now = '2026-12-02T12:00:00.000Z'; service.saveBudget({ category_id: category(), year_month: null, amount_idr: 3000000 }); expect(service.budget(category(), '2026-11')).toBe(2650000); expect(service.budget(category(), '2026-12')).toBe(2850000); expect(service.budget(category(), '2027-01')).toBe(3000000); });
test('EX-04 default immediately current month EX-05 override only chosen month', () => { service.saveBudget({ category_id: category(), year_month: null, amount_idr: 2650000 }); now = '2026-12-02T12:00:00.000Z'; service.saveBudget({ category_id: category(), year_month: null, amount_idr: 3000000 }); expect(service.budget(category(), '2026-12')).toBe(3000000); service.saveBudget({ category_id: category(), year_month: '2026-12', amount_idr: 1000000 }); expect(service.budget(category(), '2027-01')).toBe(3000000); });
test('EX-06–10 locked create delete restore date changes and budget; EX-11 amount edit allowed', () => { const a = create('outcome', 100); const deleted = create('outcome', 200); service.remove(deleted.id); now = '2026-12-02T12:00:00.000Z'; expect(() => create('income', 100)).toThrowError(expect.objectContaining({ code: 'MONTH_LOCKED' })); expect(() => service.remove(a.id)).toThrow(); expect(() => service.restore(deleted.id)).toThrow(); expect(() => edit(a, { date: '2026-12-05' })).toThrow(); const b = create('income', 100, '2026-12-01'); expect(() => edit(b, { date: '2026-11-30' })).toThrow(); expect(() => service.saveBudget({ category_id: category(), year_month: '2026-11', amount_idr: 5 })).toThrow(); expect(edit(a, { amount_idr: 150 }).amount_idr).toBe(150); });
function november() { create('income', 6750000); const outcome = create('outcome', 5115500); create('reserved', 500000); now = '2026-12-02T12:00:00.000Z'; service.reconcile(); return outcome; }
test('EX-12 automatic Reserved date amount Savings; EX-15 recalculates', () => { const outcome = november(); const auto = service.list().find(r => r.is_auto_reserved)!; expect(auto).toMatchObject({ amount_idr: 1134500, date: '2026-12-01', primary_category_id: category('Savings') }); edit(outcome, { amount_idr: 5125500 }); expect(service.list().find(r => r.is_auto_reserved)!.amount_idr).toBe(1124500); });
test('EX-13 nonpositive skips then revives when positive', () => { create('income', 1000000); const o = create('outcome', 1200000); now = '2026-12-02T12:00:00.000Z'; service.reconcile(); expect(service.list().some(r => r.is_auto_reserved)).toBe(false); expect(connection.db.select().from(autoReservedLog).get()?.status).toBe('skipped'); edit(o, { amount_idr: 100 }); expect(service.list().find(r => r.is_auto_reserved)?.amount_idr).toBe(999900); });
test('EX-14 catch-up excludes automatic Reserved from later-month formula', () => { november(); create('income', 2000000, '2026-12-05'); now = '2027-01-05T12:00:00.000Z'; create('income', 3000000, '2027-01-05'); now = '2027-02-10T12:00:00.000Z'; service.reconcile(); expect(service.list().filter(r => r.is_auto_reserved).map(r => r.amount_idr)).toEqual([1134500, 2000000, 3000000]); });
test('EX-16 user deletion permanent opt-out EX-17 manually edited amount protected', () => { const outcome = november(); let auto = service.list().find(r => r.is_auto_reserved)!; auto = edit(auto, { amount_idr: 123 }); edit(outcome, { amount_idr: 100 }); expect(service.get(auto.id).amount_idr).toBe(123); service.remove(auto.id); service.reconcile(); expect(service.list().some(r => r.is_auto_reserved)).toBe(false); expect(connection.db.select().from(autoReservedLog).get()?.status).toBe('user_deleted'); });
test('EX-18 finance fixture parity: flows, every category, budget source and automatic Reserved', () => {
  const rows = sample.transactions.map(r => ({ ...r, flow: r.flow as 'income' | 'outcome' | 'reserved' }));
  for (const [month, finance] of Object.entries(expected.finance)) {
    const totals = monthTotals(rows, month);
    for (const [flow, value] of Object.entries(finance.flows)) expect(totals[flow as 'income' | 'outcome' | 'reserved']).toBe(value);
    expect(rows.filter(r => r.date.startsWith(month) && r.is_auto_reserved).map(r => r.amount_idr)).toEqual(finance.auto_reserved);
    expect(outcomeDonut(rows, month).reduce((s, c) => s + c.amount_idr, 0)).toBe(totals.outcome);
    for (const [name, value] of Object.entries(finance.categories)) {
      const id = sample.expense_categories.find(c => c.name === name)!.id;
      const override = sample.budgets.find(b => b.category_id === id && b.year_month === month), fallback = sample.budgets.find(b => b.category_id === id && b.year_month === null);
      const usage = categoryUsage(rows, month, id, override?.amount_idr ?? fallback?.amount_idr ?? null);
      expect(usage.used).toBe(value.used); expect(usage.budget).toBe(value.budget); expect(usage.ratio === null ? null : Number(usage.ratio.toFixed(4))).toBe(value.pct);
      expect(value.budget === null ? null : ({ normal: 'ok', warning: 'warning', danger: 'over' })[usage.indicator]).toBe(value.status);
      expect(override ? 'override' : fallback ? 'default' : null).toBe(value.budget_source);
      for (const flow of ['outcome', 'reserved'] as const) expect(rows.filter(r => r.date.startsWith(month) && r.primary_category_id === id && r.flow === flow).reduce((s, r) => s + r.amount_idr, 0)).toBe(value[flow]);
    }
  }
});
test('proof filenames sanitize Windows paths reserved names and forbidden characters', () => { expect(safeProofName('../../CON.pdf')).toBe('proof_CON.pdf'); expect(safeProofName('C:\\proof\\a:b?.pdf')).toBe('a_b_.pdf'); expect(safeProofName('NUL. ')).toBe('proof_NUL'); expect(proofMime(Buffer.from('<svg/>'))).toBeNull(); expect(proofMime(Buffer.from('%PDF-1.7'))).toBe('application/pdf'); });
test('primary category must belong to unique selected categories; rejected write is atomic', () => { const id = category(); expect(() => service.save({ name: 'bad', date: '2026-11-05', flow: 'outcome', amount_idr: 1, category_ids: [id], primary_category_id: category('Transport') })).toThrow(); expect(service.list()).toHaveLength(0); });
