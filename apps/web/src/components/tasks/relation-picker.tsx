'use client';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { z } from 'zod';
import { api } from '../calendar/data';
import { areaSchema, projectSchema, tasksSchema } from './data';
export function RelationPicker({ task, project, area, onTask, onProject, onArea }: { task: string; project: string; area: string; onTask: (v: string) => void; onProject: (v: string) => void; onArea: (v: string) => void }) {
  const t = useTranslations('tasks'); const tasks = useQuery({ queryKey: ['tasks'], queryFn: () => api('/api/tasks', tasksSchema) }); const projects = useQuery({ queryKey: ['projects'], queryFn: () => api('/api/projects', z.array(projectSchema)) }); const areas = useQuery({ queryKey: ['areas'], queryFn: () => api('/api/areas', z.array(areaSchema)) });
  return <>{[{ key: 'task', value: task, options: tasks.data?.tasks.map(t => ({ id: t.id, name: t.title })) ?? [], change: (id: string) => { onTask(id); const selected = tasks.data?.tasks.find(t => t.id === id); if (selected) { onProject(selected.project_id ?? ''); onArea(selected.area_id ?? ''); } } }, { key: 'project', value: project, options: projects.data ?? [], change: (id: string) => { onProject(id); onArea(projects.data?.find(p => p.id === id)?.area_id ?? ''); } }, { key: 'area', value: area, options: areas.data ?? [], change: onArea }].map(field => <label key={field.key}>{t(field.key)}<input aria-label={t(field.key)} list={`relation-${field.key}`} value={field.value} onChange={e => field.change(e.target.value)} /><datalist id={`relation-${field.key}`}>{field.options.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}</datalist></label>)}</>;
}
