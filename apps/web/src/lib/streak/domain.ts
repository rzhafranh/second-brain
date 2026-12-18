import { z } from 'zod';
import { addDays, dayStart } from '../time/clock';
export const conditionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('habits_done_count'), params: z.object({ n: z.number().int().min(1) }).strict() }).strict(),
  z.object({ type: z.literal('habits_specific'), params: z.object({ habit_ids: z.array(z.ulid()).min(1) }).strict() }).strict(),
  z.object({ type: z.literal('transaction_min1'), params: z.object({}).strict() }).strict(),
  z.object({ type: z.literal('journal_saved'), params: z.object({}).strict() }).strict(),
  z.object({ type: z.literal('actual_minutes_tags'), params: z.object({ n: z.number().min(1), tag_ids: z.array(z.ulid()).min(1) }).strict() }).strict(),
  z.object({ type: z.literal('tasks_done_count'), params: z.object({ n: z.number().int().min(1) }).strict() }).strict(),
]);
export const presetInput = z.object({ name: z.string().trim().min(1).max(100), gate: z.enum(['and', 'or']), conditions: z.array(conditionSchema).min(1).max(30) }).strict();
export type Condition = z.infer<typeof conditionSchema>;
export type Rule = z.infer<typeof presetInput> & { id: string };
export interface Evidence { activity: boolean; habits: { habit_id: string; applicable: boolean; completed: boolean }[]; transaction: boolean; journal: boolean; actual: Record<string, number>; tasks: number }
export function qualifies(rule: Rule | null, evidence: Evidence) {
  if (!rule) return evidence.activity;
  const values = rule.conditions.map(c => {
    switch (c.type) {
      case 'habits_done_count': return evidence.habits.filter(h => h.applicable && h.completed).length >= c.params.n;
      case 'habits_specific': return c.params.habit_ids.every(id => evidence.habits.some(h => h.habit_id === id && h.applicable && h.completed));
      case 'transaction_min1': return evidence.transaction;
      case 'journal_saved': return evidence.journal;
      case 'actual_minutes_tags': return [...new Set(c.params.tag_ids)].reduce((n, id) => n + (evidence.actual[id] ?? 0), 0) >= c.params.n;
      case 'tasks_done_count': return evidence.tasks >= c.params.n;
    }
  });
  return rule.gate === 'and' ? values.every(Boolean) : values.some(Boolean);
}
export interface StreakState { current_count: number; best_count: number; status: 'active' | 'broken_recoverable' | 'reset'; last_counted_date: string | null; missed_date: string | null; recover_until: string | null }
export const initialState = (): StreakState => ({ current_count: 0, best_count: 0, status: 'reset', last_counted_date: null, missed_date: null, recover_until: null });
export function step(state: StreakState, day: string, qualified: boolean, ended: boolean, timezone: string): StreakState {
  const next = { ...state };
  if (qualified && next.last_counted_date !== day) {
    next.current_count = next.status === 'reset' ? 1 : next.current_count + 1;
    next.best_count = Math.max(next.best_count, next.current_count);
    next.status = 'active'; next.last_counted_date = day; next.missed_date = null; next.recover_until = null;
  } else if (!qualified && ended) {
    if (next.status === 'active' && next.current_count) { next.status = 'broken_recoverable'; next.missed_date = day; next.recover_until = dayStart(addDays(day, 2), timezone); }
    else if (next.status === 'broken_recoverable') { next.status = 'reset'; next.current_count = 0; next.missed_date = null; next.recover_until = null; }
  }
  return next;
}
