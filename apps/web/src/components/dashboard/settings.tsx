'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { z } from 'zod';
import { api } from '../calendar/data';
import { Button } from '../ui/button';
import { Dialog, Input, Select, Toast, Menu } from '../ui/controls';
import { SectionCard, ListRow, Badge, EmptyState } from '../ui/layout';
import { loadDashboard } from './dashboard';
import { conditionSchema, presetInput, type Condition } from '@/lib/streak/domain';
import { WidgetGrid } from './widget-grid';
import type { WidgetKey, WidgetLayout } from '@/lib/dashboard/layout';
const presetSchema = presetInput.extend({ id: z.string(), is_on: z.boolean() }).strip();
type Preset = z.infer<typeof presetSchema>;
export function DashboardSettings() {
  const t = useTranslations('dashboardUI'), [message, setMessage] = useState(''), [busy, setBusy] = useState(false);
  const query = useQuery({ queryKey: ['dashboard'], queryFn: loadDashboard });
  const labels = useTranslations('dashboardLayout'); const [dragged, setDragged] = useState<WidgetKey | null>(null);
  async function save(layout: WidgetLayout, visibility = query.data!.widgets) { setBusy(true); try { await api('/api/dashboard', z.unknown(), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ widgets: visibility, layout }) }); await query.refetch(); setMessage(t('saved')); } catch { setMessage(t('failed')); } finally { setBusy(false); } }
  function move(id: WidgetKey, target: WidgetKey) { if (busy || id === target || !query.data) return; const rows = [...query.data.layout], from = rows.findIndex(r => r.id === id), to = rows.findIndex(r => r.id === target); rows.splice(to, 0, rows.splice(from, 1)[0]); void save(rows); }
  return <SectionCard title={t('widgets')} description={labels('hint')}>{query.isError && <EmptyState title={t('failed')} action={<Button onClick={() => void query.refetch()}>{t('retry')}</Button>} />}{query.data && <WidgetGrid layout={query.data.layout} render={id => {
    const d = query.data!, item = d.layout.find(r => r.id === id)!, index = d.layout.indexOf(item), on = d.widgets[id];
    return <article className="dashboard-preview" aria-label={t(id)} data-hidden={!on} draggable={!busy} onDragStart={e => { setDragged(id); e.dataTransfer.setData('text/plain', id); e.dataTransfer.effectAllowed = 'move'; }} onDragEnd={() => setDragged(null)} onDragOver={e => { if (dragged && !busy) e.preventDefault(); }} onDrop={e => { e.preventDefault(); if (dragged) move(dragged, id); setDragged(null); }}>
      <strong>{t(id)}</strong>{!on && <span className="muted">{t('hidden')}</span>}
      <div className="dashboard-preview-menu"><Menu label={labels('actions', { name: t(id) })}>
        <Button variant="ghost" role="switch" aria-label={t(id)} aria-checked={on} disabled={busy} onClick={() => void save(d.layout, { ...d.widgets, [id]: !on })}>{labels(on ? 'hide' : 'show')}</Button>
        <Button variant="ghost" disabled={busy} onClick={() => void save(d.layout.map(r => r.id === id ? { ...r, width: r.width === 'full' ? 'half' : 'full' } : r))}>{labels(item.width === 'full' ? 'half' : 'full')}</Button>
        <Button variant="ghost" disabled={busy || index === 0} onClick={() => move(id, d.layout[index - 1].id)}>{labels('earlier')}</Button>
        <Button variant="ghost" disabled={busy || index === d.layout.length - 1} onClick={() => move(id, d.layout[index + 1].id)}>{labels('later')}</Button>
      </Menu></div></article>;
  }} />}<Toast message={message} onClose={() => setMessage('')} /></SectionCard>;
}
export function StreakSettings() {
  const t = useTranslations('streakUI'), [edit, setEdit] = useState<Preset | 'new' | null>(null), [message, setMessage] = useState(''), [busy, setBusy] = useState(false);
  const query = useQuery({ queryKey: ['streak-presets'], queryFn: () => api('/api/streak/presets', z.array(presetSchema)) });
  async function run(url: string, method: string, body: unknown) { setBusy(true); try { await api(url, z.unknown(), { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); await query.refetch(); setMessage(t('saved')); return true; } catch { setMessage(t('failed')); return false; } finally { setBusy(false); } }
  return <div className="ui-page-stack"><SectionCard title={t('title')} description={t('historyHint')} action={<Button variant="primary" onClick={() => setEdit('new')}>{t('add')}</Button>}><ListRow name={t('default')} badges={!query.data?.some(p => p.is_on) && <Badge>{t('active')}</Badge>} actions={<Button disabled={busy} onClick={() => void run('/api/streak', 'PATCH', { active_id: null })}>{t('useDefault')}</Button>} />{query.data?.map(p => <ListRow key={p.id} name={p.name} badges={<Badge>{t(p.is_on ? 'active' : 'inactive')}</Badge>} meta={t(p.gate)} actions={<Menu label={t('actions', { name: p.name })}><Button variant="ghost" onClick={() => setEdit(p)}>{t('edit')}</Button><Button variant="ghost" disabled={busy} onClick={() => void run('/api/streak', 'PATCH', { active_id: p.is_on ? null : p.id })}>{t(p.is_on ? 'deactivate' : 'activate')}</Button></Menu>} />)}{query.isError && <EmptyState title={t('failed')} action={<Button onClick={() => void query.refetch()}>{t('retry')}</Button>} />}</SectionCard>
    {edit && <PresetEditor preset={edit === 'new' ? undefined : edit} busy={busy} close={() => setEdit(null)} save={async body => { if (await run(`/api/streak/presets${edit === 'new' ? '' : `?id=${edit.id}`}`, edit === 'new' ? 'POST' : 'PATCH', body)) setEdit(null); }} />}
    <Toast message={message} onClose={() => setMessage('')} /></div>;
}
function PresetEditor({ preset, busy, close, save }: { preset?: Preset; busy: boolean; close: () => void; save: (body: unknown) => Promise<void> }) {
  const t = useTranslations('streakUI'), [conditions, setConditions] = useState<Condition[]>(preset?.conditions ?? [{ type: 'journal_saved', params: {} }]), [error, setError] = useState('');
  const tags = useQuery({ queryKey: ['streak-tag-options'], queryFn: () => api('/api/tags', z.array(z.object({ id: z.string(), name: z.string() }))) });
  const habits = useQuery({ queryKey: ['streak-habit-options'], queryFn: () => api('/api/habits', z.object({ habits: z.array(z.object({ id: z.string(), name: z.string() })) })) });
  function update(index: number, value: Condition) { setConditions(rows => rows.map((r, i) => i === index ? value : r)); }
  function initial(type: Condition['type']): Condition { if (type === 'actual_minutes_tags') return { type, params: { n: 120, tag_ids: [] } }; if (type === 'habits_specific') return { type, params: { habit_ids: [] } }; if (type === 'habits_done_count' || type === 'tasks_done_count') return { type, params: { n: 1 } }; return { type, params: {} }; }
  return <Dialog title={t(preset ? 'edit' : 'add')} onClose={close}><form className="ui-form" onSubmit={e => { e.preventDefault(); const form = new FormData(e.currentTarget); const body = presetInput.safeParse({ name: form.get('name'), gate: form.get('gate'), conditions }); if (!body.success) { setError(t('invalid')); return; } void save(body.data); }}><label>{t('name')}<Input name="name" defaultValue={preset?.name} required maxLength={100} autoFocus /></label><label>{t('gate')}<Select name="gate" defaultValue={preset?.gate ?? 'and'}><option value="and">{t('and')}</option><option value="or">{t('or')}</option></Select></label>
    {conditions.map((c, index) => <fieldset key={index}><legend>{t('condition', { n: index + 1 })}</legend><label>{t('type')}<Select aria-label={t('conditionType', { n: index + 1 })} value={c.type} onChange={e => update(index, initial(e.target.value as Condition['type']))}>{conditionSchema.options.map(o => { const type = o.shape.type.value; return <option key={type} value={type}>{t(type)}</option>; })}</Select></label>{'n' in c.params && <label>{t(c.type === 'actual_minutes_tags' ? 'minutes' : 'minimum')}<Input type="number" min={1} value={c.params.n} onChange={e => update(index, { ...c, params: { ...c.params, n: Number(e.target.value) } } as Condition)} /></label>}{(c.type === 'habits_specific' || c.type === 'actual_minutes_tags') && <div className="ui-choice-grid">{(c.type === 'habits_specific' ? habits.data?.habits : tags.data)?.map(item => { const selected = c.type === 'habits_specific' ? c.params.habit_ids : c.params.tag_ids; return <label key={item.id}><input type="checkbox" checked={selected.includes(item.id)} onChange={e => { const ids = e.target.checked ? [...selected, item.id] : selected.filter(id => id !== item.id); update(index, c.type === 'habits_specific' ? { ...c, params: { habit_ids: ids } } : { ...c, params: { ...c.params, tag_ids: ids } }); }} />{item.name}</label>; })}</div>}<Button type="button" variant="ghost" disabled={conditions.length === 1} onClick={() => setConditions(rows => rows.filter((_, i) => i !== index))}>{t('remove')}</Button></fieldset>)}
    <Button type="button" disabled={conditions.length >= 30} onClick={() => setConditions(rows => [...rows, initial('journal_saved')])}>{t('addCondition')}</Button><p className="ui-field-error" role="alert">{error}</p><div className="form-actions"><Button type="button" onClick={close}>{t('cancel')}</Button><Button variant="primary" disabled={busy || tags.isPending || habits.isPending}>{t('save')}</Button></div></form></Dialog>;
}
