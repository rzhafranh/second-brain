import { beforeEach, afterEach, expect, test } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { ulid } from 'ulid';
import { connectDatabase } from '../../apps/web/src/db/connection';
import { seedTimeMapping } from '../../apps/web/src/db/seed';
import { tags, timeBlocks, activeTimer } from '../../apps/web/src/db/schema';
import { TimeRepository } from '../../apps/web/src/lib/api/repository';
import { CalendarService } from '../../apps/web/src/lib/api/calendar-service';
import { calendarCommand, handle, setTestRepository } from '../../apps/web/src/lib/api/handlers';
import { localToUtc } from '../../apps/web/src/lib/time/clock';
import { pendingReminders } from '../../apps/web/src/lib/time/timer';
import { evaluateRules, type TimeRule } from '../../apps/web/src/lib/time/rules';
let connection: ReturnType<typeof connectDatabase>; let service: CalendarService; let repo: TimeRepository; let directory: string; let now: string; let tag: string; let meal: string;
const session = '30e11e55-6063-4f18-bfd8-2e2e4025c63b';
const time = (clock: string, day = '2026-12-02') => localToUtc(`${day}T${clock}`);
const run = (value: Record<string, unknown>) => service.dispatch(session, value);
const blocks = () => connection.db.select().from(timeBlocks).orderBy(timeBlocks.start_at).all();
const plan = (start = '08:00', end = '10:00', day = '2026-12-01') => repo.create({ layer: 'plan', tag_id: tag, start_at: time(start, day), end_at: time(end, day) })[0];
const start = (clock: string) => { now = time(clock); run({ action: 'timer-start', tag_id: tag }); };
const stop = (clock: string) => { now = time(clock); const timer = connection.db.select().from(activeTimer).get()!; return run({ action: 'timer-stop', id: timer.id }); };
beforeEach(() => {
  const base = path.join(process.env.LOCALAPPDATA!, 'Temp', 'opencode'); mkdirSync(base, { recursive: true }); directory = mkdtempSync(path.join(base, 'calendar-ops-'));
  connection = connectDatabase(path.join(directory, 'app.db')); migrate(connection.db, { migrationsFolder: path.resolve('apps/web/src/db/migrations') }); seedTimeMapping(connection.db);
  now = time('12:00'); repo = new TimeRepository(connection.db, () => new Date(now)); service = new CalendarService(repo); setTestRepository(repo);
  const all = connection.db.select().from(tags).all(); tag = all.find(t => t.name === 'Deep Work')!.id; meal = all.find(t => t.name === 'Makan')!.id;
});
afterEach(() => { setTestRepository(undefined); connection.sqlite.close(); rmSync(directory, { recursive: true, force: true }); });
test('TI-01 nearest start and capped end', () => { start('08:03'); stop('09:47'); expect(blocks()[0]).toMatchObject({ start_at: time('08:00'), end_at: time('09:40'), source: 'timer' }); });
test('TI-02 rounds start up and end down', () => { start('08:07'); stop('08:54'); expect(blocks()[0]).toMatchObject({ start_at: time('08:10'), end_at: time('08:50'), source: 'timer' }); });
test('TI-03 short timer clears without block', () => { start('08:04'); expect(stop('08:06')).toMatchObject({ short: true }); expect(blocks()).toEqual([]); expect(connection.db.select().from(activeTimer).get()).toBeUndefined(); });
test('TI-04 rounded equal endpoints clear without block', () => { start('08:06'); expect(stop('08:12')).toMatchObject({ short: true }); expect(blocks()).toEqual([]); });
test('TI-05 Actual cannot overlap timer', () => { start('10:12'); now = time('10:47'); expect(() => repo.create({ layer: 'actual', tag_id: tag, start_at: time('10:00'), end_at: time('10:30') })).toThrowError(expect.objectContaining({ code: 'TIMER_LOCKED_SPAN' })); });
test('TI-06 adjacency to timer is allowed', () => { start('10:12'); now = time('10:47'); repo.create({ layer: 'actual', tag_id: tag, start_at: time('09:00'), end_at: time('10:10') }); expect(blocks()).toHaveLength(1); });
test('TI-07 Plan is never timer-locked', () => { start('10:12'); now = time('10:47'); plan('10:00', '11:00', '2026-12-02'); expect(blocks()).toHaveLength(1); });
test('TI-08 move resize template duplicate and Replace reject timer atomically', () => {
  const [actual] = repo.create({ layer: 'actual', tag_id: tag, start_at: time('09:00'), end_at: time('10:00') });
  const p = plan('10:10', '10:40', '2026-12-02'); run({ action: 'template-save', date: '2026-12-02', layer: 'plan', name: 'Locked' });
  const template = service.state('2026-12-02').templates[0]; start('10:12'); now = time('10:47'); const original = blocks();
  for (const action of [
    { action: 'move', ids: [actual.id], delta_min: 60 },
    { action: 'update', id: actual.id, value: { end_at: time('10:40') } },
    { action: 'template-apply', id: template.id, dates: ['2026-12-02'], layer: 'actual', mode: 'replace' },
    { action: 'copy', ids: [actual.id], delta_min: 60 },
    { action: 'plan-copy', ids: [p.id], mode: 'replace' },
  ]) { expect(() => run(action)).toThrowError(expect.objectContaining({ code: 'TIMER_LOCKED_SPAN' })); expect(blocks()).toEqual(original); }
});
test('TI-09 Fill treats timer as occupied and clips future', () => { const p = plan('10:00', '11:00', '2026-12-02'); start('10:12'); now = time('10:47'); run({ action: 'plan-copy', ids: [p.id], mode: 'fill' }); expect(blocks().filter(b => b.layer === 'actual')).toMatchObject([{ start_at: time('10:00'), end_at: time('10:10') }]); });
test('TI-10 second timer returns HTTP409 exact code', async () => { start('10:00'); const response = await handle(() => calendarCommand(new Request('http://localhost/api/calendar-commands', { method: 'POST', headers: { 'x-calendar-session': session }, body: JSON.stringify({ action: 'timer-start', tag_id: tag }) }))); expect(response.status).toBe(409); expect((await response.json()).error.code).toBe('TIMER_ALREADY_RUNNING'); });
test('TI-11 reminder delivered once at sixty then twice at 120', () => { expect(pendingReminders(time('08:00'), time('09:00'), 0)).toEqual({ count: 1, pending: 1 }); expect(pendingReminders(time('08:00'), time('09:01'), 1).pending).toBe(0); expect(pendingReminders(time('08:00'), time('10:00'), 1)).toEqual({ count: 2, pending: 1 }); });
test('TI-12 timer survives new service instance with correct start', () => { start('08:03'); now = time('09:03'); const reloaded = new CalendarService(new TimeRepository(connection.db, () => new Date(now))); expect(reloaded.state('2026-12-02').timer?.started_at).toBe(time('08:03')); expect(reloaded.state('2026-12-02').now).toBe(now); });
test('TI-13 missing tag rejected with exact domain code', async () => { const response = await handle(() => calendarCommand(new Request('http://localhost/api/calendar-commands', { method: 'POST', headers: { 'x-calendar-session': session }, body: JSON.stringify({ action: 'timer-start' }) }))); expect((await response.json()).error.code).toBe('INVALID_TAG_COUNT'); expect(connection.db.select().from(activeTimer).get()).toBeUndefined(); });
function copySetup() { plan(); repo.create({ layer: 'actual', tag_id: meal, start_at: time('08:30', '2026-12-01'), end_at: time('09:00', '2026-12-01') }); }
test('CP-01 per day fill keeps existing and copy source', () => { copySetup(); run({ action: 'plan-copy', date: '2026-12-01' }); expect(blocks().filter(b => b.layer === 'actual').map(b => [b.tag_id, b.start_at, b.end_at, b.source])).toEqual([[tag, time('08:00', '2026-12-01'), time('08:30', '2026-12-01'), 'copy'], [meal, time('08:30', '2026-12-01'), time('09:00', '2026-12-01'), 'manual'], [tag, time('09:00', '2026-12-01'), time('10:00', '2026-12-01'), 'copy']]); });
test('CP-02 Replace and Undo 10s restore exact rows', () => { copySetup(); const original = blocks(); const result = run({ action: 'plan-copy', date: '2026-12-01', mode: 'replace' }); expect(blocks().filter(b => b.layer === 'actual')).toHaveLength(1); run({ action: 'undo', token: 'undo_token' in result ? result.undo_token : undefined }); expect(blocks()).toEqual(original); });
test('CP-03 today copied up to floor now', () => { now = time('09:47'); plan('09:00', '11:00', '2026-12-02'); run({ action: 'plan-copy', date: '2026-12-02' }); expect(blocks().find(b => b.layer === 'actual')?.end_at).toBe(time('09:40')); });
test('CP-04 future Plan rejected', () => { const p = plan('08:00', '09:00', '2026-12-03'); expect(() => run({ action: 'plan-copy', ids: [p.id] })).toThrowError(expect.objectContaining({ code: 'PLAN_IN_FUTURE' })); });
test('CP-05 per-block copy', () => { const p = plan('14:00', '15:00'); run({ action: 'plan-copy', ids: [p.id] }); expect(blocks().find(b => b.layer === 'actual')).toMatchObject({ start_at: p.start_at, end_at: p.end_at, source: 'copy' }); });
const rule = (patch: Partial<TimeRule> = {}): TimeRule => ({ id: ulid(), subject_type: 'tag', subject_id: 'deep', rule: 'at_least', minutes: 240, period: 'day', active: true, ...patch });
const evaluate = (rule: TimeRule, minutes: number) => evaluateRules([rule], [{ id: 'a', layer: 'actual', tag_id: 'deep', start_at: time('00:00'), end_at: new Date(Date.parse(time('00:00')) + minutes * 60000).toISOString() }], [{ id: 'deep', name: 'Deep', category_id: 'productive' }], '2026-12-02', { now: () => new Date(time('12:00')) })[0];
test('TR-01 At Least below target is immediately red today', () => expect(evaluate(rule(), 190).color).toBe('red'));
test('TR-02 At Least at target is green', () => expect(evaluate(rule(), 240).color).toBe('green'));
test('TR-03 At Most equality green excess red', () => { const r = rule({ rule: 'at_most', minutes: 60 }); expect(evaluate(r, 60).color).toBe('green'); expect(evaluate(r, 70).color).toBe('red'); });
test('TR-04 weekly target below red equality green', () => { const r = rule({ period: 'week', minutes: 90 }); expect(evaluate(r, 60).color).toBe('red'); expect(evaluate(r, 90).color).toBe('green'); });
test('TR-05 no yellow state for any rule', () => { for (const type of ['at_least', 'at_most'] as const) for (const minutes of [0, 190, 240, 300]) expect(['green', 'red']).toContain(evaluate(rule({ rule: type }), minutes).color); });
test('history retains 20+ actions and redo, detects external changes', () => {
  for (let i = 0; i < 25; i++) run({ action: 'create', value: { layer: 'plan', tag_id: tag, start_at: time('08:00', `2027-01-${String(i + 1).padStart(2, '0')}`), end_at: time('09:00', `2027-01-${String(i + 1).padStart(2, '0')}`) } });
  for (let i = 0; i < 25; i++) run({ action: 'undo' }); expect(blocks()).toHaveLength(0);
  for (let i = 0; i < 25; i++) run({ action: 'redo' }); expect(blocks()).toHaveLength(25);
  const last = blocks().at(-1)!; repo.update(last.id, { note: 'external', apply_to_group: false }); expect(() => run({ action: 'undo' })).toThrowError(expect.objectContaining({ code: 'HISTORY_CONFLICT' }));
});
test('Replace undo expires after 10s without touching data', () => { copySetup(); run({ action: 'plan-copy', date: '2026-12-01', mode: 'replace' }); const original = blocks(); now = time('12:01'); expect(() => run({ action: 'undo' })).toThrowError(expect.objectContaining({ code: 'HISTORY_EXPIRED' })); expect(blocks()).toEqual(original); });
test('template preview is read-only then apply and Undo restore; retag and mass move atomic', () => {
  const p = plan(); run({ action: 'template-save', date: '2026-12-01', layer: 'plan', name: 'Work' }); const template = service.state('2026-12-01').templates[0];
  const before = blocks(); run({ action: 'template-apply', id: template.id, dates: ['2026-12-01'], layer: 'actual', preview: true }); expect(blocks()).toEqual(before);
  run({ action: 'template-apply', id: template.id, dates: ['2026-12-01'], layer: 'actual' }); expect(blocks()).toHaveLength(2); run({ action: 'undo' }); expect(blocks()).toEqual(before);
  run({ action: 'retag', ids: [p.id], tag_id: meal }); expect(blocks()[0].tag_id).toBe(meal);
  const other = plan('11:00', '12:00'); expect(() => run({ action: 'move', ids: [p.id, other.id], delta_min: -60 })).not.toThrow();
});
test('undo preserves unrelated concurrent rows and refuses new timer lock', () => {
  const result = run({ action: 'create', value: { layer: 'actual', tag_id: tag, start_at: time('10:00'), end_at: time('11:00') } }); void result;
  plan('08:00', '09:00', '2027-02-02');
  start('10:12'); now = time('11:47'); const original = blocks();
  expect(() => run({ action: 'undo' })).toThrowError(expect.objectContaining({ code: 'TIMER_LOCKED_SPAN' })); expect(blocks()).toEqual(original);
});
test('failed stop keeps timer and rows intact for overlap resolution', () => {
  repo.create({ layer: 'actual', tag_id: meal, start_at: time('08:00'), end_at: time('09:00') });
  start('08:03'); const original = blocks(); expect(() => stop('09:47')).toThrowError(expect.objectContaining({ code: 'BLOCK_OVERLAP' }));
  expect(blocks()).toEqual(original); expect(connection.db.select().from(activeTimer).get()).toBeTruthy();
});
test('timer stop midnight split shares group; repeated Stop cannot duplicate', () => {
  now = time('22:03', '2026-12-01'); run({ action: 'timer-start', tag_id: tag }); const timer = connection.db.select().from(activeTimer).get()!;
  now = time('04:17'); run({ action: 'timer-stop', id: timer.id }); expect(blocks()).toHaveLength(2); expect(blocks()[0].split_group_id).toBe(blocks()[1].split_group_id);
  expect(() => run({ action: 'timer-stop', id: timer.id })).toThrowError(expect.objectContaining({ code: 'NOT_FOUND' })); expect(blocks()).toHaveLength(2);
});
test('mass move rolls back every selected row on overlap; duplicate fills only gaps', () => {
  const a = plan('08:00', '09:00'), b = plan('10:00', '11:00'); plan('12:00', '13:00'); const before = blocks();
  expect(() => run({ action: 'move', ids: [a.id, b.id], delta_min: 120 })).toThrowError(expect.objectContaining({ code: 'BLOCK_OVERLAP' })); expect(blocks()).toEqual(before);
  run({ action: 'copy', ids: [a.id], delta_min: 30 }); expect(blocks().filter(b => b.source === 'copy')).toMatchObject([{ start_at: time('09:00', '2026-12-01'), end_at: time('09:30', '2026-12-01') }]);
});
