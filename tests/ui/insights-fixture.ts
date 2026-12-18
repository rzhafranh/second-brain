import type { Page } from '@playwright/test';
import golden from '../../Inputs/expected-stats.json' with { type: 'json' };
export async function mockAnalytics(page: Page) {
  const day = golden.days['2026-11-02'];
  const days = Object.fromEntries(Array.from({ length: 7 }, (_, i) => [`2026-11-${String(i + 2).padStart(2, '0')}`, day]));
  const points = Array.from({ length: 9 }, (_, i) => ({ date: `2026-11-${String(i + 2).padStart(2, '0')}`, x: i + 1, y: 30 + i * 10 }));
  const fixtures = {
    'utilization': { ...day, top_time_sinks: [{ name: 'Scroll/Terbuang', minutes: 350, weekday: 1, hour: 21 }], previous: day },
    'time-distribution': { items: Object.entries(day.tag_min).map(([name, minutes]) => ({ name, minutes, pct: minutes / day.tracked_min })), previous: [] },
    'daily-breakdown': { days, previous: days },
    'heatmap': { cells: Array.from({ length: 7 }, (_, d) => Array.from({ length: 24 }, (_, h) => (d * 17 + h * 13) % 120)) },
    'time-rules': { items: [{ rule_id: 'r1', subject: 'Deep Work', rule: 'at_least', target_min: 240, period: 'day', periods_met: 1, results: { '2026-11-02': { minutes: 250, met: true, diff_min: 10 }, '2026-11-03': { minutes: 120, met: false, diff_min: -120 } } }] },
    'correlations': { items: [{ x: 'mood', y: 'productive_min', n: 9, sufficient: true, r_pearson: 0.65, r_spearman: 0.6, points }, { x: 'mood', y: 'sleep_prev_night', n: 3, sufficient: false, r_pearson: null, r_spearman: null, points: [] }] },
    'insights': { items: [{ metric: 'Scroll/Terbuang', change: .35, text: 'Scroll/Terbuang naik 35% dibanding periode sebelumnya.' }] },
    'plan-vs-actual': { days: Object.fromEntries(Object.keys(days).map(date => [date, day.plan_vs_actual])), weeks: { '2026-11-02': { pva_per_tag: { 'Deep Work': { avg_pct: 1.04, days_counted: 7 } }, pva_per_category: { 'Istirahat': { avg_pct: .6, days_counted: 6 } } } }, months: { '2026-11': { pva_per_tag: {}, pva_per_category: { 'Istirahat': { avg_pct: .6, days_counted: 6 } } } } },
    'expenses': { items: [{ month: '2026-11', category_id: 'a', name: 'Food & Drinks', outcome: 450000, pct: .75, used: 450000, budget: 600000, remaining: 150000 }, { month: '2026-11', category_id: 'b', name: 'Transport', outcome: 150000, pct: .25, used: 150000, budget: null, remaining: null }], trend: [{ month: '2026-11', income: 5000000, outcome: 600000, reserved: 1000000 }] },
  };
  await page.route('**/api/analytics/**', route => { const endpoint = new URL(route.request().url()).pathname.split('/').pop() as keyof typeof fixtures; return route.fulfill({ json: fixtures[endpoint] ?? {} }); });
}
