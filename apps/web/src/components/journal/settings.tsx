'use client';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { ulid } from 'ulid';
import { z } from 'zod';
import { api } from '../calendar/data';
import { Button } from '../ui/button';
import { Menu, Toast } from '../ui/controls';
import { DeleteButton } from '../ui/delete-button';
import { EmptyState, ListRow, SectionCard, Skeleton } from '../ui/layout';
import { templateSchema } from './data';
import { MoodSettings } from './moods';
export function JournalSettings() {
  const t = useTranslations('journalUI'); const cache = useQueryClient(); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false);
  const query = useQuery({ queryKey: ['journal-template'], queryFn: () => api('/api/journal-template', z.object({ template: templateSchema, mood_scores: z.record(z.string(), z.number()) })) });
  async function save(sections: z.infer<typeof templateSchema>['sections']) {
    setBusy(true);
    try { await api('/api/journal-template', templateSchema, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sections }) }); await cache.invalidateQueries({ queryKey: ['journal-template'] }); await cache.invalidateQueries({ queryKey: ['journal'] }); setMessage(t('saved')); return true; }
    catch { setMessage(t('failed')); return false; } finally { setBusy(false); }
  }
  const sections = query.data?.template.sections ?? [];
  return <div className="ui-page-stack"><SectionCard title={t('template')} description={t('templateHint')}>
    <ListRow name={t('mood')} meta={t('moodPermanent')} />
    {query.isPending ? <Skeleton /> : query.isError ? <EmptyState title={t('failed')} description={t('retryHint')} action={<Button onClick={() => void query.refetch()}>{t('retry')}</Button>} /> : sections.map((s, i) => <ListRow key={s.id} name={s.label} meta={t(s.type)} actions={<Menu label={s.label}>
      <Button disabled={busy || i === 0} aria-label={t('up', { name: s.label })} onClick={() => { const next = [...sections]; [next[i - 1], next[i]] = [next[i], next[i - 1]]; void save(next); }}>{t('up', { name: s.label })}</Button>
      <Button disabled={busy || i === sections.length - 1} aria-label={t('down', { name: s.label })} onClick={() => { const next = [...sections]; [next[i + 1], next[i]] = [next[i], next[i + 1]]; void save(next); }}>{t('down', { name: s.label })}</Button>
      {!busy && <DeleteButton name={s.label} onDelete={async () => { await save(sections.filter(row => row.id !== s.id)); }} />}
    </Menu>} />)}
    <form className="ui-form" onSubmit={async e => { e.preventDefault(); const form = e.currentTarget; const f = new FormData(form); if (await save([...sections, { id: ulid(), label: String(f.get('label')), type: f.get('type') as 'text' | 'list' | 'checklist', position: sections.length, builtin: false }])) form.reset(); }}>
      <label>{t('sectionName')}<input name="label" required maxLength={100} /></label><label>{t('sectionType')}<select name="type"><option value="text">{t('text')}</option><option value="list">{t('list')}</option><option value="checklist">{t('checklist')}</option></select></label><Button disabled={busy || !query.data}>{t('addSection')}</Button>
    </form></SectionCard>
    <MoodSettings /><Toast message={message} onClose={() => setMessage('')} /></div>;
}
