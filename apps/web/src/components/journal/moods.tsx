'use client';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { moodColor, moodConfigSchema } from '@/lib/journal/moods';
import { api } from '../calendar/data';
import { Button } from '../ui/button';
import { Dialog, Input, Menu, Select, Toast, ConfirmDelete } from '../ui/controls';
import { EmptyState, ListRow, SectionCard, Skeleton } from '../ui/layout';
export function useMoods() { return useQuery({ queryKey: ['moods'], queryFn: () => api('/api/moods', moodConfigSchema) }); }
export function MoodDot({ color }: { color: string }) { return <span className="ui-color-dot" style={{ backgroundColor: color }} aria-hidden="true" />; }
export function MoodPicker({ value, onChange }: { value: string; onChange: (mood: string) => void }) {
  const t = useTranslations('journalUI'), query = useMoods();
  const [open, setOpen] = useState(false);
  return <div><span className="field-label">{t('mood')}</span><Menu label={t('mood')} open={open} onOpenChange={setOpen} trigger={<Button type="button" aria-label={t('mood')} aria-haspopup="dialog" aria-expanded={open}>{value && <MoodDot color={moodColor(query.data?.scores[value], query.data?.colors)} />}{value || t('chooseMood')}</Button>}>
    {query.isPending ? <Skeleton /> : query.isError ? <Button onClick={() => void query.refetch()}>{t('retry')}</Button> : query.data.active.map(name => <Button type="button" variant="ghost" aria-pressed={name === value} key={name} onClick={() => { onChange(name); setOpen(false); }}><MoodDot color={moodColor(query.data.scores[name], query.data.colors)} />{name}<span className="muted">{query.data.scores[name]}</span></Button>)}
  </Menu></div>;
}
export function MoodSettings() {
  const t = useTranslations('moodUI'), cache = useQueryClient(), query = useMoods();
  const [editing, setEditing] = useState<string | null>(null), [remove, setRemove] = useState<string | null>(null), [busy, setBusy] = useState(false), [message, setMessage] = useState('');
  async function save(input: unknown) { setBusy(true); try { await api('/api/moods', moodConfigSchema, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) }); await Promise.all(['moods', 'journal', 'journal-template', 'journal-review', 'insights', 'dashboard'].map(key => cache.invalidateQueries({ queryKey: [key] }))); setEditing(null); setMessage(t('saved')); } catch { setMessage(t('failed')); } finally { setBusy(false); } }
  return <><SectionCard title={t('title')} description={t('hint')} action={<Button disabled={busy || !query.data} onClick={() => setEditing('')}>{t('add')}</Button>}>
    {query.isPending ? <Skeleton /> : query.isError ? <EmptyState title={t('failed')} action={<Button onClick={() => void query.refetch()}>{t('retry')}</Button>} /> : query.data.active.map(name => <ListRow key={name} name={<><MoodDot color={moodColor(query.data.scores[name], query.data.colors)} />{name}</>} meta={t('scoreValue', { score: query.data.scores[name] })} actions={<Menu label={t('actions', { name })}><Button disabled={busy} onClick={() => setEditing(name)}>{t('edit')}</Button><Button disabled={busy || query.data.active.length <= 1} onClick={() => setRemove(name)}>{t('remove')}</Button></Menu>} />)}
  </SectionCard><SectionCard title={t('colors')} description={t('colorsHint')}>{query.data && Object.entries(query.data.colors).map(([score, color]) => <label className="ui-list-row" key={score}><span className="row-name">{t('scoreValue', { score })}</span><Input type="color" aria-label={t('scoreColor', { score })} value={color} disabled={busy} onChange={e => void save({ action: 'colors', colors: { ...query.data.colors, [score]: e.target.value } })} /></label>)}</SectionCard>
    {editing !== null && <Dialog title={t(editing ? 'edit' : 'add')} onClose={() => setEditing(null)}><form className="ui-form" onSubmit={e => { e.preventDefault(); const data = new FormData(e.currentTarget); const name = String(data.get('name')).trim(); void save(editing ? { action: 'edit', name: editing, nextName: name, score: Number(data.get('score')) } : { action: 'add', name, score: Number(data.get('score')) }); }}><label>{t('name')}<Input name="name" required maxLength={80} defaultValue={editing} autoFocus /></label><label>{t('score')}<Select name="score" defaultValue={query.data?.scores[editing] ?? 3}>{[1, 2, 3, 4, 5].map(score => <option key={score}>{score}</option>)}</Select></label><div className="form-actions"><Button type="button" onClick={() => setEditing(null)}>{t('cancel')}</Button><Button variant="primary" disabled={busy}>{t('save')}</Button></div></form></Dialog>}
    {remove && <ConfirmDelete name={remove} onClose={() => setRemove(null)} onConfirm={() => void save({ action: 'remove', name: remove })} />}
    <Toast message={message} onClose={() => setMessage('')} /></>;
}
