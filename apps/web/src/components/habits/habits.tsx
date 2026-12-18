'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { z } from 'zod';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { api, contextSchema, tagSchema, categorySchema } from '../calendar/data';
import { Button } from '../ui/button';
import { DatePicker, Dialog, Menu, SegmentedControl, Toast } from '../ui/controls';
import { Badge, EmptyState, ListRow, SectionCard, Skeleton, Table, Toolbar } from '../ui/layout';
import { DeleteButton } from '../ui/delete-button';
import { addDays, localDate } from '@/lib/time/clock';
import { formatDate, formatDuration } from '@/lib/format';
import { habitRangeSchema, type Habit } from './data';
import { habitWeekStart, habitSource } from '@/lib/habits/domain';
export function Habits({ settings = false }: { settings?: boolean }) {
  const router = useRouter(); const actionText = useTranslations('habitActions');
  const t = useTranslations('habitsUI'); const cache = useQueryClient(); const [view, setView] = useState('today'); const [date, setDate] = useState(''); const [edit, setEdit] = useState<Habit | 'new' | null>(null); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false); const [selected, setSelected] = useState('all'); const [search, setSearch] = useState(''); const [logHabit, setLogHabit] = useState<{ habit: Habit; value: number } | null>(null);
  const context = useQuery({ queryKey: ['calendar-context'], queryFn: () => api('/api/calendar-context', contextSchema), refetchInterval: 60000 });
  const today = context.data ? localDate(context.data.now, context.data.timezone) : ''; const day = date || today;
  const start = day ? view === 'week' ? habitWeekStart(day, context.data?.week_start ?? 0) : view === 'heatmap' ? addDays(day, -27) : day : '';
  const end = day ? view === 'week' ? addDays(start, 6) : day : '';
  const query = useQuery({ queryKey: ['habits', start, end], enabled: Boolean(start), queryFn: () => api(`/api/habits?from=${start}&to=${end}`, habitRangeSchema), refetchInterval: 60000 });
  const definitions = query.data?.habits.filter(h => h.name.toLocaleLowerCase('id').includes(search.toLocaleLowerCase('id'))) ?? [];
  const current = query.data?.days.find(d => d.date === day);
  async function run(url: string, method: string, value?: unknown) { setBusy(true); try { await api(url, z.unknown(), { method, headers: { 'Content-Type': 'application/json' }, ...(value === undefined ? {} : { body: JSON.stringify(value) }) }); await cache.invalidateQueries({ queryKey: ['habits'] }); await cache.invalidateQueries({ queryKey: ['tags'] }); setMessage(t('saved')); return true; } catch (e) { setMessage(e instanceof Error ? e.message : t('failed')); return false; } finally { setBusy(false); } }
  const rows = definitions.filter(h => !h.archived_at);
  return <section className="ui-page-stack">
    <Toolbar left={<input aria-label={t('search')} placeholder={t('search')} value={search} onChange={e => setSearch(e.target.value)} />} center={!settings ? <><SegmentedControl label={t('view')} value={view} items={['today', 'week', 'heatmap'].map(value => ({ value, label: t(value) }))} onChange={setView} /><Menu label={t('date')} icon={false}><Button variant="icon" aria-label={t('previous')} onClick={() => setDate(addDays(day, view === 'week' ? -7 : -1))}><ChevronLeft size={16} /></Button><DatePicker label={t('date')} value={day} onChange={value => { if (value) setDate(value); }} /><Button variant="icon" aria-label={t('next')} onClick={() => setDate(addDays(day, view === 'week' ? 7 : 1))}><ChevronRight size={16} /></Button><Button onClick={() => setDate(today)}>{t('today')}</Button></Menu></> : undefined} right={<Button variant="primary" onClick={() => setEdit('new')}>{t('add')}</Button>} />
    {!settings && <SectionCard title={day ? formatDate(day) : t('today')} description={t('progressHint')}><div className="ui-progress-label"><span>{t('progress', { done: current?.done ?? 0, total: current?.total ?? 0 })}</span><strong>{current?.percent ?? 0}%</strong></div><progress className="ui-progress" aria-label={t('dailyProgress')} max={100} value={current?.percent ?? 0} /></SectionCard>}
    {query.isPending ? <Skeleton className="ui-list-skeleton" /> : query.isError ? <EmptyState title={t('failed')} description={t('retryHint')} action={<Button onClick={() => void query.refetch()}>{t('retry')}</Button>} /> : !rows.length ? <EmptyState title={t('empty')} description={t('emptyHint')} action={<Button onClick={() => setEdit('new')}>{t('add')}</Button>} /> : settings || view === 'today' ? <SectionCard title={t(settings ? 'manage' : 'today')} description={t(settings ? 'manageHint' : 'todayHint')}><div className={settings ? 'ui-page-stack' : 'ui-habit-grid'}>{rows.map(habit => {
      const entry = current?.rows.find(r => r.habit_id === habit.id), source = habitSource(habit);
      const menu = <Menu label={t('actions', { name: habit.name })}><Button variant="ghost" onClick={() => setEdit(habit)}>{t('edit')}</Button>{!settings && source === 'manual' && <Button variant="ghost" disabled={busy} onClick={() => void run(`/api/habit-logs?habit_id=${habit.id}&date=${day}`, 'DELETE')}>{t('reset')}</Button>}<Button variant="ghost" onClick={() => void run(`/api/habits?id=${habit.id}`, 'PATCH', { ...payload(habit), archived_at: new Date().toISOString() })}>{t('archive')}</Button><DeleteButton name={habit.name} onDelete={async () => { await run(`/api/habits?id=${habit.id}`, 'DELETE'); }} /></Menu>;
      if (settings) return <ListRow key={habit.id} name={habit.name} badges={<Badge>{t(habit.type)}</Badge>} actions={menu} />;
      return <article className="ui-habit-card" key={habit.id} aria-label={habit.name} data-source={source} data-completed={entry?.completed ?? false}>
        <div className="ui-habit-heading"><h3>{habit.name}</h3>{menu}</div>
        {habit.type !== 'check' && <p className="muted tabular">{t('valueTarget', { value: habit.type === 'duration' ? formatDuration(entry?.value ?? 0) : new Intl.NumberFormat('id-ID').format(entry?.value ?? 0), target: habit.type === 'duration' ? formatDuration(habit.target_value ?? 0) : `${new Intl.NumberFormat('id-ID').format(habit.target_value ?? 0)} ${habit.unit ?? ''}` })}</p>}
        <Button className="ui-habit-action" disabled={busy || !entry?.applicable || day > today || entry?.completed} onClick={() => {
          if (source === 'journal') router.push(`/journal?date=${day}`);
          else if (source === 'calendar' || source === 'tomorrow_plan') router.push(`/calendar?date=${source === 'tomorrow_plan' ? addDays(day, 1) : day}&layer=${source === 'tomorrow_plan' ? 'plan' : 'actual'}`);
          else if (habit.type === 'check') void run('/api/habit-logs', 'POST', { habit_id: habit.id, date: day, completed: true });
          else setLogHabit({ habit, value: entry?.value ?? 0 });
        }}>{entry?.completed ? t('completed') : !entry?.applicable ? t('notApplicable') : actionText(source === 'journal' ? 'journal' : source === 'manual' ? 'fill' : 'calendar')}</Button>
      </article>;
    })}</div></SectionCard> : view === 'week' ? <Table><thead><tr><th>{t('habit')}</th>{query.data?.days.map(d => <th key={d.date}>{formatDate(d.date)}</th>)}</tr></thead><tbody>{rows.map(h => <tr key={h.id}><td>{h.name}</td>{query.data?.days.map(d => { const r = d.rows.find(r => r.habit_id === h.id)!; return <td key={d.date}>{!r.applicable ? t('notApplicable') : r.completed ? t('completed') : h.type === 'duration' ? formatDuration(r.value) : h.type === 'number' ? new Intl.NumberFormat('id-ID').format(r.value) : t('pending')}</td>; })}</tr>)}</tbody></Table> : <SectionCard title={t('heatmap')} description={t('heatmapHint')}><label>{t('habit')}<select value={selected} onChange={e => setSelected(e.target.value)}><option value="all">{t('combined')}</option>{rows.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}</select></label><div className="ui-heatmap">{query.data?.days.map(d => { const r = d.rows.find(r => r.habit_id === selected); const value = selected === 'all' ? d.percent : r?.applicable ? r.completed ? 100 : 0 : null; const label = `${formatDate(d.date)} · ${value === null ? t('notApplicable') : `${value}%`}`; return <div className="ui-heatmap-cell" key={d.date} title={label} role="img" aria-label={label} data-level={value === null ? 'none' : value === 100 ? 'full' : value && value > 0 ? 'partial' : 'empty'}><span>{Number(d.date.slice(-2))}</span><small>{value === null ? '—' : `${value}%`}</small></div>; })}</div></SectionCard>}
    {settings && definitions.some(h => h.archived_at) && <SectionCard title={t('archived')} description={t('archivedHint')}>{definitions.filter(h => h.archived_at).map(h => <ListRow key={h.id} name={h.name} actions={<Button onClick={() => void run(`/api/habits?id=${h.id}`, 'PATCH', { ...payload(h), archived_at: null })}>{t('restore')}</Button>} />)}</SectionCard>}
    {edit && <HabitEditor habit={edit === 'new' ? undefined : edit} busy={busy} onClose={() => setEdit(null)} onSave={async value => { if (await run(`/api/habits${edit === 'new' ? '' : `?id=${edit.id}`}`, edit === 'new' ? 'POST' : 'PATCH', value)) setEdit(null); }} />}
    {logHabit && <Dialog title={t('recordTitle', { name: logHabit.habit.name })} onClose={() => setLogHabit(null)}><form onSubmit={async e => { e.preventDefault(); const value = Number(new FormData(e.currentTarget).get('value')); if (await run('/api/habit-logs', 'POST', { habit_id: logHabit.habit.id, date: day, value })) setLogHabit(null); }}><p className="muted">{t('manualHint')}</p><label>{logHabit.habit.type === 'duration' ? t('minutes') : logHabit.habit.unit || t('value')}<input autoFocus name="value" type="number" min={0} step="any" defaultValue={logHabit.value} required /></label><div className="form-actions"><Button type="button" onClick={() => setLogHabit(null)}>{t('cancel')}</Button><Button variant="primary" disabled={busy}>{t('save')}</Button></div></form></Dialog>}
    <Toast message={message} onClose={() => setMessage('')} />
  </section>;
}
function payload(h: Habit) { return { name: h.name, type: h.type, target_value: h.target_value, unit: h.unit, schedule_days: h.schedule_days, area_id: h.area_id, sort_order: h.sort_order, archived_at: h.archived_at, tag_ids: h.tag_ids }; }
function HabitEditor({ habit, busy, onClose, onSave }: { habit?: Habit; busy: boolean; onClose: () => void; onSave: (value: unknown) => Promise<void> }) {
  const v = useTranslations('habitValidation');
  const t = useTranslations('habitsUI'); const [type, setType] = useState(habit?.type ?? 'check');
  const tags = useQuery({ queryKey: ['tags'], queryFn: () => api('/api/tags', z.array(tagSchema)) }); const categories = useQuery({ queryKey: ['categories'], queryFn: () => api('/api/tag-categories', z.array(categorySchema)) });
  const areas = useQuery({ queryKey: ['areas'], queryFn: () => api('/api/areas', z.array(z.object({ id: z.string(), name: z.string() }))) });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [newTagName, setNewTagName] = useState('');
  function error(key: string) { return <span className="ui-field-error" id={`habit-${key}-error`} aria-live="polite">{errors[key] ?? ''}</span>; }
  return <Dialog title={t(habit ? 'edit' : 'add')} onClose={onClose}>
    <form className="ui-form" noValidate onSubmit={async e => {
      e.preventDefault(); const form = e.currentTarget; const f = new FormData(form); const next: Record<string, string> = {};
      if (!String(f.get('name') ?? '').trim()) next.name = v('required');
      if (type !== 'check' && !(Number(f.get('target')) > 0)) next.target = v('positiveTarget');
      if (!f.getAll('days').length) next.days = v('chooseDay');
      if (!Number.isInteger(Number(f.get('order'))) || Number(f.get('order')) < 0) next.order = v('validOrder');
      if (newTagName.trim() && !f.get('category')) next.category = v('chooseCategory');
      setErrors(next); if (Object.keys(next).length) { form.querySelector<HTMLElement>(`[name="${Object.keys(next)[0]}"]`)?.focus(); return; }
      await onSave({ name: String(f.get('name')).trim(), type, target_value: type === 'check' ? null : Number(f.get('target')), unit: type === 'duration' ? t('minutes') : f.get('unit') || null, schedule_days: f.getAll('days').map(Number), area_id: f.get('area') || null, sort_order: Number(f.get('order')), archived_at: habit?.archived_at ?? null, tag_ids: f.getAll('tags'), ...(newTagName.trim() ? { new_tag: { name: newTagName.trim(), category_id: f.get('category'), color: '#868E96' } } : {}) });
    }}>
      <label>{t('name')}<input autoFocus name="name" defaultValue={habit?.name} required maxLength={200} aria-invalid={Boolean(errors.name)} aria-describedby="habit-name-error" />{error('name')}</label>
      <label>{t('type')}<select aria-label={t('type')} value={type} onChange={e => setType(e.target.value as Habit['type'])}>{['check', 'number', 'duration'].map(value => <option key={value} value={value}>{t(value)}</option>)}</select></label>
      {type !== 'check' && <label>{t(type === 'duration' ? 'targetMinutes' : 'target')}<input name="target" aria-label={t(type === 'duration' ? 'targetMinutes' : 'target')} type="number" min="0.001" step="any" required defaultValue={habit?.target_value ?? 1} aria-invalid={Boolean(errors.target)} aria-describedby="habit-target-error" />{error('target')}</label>}
      {type === 'number' && <label>{t('unit')}<input name="unit" defaultValue={habit?.unit ?? ''} maxLength={40} /></label>}
      <fieldset aria-describedby="habit-days-error"><legend>{t('schedule')}</legend><div className="ui-choice-grid">{t('weekdays').split(',').map((name, i) => <label key={i}><input type="checkbox" name="days" value={i} defaultChecked={!habit || habit.schedule_days.includes(i)} />{name}</label>)}</div>{error('days')}</fieldset>
      <label>{t('area')}<select name="area" defaultValue={habit?.area_id ?? ''}><option value="">{t('none')}</option>{areas.data?.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
      <label>{t('order')}<input name="order" aria-label={t('order')} type="number" min={0} defaultValue={habit?.sort_order ?? 0} required aria-invalid={Boolean(errors.order)} aria-describedby="habit-order-error" />{error('order')}</label>
      <fieldset><legend>{t('linkTags')}</legend><p className="muted">{t('tagHint')}</p><div className="ui-choice-grid">{tags.data?.filter(tag => !tag.archived_at || habit?.tag_ids.includes(tag.id)).map(tag => <label key={tag.id}><input type="checkbox" name="tags" value={tag.id} defaultChecked={habit?.tag_ids.includes(tag.id)} />{tag.name}</label>)}</div>
        <label>{t('newTag')}<input name="newTag" value={newTagName} maxLength={100} onChange={e => setNewTagName(e.target.value)} /></label>
        <label>{t('category')}<select aria-label={t('category')} name="category" aria-invalid={Boolean(errors.category)} aria-describedby="habit-category-error"><option value="">{t('none')}</option>{categories.data?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>{error('category')}</label>
      </fieldset>
      <div className="form-actions"><Button type="button" onClick={onClose}>{t('cancel')}</Button><Button variant="primary" disabled={busy || tags.isPending || categories.isPending || areas.isPending}>{t('save')}</Button></div>
    </form>
  </Dialog>;
}
