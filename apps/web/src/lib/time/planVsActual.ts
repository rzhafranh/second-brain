import { duration } from './clock';
import { overlaps } from './blocks';
import type { Block, Category, Kind, Tag } from './types';
export const round4 = (value: number) => Number(value.toFixed(4));
export const polarity = (kind: Kind) => kind === 'productive' ? 'good' : kind === 'wasted' ? 'bad' : 'neutral';
interface Metric { plan_min: number; actual_matched_min: number; pct: number; diff_min: number }
export interface Pva {
  per_tag: Record<string, Metric & { polarity: string }>;
  per_category: Record<string, Metric & { kind: Kind }>;
  blocks_with_status: number; blocks_success: number; pct_blocks_success: number | null;
  avg_start_lateness_min: number | null; daily_score: number | null;
}
export function planVsActual(blocks: readonly Block[], tags: readonly Tag[], categories: readonly Category[]): Pva {
  const plans = blocks.filter(b => b.layer === 'plan'); const actuals = blocks.filter(b => b.layer === 'actual');
  const result: Pva = { per_tag: {}, per_category: {}, blocks_with_status: 0, blocks_success: 0, pct_blocks_success: null, avg_start_lateness_min: null, daily_score: null };
  const lateness: number[] = []; let goodPlan = 0; let goodMatched = 0;
  for (const tag of tags) {
    const category = categories.find(c => c.id === tag.category_id);
    if (!category) throw new Error('Missing category');
    const ps = plans.filter(b => b.tag_id === tag.id); if (!ps.length) continue;
    const matched = actuals.filter(a => a.tag_id === tag.id && ps.some(p => overlaps(a, p)));
    const plan = ps.reduce((sum, b) => sum + duration(b), 0), actual = matched.reduce((sum, b) => sum + duration(b), 0);
    result.per_tag[tag.name] = { plan_min: plan, actual_matched_min: actual, pct: round4(actual / plan), diff_min: actual - plan, polarity: polarity(category.kind) };
    const cat = result.per_category[category.name] ?? { plan_min: 0, actual_matched_min: 0, pct: 0, diff_min: 0, kind: category.kind };
    cat.plan_min += plan; cat.actual_matched_min += actual; cat.diff_min += actual - plan; cat.pct = round4(cat.actual_matched_min / cat.plan_min); result.per_category[category.name] = cat;
    if (category.kind === 'productive') { goodPlan += plan; goodMatched += actual; }
    for (const p of ps) {
      const matches = actuals.filter(a => a.tag_id === tag.id && overlaps(a, p));
      if (matches.length) lateness.push((Math.min(...matches.map(a => Date.parse(a.start_at))) - Date.parse(p.start_at)) / 60000);
      if (category.kind === 'productive' || category.kind === 'wasted') {
        result.blocks_with_status++;
        const minutes = matches.reduce((sum, a) => sum + duration(a), 0);
        if (category.kind === 'productive' ? minutes >= duration(p) : minutes <= duration(p)) result.blocks_success++;
      }
    }
  }
  result.pct_blocks_success = result.blocks_with_status ? round4(result.blocks_success / result.blocks_with_status) : null;
  result.avg_start_lateness_min = lateness.length ? Number((lateness.reduce((a, b) => a + b, 0) / lateness.length).toFixed(1)) : null;
  result.daily_score = goodPlan ? round4(goodMatched / goodPlan) : null;
  return result;
}
export function averagePva(days: readonly Pva[], group: 'per_tag' | 'per_category') {
  const values: Record<string, number[]> = {};
  for (const day of days) for (const [name, metric] of Object.entries(day[group])) (values[name] ??= []).push(metric.pct);
  return Object.fromEntries(Object.entries(values).map(([name, values]) => [name, { avg_pct: round4(values.reduce((a, b) => a + b, 0) / values.length), days_counted: values.length }]));
}
