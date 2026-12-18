import { and, eq, sql } from 'drizzle-orm';
import path from 'node:path';
import { existsSync, unlinkSync } from 'node:fs';
import { ulid } from 'ulid';
import { attachments, autoReservedLog, budgets, expenseCategories, transactions, transactionCategories, timeBlocks } from '../../db/schema';
import { TaskService } from '../tasks/service';
import { DomainError } from '../time/errors';
import { localDate } from '../time/clock';
import { recordActivity } from '../habits/activity';
import { budgetInput, transactionInput } from './schemas';
import { categoryUsage, monthTotals, nextMonth, outcomeDonut } from './domain';
export class ExpenseService {
  constructor(public db: TaskService['db'], public now: () => Date = () => new Date(), public timezone = 'Asia/Jakarta') {}
  today() { return localDate(this.now().toISOString(), this.timezone); }
  month() { return this.today().slice(0, 7); }
  assertUnlocked(month: string) { if (month.slice(0, 7) < this.month()) throw new DomainError('MONTH_LOCKED', new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month.slice(0, 7)}-01T00:00:00Z`))); }
  categories() { return this.db.select().from(expenseCategories).orderBy(expenseCategories.sort_order).all(); }
  get(id: string, deleted = false) { const row = this.db.select().from(transactions).where(eq(transactions.id, id)).get(); if (!row || (!deleted && row.deleted_at)) throw new DomainError('NOT_FOUND', undefined, 404); return row; }
  list(trash = false) { const links = this.db.select().from(transactionCategories).all(); return this.db.select().from(transactions).all().filter(r => Boolean(r.deleted_at) === trash).map(r => ({ ...r, category_ids: links.filter(l => l.transaction_id === r.id).map(l => l.category_id), primary_category_id: links.find(l => l.transaction_id === r.id && l.is_primary)?.category_id })); }
  save(raw: unknown, id?: string) {
    const input = transactionInput.parse(raw);
    return this.db.transaction(() => {
      const existing = id ? this.get(id) : null;
      if (!existing) this.assertUnlocked(input.date); else if (existing.date !== input.date) { this.assertUnlocked(existing.date); this.assertUnlocked(input.date); }
      if (existing?.is_auto_reserved && input.flow !== 'reserved') throw new DomainError('INVALID_INPUT');
      new TaskService(this.db, this.now, this.timezone).references(input);
      if (input.time_block_id && !this.db.select().from(timeBlocks).where(eq(timeBlocks.id, input.time_block_id)).get()) throw new DomainError('NOT_FOUND', undefined, 404);
      const categories = this.categories(); for (const category of input.category_ids) if (!categories.some(c => c.id === category)) throw new DomainError('NOT_FOUND', undefined, 404);
      const { category_ids, primary_category_id, ...value } = input; const stamp = this.now().toISOString();
      const row = id ? this.db.update(transactions).set({ ...value, updated_at: stamp }).where(eq(transactions.id, id)).returning().get()! : this.db.insert(transactions).values({ ...value, id: ulid(), created_at: stamp, updated_at: stamp }).returning().get();
      this.db.delete(transactionCategories).where(eq(transactionCategories.transaction_id, row.id)).run(); for (const category_id of category_ids) this.db.insert(transactionCategories).values({ id: ulid(), transaction_id: row.id, category_id, is_primary: category_id === primary_category_id, created_at: stamp, updated_at: stamp }).run();
      if (existing?.auto_reserved_for_month && existing.amount_idr !== row.amount_idr) this.db.update(autoReservedLog).set({ amount_edited_by_user: true, updated_at: stamp }).where(eq(autoReservedLog.month, existing.auto_reserved_for_month)).run();
      if (!id) recordActivity(this.db, 'transaction_add', 'transaction', row.id, this.now, this.timezone);
      this.reconcile(); return this.list().find(r => r.id === row.id)!;
    }, { behavior: 'immediate' });
  }
  remove(id: string) { return this.db.transaction(() => { const row = this.get(id); this.assertUnlocked(row.date); const stamp = this.now().toISOString(); this.db.update(transactions).set({ deleted_at: stamp, updated_at: stamp }).where(eq(transactions.id, id)).run(); if (row.auto_reserved_for_month) this.db.update(autoReservedLog).set({ status: 'user_deleted', updated_at: stamp }).where(eq(autoReservedLog.month, row.auto_reserved_for_month)).run(); this.reconcile(); return { deleted: true }; }); }
  restore(id: string) { return this.db.transaction(() => { const row = this.get(id, true); this.assertUnlocked(row.date); this.db.update(transactions).set({ deleted_at: null, updated_at: this.now().toISOString() }).where(eq(transactions.id, id)).run(); this.reconcile(); return this.get(id); }); }
  purge(id: string) {
    return this.db.transaction(() => {
      const row = this.get(id, true); if (!row.deleted_at) throw new DomainError('INVALID_INPUT');
      const files = this.db.select().from(attachments).where(and(eq(attachments.entityType, 'transaction'), eq(attachments.entityId, id))).all();
      const database = this.db.all<{ name: string; file: string }>(sql`PRAGMA database_list`).find(d => d.name === 'main')?.file;
      for (const file of files) if (database && /^[0-9A-HJKMNP-TV-Z]{26}\.(png|jpg|webp|pdf)$/.test(file.filePath)) { const location = path.join(path.dirname(database), 'uploads', file.filePath); if (existsSync(location)) unlinkSync(location); }
      this.db.delete(attachments).where(and(eq(attachments.entityType, 'transaction'), eq(attachments.entityId, id))).run();
      this.db.delete(transactions).where(eq(transactions.id, id)).run(); return { deleted: true };
    });
  }
  maintenance() { this.db.transaction(() => { for (const row of this.list(true)) if (Date.parse(row.deleted_at!) <= this.now().getTime() - 30 * 86400000) this.purge(row.id); this.reconcile(); }, { behavior: 'immediate' }); }
  budget(category: string, month: string) { const rows = this.db.select().from(budgets).where(eq(budgets.category_id, category)).all(); return rows.find(b => b.year_month === month)?.amount_idr ?? rows.find(b => b.year_month === null && localDate(b.created_at, this.timezone).slice(0, 7) <= month)?.amount_idr ?? null; }
  saveBudget(raw: unknown) {
    const input = budgetInput.parse(raw);
    return this.db.transaction(() => {
      if (!this.categories().some(c => c.id === input.category_id)) throw new DomainError('NOT_FOUND', undefined, 404);
      if (input.year_month) this.assertUnlocked(input.year_month);
      const stamp = this.now().toISOString(); const rows = this.db.select().from(budgets).where(eq(budgets.category_id, input.category_id)).all(); const existing = rows.find(b => b.year_month === input.year_month);
      // Freeze old effective defaults before replacing the default. Explicit overrides always win.
      if (input.year_month === null && existing) {
        const firstTransaction = this.db.select().from(transactions).orderBy(transactions.date).get()?.date.slice(0, 7);
        let cursor = [existing.created_at.slice(0, 7), firstTransaction ?? this.month()].sort()[0];
        while (cursor < this.month()) { if (!rows.some(b => b.year_month === cursor)) this.db.insert(budgets).values({ id: ulid(), category_id: input.category_id, year_month: cursor, amount_idr: existing.amount_idr, created_at: stamp, updated_at: stamp }).run(); cursor = nextMonth(cursor); }
      }
      return existing ? this.db.update(budgets).set({ amount_idr: input.amount_idr, updated_at: stamp }).where(eq(budgets.id, existing.id)).returning().get() : this.db.insert(budgets).values({ ...input, id: ulid(), created_at: stamp, updated_at: stamp }).returning().get();
    }, { behavior: 'immediate' });
  }
  overview(month: string) { const rows = this.list(); return { ...monthTotals(rows, month), donut: outcomeDonut(rows, month), budgets: this.categories().map(c => ({ ...c, ...categoryUsage(rows, month, c.id, this.budget(c.id, month)) })) }; }
  reconcile() {
    return this.db.transaction(() => {
      const all = this.db.select().from(transactions).all(); const first = all.filter(t => !t.is_auto_reserved).map(t => t.date.slice(0, 7)).sort()[0]; if (!first) return;
      const savings = this.categories().find(c => c.name === 'Savings'); if (!savings) throw new DomainError('INVALID_INPUT');
      for (let month = first; month < this.month(); month = nextMonth(month)) {
        const log = this.db.select().from(autoReservedLog).where(eq(autoReservedLog.month, month)).get(); if (log?.status === 'user_deleted' || log?.amount_edited_by_user) continue;
        const amount = monthTotals(this.db.select().from(transactions).all(), month).available; const stamp = this.now().toISOString(); const existing = this.db.select().from(transactions).where(eq(transactions.auto_reserved_for_month, month)).get();
        this.db.insert(autoReservedLog).values({ month, status: amount > 0 ? 'active' : 'skipped', created_at: stamp, updated_at: stamp }).onConflictDoUpdate({ target: autoReservedLog.month, set: { status: amount > 0 ? 'active' : 'skipped', updated_at: stamp } }).run();
        if (amount <= 0) { if (existing) this.db.delete(transactions).where(eq(transactions.id, existing.id)).run(); continue; }
        if (existing) this.db.update(transactions).set({ amount_idr: amount, updated_at: stamp }).where(eq(transactions.id, existing.id)).run();
        else { const id = ulid(); this.db.insert(transactions).values({ id, name: `Reserved ${month}`, date: `${nextMonth(month)}-01`, flow: 'reserved', amount_idr: amount, is_auto_reserved: true, auto_reserved_for_month: month, created_at: stamp, updated_at: stamp }).run(); this.db.insert(transactionCategories).values({ id: ulid(), transaction_id: id, category_id: savings.id, is_primary: true, created_at: stamp, updated_at: stamp }).run(); }
      }
    }, { behavior: 'immediate' });
  }
}
