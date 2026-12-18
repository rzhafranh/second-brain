'use client';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { z } from 'zod';
import { api } from '../calendar/data';
import { mutate } from './data';
import { Button } from '../ui/button';
import { ConfirmDelete, Menu } from '../ui/controls';
import { EmptyState, Table } from '../ui/layout';
import { formatDate } from '@/lib/format';
export function Trash() {
  const t = useTranslations('tasks'); const r = useTranslations('resources'); const navigation = useTranslations('nav'); const cache = useQueryClient(); const [message, setMessage] = useState('');
  const data = useQuery({ queryKey: ['trash'], queryFn: () => api('/api/trash', z.array(z.object({ id: z.string(), title: z.string(), kind: z.enum(['task', 'resource', 'journal', 'transaction']), deleted_at: z.string(), remaining_days: z.number() }))) });
  const [deleting, setDeleting] = useState<{ id: string; title: string; kind: string } | null>(null);
  async function run(id: string, action: string, kind: string) { try { await mutate('/api/trash', 'POST', { id, action, kind }); await cache.invalidateQueries(); } catch (e) { setMessage(e instanceof Error ? e.message : t('failed')); } }
   return <section>{data.data?.length ? <Table><thead><tr>{['type', 'title', 'deletedAt', 'remaining', 'actions'].map(key => <th key={key}>{t(key)}</th>)}</tr></thead><tbody>{data.data.map(row => <tr key={row.id}><td>{row.kind === 'resource' ? r('resource') : row.kind === 'journal' ? navigation('journal') : row.kind === 'transaction' ? navigation('expenses') : t('task')}</td><td>{row.title}</td><td>{formatDate(row.deleted_at)}</td><td className="numeric">{row.remaining_days}</td><td><Menu><Button variant="ghost" onClick={() => void run(row.id, 'restore', row.kind)}>{t('restore')}</Button><Button variant="destructive" onClick={() => setDeleting(row)}>{t('purge')}</Button></Menu></td></tr>)}</tbody></Table> : <EmptyState title={t('trash')} description={t('empty')} />}{deleting && <ConfirmDelete name={deleting.title} onClose={() => setDeleting(null)} onConfirm={() => void run(deleting.id, 'purge', deleting.kind)} />}<p role="alert">{message || data.error?.message}</p></section>;
}
