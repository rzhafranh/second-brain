import { ulid } from 'ulid';
import type { connectDatabase } from '../../db/connection';
import { activityLog } from '../../db/schema';
import { localDate } from '../time/clock';
export function recordActivity(db: ReturnType<typeof connectDatabase>['db'], type: typeof activityLog.$inferInsert.type, entityType: string, entityId: string | null, now: () => Date, timezone: string) {
  const at = now().toISOString();
  return db.insert(activityLog).values({ id: ulid(), at, local_date: localDate(at, timezone), type, entity_type: entityType, entity_id: entityId, created_at: at, updated_at: at }).returning().get();
}
