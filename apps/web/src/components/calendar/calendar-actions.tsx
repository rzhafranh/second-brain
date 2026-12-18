'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Button } from '../ui/button';
import { api } from './data';
import { stateSchema } from './operations';
import type { CalendarLayer } from '@/lib/time/calendar';
import type { CalendarTag } from './data';
import { Undo2, Redo2 } from 'lucide-react';
export function CalendarActions({ date, layer, selected, tags, run }: { date: string; layer: CalendarLayer; selected: string[]; tags: CalendarTag[]; run: (value: Record<string, unknown>) => Promise<unknown> }) {
  const t = useTranslations('operations'); const [targetDates, setTargetDates] = useState(date); const [name, setName] = useState(''); const [template, setTemplate] = useState(''); const [mode, setMode] = useState('fill'); const [preview, setPreview] = useState(''); const [tag, setTag] = useState('');
  const state = useQuery({ queryKey: ['calendar-state', date], queryFn: () => api(`/api/calendar-state?date=${date}`, stateSchema), refetchInterval: 10000 });
  if (layer === 'realization') return null;
  const days = () => targetDates.split(/[\s,]+/).filter(Boolean);
   return <div className="calendar-actionbar"><Button variant="icon" aria-label={t('undo')} onClick={() => void run({ action: 'undo' })}><Undo2 size={16} /></Button><Button variant="icon" aria-label={t('redo')} onClick={() => void run({ action: 'redo' })}><Redo2 size={16} /></Button>
    <details><summary title={t('selectionHint')}>{t('copyActions', { count: selected.length }).replace(/\s*\(0[^)]*\)/, '')}</summary><div className="action-panel"><label>{t('mode')}<select value={mode} onChange={e => { setMode(e.target.value); setPreview(''); }}><option value="fill">{t('fill')}</option><option value="replace">{t('replace')}</option></select></label>
      <Button onClick={() => void run({ action: 'plan-copy', ...(selected.length ? { ids: selected } : { date }), mode })}>{t(selected.length ? 'copyPlanBlock' : 'copyPlanDay')}</Button>
      <label>{t('targetDates')}<input aria-label={t('targetDates')} value={targetDates} onChange={e => { setTargetDates(e.target.value); setPreview(''); }} placeholder="YYYY-MM-DD, YYYY-MM-DD" /></label>
      <Button disabled={!selected.length} onClick={() => void run({ action: 'copy', ids: selected, dates: days() })}>{t('copyDates')}</Button><Button disabled={!selected.length} onClick={() => void run({ action: 'copy', ids: selected })}>{t('duplicate')}</Button>
      <label>{t('tag')}<select value={tag} onChange={e => setTag(e.target.value)}><option value="">{t('chooseTag')}</option>{tags.filter(t => !t.archived_at).map(tag => <option key={tag.id} value={tag.id}>{tag.name}</option>)}</select></label><Button disabled={!selected.length || !tag} onClick={() => void run({ action: 'retag', ids: selected, tag_id: tag })}>{t('retag')}</Button><Button disabled={!selected.length} onClick={() => void run({ action: 'delete', ids: selected, both: true })}>{t('deleteSelected')}</Button>
      <label>{t('templateName')}<input value={name} onChange={e => setName(e.target.value)} /></label><Button disabled={!name.trim()} onClick={() => void run({ action: 'template-save', date, layer, name })}>{t('saveTemplate')}</Button>
      <label>{t('template')}<select value={template} onChange={e => { setTemplate(e.target.value); setPreview(''); }}><option value="">{t('chooseTemplate')}</option>{state.data?.templates.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <Button disabled={!template} onClick={async () => { const result = await run({ action: 'template-apply', id: template, dates: days(), layer, mode, preview: true }); if (result && typeof result === 'object' && 'created' in result) { const value = result as { created?: unknown[]; removed?: unknown[]; skipped?: number }; setPreview(t('previewResult', { created: value.created?.length ?? 0, removed: value.removed?.length ?? 0, skipped: value.skipped ?? 0 })); } }}>{t('preview')}</Button>
      {preview && <><p role="status">{preview}</p><Button onClick={() => { void run({ action: 'template-apply', id: template, dates: days(), layer, mode }); setPreview(''); }}>{t('apply')}</Button></>}
      <Button variant="ghost" disabled={!template} onClick={() => void run({ action: 'template-delete', id: template })}>{t('deleteTemplate')}</Button>
    </div></details></div>;
}
