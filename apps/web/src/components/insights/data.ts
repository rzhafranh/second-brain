import { z } from 'zod';
import { api } from '../calendar/data';
const num = z.number().finite(), nullable = num.nullable(), record = z.record(z.string(), num);
export const stats = z.object({ tracked_min: num, untracked_min: num, productive_min: num, wasted_min: num, sleep_min: num, utilization: nullable, tag_min: record, category_min: record });
const item = z.object({ plan_min: num, actual_matched_min: num, pct: nullable, diff_min: num, polarity: z.string().optional(), kind: z.string().optional() });
const dailyPva = z.object({ per_tag: z.record(z.string(), item), per_category: z.record(z.string(), item), blocks_with_status: num, blocks_success: num, pct_blocks_success: nullable, avg_start_lateness_min: nullable, daily_score: nullable });
const period = z.object({ pva_per_tag: z.record(z.string(), z.object({ avg_pct: nullable, days_counted: num })), pva_per_category: z.record(z.string(), z.object({ avg_pct: nullable, days_counted: num })) });
export const correlation = z.object({ x: z.string(), y: z.string(), n: num, sufficient: z.boolean(), r_pearson: nullable, r_spearman: nullable, points: z.array(z.object({ date: z.string(), x: num, y: num })) });
const distribution = z.array(z.object({ name: z.string(), minutes: num, pct: nullable }));
const finance = z.object({ items: z.array(z.object({ month: z.string(), category_id: z.string(), name: z.string(), outcome: num, pct: nullable, used: num, budget: nullable, remaining: nullable })), trend: z.array(z.object({ month: z.string(), income: num, outcome: num, reserved: num })) });
const ruleItems = z.array(z.object({ rule_id: z.string(), subject: z.string(), rule: z.enum(['at_least', 'at_most']), target_min: num, period: z.string(), periods_met: num, results: z.record(z.string(), z.object({ minutes: num, met: z.boolean(), diff_min: num })) }));
const pvaData = z.object({ days: z.record(z.string(), dailyPva), weeks: z.record(z.string(), period), months: z.record(z.string(), period) });
export const schemas = {
  utilization: stats.extend({ top_time_sinks: z.array(z.object({ name: z.string(), minutes: num, weekday: num, hour: num })), previous: stats.nullable().optional() }),
  distribution: z.object({ items: distribution, previous: distribution.nullable().optional() }),
  daily: z.object({ days: z.record(z.string(), stats), previous: z.record(z.string(), stats).nullable().optional() }),
  heatmap: z.object({ cells: z.array(z.array(num).length(24)).length(7), previous: z.array(z.array(num)).nullable().optional() }),
  rules: z.object({ items: ruleItems, previous: ruleItems.nullable().optional() }),
  correlations: z.object({ items: z.array(correlation), previous: z.array(correlation).nullable().optional() }),
  insights: z.object({ items: z.array(z.object({ metric: z.string(), change: num, text: z.string() })) }),
  pva: pvaData.extend({ previous: pvaData.default({ days: {}, weeks: {}, months: {} }) }),
  expenses: finance.extend({ previous: finance.nullable().optional() }),
};
export async function loadInsights(query: string, group: string) {
  const [utilization, distribution, daily, heatmap, rules, correlations, insights, pva, expenses] = await Promise.all([
    api(`/api/analytics/utilization?${query}`, schemas.utilization), api(`/api/analytics/time-distribution?${query}&group_by=${group}`, schemas.distribution), api(`/api/analytics/daily-breakdown?${query}`, schemas.daily), api(`/api/analytics/heatmap?${query}`, schemas.heatmap), api(`/api/analytics/time-rules?${query}`, schemas.rules), api(`/api/analytics/correlations?${query}`, schemas.correlations), api(`/api/analytics/insights?${query}`, schemas.insights), api(`/api/analytics/plan-vs-actual?${query}`, schemas.pva), api(`/api/analytics/expenses?${query}`, schemas.expenses),
  ]);
  return { utilization, distribution, daily, heatmap, rules, correlations, insights, pva, expenses };
}
