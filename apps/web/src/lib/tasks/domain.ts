import { Temporal } from '@js-temporal/polyfill';
import { DomainError } from '../time/errors';
export interface TaskNode { id: string; parent_task_id: string | null; status: 'inbox' | 'in_progress' | 'hold' | 'completed' | 'canceled'; completed_at: string | null; deleted_at: string | null }
export function descendants<T extends TaskNode>(all: readonly T[], id: string, stopCanceled = false): T[] {
  const byParent = new Map<string, T[]>();
  for (const task of all) if (task.parent_task_id) { const items = byParent.get(task.parent_task_id) ?? []; items.push(task); byParent.set(task.parent_task_id, items); }
  const result: T[] = []; const seen = new Set<string>(); const stack = all.filter(t => t.id === id);
  while (stack.length) { const node = stack.pop()!; if (seen.has(node.id)) throw new DomainError('INVALID_INPUT'); seen.add(node.id); if (stopCanceled && node.status === 'canceled') continue; result.push(node); stack.push(...byParent.get(node.id) ?? []); }
  return result;
}
export function completionChanges<T extends TaskNode>(all: readonly T[], id: string, completed: boolean, now: string): T[] {
  return descendants(all.filter(t => !t.deleted_at), id, true).map(t => ({ ...t, status: completed ? 'completed' : 'inbox', completed_at: completed ? now : null }));
}
export function progress(all: readonly TaskNode[], id: string) {
  const children = descendants(all.filter(t => !t.deleted_at), id).filter(t => t.id !== id);
  return { total: children.length, completed: children.filter(t => t.status === 'completed').length, pct: children.length ? children.filter(t => t.status === 'completed').length / children.length : null };
}
export interface Recurrence { frequency: 'daily' | 'weekly'; weekdays: number[]; until: string | null }
export function occurrenceDates(start: string, rule: Recurrence, through: string) {
  const dates: string[] = []; const end = rule.until && rule.until < through ? rule.until : through;
  if (Temporal.PlainDate.from(start).until(Temporal.PlainDate.from(end)).days > 5000) throw new DomainError('INVALID_INPUT');
  for (let day = Temporal.PlainDate.from(start); day.toString() <= end; day = day.add({ days: 1 })) {
    if (rule.frequency === 'daily' || rule.weekdays.includes(day.dayOfWeek - 1)) dates.push(day.toString());
    if (dates.length > 5000) throw new DomainError('INVALID_INPUT');
  }
  return dates;
}
export function shiftDue(value: string | null, days: number): string | null { return value ? `${Temporal.PlainDate.from(value.slice(0, 10)).add({ days }).toString()}${value.slice(10)}` : null; }
export function dayDifference(from: string, to: string) { return Temporal.PlainDate.from(from.slice(0, 10)).until(Temporal.PlainDate.from(to.slice(0, 10))).days; }
export function horizon(date: string, months = 3) { return Temporal.PlainDate.from(date).add({ months }).toString(); }
