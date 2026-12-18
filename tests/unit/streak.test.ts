import { beforeEach, afterEach, test, expect } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { connectDatabase } from '../../apps/web/src/db/connection';
import { seedTimeMapping } from '../../apps/web/src/db/seed';
import { StreakService } from '../../apps/web/src/lib/streak/service';
import { initialState, step, qualifies, type Rule, type Evidence } from '../../apps/web/src/lib/streak/domain';
import { recordActivity } from '../../apps/web/src/lib/habits/activity';
import { streakDays, streakPresets } from '../../apps/web/src/db/schema';
let c: ReturnType<typeof connectDatabase>, folder: string, now: Date, service: StreakService;
beforeEach(() => { folder = mkdtempSync(path.join(process.env.LOCALAPPDATA!, 'Temp/opencode/streak-')); c = connectDatabase(path.join(folder, 'test.db')); migrate(c.db, { migrationsFolder: path.resolve('apps/web/src/db/migrations') }); seedTimeMapping(c.db); now = new Date('2026-11-01T10:00:00Z'); service = new StreakService(c.db, () => now, 'UTC'); });
afterEach(() => { c.sqlite.close(); rmSync(folder, { recursive: true, force: true }); });
function at(day: number, time = '10:00') { now = new Date(`2026-11-${String(day).padStart(2, '0')}T${time}:00Z`); }
function open(day: number, time?: string) { at(day, time); recordActivity(c.db, 'app_open', 'app', null, () => now, 'UTC'); return service.advance(); }
function ten() { for (let d = 1; d <= 10; d++) open(d); }
const empty: Evidence = { activity: true, habits: [], transaction: false, journal: false, actual: {}, tasks: 0 };
const rule = (gate: Rule['gate'] = 'or'): Rule => ({ id: 'a', name: 'A', gate, conditions: [{ type: 'journal_saved', params: {} }, { type: 'habits_done_count', params: { n: 3 } }] });
test('SK-01 opening on consecutive days counts 1 then 2, repeated advance idempotent', () => { expect(open(1).current_count).toBe(1); expect(service.advance().current_count).toBe(1); expect(open(2)).toMatchObject({ current_count: 2, status: 'active' }); });
test('SK-02 missing day breaks temporarily, recovery deadline next midnight', () => { ten(); at(12, '00:00'); expect(service.advance()).toMatchObject({ current_count: 10, status: 'broken_recoverable', recover_until: '2026-11-13T00:00:00.000Z' }); });
test('SK-03 recovery 10 to 11 does not count missed day', () => { ten(); expect(open(12, '15:00')).toMatchObject({ current_count: 11, status: 'active' }); });
test('SK-04 second missing day resets but preserves best', () => { ten(); at(13, '00:00'); expect(service.advance()).toMatchObject({ current_count: 0, best_count: 10, status: 'reset' }); });
test('SK-05 activity after reset restarts at 1', () => { ten(); at(13, '00:00'); service.advance(); expect(open(13)).toMatchObject({ current_count: 1, best_count: 10 }); });
test('SK-06 best advances with new record', () => { ten(); expect(open(11)).toMatchObject({ current_count: 11, best_count: 11 }); });
test('SK-07 multi-day catch-up resets then today begins at 1', () => { ten(); expect(open(14)).toMatchObject({ current_count: 1, best_count: 10, status: 'active' }); });
test('SK-08 23:59 recovery persists at next midnight', () => { ten(); expect(open(12, '23:59').current_count).toBe(11); at(13, '00:00'); expect(service.advance()).toMatchObject({ current_count: 11, status: 'active' }); });
test('SK-09 preset OR and AND evaluate same evidence differently', () => { expect(qualifies(rule('or'), { ...empty, journal: true })).toBe(true); expect(qualifies(rule('and'), { ...empty, journal: true })).toBe(false); });
test('SK-10 at most one active preset in transaction', () => { const a = service.save(ruleBody('A')), b = service.save(ruleBody('B')); service.activate(a.id); service.activate(b.id); expect(service.list().filter(p => p.is_on).map(p => p.id)).toEqual([b.id]); expect(() => c.db.update(streakPresets).set({ is_on: true }).run()).toThrow(); });
function ruleBody(name: string) { return { name, gate: 'and', conditions: [{ type: 'journal_saved', params: {} }] }; }
test('SK-11 rule activation freezes yesterday and governs today; edit does not rewrite history', () => { open(19); at(20); const p = service.save(ruleBody('A')); service.activate(p.id); expect(service.advance()).toMatchObject({ current_count: 1, qualified: false }); const yesterday = c.db.select().from(streakDays).all(); expect(yesterday.find(d => d.date === '2026-11-19')?.qualified).toBe(true); service.save({ name: 'Renamed', gate: 'or', conditions: [{ type: 'transaction_min1', params: {} }] }, p.id); expect(c.db.select().from(streakDays).all()).toEqual(yesterday); expect(service.rule('2026-11-20')?.name).toBe('Renamed'); });
test('SK-12 app_open alone does not recover a selected-tag preset', () => { ten(); at(11); const tag = c.sqlite.prepare('SELECT id FROM tags LIMIT 1').get() as { id: string }; const p = service.save({ name: 'Deep', gate: 'and', conditions: [{ type: 'actual_minutes_tags', params: { n: 120, tag_ids: [tag.id] } }] }); service.activate(p.id); expect(open(12).status).toBe('broken_recoverable'); at(13, '00:00'); expect(service.advance()).toMatchObject({ current_count: 0, best_count: 10, status: 'reset' }); });
test('SK-13 selected tags only, unrelated minutes excluded', () => { expect(qualifies({ id: 'a', name: 'A', gate: 'and', conditions: [{ type: 'actual_minutes_tags', params: { n: 120, tag_ids: ['deep'] } }] }, { ...empty, actual: { deep: 100, learn: 200 } })).toBe(false); });
test('SK-14 disable preset restores default next day', () => { const p = service.save(ruleBody('A')); service.activate(p.id); service.activate(null); expect(open(2).qualified).toBe(true); expect(service.rule('2026-11-02')).toBeNull(); });
test('all six conditions and DST recovery boundaries', () => { const evidence = { ...empty, habits: [{ habit_id: 'h', applicable: true, completed: true }], transaction: true, tasks: 2 }; expect(qualifies({ id: 'a', name: 'A', gate: 'and', conditions: [{ type: 'habits_specific', params: { habit_ids: ['h'] } }, { type: 'transaction_min1', params: {} }, { type: 'tasks_done_count', params: { n: 2 } }] }, evidence)).toBe(true); const state = step(initialState(), '2026-10-31', true, true, 'America/New_York'); expect(step(state, '2026-11-01', false, true, 'America/New_York').recover_until).toBe('2026-11-03T05:00:00.000Z'); });
