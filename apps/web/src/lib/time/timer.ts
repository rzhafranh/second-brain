import { ms, snap } from './clock';
import type { Block, Context } from './types';
export function finishTimer(timer: { started_at: string; tag_id: string; task_id?: string | null; project_id?: string | null; area_id?: string | null; note?: string | null }, context: Context): Omit<Block, 'id'> | null {
  const start_at = snap(timer.started_at, 'nearest', context.timezone);
  const now = context.now().toISOString();
  let end_at = snap(now, 'nearest', context.timezone);
  if (ms(end_at) > ms(now)) end_at = snap(now, 'floor', context.timezone);
  return ms(end_at) <= ms(start_at) ? null : { layer: 'actual', tag_id: timer.tag_id, start_at, end_at, source: 'timer', task_id: timer.task_id, project_id: timer.project_id, area_id: timer.area_id, note: timer.note };
}
export function reminderCount(started: string, now: string, intervalMin = 60) { return Math.max(0, Math.floor((ms(now) - ms(started)) / (Math.max(1, intervalMin) * 60000))); }
export function pendingReminders(started: string, now: string, delivered: number, intervalMin = 60) { const count = reminderCount(started, now, intervalMin); return { count, pending: Math.max(0, count - delivered) }; }
