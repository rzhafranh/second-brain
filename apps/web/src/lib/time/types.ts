export type Layer = 'plan' | 'actual';
export type Kind = 'productive' | 'maintenance' | 'rest' | 'wasted' | 'neutral';
export interface Interval { start_at: string; end_at: string }
export interface Block extends Interval {
  id: string; layer: Layer; tag_id: string;
  title?: string | null; note?: string | null;
  task_id?: string | null; project_id?: string | null; area_id?: string | null;
  split_group_id?: string | null; source?: 'manual' | 'timer' | 'template' | 'copy';
}
export interface Category { id: string; name: string; kind: Kind }
export interface Tag { id: string; name: string; category_id: string }
export interface Context { now: () => Date; timezone?: string; timer?: { started_at: string } | null }
export type IdFactory = () => string;
