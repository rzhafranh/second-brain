'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { z } from 'zod';
import { ChevronLeft, ChevronRight, Link2, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { addDays, boundaryLabel, dayStart, duration, localDate, ms, snap } from '@/lib/time/clock';
import { actualGaps, calendarDates, dayGeometry, dragRange, minuteInstant, minuteOfDay, navigateDate, type CalendarLayer, type CalendarView } from '@/lib/time/calendar';
import { aggregate } from '@/lib/time/aggregate';
import { overlaps } from '@/lib/time/blocks';
import type { Block } from '@/lib/time/types';
import { api, blockSchema, categorySchema, contextSchema, tagSchema } from './data';
import { BlockForm } from './block-form';
import { CalendarActions } from './calendar-actions';
import { command, stateSchema } from './operations';
import { lockedSpan } from '@/lib/time/blocks';
import { tasksSchema } from '../tasks/data';
import { Toolbar, EmptyState } from '../ui/layout';
import { DatePicker, Menu, ResponsiveAside } from '../ui/controls';
import { formatDuration } from '@/lib/format';
interface Gesture { mode: 'create' | 'move' | 'start' | 'end'; duplicate?: boolean; date: string; anchor: number; cursor: number; startX: number; startY: number; changed: boolean; block?: Block; range?: { start_at: string; end_at: string } | null }
const MINUTE_HEIGHT = 1.2;
export function Calendar({ initialDate = '', initialLayer = 'actual' }: { initialDate?: string; initialLayer?: CalendarLayer }) {
  const t = useTranslations('calendar'); const errors = useTranslations('errors'); const queryClient = useQueryClient();
  const op = useTranslations('operations'); const [selected, setSelected] = useState<string[]>([]); const [undoToken, setUndoToken] = useState<string | null>(null);
  const context = useQuery({ queryKey: ['calendar-context'], queryFn: () => api('/api/calendar-context', contextSchema), refetchInterval: 30000 });
  const taskText = useTranslations('tasks'); const taskQuery = useQuery({ queryKey: ['tasks'], queryFn: () => api('/api/tasks', tasksSchema) });
  const tagsQuery = useQuery({ queryKey: ['tags'], queryFn: () => api('/api/tags', z.array(tagSchema)) });
  const categoriesQuery = useQuery({ queryKey: ['tag-categories'], queryFn: () => api('/api/tag-categories', z.array(categorySchema)) });
  const [date, setDate] = useState(initialDate); const [view, setView] = useState<CalendarView>('day'); const [layer, setLayer] = useState<CalendarLayer>(initialLayer);
  const [gaps, setGaps] = useState(true); const [summary, setSummary] = useState(true); const [summaryDrawer, setSummaryDrawer] = useState(false); const [draft, setDraft] = useState<Block | null>(null); const [busy, setBusy] = useState(false); const [toast, setToast] = useState('');
  const [gesture, setGesture] = useState<Gesture | null>(null); const gestureRef = useRef<Gesture | null>(null); const scroller = useRef<HTMLDivElement>(null); const loadedScroll = useRef('');
  const readonlyPointer = useRef<{ x: number; y: number } | null>(null);
  const config = context.data; const timezone = config?.timezone ?? 'Asia/Jakarta'; const now = config?.now ?? '2000-01-01T00:00:00Z'; const today = localDate(now, timezone); const selectedDate = date || today;
  const dates = useMemo(() => calendarDates(selectedDate, view, config?.week_start ?? 0), [selectedDate, view, config?.week_start]);
  const operationState = useQuery({ queryKey: ['calendar-state', selectedDate], queryFn: () => api(`/api/calendar-state?date=${selectedDate}`, stateSchema), enabled: Boolean(config), refetchInterval: 10000 });
  const lock = operationState.data?.timer ? lockedSpan({ now: () => new Date(operationState.data!.now), timezone, timer: operationState.data.timer }) : null;
  const from = dayStart(dates[0], timezone), to = dayStart(addDays(dates[dates.length - 1], 1), timezone);
  const blocksQuery = useQuery({ queryKey: ['time-blocks', from, to], enabled: Boolean(config), queryFn: () => api(`/api/time-blocks?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`, z.array(blockSchema)), refetchInterval: 30000 });
  const blocks = useMemo(() => blocksQuery.data ?? [], [blocksQuery.data]); const tags = useMemo(() => tagsQuery.data ?? [], [tagsQuery.data]); const categories = categoriesQuery.data ?? [];
  const orderedTags = tags;
  useEffect(() => { if (!toast) return; const timeout = setTimeout(() => setToast(''), 6000); return () => clearTimeout(timeout); }, [toast]);
  useEffect(() => {
    if (!config || !blocksQuery.data || view === 'month') return;
    const key = `${view}:${selectedDate}`; if (loadedScroll.current === key) return;
    loadedScroll.current = key;
    if (scroller.current) scroller.current.scrollTop = Math.max(0, minuteOfDay(now, timezone) * MINUTE_HEIGHT - 120);
  }, [config, blocksQuery.data, view, selectedDate, now, timezone]);
  function notify(e: unknown) { setToast(e instanceof Error && e.message ? e.message : errors('INTERNAL_ERROR')); }
  async function runOperation(value: Record<string, unknown>) {
    if (layer === 'realization') return;
    setBusy(true);
    try { const result = await command(value); if (!result.preview) { await queryClient.invalidateQueries(); setDraft(null); setToast(op('skipped', { count: result.skipped })); setUndoToken(result.undo_expires ? result.undo_token ?? null : null); if (result.undo_expires) setTimeout(() => setUndoToken(null), 10000); } return result; }
    catch (error) { notify(error); return undefined; } finally { setBusy(false); }
  }
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (layer === 'realization' || !(event.ctrlKey || event.metaKey) || (event.target instanceof HTMLElement && event.target.closest('input,textarea,select,[contenteditable=true]'))) return;
      const key = event.key.toLowerCase();
      if (key === 'z') { event.preventDefault(); void runOperation({ action: event.shiftKey ? 'redo' : 'undo' }); }
      if (key === 'd') { event.preventDefault(); const ids = selected.length ? selected : draft?.id ? [draft.id] : []; if (ids.length) void runOperation({ action: 'copy', ids }); }
    };
    window.addEventListener('keydown', handler); return () => window.removeEventListener('keydown', handler);
  });
  async function mutate(url: string, method: string, value?: Record<string, unknown>) {
    setBusy(true);
    try {
      const id = url.split('/').pop()?.split('?')[0];
      await command(method === 'POST' ? { action: 'create', value } : method === 'PATCH' ? { action: 'update', id, value } : { action: 'delete', ids: [id], both: !url.endsWith('false') });
      await queryClient.invalidateQueries({ queryKey: ['time-blocks'] });
      await queryClient.invalidateQueries({ queryKey: ['calendar-state'] });
      setDraft(null); setToast(t(method === 'DELETE' ? 'deleted' : 'saved'));
    } finally { setBusy(false); }
  }
  async function openDraft(value: Block) {
    if (value.split_group_id) {
      try {
        const parts = await api(`/api/time-blocks/${value.id}?include_group=true`, z.array(blockSchema));
        setDraft({ ...value, start_at: parts.reduce((s, b) => ms(b.start_at) < ms(s) ? b.start_at : s, value.start_at), end_at: parts.reduce((e, b) => ms(b.end_at) > ms(e) ? b.end_at : e, value.end_at) });
      } catch (error) { notify(error); }
    } else setDraft(value);
  }
  function begin(event: React.PointerEvent<HTMLElement>, day: string, block?: Block, mode: Gesture['mode'] = 'create') {
    if (event.button !== 0 || busy || draft || layer === 'realization') return;
    event.preventDefault(); event.stopPropagation();
    if (block && event.shiftKey) { setSelected(current => current.includes(block.id) ? current.filter(id => id !== block.id) : [...current, block.id]); return; }
    if (block && !selected.includes(block.id)) setSelected([block.id]);
    const column = event.currentTarget.closest('[data-day]') as HTMLElement;
    const rect = column.getBoundingClientRect();
    const minute = Math.max(0, Math.min(1430, Math.floor((event.clientY - rect.top) / MINUTE_HEIGHT / 10) * 10));
    if (!block && (layer === 'actual' && ms(minuteInstant(day, minute, timezone)) >= ms(snap(now, 'floor', timezone)))) return;
    if (!block && blocks.some(b => b.layer === layer && overlaps(b, { start_at: minuteInstant(day, minute, timezone), end_at: minuteInstant(day, minute + 10, timezone) }))) return;
    const anchor = mode === 'start' || mode === 'end' ? Math.round((event.clientY - rect.top) / MINUTE_HEIGHT / 10) * 10 : minute;
    const value: Gesture = { mode, duplicate: event.altKey, date: day, anchor, cursor: anchor, startX: event.clientX, startY: event.clientY, changed: false, block };
    gestureRef.current = value; setGesture(value); event.currentTarget.setPointerCapture(event.pointerId);
  }
  function pointerMove(event: React.PointerEvent<HTMLElement>) {
    const g = gestureRef.current; if (!g) return;
    const column = event.currentTarget.closest('[data-day]') as HTMLElement;
    const rect = column.getBoundingClientRect();
    const minute = Math.max(0, Math.min(1440, Math.round((event.clientY - rect.top) / MINUTE_HEIGHT / 10) * 10));
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-day]')?.getAttribute('data-day') ?? g.date;
    const value = { ...g, date: g.mode === 'create' ? g.date : target, cursor: minute, changed: g.changed || Math.abs(event.clientY - g.startY) > 4 || Math.abs(event.clientX - g.startX) > 4 };
    if (g.mode === 'create') value.range = dragRange(g.date, g.anchor, minute, layer as 'plan' | 'actual', blocks, now, timezone);
    gestureRef.current = value; setGesture(value);
  }
  function pointerEnd() {
    const g = gestureRef.current; gestureRef.current = null; setGesture(null); if (!g) return;
    if (g.mode === 'create') {
      const range = g.range ?? dragRange(g.date, g.anchor, g.anchor + 10, layer as 'plan' | 'actual', blocks, now, timezone);
      if (range) setDraft({ id: '', layer: layer as 'plan' | 'actual', tag_id: '', ...range }); return;
    }
    if (!g.block) return;
    if (!g.changed) { openDraft(g.block); return; }
    const block = g.block; const delta = (g.cursor - g.anchor) * 60000;
    let start_at = block.start_at, end_at = block.end_at;
    if (g.mode === 'move') {
      const startMinute = minuteOfDay(block.start_at, timezone) + g.cursor - g.anchor;
      start_at = minuteInstant(g.date, startMinute, timezone); end_at = new Date(ms(start_at) + duration(block) * 60000).toISOString();
    } else if (g.mode === 'start') start_at = new Date(ms(block.start_at) + delta).toISOString();
    else end_at = new Date(ms(block.end_at) + delta).toISOString();
    if (g.duplicate) { void runOperation({ action: 'copy', ids: selected.length ? selected : [block.id], delta_min: (ms(start_at) - ms(block.start_at)) / 60000 }); return; }
    if (selected.length > 1 && g.mode === 'move') { void runOperation({ action: 'move', ids: selected, delta_min: (ms(start_at) - ms(block.start_at)) / 60000 }); return; }
    if (block.split_group_id) { void openDraft(block); return; }
    void mutate(`/api/time-blocks/${block.id}`, 'PATCH', { start_at, end_at, apply_to_group: false }).catch(notify);
  }
  const loading = context.isPending || tagsQuery.isPending || categoriesQuery.isPending || blocksQuery.isPending;
  const failed = context.error || tagsQuery.error || categoriesQuery.error || blocksQuery.error;
  const blocksByDay = useMemo(() => {
    const grouped = new Map<string, Block[]>();
    for (const block of blocks) {
      const first = localDate(block.start_at, timezone), last = localDate(new Date(ms(block.end_at) - 1).toISOString(), timezone);
      for (let day = first; day <= last; day = addDays(day, 1)) { const items = grouped.get(day) ?? []; items.push(block); grouped.set(day, items); }
    }
    return grouped;
  }, [blocks, timezone]);
  const dayBlocks = (day: string) => blocksByDay.get(day) ?? [];
  const formatDate = (day: string, options: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' }) => new Intl.DateTimeFormat('id-ID', { ...options, timeZone: timezone }).format(new Date(dayStart(day, timezone)));
  function newBlock() { const minute = Math.min(1380, Math.floor(minuteOfDay(now, timezone) / 10) * 10); setDraft({ id: '', layer: layer as 'plan' | 'actual', tag_id: '', start_at: minuteInstant(selectedDate, Math.max(0, minute - 60), timezone), end_at: minuteInstant(selectedDate, minute, timezone) }); }
  const summaryEnd = ms(dayStart(addDays(selectedDate, 1), timezone)) > ms(now) ? now : dayStart(addDays(selectedDate, 1), timezone);
  const stats = config && ms(summaryEnd) > ms(dayStart(selectedDate, timezone)) ? aggregate(blocks, tags, categories, config.sleep_tag_id, dayStart(selectedDate, timezone), summaryEnd, config.waste_counts_untracked) : null;
  const handlers = { onPointerMove: pointerMove, onPointerUp: pointerEnd, onPointerCancel: () => { gestureRef.current = null; setGesture(null); } };
  const rulePanel = operationState.data?.rules.length ? <section className="rule-status"><h2>{op('rules')}</h2>{operationState.data.rules.map(rule => <p key={rule.id} style={{ color: rule.color === 'green' ? 'var(--ok)' : 'var(--bad)' }}>{tags.find(t => t.id === rule.subject_id)?.name ?? categories.find(c => c.id === rule.subject_id)?.name} · {op(rule.rule)} {formatDuration(rule.minutes)} · {op(rule.period)}: {formatDuration(rule.actual_min)} · {op(rule.color === 'green' ? 'achieved' : 'notAchieved')}</p>)}</section> : null;
  return <section className="calendar-page" data-summary-drawer={summaryDrawer} onKeyDown={e => { if (e.key === 'Escape') setSummaryDrawer(false); }}>
    <Toolbar left={<><div className="segments" aria-label={t('layer')}>{(['plan', 'actual', 'realization'] as const).map(value => <Button key={value} variant="ghost" aria-pressed={layer === value} onClick={() => { setLayer(value); setDraft(null); }}>{t(value)}</Button>)}</div><div className="segments" aria-label={t('view')}>{(['day', 'week', 'month'] as const).map(value => <Button key={value} variant="ghost" aria-pressed={view === value} onClick={() => setView(value)}>{t(value)}</Button>)}</div></>} center={<><Button variant="icon" aria-label={t('previous')} onClick={() => setDate(navigateDate(selectedDate, view, -1))}><ChevronLeft size={16} /></Button><Button variant="ghost" onClick={() => setDate(today)}>{t('today')}</Button><Button variant="icon" aria-label={t('next')} onClick={() => setDate(navigateDate(selectedDate, view, 1))}><ChevronRight size={16} /></Button><DatePicker label={t('date')} value={selectedDate} onChange={v => { if (v) setDate(v); }} /></>} right={<><CalendarActions key={`${selectedDate}:${layer}`} date={selectedDate} layer={layer} selected={selected.filter(id => blocks.some(b => b.id === id && b.layer === layer))} tags={tags} run={runOperation} /><Menu label={t('view')}><label><input type="checkbox" checked={gaps} onChange={e => setGaps(e.target.checked)} />{t('showGaps')}</label><label><input type="checkbox" checked={summary} onChange={e => setSummary(e.target.checked)} />{t('showSummary')}</label><p className="muted">{t(layer === 'realization' ? 'readonly' : layer === 'actual' ? 'actualHint' : 'planHint')}</p></Menu>{layer !== 'realization' && <Button variant="primary" aria-label={t('create')} title={t('create')} onClick={newBlock} disabled={loading || busy}><Plus size={16} /><span>{t('create')}</span></Button>}</>} />
    {summary && <Button className="summary-drawer-toggle" aria-expanded={summaryDrawer} onClick={() => setSummaryDrawer(!summaryDrawer)}>{t('summary')}</Button>}
    {layer !== 'realization' && <details className="task-panel"><summary title={taskText('dragHint')}>{taskText('heading')}</summary>{taskQuery.data?.tasks.filter(task => !task.archived_at && !['completed', 'canceled'].includes(task.status)).map(task => <article key={task.id} draggable onDragStart={e => e.dataTransfer.setData('application/x-second-brain-task', task.id)}>{task.title} · {formatDuration(task.estimate_min ?? 60)}</article>)}</details>}
    {failed ? <div role="alert" className="empty-state"><p>{t('loadError')}</p><Button onClick={() => { void queryClient.invalidateQueries(); }}>{t('retry')}</Button></div> : loading ? <div role="status" className="calendar-skeleton">{t('loading')}</div> : <div className={summary ? 'calendar-layout' : 'calendar-layout no-summary'}>
      {view === 'month' ? <div className="month-grid" aria-label={t('monthGrid')}>{dates.slice(0, 7).map(day => <div className="month-weekday" key={day}>{formatDate(day, { weekday: 'short' })}</div>)}{dates.map(day => {
        const distribution = new Map<string, number>(); const visible = dayBlocks(day).filter(b => b.layer === (layer === 'plan' ? 'plan' : 'actual'));
        for (const b of visible) { const category = tags.find(tag => tag.id === b.tag_id)?.category_id; if (category) distribution.set(category, (distribution.get(category) ?? 0) + duration(b)); }
        return <button key={day} className={`month-day ${day === today ? 'is-today' : ''} ${day.slice(0, 7) !== selectedDate.slice(0, 7) ? 'outside-month' : ''}`} aria-label={formatDate(day)} onClick={() => { setDate(day); setView('day'); }}><span>{Number(day.slice(-2))}</span><div className="category-strip" role="img" aria-label={t('distribution', { value: [...distribution].map(([id, min]) => `${categories.find(c => c.id === id)?.name}: ${t('minutes', { count: min })}`).join(', ') || t('empty') })}>{[...distribution].map(([id, min]) => <i key={id} style={{ flex: min, background: categories.find(c => c.id === id)?.color }} />)}</div><small>{t('blocks', { count: visible.length })}</small></button>;
      })}</div> : <div className="calendar-scroll" ref={scroller} data-testid="calendar-scroll"><div className="day-headings" style={{ gridTemplateColumns: `56px repeat(${dates.length}, minmax(120px, 1fr))` }}><span />{dates.map(day => <button key={day} className={day === today ? 'is-today' : ''} onClick={() => setDate(day)}>{formatDate(day, { weekday: 'short' })}<span>{Number(day.slice(-2))}</span></button>)}</div><div className="time-grid" style={{ gridTemplateColumns: `56px repeat(${dates.length}, minmax(120px, 1fr))` }}><div className="hour-labels">{Array.from({ length: 25 }, (_, hour) => <span key={hour} style={{ top: hour * 72 }}>{String(hour).padStart(2, '0')}.00</span>)}</div>{dates.map(day => {
        const daily = dayBlocks(day); const future = day > today ? 0 : day === today ? minuteOfDay(snap(now, 'floor', timezone), timezone) : 1440;
        return <div key={day} className="day-column" data-day={day} aria-label={t('dayColumn', { date: day })} onPointerDown={e => begin(e, day)} onDragOver={e => { if (layer !== 'realization') e.preventDefault(); }} onDrop={e => { e.preventDefault(); if (layer === 'realization') return; const task = taskQuery.data?.tasks.find(t => t.id === e.dataTransfer.getData('application/x-second-brain-task')); if (!task) return; const minute = Math.max(0, Math.min(1430, Math.floor((e.clientY - e.currentTarget.getBoundingClientRect().top) / MINUTE_HEIGHT / 10) * 10)); setLayer('plan'); setDraft({ id: '', layer: 'plan', tag_id: '', title: task.title, task_id: task.id, project_id: task.project_id, area_id: task.area_id, start_at: minuteInstant(day, minute, timezone), end_at: minuteInstant(day, minute + (task.estimate_min ?? 60), timezone) }); }} {...handlers}>
          {gaps && layer !== 'plan' && actualGaps(day, daily, now, timezone).map(gap => { const geometry = dayGeometry({ ...gap, id: '', tag_id: '', layer: 'actual' }, day, timezone); return <div key={gap.start_at} className="calendar-gap" data-testid="calendar-gap" style={{ top: geometry.start * MINUTE_HEIGHT, height: (geometry.end - geometry.start) * MINUTE_HEIGHT }} title={t('gap')} />; })}
          {layer === 'actual' && future < 1440 && <div className="future-hatch" data-testid="future-hatch" style={{ top: future * MINUTE_HEIGHT, height: (1440 - future) * MINUTE_HEIGHT }} aria-label={t('future')} />}
          {layer !== 'plan' && lock && ms(lock.end_at) > ms(lock.start_at) && overlaps(lock, { start_at: dayStart(day, timezone), end_at: dayStart(addDays(day, 1), timezone) }) && (() => { const geometry = dayGeometry({ ...lock, id: '', tag_id: '', layer: 'actual' }, day, timezone); return <div className="timer-lock" role="status" style={{ top: geometry.start * MINUTE_HEIGHT, height: (geometry.end - geometry.start) * MINUTE_HEIGHT }}>{op('locked')}</div>; })()}
          {daily.filter(b => layer === 'realization' || b.layer === layer).sort((a, b) => a.layer === b.layer ? 0 : a.layer === 'plan' ? -1 : 1).map(block => {
            const tag = tags.find(tag => tag.id === block.tag_id); const category = categories.find(c => c.id === tag?.category_id); const kind = category?.kind ?? 'neutral'; const geometry = dayGeometry(block, day, timezone);
            const label = `${t(block.layer)} · ${tag?.name ?? ''} · ${block.title ?? block.note ?? ''} · ${boundaryLabel(block.start_at, timezone)}–${boundaryLabel(block.end_at, timezone)} · ${t('minutes', { count: duration(block) })}`;
            return <div key={block.id} role="button" tabIndex={0} aria-label={label} title={label} data-block-id={block.id} data-layer={block.layer} className={`calendar-block ${block.layer} ${layer === 'realization' ? 'realized' : ''}`} style={{ top: geometry.start * MINUTE_HEIGHT, height: (geometry.end - geometry.start) * MINUTE_HEIGHT, width: layer === 'realization' && block.layer === 'actual' ? `${config?.realization_actual_width_pct ?? 75}%` : '100%', background: `var(--${kind}-bg)`, color: `var(--${kind}-text)` }} onPointerDown={e => { readonlyPointer.current = { x: e.clientX, y: e.clientY }; begin(e, day, block, 'move'); }} {...handlers} onClick={e => { const p = readonlyPointer.current; if (layer === 'realization' && (!p || Math.hypot(e.clientX - p.x, e.clientY - p.y) < 5)) openDraft(block); }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDraft(block); } }}>
              {selected.includes(block.id) && layer !== 'realization' && <span aria-label={op('selected')}>✓</span>}<span className="block-chip">{tag?.name}</span><span className="block-title">{block.title ?? block.note}</span><span className="block-duration">{formatDuration(duration(block))}{(block.task_id || block.project_id) && <Link2 size={12} aria-label={t('linked')} />}</span>
              {layer !== 'realization' && <><span role="slider" tabIndex={0} aria-label={t('resizeStart')} aria-valuenow={geometry.start} className="resize-handle start" onPointerDown={e => begin(e, day, block, 'start')} onKeyDown={e => { if (e.key === 'Enter') openDraft(block); }} /><span role="slider" tabIndex={0} aria-label={t('resizeEnd')} aria-valuenow={geometry.end} className="resize-handle end" onPointerDown={e => begin(e, day, block, 'end')} onKeyDown={e => { if (e.key === 'Enter') openDraft(block); }} /></>}
            </div>;
          })}
          {gesture?.range && gesture.date === day && <div className="drag-preview" style={{ top: minuteOfDay(gesture.range.start_at, timezone) * MINUTE_HEIGHT, height: duration(gesture.range) * MINUTE_HEIGHT }} />}
          {day === today && <div className="now-line" data-testid="now-line" style={{ top: minuteOfDay(now, timezone) * MINUTE_HEIGHT }} title={t('now')} />}
        </div>;
      })}</div></div>}
      {summary && <ResponsiveAside title={t('summary')} open={summaryDrawer} onClose={() => setSummaryDrawer(false)}><h2>{t('summary')}</h2><p>{formatDate(selectedDate)}</p><dl><dt>{t('tracked')}</dt><dd>{formatDuration(stats?.tracked_min ?? 0)}</dd><dt>{t('untracked')}</dt><dd>{formatDuration(stats?.untracked_min ?? 0)}</dd></dl>{!stats?.tracked_min ? <EmptyState title={t('emptyTracked')} /> : <div className="mini-donut" role="img" aria-label={t('distribution', { value: Object.entries(stats?.category_min ?? {}).map(([name, min]) => `${name}: ${formatDuration(min)}`).join(', ') || t('empty') })} style={{ background: (() => { let offset = 0; const pieces = Object.entries(stats?.category_min ?? {}).map(([name, min]) => { const start = offset; offset += min / (stats?.tracked_min || 1) * 100; return `${categories.find(c => c.name === name)?.color ?? 'var(--border)'} ${start}% ${offset}%`; }); return `conic-gradient(${pieces.join(',')})`; })() }} />}<ul className="category-legend">{Object.entries(stats?.category_min ?? {}).map(([name, min]) => <li key={name}><i style={{ background: categories.find(c => c.name === name)?.color }} />{name}<span>{formatDuration(min)}</span></li>)}</ul>{rulePanel}<p className="muted">{t('summaryHint')}</p></ResponsiveAside>}
    </div>}
    {draft && <BlockForm key={`${draft.id}:${draft.start_at}:${draft.end_at}:${layer}`} draft={draft} single={blocks.find(b => b.id === draft.id)} tags={orderedTags} timezone={timezone} layer={layer} busy={busy} onClose={() => setDraft(null)} onSave={value => mutate(draft.id ? `/api/time-blocks/${draft.id}` : '/api/time-blocks', draft.id ? 'PATCH' : 'POST', value)} onDelete={both => mutate(`/api/time-blocks/${draft.id}?apply_to_group=${both}`, 'DELETE')} onOpenLayer={() => setLayer(draft.layer)} onCopy={mode => runOperation({ action: 'plan-copy', ids: [draft.id], mode })} />}
    {undoToken && <Button onClick={() => void runOperation({ action: 'undo', token: undoToken })}>{op('undo10')}</Button>}
    {toast && <div className="calendar-toast" role="status">{toast}</div>}
  </section>;
}
