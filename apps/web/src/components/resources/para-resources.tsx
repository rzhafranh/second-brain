'use client';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { z } from 'zod';
import { api } from '../calendar/data';
import { mutate } from '../tasks/data';
import { resourceSchema } from './data';
import { Button } from '../ui/button';
import { useState } from 'react';
export function ParaResources({ archived = false, project, area, search = '' }: { archived?: boolean; project?: string; area?: string; search?: string }) { const t = useTranslations('resources'); const cache = useQueryClient(); const [error, setError] = useState(''); const data = useQuery({ queryKey: ['resources', 'para'], queryFn: () => api('/api/resources', z.array(resourceSchema)) }); return <section><h2>{t('heading')}</h2>{data.data?.filter(r => (project ? r.project_id === project : area ? r.area_id === area : Boolean(r.archived_at) === archived) && r.name.toLowerCase().includes(search.toLowerCase())).map(row => <article key={row.id} className="task-card"><Link href={`/resources/${row.id}`}>{row.name}</Link>{archived && <Button onClick={async () => { try { await mutate(`/api/resources?id=${row.id}`, 'PATCH', { archived_at: null }); await cache.invalidateQueries(); } catch (e) { setError(e instanceof Error ? e.message : t('failed')); } }}>{t('restore')}</Button>}</article>)}{error && <p role="alert">{error}</p>}</section>; }
