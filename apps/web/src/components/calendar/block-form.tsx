'use client';
import * as Popover from '@radix-ui/react-popover';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { localInput } from '@/lib/time/calendar';
import { localToUtc, duration, boundaryLabel } from '@/lib/time/clock';
import type { Block } from '@/lib/time/types';
import type { CalendarLayer } from '@/lib/time/calendar';
import type { CalendarTag } from './data';
import { RelationPicker } from '../tasks/relation-picker';
import { DatePicker } from '../ui/controls';
import { formatDuration } from '@/lib/format';
import { ChevronDown } from 'lucide-react';
export function BlockForm({ draft, single, tags, timezone, layer, busy, onClose, onSave, onDelete, onOpenLayer, onCopy }: {
  onCopy: (mode: 'fill' | 'replace') => Promise<unknown>;
  single?: Block;
  draft: Block; tags: CalendarTag[]; timezone: string; layer: CalendarLayer; busy: boolean;
  onClose: () => void; onSave: (value: Record<string, unknown>) => Promise<void>; onDelete: (both: boolean) => Promise<void>; onOpenLayer: () => void;
}) {
  const t = useTranslations('calendar'); const errors = useTranslations('errors');
  const op = useTranslations('operations');
  const [tag, setTag] = useState(draft.tag_id);
  const [start, setStart] = useState(localInput(draft.start_at, timezone)); const [end, setEnd] = useState(localInput(draft.end_at, timezone));
  const [title, setTitle] = useState(draft.title ?? ''); const [note, setNote] = useState(draft.note ?? '');
  const [both, setBoth] = useState(true); const [error, setError] = useState(''); const [deleting, setDeleting] = useState(false);
  const [task, setTask] = useState(draft.task_id ?? ''); const [project, setProject] = useState(draft.project_id ?? ''); const [area, setArea] = useState(draft.area_id ?? '');
  const readonly = layer === 'realization'; const selected = tags.find(item => item.id === tag);
  async function save(event: React.FormEvent) {
    event.preventDefault(); if (busy) return; setError('');
    if (!tag) { setError(errors('INVALID_TAG_COUNT')); return; }
    let start_at: string, end_at: string;
    try { start_at = localToUtc(start, timezone); end_at = localToUtc(end, timezone); } catch { setError(errors('INVALID_GRANULARITY')); return; }
    try { await onSave({ layer: draft.layer, tag_id: tag, start_at, end_at, title: title || null, note: note || null, task_id: task || null, project_id: project || null, area_id: area || null, ...(draft.id ? { apply_to_group: both } : {}) }); } catch (e) { setError(e instanceof Error ? e.message : errors('INTERNAL_ERROR')); }
  }
  return <Popover.Root open onOpenChange={open => { if (!open && !busy) onClose(); }}><Popover.Anchor asChild><span className="calendar-popover-anchor" /></Popover.Anchor><Popover.Portal><Popover.Content role="dialog" aria-label={t(readonly ? 'detail' : draft.id ? 'edit' : 'create')} className="block-popover" side="bottom" align="center" collisionPadding={16} onOpenAutoFocus={event => { if (readonly) event.preventDefault(); }}>
    <div className="popover-heading"><h2>{t(readonly ? 'detail' : draft.id ? 'edit' : 'create')}</h2><Button variant="ghost" onClick={onClose} aria-label={t('close')}>×</Button></div>
    <p className="muted">{t(draft.layer)} · {boundaryLabel(draft.start_at, timezone)}–{boundaryLabel(draft.end_at, timezone)} · {formatDuration(duration(draft))}</p>
    {readonly ? <div className="readonly-detail"><p>{selected?.name}</p><p>{draft.title}</p><p>{draft.note}</p><p>{localInput(draft.start_at, timezone)} — {localInput(draft.end_at, timezone)}</p>{[draft.task_id, draft.project_id, draft.area_id].filter(Boolean).map(value => <p key={value}>{value}</p>)}<p className="muted">{t('readonly')}</p><Button onClick={onOpenLayer}>{t(draft.layer === 'plan' ? 'openPlan' : 'openActual')}</Button></div> : <form onSubmit={save}>
      <label>{t('title')}<input aria-label={t('title')} value={title} onChange={e => setTitle(e.target.value)} maxLength={500} /></label>
      <fieldset className="tag-options"><legend>{t('tag')}</legend>{tags.filter(item => !item.archived_at || item.id === draft.tag_id).map(item => <label key={item.id} style={{ borderColor: item.color }} className={tag === item.id ? 'tag-option selected' : 'tag-option'}><input type="radio" name="tag" value={item.id} checked={tag === item.id} onChange={() => setTag(item.id)} />{item.name}</label>)}</fieldset>
      {selected?.activities.length ? <p className="muted">{selected.activities.join(', ')}</p> : null}
      <label>{t('note')}<textarea aria-label={t('note')} value={note} onChange={e => setNote(e.target.value)} maxLength={10000} rows={2} /></label>
      {selected?.activities.map(activity => <Button key={activity} type="button" variant="ghost" onClick={() => setNote(current => current ? `${current}, ${activity}` : activity)}>{activity}</Button>)}
      <div className="ui-datetime-stack"><label>{t('start')}<DatePicker label={t('start')} value={start} onChange={setStart} withTime /></label><label>{t('end')}<DatePicker label={t('end')} value={end} onChange={setEnd} withTime /></label></div>
      <details className="ui-disclosure"><summary>{t('links')}<ChevronDown size={16} className="ui-disclosure-chevron" aria-hidden="true" /></summary><RelationPicker task={task} project={project} area={area} onTask={setTask} onProject={setProject} onArea={setArea} /></details>
      {draft.split_group_id && <label className="checkbox-label"><input type="checkbox" checked={both} onChange={e => { setBoth(e.target.checked); const value = e.target.checked ? draft : single ?? draft; setStart(localInput(value.start_at, timezone)); setEnd(localInput(value.end_at, timezone)); }} />{t('both')}</label>}
      {error && <p role="alert" className="form-error">{error}</p>}
      {draft.id && draft.layer === 'plan' && <div><Button type="button" onClick={() => void onCopy('fill')}>{op('copyPlanBlock')}</Button><Button type="button" variant="ghost" onClick={() => void onCopy('replace')}>{op('replace')}</Button></div>}
      {deleting ? <div className="delete-confirm"><p>{t('confirmDelete')}</p><Button type="button" variant="ghost" onClick={() => setDeleting(false)}>{t('cancel')}</Button><Button type="button" disabled={busy} onClick={async () => { try { await onDelete(both); } catch (e) { setError(e instanceof Error ? e.message : errors('INTERNAL_ERROR')); } }}>{t('delete')}</Button></div> : <div className="form-actions">{draft.id && <Button type="button" variant="ghost" disabled={busy} onClick={() => setDeleting(true)}>{t('delete')}</Button>}<Button type="button" variant="ghost" onClick={onClose}>{t('cancel')}</Button><Button type="submit" disabled={busy}>{t(busy ? 'saving' : 'save')}</Button></div>}
    </form>}
  </Popover.Content></Popover.Portal></Popover.Root>;
}
