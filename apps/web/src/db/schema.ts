import { sqliteTable, text, integer, real, index, check, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import type { Rule, StreakState } from '../lib/streak/domain';

const timestamps = () => ({ created_at: text('created_at').notNull(), updated_at: text('updated_at').notNull() });
export const streakPresets = sqliteTable('streak_presets', { id: text('id').primaryKey(), name: text('name').notNull(), gate: text('gate', { enum: ['and', 'or'] }).notNull(), is_on: integer('is_on', { mode: 'boolean' }).notNull().default(false), conditions: text('conditions', { mode: 'json' }).$type<Rule['conditions']>().notNull(), ...timestamps() }, t => [uniqueIndex('one_active_streak_preset').on(t.is_on).where(sql`${t.is_on}=1`), check('streak_gate', sql`${t.gate} IN ('and','or')`) ]);
export const streakRuleHistory = sqliteTable('streak_rule_history', { id: text('id').primaryKey(), effective_from: text('effective_from').notNull(), preset_id: text('preset_id'), snapshot: text('snapshot', { mode: 'json' }).$type<Rule | null>(), ...timestamps() }, t => [index('streak_effective').on(t.effective_from)]);
export const streakDays = sqliteTable('streak_days', { date: text('date').primaryKey(), qualified: integer('qualified', { mode: 'boolean' }).notNull(), qualified_at: text('qualified_at'), rule_preset_id: text('rule_preset_id'), ...timestamps() });
export const streakState = sqliteTable('streak_state', { id: text('id').primaryKey(), processed_through: text('processed_through').notNull(), value: text('value', { mode: 'json' }).$type<StreakState>().notNull(), ...timestamps() });
// Sidecar ownership avoids marking shared built-in vocabulary as disposable sample data.
export const sampleRows = sqliteTable('sample_rows', { table_name: text('table_name').notNull(), source_id: text('source_id').notNull(), row_id: text('row_id').notNull(), owned: integer('owned', { mode: 'boolean' }).notNull(), fingerprint: text('fingerprint').notNull() }, t => [uniqueIndex('sample_source').on(t.table_name, t.source_id), uniqueIndex('sample_row').on(t.table_name, t.row_id)]);
export const expenseCategories = sqliteTable('expense_categories', { id: text('id').primaryKey(), name: text('name').notNull().unique(), color: text('color').notNull(), sort_order: integer('sort_order').notNull().default(0), ...timestamps() });
export const budgets = sqliteTable('budgets', { id: text('id').primaryKey(), category_id: text('category_id').notNull().references(() => expenseCategories.id), year_month: text('year_month'), amount_idr: integer('amount_idr').notNull(), ...timestamps() }, t => [uniqueIndex('budget_category_month').on(t.category_id, sql`coalesce(${t.year_month},'default')`), check('budget_amount', sql`${t.amount_idr} >= 0`)]);
export const transactions = sqliteTable('transactions', {
  id: text('id').primaryKey(), name: text('name').notNull(), date: text('date').notNull(), flow: text('flow', { enum: ['income', 'outcome', 'reserved'] }).notNull(), amount_idr: integer('amount_idr').notNull(), description: text('description').notNull().default(''),
  project_id: text('project_id').references(() => projects.id), area_id: text('area_id').references(() => areas.id), time_block_id: text('time_block_id').references(() => timeBlocks.id),
  is_auto_reserved: integer('is_auto_reserved', { mode: 'boolean' }).notNull().default(false), auto_reserved_for_month: text('auto_reserved_for_month'), deleted_at: text('deleted_at'), ...timestamps(),
}, t => [index('transaction_date').on(t.date), uniqueIndex('auto_reserved_month').on(t.auto_reserved_for_month), check('transaction_values', sql`${t.flow} IN ('income','outcome','reserved') AND ${t.amount_idr} > 0 AND (${t.is_auto_reserved}=0 OR (${t.flow}='reserved' AND ${t.auto_reserved_for_month} IS NOT NULL))`)]);
export const transactionCategories = sqliteTable('transaction_categories', { id: text('id').primaryKey(), transaction_id: text('transaction_id').notNull().references(() => transactions.id, { onDelete: 'cascade' }), category_id: text('category_id').notNull().references(() => expenseCategories.id), is_primary: integer('is_primary', { mode: 'boolean' }).notNull(), ...timestamps() }, t => [uniqueIndex('transaction_category_unique').on(t.transaction_id, t.category_id), uniqueIndex('transaction_primary').on(t.transaction_id).where(sql`${t.is_primary}=1`)]);
export const autoReservedLog = sqliteTable('auto_reserved_log', { month: text('month').primaryKey(), status: text('status', { enum: ['active', 'skipped', 'user_deleted'] }).notNull(), amount_edited_by_user: integer('amount_edited_by_user', { mode: 'boolean' }).notNull().default(false), ...timestamps() }, t => [check('reserved_status', sql`${t.status} IN ('active','skipped','user_deleted')`)]);
export type JournalSection = { id: string; label: string; type: 'text' | 'list' | 'checklist'; position: number; builtin: boolean };
export type JournalValues = Record<string, string | string[] | { text: string; done: boolean }[]>;
export const journalTemplates = sqliteTable('journal_templates', { id: text('id').primaryKey(), sections: text('sections', { mode: 'json' }).$type<JournalSection[]>().notNull(), ...timestamps() });
export const journalEntries = sqliteTable('journal_entries', {
  id: text('id').primaryKey(), date: text('date').notNull().unique(), title: text('title').notNull().default(''), mood: text('mood').notNull(),
  sections: text('sections', { mode: 'json' }).$type<JournalValues>().notNull(), body_md: text('body_md').notNull().default(''),
  project_id: text('project_id').references(() => projects.id), area_id: text('area_id').references(() => areas.id), deleted_at: text('deleted_at'), ...timestamps(),
}, t => [index('journal_deleted').on(t.deleted_at)]);
export const reviews = sqliteTable('reviews', { id: text('id').primaryKey(), type: text('type', { enum: ['week', 'month'] }).notNull(), period_start: text('period_start').notNull(), period_end: text('period_end').notNull(), reflection_md: text('reflection_md').notNull().default(''), ...timestamps() }, t => [uniqueIndex('review_period').on(t.type, t.period_start), check('review_type', sql`${t.type} IN ('week','month') AND ${t.period_end} >= ${t.period_start}`)]);
export const habits = sqliteTable('habits', {
  id: text('id').primaryKey(), name: text('name').notNull(), type: text('type', { enum: ['check', 'number', 'duration'] }).notNull(),
  target_value: real('target_value'), unit: text('unit'), schedule_days: text('schedule_days', { mode: 'json' }).$type<number[]>().notNull(),
  area_id: text('area_id').references(() => areas.id), sort_order: integer('sort_order').notNull().default(0), archived_at: text('archived_at'), builtin: text('builtin', { enum: ['journal', 'tomorrow_plan'] }), ...timestamps(),
}, t => [check('habit_type_target', sql`${t.type} IN ('check','number','duration') AND (${t.type} = 'check' OR ${t.target_value} > 0)`) ]);
export const habitTags = sqliteTable('habit_tags', { id: text('id').primaryKey(), habit_id: text('habit_id').notNull().references(() => habits.id, { onDelete: 'cascade' }), tag_id: text('tag_id').notNull().references(() => tags.id), ...timestamps() }, t => [uniqueIndex('habit_tag_unique').on(t.habit_id, t.tag_id)]);
export const habitLogs = sqliteTable('habit_logs', { id: text('id').primaryKey(), habit_id: text('habit_id').notNull().references(() => habits.id, { onDelete: 'cascade' }), date: text('date').notNull(), value: real('value'), source: text('source', { enum: ['manual', 'auto'] }).notNull(), completed: integer('completed', { mode: 'boolean' }), ...timestamps() }, t => [uniqueIndex('habit_log_unique').on(t.habit_id, t.date), index('habit_log_date').on(t.date), check('habit_log_source', sql`${t.source} IN ('manual','auto') AND (${t.value} IS NULL OR ${t.value} >= 0)`) ]);
export const activityLog = sqliteTable('activity_log', { id: text('id').primaryKey(), at: text('at').notNull(), local_date: text('local_date').notNull(), type: text('type', { enum: ['time_block', 'timer', 'task_done', 'habit_log', 'journal_save', 'transaction_add', 'resource_change', 'app_open'] }).notNull(), entity_type: text('entity_type').notNull(), entity_id: text('entity_id'), ...timestamps() }, t => [index('activity_date_type').on(t.local_date, t.type), check('activity_type', sql`${t.type} IN ('time_block','timer','task_done','habit_log','journal_save','transaction_add','resource_change','app_open')`) ]);
export const resourceTypes = sqliteTable('resource_types', { id: text('id').primaryKey(), name: text('name').notNull().unique(), color: text('color').notNull(), ...timestamps() });
export const resources = sqliteTable('resources', {
  id: text('id').primaryKey(), name: text('name').notNull(), url: text('url'), domain: text('domain'), description: text('description').notNull().default(''),
  type_id: text('type_id').references(() => resourceTypes.id), status: text('status', { enum: ['inbox', 'not_reviewed', 'in_reviewing', 'reviewed'] }).notNull().default('not_reviewed'),
  pinned: integer('pinned', { mode: 'boolean' }).notNull().default(false), notes_md: text('notes_md').notNull().default(''), added_date: text('added_date').notNull(),
  project_id: text('project_id').references(() => projects.id), area_id: text('area_id').references(() => areas.id), archived_at: text('archived_at'), deleted_at: text('deleted_at'), ...timestamps(),
}, t => [index('resource_url').on(t.url), index('resource_date').on(t.added_date), check('resource_status', sql`${t.status} IN ('inbox','not_reviewed','in_reviewing','reviewed') AND ${t.pinned} IN (0,1)`) ]);
export const tagsFree = sqliteTable('tags_free', { id: text('id').primaryKey(), name: text('name').notNull().unique(), ...timestamps() });
export const resourceTags = sqliteTable('resource_tags', { id: text('id').primaryKey(), resource_id: text('resource_id').notNull().references(() => resources.id, { onDelete: 'cascade' }), tag_id: text('tag_id').notNull().references(() => tagsFree.id, { onDelete: 'cascade' }), ...timestamps() }, t => [uniqueIndex('resource_tag_unique').on(t.resource_id, t.tag_id)]);
export const areas = sqliteTable('areas', { id: text('id').primaryKey(), name: text('name').notNull(), description: text('description'), icon: text('icon'), archived_at: text('archived_at'), ...timestamps() });
export const projects = sqliteTable('projects', { id: text('id').primaryKey(), name: text('name').notNull(), description: text('description'), status: text('status', { enum: ['planning', 'active', 'on_hold', 'completed'] }).notNull().default('planning'), area_id: text('area_id').references(() => areas.id), start_date: text('start_date'), due_date: text('due_date'), archived_at: text('archived_at'), ...timestamps() });
export const taskSeries = sqliteTable('task_series', { id: text('id').primaryKey(), frequency: text('frequency', { enum: ['daily', 'weekly'] }).notNull(), weekdays: text('weekdays', { mode: 'json' }).$type<number[]>().notNull(), until: text('until'), generated_through: text('generated_through').notNull(), ended_at: text('ended_at'), template: text('template', { mode: 'json' }).$type<unknown>().notNull(), ...timestamps() });
export const tasks = sqliteTable('tasks', {
  id: text('id').primaryKey(), title: text('title').notNull(), notes: text('notes').notNull().default(''),
  status: text('status', { enum: ['inbox', 'in_progress', 'hold', 'completed', 'canceled'] }).notNull().default('inbox'),
  priority: text('priority', { enum: ['low', 'medium', 'high'] }).notNull().default('medium'), due_date: text('due_date'), completed_at: text('completed_at'),
  parent_task_id: text('parent_task_id'), estimate_min: integer('estimate_min'), project_id: text('project_id').references(() => projects.id), area_id: text('area_id').references(() => areas.id),
  series_id: text('series_id').references(() => taskSeries.id), sort_order: integer('sort_order').notNull().default(0), archived_at: text('archived_at'), deleted_at: text('deleted_at'), ...timestamps(),
}, t => [index('tasks_parent').on(t.parent_task_id), index('tasks_due').on(t.due_date), index('tasks_series').on(t.series_id), check('task_status', sql`${t.status} IN ('inbox','in_progress','hold','completed','canceled') AND ${t.priority} IN ('low','medium','high') AND ((${t.status} = 'completed' AND ${t.completed_at} IS NOT NULL) OR (${t.status} <> 'completed' AND ${t.completed_at} IS NULL))`), check('task_estimate', sql`${t.estimate_min} IS NULL OR (${t.estimate_min} > 0 AND ${t.estimate_min} % 10 = 0)`) ]);
export const taskChecklistItems = sqliteTable('task_checklist_items', { id: text('id').primaryKey(), task_id: text('task_id').notNull().references(() => tasks.id, { onDelete: 'cascade' }), text: text('text').notNull(), done: integer('done', { mode: 'boolean' }).notNull().default(false), position: integer('position').notNull().default(0), ...timestamps() });
export const tagCategories = sqliteTable('tag_categories', {
  id: text('id').primaryKey(), name: text('name').notNull(),
  kind: text('kind', { enum: ['productive', 'maintenance', 'rest', 'wasted', 'neutral'] }).notNull(),
  color: text('color').notNull(), sort_order: integer('sort_order').notNull().default(0), ...timestamps(),
}, t => [check('category_kind', sql`${t.kind} IN ('productive','maintenance','rest','wasted','neutral')`)]);
export const tags = sqliteTable('tags', {
  id: text('id').primaryKey(), name: text('name').notNull().unique(),
  category_id: text('category_id').notNull().references(() => tagCategories.id),
  color: text('color').notNull(), icon: text('icon'), description: text('description'),
  activities: text('activities', { mode: 'json' }).$type<string[]>().notNull().default([]),
  default_duration_min: integer('default_duration_min'), archived_at: text('archived_at'), ...timestamps(),
}, t => [check('tag_duration', sql`${t.default_duration_min} IS NULL OR (${t.default_duration_min} > 0 AND ${t.default_duration_min} % 10 = 0)`)]);
export const timeRules = sqliteTable('time_rules', {
  id: text('id').primaryKey(), subject_type: text('subject_type', { enum: ['tag', 'category'] }).notNull(), subject_id: text('subject_id').notNull(),
  rule: text('rule', { enum: ['at_least', 'at_most'] }).notNull(), minutes: integer('minutes').notNull(),
  period: text('period', { enum: ['day', 'week'] }).notNull(), active: integer('active', { mode: 'boolean' }).notNull().default(true), ...timestamps(),
}, t => [check('rule_values', sql`${t.subject_type} IN ('tag','category') AND ${t.rule} IN ('at_least','at_most') AND ${t.period} IN ('day','week') AND ${t.minutes} >= 0 AND ${t.active} IN (0,1)`)]);
export const timeBlocks = sqliteTable('time_blocks', {
  id: text('id').primaryKey(), layer: text('layer', { enum: ['plan', 'actual'] }).notNull(),
  tag_id: text('tag_id').notNull().references(() => tags.id), start_at: text('start_at').notNull(), end_at: text('end_at').notNull(),
  title: text('title'), note: text('note'), task_id: text('task_id'), project_id: text('project_id'), area_id: text('area_id'),
  split_group_id: text('split_group_id'), source: text('source', { enum: ['manual', 'timer', 'template', 'copy'] }).notNull().default('manual'), ...timestamps(),
}, t => [
  index('blocks_layer_start').on(t.layer, t.start_at), index('blocks_end').on(t.end_at), index('blocks_tag').on(t.tag_id),
  index('blocks_task').on(t.task_id), index('blocks_project').on(t.project_id), index('blocks_split').on(t.split_group_id),
  check('block_layer', sql`${t.layer} IN ('plan','actual')`), check('block_source', sql`${t.source} IN ('manual','timer','template','copy')`),
  check('block_time', sql`length(${t.start_at}) = 24 AND length(${t.end_at}) = 24 AND strftime('%Y-%m-%dT%H:%M:%fZ', ${t.start_at}) IS NOT NULL AND strftime('%Y-%m-%dT%H:%M:%fZ', ${t.end_at}) IS NOT NULL AND strftime('%Y-%m-%dT%H:%M:%fZ', ${t.start_at}) = ${t.start_at} AND strftime('%Y-%m-%dT%H:%M:%fZ', ${t.end_at}) = ${t.end_at} AND unixepoch(${t.start_at}) % 600 = 0 AND unixepoch(${t.end_at}) % 600 = 0 AND substr(${t.start_at},21,3) = '000' AND substr(${t.end_at},21,3) = '000' AND ${t.end_at} > ${t.start_at}`),
]);
export const dayTemplates = sqliteTable('day_templates', {
  id: text('id').primaryKey(), name: text('name').notNull(),
  blocks: text('blocks', { mode: 'json' }).$type<{ start_min: number; end_min: number; tag_id: string; title?: string }[]>().notNull(), ...timestamps(),
});
export const activeTimer = sqliteTable('active_timer', {
  id: text('id').primaryKey(), started_at: text('started_at').notNull(), tag_id: text('tag_id').notNull().references(() => tags.id),
  task_id: text('task_id'), project_id: text('project_id'), area_id: text('area_id'), note: text('note'), ...timestamps(),
}, () => [uniqueIndex('single_active_timer').on(sql`(1)`)]);

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value', { mode: 'json' }).$type<unknown>().notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const attachments = sqliteTable('attachments', {
  id: text('id').primaryKey(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull(),
  filePath: text('file_path').notNull(),
  originalName: text('original_name').notNull(),
  mime: text('mime').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});
