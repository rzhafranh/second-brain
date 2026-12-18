'use client';
import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { z } from 'zod';
import { Button } from '../ui/button';
import { api, tagSchema } from './data';
import { command, stateSchema } from './operations';
import { pendingReminders } from '@/lib/time/timer';
import { RelationPicker } from '../tasks/relation-picker';
export function TimerControl() {
  const t = useTranslations('operations'); const cache = useQueryClient(); const [open, setOpen] = useState(false); const [tag, setTag] = useState(''); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false); const [tick, setTick] = useState(0); const received = useRef({ at: 0, now: 0 });
  const state = useQuery({ queryKey: ['timer-state'], queryFn: async () => { const result = await api(`/api/calendar-state?date=${new Date().toISOString().slice(0, 10)}`, stateSchema); received.current = { at: Date.now(), now: Date.parse(result.now) }; return result; }, refetchInterval: 10000 });
  const tags = useQuery({ queryKey: ['tags'], queryFn: () => api('/api/tags', z.array(tagSchema)), enabled: open });
  const timer = state.data?.timer;
  const [task, setTask] = useState(''); const [project, setProject] = useState(''); const [area, setArea] = useState('');
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => { const interval = setInterval(() => { setTick(value => value + 1); setElapsed(timer ? Math.max(0, Math.floor((received.current.now + Date.now() - received.current.at - Date.parse(timer.started_at)) / 1000)) : 0); }, 1000); return () => clearInterval(interval); }, [timer]);
  useEffect(() => {
    if (!timer || !state.data) return;
    const key = `timer-reminder:${timer.id}`; const delivered = Number(localStorage.getItem(key) ?? 0);
    const now = new Date(received.current.now + Date.now() - received.current.at).toISOString();
    const pending = pendingReminders(timer.started_at, now, delivered, state.data.reminder_min);
    if (pending.pending) { localStorage.setItem(key, String(pending.count)); setMessage(t('reminder', { count: pending.count })); }
  }, [tick, timer, state.data, t]);
  async function run(value: Record<string, unknown>) {
    setBusy(true); try { const result = await command(value); setMessage(t(result.short ? 'short' : 'timerUpdated')); setOpen(false); await cache.invalidateQueries(); } catch (e) { setMessage(e instanceof Error ? e.message : t('failed')); } finally { setBusy(false); }
  }
  return <div className="timer-control"><Button variant="ghost" disabled={busy} onClick={() => timer ? void run({ action: 'timer-stop', id: timer.id }) : setOpen(value => !value)}>{timer ? `${t('stop')} ${Math.floor(elapsed / 3600)}:${String(Math.floor(elapsed / 60) % 60).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}` : t('startTimer')}</Button>
    {open && <form className="timer-form block-popover" onSubmit={e => { e.preventDefault(); void run({ action: 'timer-start', tag_id: tag, task_id: task || null, project_id: project || null, area_id: area || null }); }}><h2>{t('startTimer')}</h2><label>{t('tag')}<select aria-label={t('timerTag')} value={tag} onChange={e => setTag(e.target.value)}><option value="">{t('chooseTag')}</option>{tags.data?.filter(tag => !tag.archived_at).map(tag => <option key={tag.id} value={tag.id}>{tag.name}</option>)}</select></label><RelationPicker task={task} project={project} area={area} onTask={setTask} onProject={setProject} onArea={setArea} /><Button disabled={busy}>{t('start')}</Button><Button type="button" variant="ghost" onClick={() => setOpen(false)}>{t('cancel')}</Button></form>}
    {message && <div className="calendar-toast" role="status" onClick={() => setMessage('')}>{message}<Button variant="ghost" aria-label={t('close')} onClick={() => setMessage('')}>×</Button></div>}
  </div>;
}
