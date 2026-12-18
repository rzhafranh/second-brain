'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { WidgetLayout } from '@/lib/dashboard/layout';

// Independent column stacks; full-width cards begin below both stacks.
export function WidgetGrid({ layout, render }: { layout: WidgetLayout; render: (id: WidgetLayout[number]['id']) => ReactNode }) {
  const ref = useRef<HTMLDivElement>(null), [heights, setHeights] = useState<Record<string, number>>({});
  useEffect(() => {
    const root = ref.current; if (!root) return;
    const observer = new ResizeObserver(entries => setHeights(old => {
      const next = { ...old }; let changed = false;
      for (const entry of entries) { const id = (entry.target as HTMLElement).dataset.widget!; const height = Math.ceil(entry.target.getBoundingClientRect().height); if (next[id] !== height) { next[id] = height; changed = true; } }
      return changed ? next : old;
    }));
    root.querySelectorAll('[data-widget]').forEach(node => observer.observe(node)); return () => observer.disconnect();
  }, [layout]);
  let left = 1, right = 1, column = 1;
  const cards: ReactNode[] = [];
  for (const item of layout) {
    const content = render(item.id); if (!content) continue;
    const row = item.width === 'full' ? Math.max(left, right) : column === 1 ? left : right;
    const span = (heights[item.id] ?? 160) + 16;
    const col = item.width === 'full' ? '1 / -1' : String(column);
    if (item.width === 'full') { left = right = row + span; column = 1; } else { if (column === 1) left = row + span; else right = row + span; column = column === 1 ? 2 : 1; }
    cards.push(<div key={item.id} className="dashboard-slot" data-width={item.width} style={{ gridColumn: col, gridRow: `${row} / span ${span}` }}><div data-widget={item.id}>{content}</div></div>);
  }
  return <div className="dashboard-masonry" ref={ref}>{cards}</div>;
}
