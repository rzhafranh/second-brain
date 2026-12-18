'use client';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '../calendar/data';
import { taskColorsSchema } from '@/lib/tasks/colors';
import { SectionCard } from '../ui/layout';
import { Toast } from '../ui/controls';
export function TaskColorSettings() {
  const t = useTranslations('tasks'), cache = useQueryClient(); const [message, setMessage] = useState('');
  const query = useQuery({ queryKey: ['task-colors'], queryFn: () => api('/api/task-colors', taskColorsSchema) });
  return <div className="ui-page-stack">{(['status', 'priority'] as const).map(group => <SectionCard key={group} title={t(group)}>{query.data && Object.entries(query.data[group]).map(([key, color]) => <label className="ui-list-row" key={key}><span className="row-name">{t(key)}</span><input type="color" aria-label={`${t(group)} ${t(key)}`} value={color} onChange={async e => { try { await api('/api/task-colors', taskColorsSchema, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...query.data, [group]: { ...query.data[group], [key]: e.target.value } }) }); await cache.invalidateQueries({ queryKey: ['task-colors'] }); setMessage(t('saved')); } catch { setMessage(t('failed')); } }} /></label>)}</SectionCard>)}<Toast message={message} onClose={() => setMessage('')} /></div>;
}
