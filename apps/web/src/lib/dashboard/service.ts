import { and, eq, gte, lt, isNull, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { areas, projects, resources, tasks, journalEntries, settings, tags, tagCategories, timeBlocks, timeRules, transactions, transactionCategories, budgets, expenseCategories } from '../../db/schema';
import { calendarOperations } from '../api/handlers';
import { HabitService } from '../habits/service';
import { StreakService } from '../streak/service';
import { addDays, dayStart, localDate } from '../time/clock';
import { liveSummary } from '../time/aggregate';
import { evaluateRules } from '../time/rules';
import { habitWeekStart } from '../habits/domain';
import { monthTotals, outcomeDonut, categoryUsage } from '../expenses/domain';
import { defaultLayout, layoutSchema } from './layout';
export const widgets = ['para', 'habits', 'streak', 'journal', 'time', 'expenses', 'tasks', 'resources'] as const;
export const widgetInput = z.object({ widgets: z.object(Object.fromEntries(widgets.map(w => [w, z.boolean()])) as Record<typeof widgets[number], z.ZodBoolean>).strict(), layout: layoutSchema.optional() }).strict();
export function dashboardPreferences(raw?: unknown) {
  const r = calendarOperations().repo;
  if (raw !== undefined) { const value = widgetInput.parse(raw); const stamp = r.now().toISOString(); r.db.transaction(() => { for (const [key, data] of [['dashboard_widgets', value.widgets], ['dashboard_layout', value.layout]] as const) { if (data === undefined) continue; r.db.insert(settings).values({ key, value: data, createdAt: stamp, updatedAt: stamp }).onConflictDoUpdate({ target: settings.key, set: { value: data, updatedAt: stamp } }).run(); } }); }
  const stored = r.db.select().from(settings).where(eq(settings.key, 'dashboard_widgets')).get()?.value;
  const layout = layoutSchema.safeParse(r.db.select().from(settings).where(eq(settings.key, 'dashboard_layout')).get()?.value);
  return { layout: layout.success ? layout.data : defaultLayout, widgets: Object.fromEntries(widgets.map(w => [w, typeof stored === 'object' && stored !== null && w in stored ? (stored as Record<string, unknown>)[w] !== false : true])) as Record<typeof widgets[number], boolean> };
}
export function dashboardData() {
  const r = calendarOperations().repo;
  return r.db.transaction(() => {
    const now = r.now().toISOString(), context = r.context(), timezone = context.timezone ?? 'Asia/Jakarta', today = localDate(now, timezone), month = today.slice(0, 7);
    const config = Object.fromEntries(r.db.select().from(settings).all().map(s => [s.key, s.value]));
    const weekStart = typeof config.week_start === 'number' ? config.week_start : 0;
    const from = dayStart(habitWeekStart(today, weekStart), timezone), end = dayStart(addDays(today, 1), timezone);
    const blocks = r.db.select().from(timeBlocks).where(and(eq(timeBlocks.layer, 'actual'), lt(timeBlocks.start_at, end), gte(timeBlocks.end_at, from))).all();
    const tagRows = r.db.select().from(tags).all(), categories = r.db.select().from(tagCategories).all();
    const counts = (table: typeof projects | typeof areas | typeof resources, archived = false) => r.db.select({ n: sql<number>`count(*)` }).from(table).where(and(archived ? sql`${table.archived_at} IS NOT NULL` : isNull(table.archived_at), table === resources ? isNull(resources.deleted_at) : undefined)).get()!.n;
    const financeRows = r.db.select().from(transactions).where(and(gte(transactions.date, `${month}-01`), lt(transactions.date, addDays(`${month}-01`, 32).slice(0, 7) + '-01'), isNull(transactions.deleted_at))).all();
    const primary = r.db.select().from(transactionCategories).where(eq(transactionCategories.is_primary, true)).all();
    const finance = financeRows.map(t => ({ ...t, primary_category_id: primary.find(p => p.transaction_id === t.id)?.category_id }));
    const budgetRows = r.db.select().from(budgets).where(or(eq(budgets.year_month, month), isNull(budgets.year_month))).all();
    const expenseCats = r.db.select().from(expenseCategories).all();
    const budgetUsage = expenseCats.map(c => { const budget = budgetRows.find(b => b.category_id === c.id && b.year_month === month) ?? budgetRows.find(b => b.category_id === c.id && b.year_month === null && localDate(b.created_at, timezone).slice(0, 7) <= month); return { ...c, ...categoryUsage(finance, month, c.id, budget?.amount_idr ?? null) }; });
    const openTasks = and(isNull(tasks.deleted_at), isNull(tasks.archived_at), sql`${tasks.status} NOT IN ('completed','canceled')`);
    const taskCounts = { overdue: r.db.select({ n: sql<number>`count(*)` }).from(tasks).where(and(openTasks, lt(tasks.due_date, today))).get()!.n, today: r.db.select({ n: sql<number>`count(*)` }).from(tasks).where(and(openTasks, gte(tasks.due_date, today), lt(tasks.due_date, addDays(today, 1)))).get()!.n, upcoming: r.db.select({ n: sql<number>`count(*)` }).from(tasks).where(and(openTasks, gte(tasks.due_date, addDays(today, 1)))).get()!.n };
    const habit = new HabitService(r.db, r.now, timezone).range(today, today);
    return { now, today, timezone, ...dashboardPreferences(), para: { projects: counts(projects), areas: counts(areas), resources: counts(resources), archives: counts(projects, true) + counts(areas, true) + counts(resources, true) },
      habits: { definitions: habit.habits, ...habit.days[0] }, streak: new StreakService(r.db, r.now, timezone).advance(),
      journal: r.db.select().from(journalEntries).where(and(eq(journalEntries.date, today), isNull(journalEntries.deleted_at))).get() ?? null,
      time: { ...liveSummary(blocks, tagRows, categories, String(config.sleep_tag_id ?? ''), context, config.waste_counts_untracked === true), blocks: blocks.filter(b => b.end_at > dayStart(today, timezone)), tags: tagRows, categories, rules: evaluateRules(r.db.select().from(timeRules).all(), blocks, tagRows, today, context, weekStart) },
      expenses: { ...monthTotals(finance, month), donut: outcomeDonut(finance, month), categories: budgetUsage },
      tasks: { ...taskCounts, rows: r.db.select().from(tasks).where(openTasks).orderBy(sql`${tasks.due_date} IS NULL`, tasks.due_date).limit(5).all() },
      resources: { inbox: r.db.select({ n: sql<number>`count(*)` }).from(resources).where(and(isNull(resources.deleted_at), isNull(resources.archived_at), eq(resources.status, 'inbox'))).get()!.n, pinned: r.db.select({ n: sql<number>`count(*)` }).from(resources).where(and(isNull(resources.deleted_at), isNull(resources.archived_at), eq(resources.pinned, true))).get()!.n, rows: r.db.select().from(resources).where(and(isNull(resources.deleted_at), isNull(resources.archived_at), or(eq(resources.status, 'inbox'), eq(resources.pinned, true)))).limit(4).all() } };
  }, { behavior: 'immediate' });
}
