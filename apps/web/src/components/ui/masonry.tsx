'use client';
import { Children, isValidElement, useEffect, useRef, useState, type ReactNode } from 'react';
export function Masonry({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null), [sizes, setSizes] = useState<number[]>([]);
  useEffect(() => { const root = ref.current; if (!root) return; const measure = () => { const next = Array.from(root.children).map(el => Math.ceil(el.firstElementChild?.getBoundingClientRect().height ?? 0)); setSizes(old => next.length === old.length && next.every((v, i) => v === old[i]) ? old : next); }; const observer = new ResizeObserver(measure); Array.from(root.children).forEach(el => { if (el.firstElementChild) observer.observe(el.firstElementChild); }); return () => observer.disconnect(); }, [children]);
  let left = 1, right = 1, column = 1;
  const cards: ReactNode[] = [];
  for (const [i, child] of Children.toArray(children).entries()) {
    const full = isValidElement<{ className?: string }>(child) && child.props.className?.includes('ui-grid-wide');
    const row = full ? Math.max(left, right) : column === 1 ? left : right, span = (sizes[i] ?? 480) + 16;
    cards.push(<div key={i} className="dashboard-slot" style={{ gridColumn: full ? '1 / -1' : column, gridRow: `${row} / span ${span}` }}>{child}</div>);
    if (full) { left = right = row + span; column = 1; } else { if (column === 1) left = row + span; else right = row + span; column = column === 1 ? 2 : 1; }
  }
  return <div className="dashboard-masonry insights-masonry" ref={ref}>{cards}</div>;
}
