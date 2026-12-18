'use client';
import Link from 'next/link';
import { Children, isValidElement, type ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { z } from 'zod';
import { api } from '../calendar/data';
import { SectionCard, EmptyState, ListRow, Badge, Skeleton, Toolbar } from '../ui/layout';
import { Button } from '../ui/button';
import { Toast } from '../ui/controls';
import { TimerControl } from '../calendar/timer-control';
import { formatDate, formatDuration, formatRupiah } from '@/lib/format';
import { dayStart, ms } from '@/lib/time/clock';
import type { dashboardData } from '@/lib/dashboard/service';
import { WidgetGrid as MasonryGrid } from './widget-grid';
type Data = ReturnType<typeof dashboardData>;
function WidgetGrid({ children, layout }: { children: ReactNode; layout: Data['layout'] }) {
  const cards = Children.toArray(children);
  return <MasonryGrid layout={layout} render={id => cards.find(child => isValidElement(child) && String(child.key).split('$').pop() === id)} />;
}
export async function loadDashboard(): Promise<Data> { return api('/api/dashboard', z.custom<Data>(v => Boolean(v && typeof v === 'object' && 'today' in v && 'streak' in v))); }
export function Dashboard() {
  const t = useTranslations('dashboardUI');
  const query = useQuery({ queryKey: ['dashboard'], queryFn: loadDashboard, refetchInterval: 15000 });
  const [seconds, setSeconds] = useState(0);
  useEffect(() => { const timer = setInterval(() => setSeconds(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const [error, setError] = useState(''); const d = query.data;
  const all = (href: string) => <Link className="ui-link" href={href}>{t('all')}</Link>;
  const empty = (key: string) => <EmptyState title={t(key)} />;
  if (!d) return <div className="dashboard-grid" aria-label={t('loading')}>{query.isError ? <EmptyState title={t('failed')} action={<Button onClick={() => void query.refetch()}>{t('retry')}</Button>} /> : Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className={`dashboard-skeleton ${i === 0 ? 'dashboard-wide' : ''}`} />)}</div>;
  const recover = d.streak.recover_until ? Math.max(0, Math.ceil((ms(d.streak.recover_until) - ms(d.now) - Math.max(0, seconds - query.dataUpdatedAt)) / 1000)) : 0;
  const countdown = `${String(Math.floor(recover / 3600)).padStart(2, '0')}:${String(Math.floor(recover / 60) % 60).padStart(2, '0')}:${String(recover % 60).padStart(2, '0')}`;
  const card = (key: keyof Data['widgets'], title: string, href: string, children: React.ReactNode, wide = false) => d.widgets[key] ? <SectionCard key={key} title={t(title)} action={all(href)} className={`dashboard-widget-${key}${wide ? ' dashboard-wide' : ''}`}>{children}</SectionCard> : null;
  async function completeTask(id: string) { try { await api(`/api/tasks?id=${id}`, z.unknown(), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ complete: true }) }); await query.refetch(); } catch { setError(t('failed')); } }
  return <div className="ui-page-stack"><Toolbar left={<span className="muted">{t('greeting')}</span>} center={<span className="tabular">{formatDate(d.today)}</span>} />
    <WidgetGrid layout={d.layout}>
      {card('para', 'para', '/para', <div className="ui-metric-grid">{(['projects', 'areas', 'resources', 'archives'] as const).map(key => <Link className="ui-metric" key={key} href={key === 'resources' ? '/resources' : `/para?tab=${key}`}><span>{t(key)}</span><strong>{d.para[key]}</strong></Link>)}</div>, true)}
      {card('habits', 'habits', '/habits', <><div className="ui-progress-label"><span>{t('habitProgress', { done: d.habits.done, total: d.habits.total })}</span><strong>{d.habits.percent}%</strong></div><progress className="ui-progress" aria-label={t('habits')} max={100} value={d.habits.percent} />{d.habits.rows.filter(h => h.applicable).map(h => { const def = d.habits.definitions.find(x => x.id === h.habit_id)!; return <ListRow key={h.habit_id} name={def.name} marker={<span aria-label={t(h.completed ? 'done' : 'pending')}>{h.completed ? '✓' : '○'}</span>} meta={def.type === 'check' ? t(h.completed ? 'done' : 'pending') : `${def.type === 'duration' ? formatDuration(h.value) : new Intl.NumberFormat('id-ID').format(h.value)} / ${def.type === 'duration' ? formatDuration(def.target_value ?? 0) : new Intl.NumberFormat('id-ID').format(def.target_value ?? 0)}`} />; })}{!d.habits.total && empty('emptyHabits')}</>)}
      {card('streak', 'streak', '/settings?tab=streak', <div className="ui-page-stack"><strong className="dashboard-count tabular">{t('days', { n: d.streak.current_count })}</strong><Badge>{t(d.streak.status)}</Badge><p>{t('best', { n: d.streak.best_count })}</p><p className="muted">{d.streak.rule?.name ?? t('defaultRule')}</p>{d.streak.status === 'broken_recoverable' && <p role="status">{t('recover')} <strong className="tabular">{countdown}</strong></p>}</div>)}
      {card('journal', 'journal', '/journal', d.journal ? <div className="ui-page-stack"><Badge>{d.journal.mood || t('pending')}</Badge><p>{d.journal.title || t('journalDraft')}</p><Link className="ui-link" href="/journal">{t('continue')}</Link></div> : <EmptyState title={t('emptyJournal')} action={<Link className="ui-link" href="/journal">{t('write')}</Link>} />)}
      {card('time', 'time', '/calendar', <><div className="ui-strip-labels"><span>00</span><span>12</span><span>24</span></div><div className="ui-time-strip" role="img" aria-label={t('tracked', { value: formatDuration(d.time.tracked_min) })}>{d.time.blocks.map(b => { const tag = d.time.tags.find(t => t.id === b.tag_id), start = dayStart(d.today, d.timezone); const left = Math.max(0, (ms(b.start_at) - ms(start)) / 864000), width = Math.max(0, (Math.min(ms(b.end_at), ms(d.now)) - Math.max(ms(b.start_at), ms(start))) / 864000); return <span key={b.id} style={{ left: `${left}%`, width: `${width}%`, backgroundColor: tag?.color }} title={`${tag?.name} · ${formatDuration(width * 14.4)}`} />; })}</div>{!d.time.tracked_min && empty('emptyTime')}<p className="tabular">{t('tracked', { value: formatDuration(d.time.tracked_min) })} · {t('untracked', { value: formatDuration(d.time.untracked_min) })}</p>{d.time.rules.map(rule => <ListRow key={rule.id} name={d.time.tags.find(t => t.id === rule.subject_id)?.name ?? d.time.categories.find(c => c.id === rule.subject_id)?.name} meta={<span className={rule.color === 'green' ? 'text-good' : 'text-bad'}>{formatDuration(rule.actual_min)} / {formatDuration(rule.minutes)} · {t(rule.color === 'green' ? 'met' : 'notMet')}</span>} />)}<TimerControl /></>)}
      {card('expenses', 'expenses', '/expenses', <div className="ui-page-stack"><strong className="tabular">{t('outcome', { value: formatRupiah(d.expenses.outcome) })}</strong>{d.expenses.donut.length ? <div className="ui-page-stack" role="img" aria-label={t('expenseChart')}><div className="ui-donut" style={{ background: `conic-gradient(${d.expenses.donut.map((item, i, rows) => { const c = d.expenses.categories.find(c => c.id === item.category_id); const start = rows.slice(0, i).reduce((n, r) => n + r.amount_idr, 0) / d.expenses.outcome * 100; return `${c?.color ?? '#868E96'} ${start}% ${start + item.amount_idr / d.expenses.outcome * 100}%`; }).join(',')})` }} />{d.expenses.donut.map(item => { const cat = d.expenses.categories.find(c => c.id === item.category_id)!; return <ListRow key={item.category_id} name={cat.name} meta={formatRupiah(item.amount_idr)} title={`${cat.name} · ${formatRupiah(item.amount_idr)} · ${Math.round(item.amount_idr / d.expenses.outcome * 100)}% · ${cat.budget === null ? t('noBudget') : t('remaining', { value: formatRupiah(cat.budget - cat.used) })}`} />; })}</div> : empty('emptyExpenses')}{d.expenses.categories.filter(c => c.budget !== null).map(c => <ListRow key={c.id} name={c.name} meta={t('remaining', { value: formatRupiah(c.budget! - c.used) })} />)}</div>)}
      {card('tasks', 'tasks', '/tasks', <><p className="muted">{t('taskCounts', { overdue: d.tasks.overdue, today: d.tasks.today, upcoming: d.tasks.upcoming })}</p>{d.tasks.rows.length ? d.tasks.rows.map(task => <ListRow key={task.id} name={task.title} badges={<Badge>{t(task.priority)}</Badge>} meta={task.due_date ? formatDate(task.due_date.slice(0, 10)) : '—'} actions={<Button aria-label={t('completeTask', { name: task.title })} onClick={() => void completeTask(task.id)}>{t('complete')}</Button>} />) : empty('emptyTasks')}</>)}
      {card('resources', 'resources', '/resources', <><p className="muted">{t('resourceCounts', { inbox: d.resources.inbox, pinned: d.resources.pinned })}</p>{d.resources.rows.length ? d.resources.rows.map(row => <ListRow key={row.id} name={<Link className="ui-link" href={`/resources/${row.id}`}>{row.name}</Link>} badges={row.pinned && <Badge>{t('pinned')}</Badge>} />) : empty('emptyResources')}</>, true)}
    </WidgetGrid>{!Object.values(d.widgets).some(Boolean) && <EmptyState title={t('allHidden')} action={all('/settings?tab=dashboard')} />}<Toast message={error} onClose={() => setError('')} /></div>;
}
