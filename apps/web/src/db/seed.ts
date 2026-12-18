import { eq } from 'drizzle-orm';
import { ulid } from 'ulid';
import type { connectDatabase } from './connection';
import { areas, resourceTypes, settings, tagCategories, tags, habits, habitTags, journalTemplates, expenseCategories } from './schema';
import { defaultMoodScores } from '../lib/journal/domain';
export function seedTimeMapping(db: ReturnType<typeof connectDatabase>['db']) {
  db.transaction(tx => {
    const now = new Date().toISOString();
    if (!tx.select().from(settings).where(eq(settings.key, 'expenses_seeded')).get()) {
      ['Food & Drinks', 'Transport', 'Shopping', 'Bills & Utilities', 'Health', 'Education', 'Entertainment', 'Personal Care', 'Home', 'Travel', 'Gifts & Donations', 'Other', 'Salary', 'Freelance', 'Investment', 'Savings'].forEach((name, sort_order) => tx.insert(expenseCategories).values({ id: ulid(), name, color: '#868E96', sort_order, created_at: now, updated_at: now }).run());
      tx.insert(settings).values({ key: 'expenses_seeded', value: true, createdAt: now, updatedAt: now }).run();
    }
    tx.insert(settings).values({ key: 'mood_scores', value: defaultMoodScores, createdAt: now, updatedAt: now }).onConflictDoNothing().run();
    if (!tx.select().from(settings).where(eq(settings.key, 'journal_seeded')).get()) {
      tx.insert(journalTemplates).values({ id: ulid(), sections: [{ id: 'wins', label: 'Pencapaian/Wins', type: 'list', position: 0, builtin: true }, { id: 'lessons', label: 'Pelajaran', type: 'text', position: 1, builtin: true }, { id: 'tomorrow', label: 'Rencana besok', type: 'text', position: 2, builtin: true }], created_at: now, updated_at: now }).run();
      tx.insert(settings).values({ key: 'journal_seeded', value: true, createdAt: now, updatedAt: now }).run();
    }
    if (!tx.select().from(settings).where(eq(settings.key, 'resource_types_seeded')).get()) {
      for (const name of ['Movies & TV Series', 'Video', 'Documents', 'AI', 'Article', 'Programming', 'Design', 'Art', 'Photography', 'Music', 'Computer & Digital', 'Relationship', 'Study', 'Self Development']) tx.insert(resourceTypes).values({ id: ulid(), name, color: '#868E96', created_at: now, updated_at: now }).onConflictDoNothing().run();
      tx.insert(settings).values({ key: 'resource_types_seeded', value: true, createdAt: now, updatedAt: now }).run();
    }
    if (!tx.select().from(settings).where(eq(settings.key, 'para_seeded')).get()) {
      for (const name of ['Karier', 'Kuliah', 'Kesehatan', 'Keuangan']) tx.insert(areas).values({ id: ulid(), name, created_at: now, updated_at: now }).run();
      tx.insert(settings).values({ key: 'para_seeded', value: true, createdAt: now, updatedAt: now }).run();
    }
    const defaults = [
      ['Produktif', 'productive', '#4C6EF5', ['Deep Work', 'Light Work', 'Belajar', 'Kuliah']],
      ['Perawatan & Rutin', 'maintenance', '#FFA94D', ['Perjalanan', 'Makan', 'Mandi & Rapi', 'Olahraga']],
      ['Istirahat', 'rest', '#868E96', ['Tidur', 'Istirahat']],
      ['Terbuang', 'wasted', '#FA5252', ['Scroll/Terbuang']],
      ['Lainnya', 'neutral', '#38D9A9', ['Sosial', 'Hiburan']],
    ] as const;
    for (const [order, [name, kind, color, names]] of defaults.entries()) {
      let category = tx.select().from(tagCategories).where(eq(tagCategories.name, name)).get();
      if (!category) { category = { id: ulid(), name, kind, color, sort_order: order, created_at: now, updated_at: now }; tx.insert(tagCategories).values(category).run(); }
      for (const tag of names) tx.insert(tags).values({ id: ulid(), name: tag, category_id: category.id, color, activities: [], created_at: now, updated_at: now }).onConflictDoNothing({ target: tags.name }).run();
    }
    const sleep = tx.select().from(tags).where(eq(tags.name, 'Tidur')).get();
    if (!tx.select().from(settings).where(eq(settings.key, 'habits_seeded')).get()) {
      const defaults: { name: string; type: 'check' | 'number' | 'duration'; target: number | null; unit: string | null; tag?: string; builtin?: 'journal' | 'tomorrow_plan' }[] = [
        { name: 'Deep work 5h', type: 'duration', target: 300, unit: 'menit', tag: 'Deep Work' }, { name: 'Light work 3h', type: 'duration', target: 180, unit: 'menit', tag: 'Light Work' }, { name: 'Self Learn 1h', type: 'duration', target: 60, unit: 'menit', tag: 'Belajar' }, { name: 'Daily Reflection 15m', type: 'duration', target: 15, unit: 'menit' },
        { name: 'Read 10p', type: 'number', target: 10, unit: 'halaman' }, { name: '8k Steps', type: 'number', target: 8000, unit: 'langkah' }, { name: 'Water 1.5L', type: 'number', target: 1.5, unit: 'liter' }, { name: 'Tidy Up', type: 'check', target: null, unit: null }, { name: "Tomorrow's Scheduling", type: 'check', target: null, unit: null, builtin: 'tomorrow_plan' }, { name: 'Journal', type: 'check', target: null, unit: null, builtin: 'journal' },
      ];
      defaults.forEach((value, sort_order) => { const id = ulid(); tx.insert(habits).values({ id, name: value.name, type: value.type, target_value: value.target, unit: value.unit, builtin: value.builtin, schedule_days: [0, 1, 2, 3, 4, 5, 6], sort_order, created_at: now, updated_at: now }).run(); if (value.tag) { const tag = tx.select().from(tags).where(eq(tags.name, value.tag)).get()!; tx.insert(habitTags).values({ id: ulid(), habit_id: id, tag_id: tag.id, created_at: now, updated_at: now }).run(); } });
      tx.insert(settings).values({ key: 'habits_seeded', value: true, createdAt: now, updatedAt: now }).run();
    }
    if (sleep) tx.insert(settings).values({ key: 'sleep_tag_id', value: sleep.id, createdAt: now, updatedAt: now }).onConflictDoNothing().run();
    tx.insert(settings).values({ key: 'timezone', value: 'Asia/Jakarta', createdAt: now, updatedAt: now }).onConflictDoNothing().run();
  });
}
