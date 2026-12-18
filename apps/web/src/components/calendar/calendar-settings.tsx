'use client';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api, contextSchema } from './data';
import { Slider, Toast } from '../ui/controls';
import { SectionCard } from '../ui/layout';
export function CalendarSettings() {
  const t = useTranslations('calendar'); const cache = useQueryClient();
  const query = useQuery({ queryKey: ['calendar-context'], queryFn: () => api('/api/calendar-context', contextSchema) });
  const [status, setStatus] = useState('');
  return <SectionCard title={t('appearance')} description={t('actualWidth')}><Slider label={t('actualWidth')} min={50} max={90} value={query.data?.realization_actual_width_pct ?? 75} onSave={async width => { try { const value = await api('/api/calendar-context', contextSchema, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ realization_actual_width_pct: width }) }); cache.setQueryData(['calendar-context'], value); setStatus(t('settingSaved')); } catch { setStatus(t('loadError')); } }} /><Toast message={status} onClose={() => setStatus('')} /></SectionCard>;
}
