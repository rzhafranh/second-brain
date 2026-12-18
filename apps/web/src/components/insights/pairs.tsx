'use client';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { z } from 'zod';
import { api, tagSchema, categorySchema } from '../calendar/data';
import { pairsSchema } from '@/lib/insights/domain';
import { Button } from '../ui/button';
import { Dialog, Select, Toast, ConfirmDelete } from '../ui/controls';
import { SectionCard, ListRow, EmptyState, Skeleton } from '../ui/layout';
export function useMetrics() {
  const t = useTranslations('insightsUI');
  const tags = useQuery({ queryKey: ['tags'], queryFn: () => api('/api/tags', z.array(tagSchema)) });
  const categories = useQuery({ queryKey: ['categories'], queryFn: () => api('/api/tag-categories', z.array(categorySchema)) });
  const options = [...['mood', 'sleep_prev_night', 'productive_min', 'habit_progress', 'expenses', 'tasks_done'].map(value => ({ value, label: t(value) })), ...(tags.data ?? []).map(tag => ({ value: `tag:${tag.id}`, label: `${t('tag')}: ${tag.name}` })), ...(categories.data ?? []).map(c => ({ value: `category:${c.id}`, label: `${t('category')}: ${c.name}` }))];
  return { options, name: (value: string) => options.find(o => o.value === value)?.label ?? t('unknownMetric'), tags, categories };
}
export function CorrelationPairs({ compact = false }: { compact?: boolean }) {
  const t = useTranslations('insightsUI'), cache = useQueryClient(), metrics = useMetrics();
  const query = useQuery({ queryKey: ['correlation-pairs'], queryFn: () => api('/api/correlation-pairs', pairsSchema) });
  const [open, setOpen] = useState(false), [remove, setRemove] = useState<number | null>(null), [message, setMessage] = useState(''), [busy, setBusy] = useState(false);
  async function save(pairs: z.infer<typeof pairsSchema>['pairs']) { setBusy(true); try { await api('/api/correlation-pairs', pairsSchema, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pairs }) }); await cache.invalidateQueries({ queryKey: ['correlation-pairs'] }); await cache.invalidateQueries({ queryKey: ['insights'] }); setOpen(false); setMessage(t('saved')); } catch { setMessage(t('saveFailed')); } finally { setBusy(false); } }
  const content = <>{query.isPending ? <Skeleton /> : query.isError ? <EmptyState title={t('saveFailed')} action={<Button onClick={() => void query.refetch()}>{t('retry')}</Button>} /> : !compact && (query.data.pairs.length ? query.data.pairs.map((p, i) => <ListRow key={i} name={`${metrics.name(p.x)} × ${metrics.name(p.y)}`} actions={<Button variant="ghost" disabled={busy} onClick={() => setRemove(i)}>{t('remove')}</Button>} />) : <EmptyState title={t('noPairs')} />)}
    {open && <Dialog title={t('addPair')} onClose={() => setOpen(false)}><form className="ui-form" onSubmit={event => { event.preventDefault(); const form = new FormData(event.currentTarget); const x = String(form.get('x')), y = String(form.get('y')); if (x === y || query.data?.pairs.some(p => p.x === x && p.y === y)) { setMessage(t('duplicatePair')); return; } void save([...(query.data?.pairs ?? []), { x, y }]); }}><label>{t('xMetric')}<Select name="x">{metrics.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</Select></label><label>{t('yMetric')}<Select name="y" defaultValue="sleep_prev_night">{metrics.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</Select></label><p className="muted">{t('correlationNote')}</p><div className="form-actions"><Button type="button" onClick={() => setOpen(false)}>{t('cancel')}</Button><Button variant="primary" disabled={busy || !query.data || metrics.tags.isPending || metrics.categories.isPending}>{t('save')}</Button></div></form></Dialog>}
    {remove !== null && query.data && <ConfirmDelete name={`${metrics.name(query.data.pairs[remove].x)} × ${metrics.name(query.data.pairs[remove].y)}`} onClose={() => setRemove(null)} onConfirm={() => void save(query.data!.pairs.filter((_, i) => i !== remove))} />}
    <Toast message={message} onClose={() => setMessage('')} /></>;
  const button = <Button disabled={busy || !query.data || query.data.pairs.length >= 30} onClick={() => setOpen(true)}>{t('addPair')}</Button>;
  return compact ? <>{button}{content}</> : <SectionCard title={t('pairsTitle')} description={t('correlationNote')} action={button}>{content}</SectionCard>;
}
