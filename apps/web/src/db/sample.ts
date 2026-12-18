import type Database from 'better-sqlite3';
import { createHash } from 'node:crypto';
import { ulid } from 'ulid';
import { z } from 'zod';

type Row = Record<string, unknown>;
const tables = ['tag_categories', 'tags', 'time_rules', 'areas', 'projects', 'task_series', 'tasks', 'time_blocks', 'habits', 'habit_tags', 'habit_logs', 'journal_entries', 'expense_categories', 'budgets', 'transactions', 'transaction_categories', 'auto_reserved_log', 'settings'] as const;
type Table = typeof tables[number];
const sections = ['tag_categories', 'tags', 'time_rules', 'areas', 'projects', 'tasks', 'time_blocks', 'habits', 'habit_logs', 'journal_entries', 'expense_categories', 'budgets', 'transactions'] as const;
const fixtureSchema = z.object({ meta: z.object({ rules_version: z.literal(3), reference_now: z.iso.datetime({ offset: true }) }), settings: z.record(z.string(), z.unknown()), ...Object.fromEntries(sections.map(t => [t, z.array(z.record(z.string(), z.unknown()))])) });
type Fixture = z.infer<typeof fixtureSchema> & Record<typeof sections[number], Row[]>;
const hash = (row: Row) => createHash('sha256').update(JSON.stringify(row)).digest('hex');
const key = (table: string) => table === 'settings' ? 'key' : table === 'auto_reserved_log' ? 'month' : 'id';
type Mark = { table_name: Table; source_id: string; row_id: string; owned: number; fingerprint: string };
const rows = (db: Database.Database, table: string) => db.prepare(`SELECT * FROM "${table}"`).all() as Row[];

export function parseSample(raw: unknown) {
  const parsed = fixtureSchema.parse(raw) as Fixture;
  for (const table of sections) {
    const records = parsed[table] as Row[]; const ids = new Set<string>();
    for (const row of records) { const id = z.string().min(1).parse(row.id); if (ids.has(id)) throw new Error(`ID duplikat: ${table}/${id}`); ids.add(id); }
  }
  return parsed;
}
export function hasRealData(db: Database.Database) {
  const marks = db.prepare('SELECT * FROM sample_rows').all() as Mark[];
  for (const table of ['projects', 'tasks', 'task_series', 'time_blocks', 'habit_logs', 'journal_entries', 'transactions', 'budgets', 'resources', 'reviews', 'day_templates', 'active_timer', 'activity_log', 'attachments', 'time_rules', 'tags_free']) {
    const owned = new Set(marks.filter(m => m.table_name === table && m.owned).map(m => m.row_id));
    if (rows(db, table).some(r => !owned.has(String(r[key(table)])))) return true;
  }
  const defaults: Record<string, string[]> = {
    areas: ['Karier', 'Kuliah', 'Kesehatan', 'Keuangan'],
    habits: ['Deep work 5h', 'Light work 3h', 'Self Learn 1h', 'Daily Reflection 15m', 'Read 10p', '8k Steps', 'Water 1.5L', 'Tidy Up', "Tomorrow's Scheduling", 'Journal'],
    tags: ['Deep Work', 'Light Work', 'Belajar', 'Kuliah', 'Perjalanan', 'Makan', 'Mandi & Rapi', 'Olahraga', 'Tidur', 'Istirahat', 'Scroll/Terbuang', 'Sosial', 'Hiburan'],
    tag_categories: ['Produktif', 'Perawatan & Rutin', 'Istirahat', 'Terbuang', 'Lainnya'],
    expense_categories: ['Food & Drinks', 'Transport', 'Shopping', 'Bills & Utilities', 'Health', 'Education', 'Entertainment', 'Personal Care', 'Home', 'Travel', 'Gifts & Donations', 'Other', 'Salary', 'Freelance', 'Investment', 'Savings'],
    resource_types: ['Movies & TV Series', 'Video', 'Documents', 'AI', 'Article', 'Programming', 'Design', 'Art', 'Photography', 'Music', 'Computer & Digital', 'Relationship', 'Study', 'Self Development'],
  };
  for (const [table, names] of Object.entries(defaults)) if (rows(db, table).some(r => !names.includes(String(r.name)) && !marks.some(m => m.table_name === table && m.row_id === r.id))) return true;
  return false;
}
export function importSample(db: Database.Database, raw: unknown, options: { force?: boolean; reset?: boolean } = {}) {
  const fixture = parseSample(raw);
  return db.transaction(() => {
    if (hasRealData(db) && !options.force) throw new Error('Database memuat data nyata. Gunakan --force setelah backup.');
    if (options.reset) resetSample(db);
    const stamp = new Date(fixture.meta.reference_now).toISOString();
    const mapping = new Map<string, string>();
    const mark = (table: Table, source: string) => db.prepare('SELECT * FROM sample_rows WHERE table_name=? AND source_id=?').get(table, source) as Mark | undefined;
    function insert(table: Table, source: string, values: Row, reuse?: Row) {
      const previous = mark(table, source);
      if (previous) {
        const existing = db.prepare(`SELECT * FROM "${table}" WHERE "${key(table)}"=?`).get(previous.row_id);
        if (!existing) throw new Error(`Sample berubah/hilang: ${table}/${source}; gunakan --reset-sample.`);
        mapping.set(source, previous.row_id); return previous.row_id;
      }
      const id = reuse ? String(reuse[key(table)]) : String(values[key(table)] ?? ulid());
      if (!reuse) {
        const columns = new Set((db.prepare(`PRAGMA table_info("${table}")`).all() as { name: string }[]).map(c => c.name));
        const row: Row = { ...values, [key(table)]: id, created_at: stamp, updated_at: stamp };
        const entries = Object.entries(row).filter(([k, v]) => columns.has(k) && v !== undefined).map(([k, v]) => [k, typeof v === 'boolean' ? Number(v) : v !== null && typeof v === 'object' ? JSON.stringify(v) : v] as const);
        db.prepare(`INSERT INTO "${table}" (${entries.map(([k]) => `"${k}"`).join(',')}) VALUES (${entries.map(() => '?').join(',')})`).run(...entries.map(([, v]) => v));
      }
      const actual = db.prepare(`SELECT * FROM "${table}" WHERE "${key(table)}"=?`).get(id) as Row;
      db.prepare('INSERT INTO sample_rows VALUES (?,?,?,?,?)').run(table, source, id, reuse ? 0 : 1, hash(actual)); mapping.set(source, id); return id;
    }
    function ref(value: unknown): string | null { if (value === null || value === undefined) return null; const id = mapping.get(String(value)); if (!id) throw new Error(`Referensi tidak dikenal: ${value}`); return id; }
    function base(row: Row): Row { const next = { ...row }; delete next.id; for (const column of ['category_id', 'project_id', 'area_id', 'task_id', 'parent_task_id', 'habit_id']) if (column in next) next[column] = ref(next[column]); return next; }
    for (const table of ['tag_categories', 'tags', 'areas', 'expense_categories'] as const) for (const row of fixture[table] as Row[]) {
      const reused = db.prepare(`SELECT * FROM "${table}" WHERE name=?`).get(row.name) as Row | undefined;
      insert(table, String(row.id), { color: '#868E96', ...base(row) }, reused);
    }
    for (const row of fixture.time_rules as Row[]) insert('time_rules', String(row.id), { ...base(row), subject_id: ref(row.subject_id) });
    for (const row of fixture.projects as Row[]) insert('projects', String(row.id), base(row));
    const taskRows = fixture.tasks as Row[];
    // Allocate parents first; the fixture is not required to be topologically sorted.
    for (const r of taskRows) mapping.set(String(r.id), mark('tasks', String(r.id))?.row_id ?? ulid());
    for (const r of taskRows) if (r.recurrence_group_id && !mapping.has(String(r.recurrence_group_id))) {
      const group = taskRows.filter(t => t.recurrence_group_id === r.recurrence_group_id);
      insert('task_series', String(r.recurrence_group_id), { frequency: r.recurrence_frequency, weekdays: r.recurrence_weekdays ?? [], until: r.recurrence_until, generated_through: group.map(t => String(t.due_date)).sort().at(-1), template: { title: r.title, status: r.status, priority: r.priority, notes: r.notes ?? '', estimate_min: r.estimate_min, project_id: ref(r.project_id), area_id: ref(r.area_id) } });
    }
    for (const r of taskRows) insert('tasks', String(r.id), { ...base(r), id: mapping.get(String(r.id)), notes: r.notes ?? '', series_id: ref(r.recurrence_group_id) });
    for (const r of fixture.time_blocks as Row[]) {
      const tagIds = z.array(z.string()).length(1).parse(r.tag_ids);
      const start = new Date(String(r.start_at)).toISOString(), end = new Date(String(r.end_at)).toISOString();
      if (r.layer === 'actual' && end > stamp) throw new Error('Actual melewati reference_now.');
      if (!mark('time_blocks', String(r.id)) && db.prepare('SELECT id FROM time_blocks WHERE layer=? AND start_at < ? AND end_at > ?').get(r.layer, end, start)) throw new Error('Blok sample beririsan dengan blok yang ada.');
      if (r.split_group_id && !mapping.has(String(r.split_group_id))) mapping.set(String(r.split_group_id), ulid());
      insert('time_blocks', String(r.id), { ...base(r), tag_id: ref(tagIds[0]), start_at: start, end_at: end, split_group_id: ref(r.split_group_id) });
    }
    for (const r of fixture.habits as Row[]) {
      const reused = db.prepare('SELECT * FROM habits WHERE name=?').get(r.name) as Row | undefined;
      const id = insert('habits', String(r.id), { ...base(r), builtin: r.name === 'Journal' ? 'journal' : null }, reused);
      for (const tag of z.array(z.string()).parse(r.tag_ids)) insert('habit_tags', `${r.id}:${tag}`, { habit_id: id, tag_id: ref(tag) }, db.prepare('SELECT * FROM habit_tags WHERE habit_id=? AND tag_id=?').get(id, ref(tag)) as Row | undefined);
    }
    for (const r of fixture.habit_logs as Row[]) insert('habit_logs', String(r.id), base(r));
    for (const r of fixture.journal_entries as Row[]) {
      const alreadyImported = mark('journal_entries', String(r.id));
      const id = insert('journal_entries', String(r.id), base(r));
      if (!alreadyImported) {
        db.prepare('DELETE FROM journal_fts WHERE entry_id=?').run(id);
        db.prepare('INSERT INTO journal_fts(entry_id,title,body_md,sections) VALUES (?,?,?,?)').run(id, r.title, r.body_md, Object.values(r.sections as Row).flat().join(' '));
      }
    }
    for (const r of fixture.budgets as Row[]) insert('budgets', String(r.id), base(r));
    for (const r of fixture.transactions as Row[]) {
      if (z.array(z.unknown()).parse(r.attachments).length) throw new Error('Fixture lampiran belum didukung; tidak boleh diabaikan.');
      const categories = z.array(z.string()).min(1).parse(r.category_ids); if (new Set(categories).size !== categories.length || !categories.includes(String(r.primary_category_id))) throw new Error('Kategori primer tidak valid.');
      const id = insert('transactions', String(r.id), { ...base(r), description: r.description ?? '' });
      for (const category of categories) insert('transaction_categories', `${r.id}:${category}`, { transaction_id: id, category_id: ref(category), is_primary: category === r.primary_category_id });
      if (r.is_auto_reserved) insert('auto_reserved_log', String(r.auto_reserved_for_month), { month: r.auto_reserved_for_month, status: 'active' });
    }
    for (const [name, value] of Object.entries(fixture.settings)) {
      const existing = db.prepare('SELECT * FROM settings WHERE key=?').get(name) as Row | undefined;
      insert('settings', name, { key: name, value: JSON.stringify(name === 'sleep_tag_id' ? ref(value) : value) }, existing);
    }
    return { actual: db.prepare("SELECT count(*) n FROM time_blocks b JOIN sample_rows s ON s.table_name='time_blocks' AND s.row_id=b.id WHERE layer='actual'").get(), plan: db.prepare("SELECT count(*) n FROM time_blocks b JOIN sample_rows s ON s.table_name='time_blocks' AND s.row_id=b.id WHERE layer='plan'").get() };
  }).immediate();
}
export function resetSample(db: Database.Database) { return db.transaction(() => resetSampleRows(db)).immediate(); }
function resetSampleRows(db: Database.Database) {
  const marks = db.prepare('SELECT * FROM sample_rows').all() as Mark[];
  const owned = marks.filter(m => m.owned);
  // Refuse rather than detach/delete real rows that began referencing sample entities.
  const ids = new Set(owned.filter(m => m.table_name !== 'settings').map(m => m.row_id));
  const allTables = (db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as { name: string }[]).map(r => r.name).filter(t => t !== 'sample_rows' && !t.includes('fts') && !t.startsWith('sqlite_') && !t.startsWith('__'));
  for (const table of allTables) for (const row of rows(db, table)) {
    const isOwned = owned.some(m => m.table_name === table && m.row_id === String(row[key(table)]));
    if (!isOwned && Object.entries(row).some(([column, value]) => column.endsWith('_id') && ids.has(String(value)))) throw new Error(`Reset ditolak: data non-sample ${table} merujuk sample.`);
  }
  for (const table of [...tables].reverse()) for (const m of owned.filter(m => m.table_name === table)) {
    const row = db.prepare(`SELECT * FROM "${table}" WHERE "${key(table)}"=?`).get(m.row_id) as Row | undefined;
    if (row && hash(row) !== m.fingerprint) throw new Error(`Reset ditolak: sample ${table}/${m.source_id} telah diedit.`);
    if (table === 'journal_entries') db.prepare('DELETE FROM journal_fts WHERE entry_id=?').run(m.row_id);
    db.prepare(`DELETE FROM "${table}" WHERE "${key(table)}"=?`).run(m.row_id);
  }
  db.prepare('DELETE FROM sample_rows').run();
}
