import type { TimeRepository } from './repository';
import { tags, tagCategories } from '../../db/schema';
export function tagCatalog(db: TimeRepository['db']) {
  const categories = db.select().from(tagCategories).orderBy(tagCategories.sort_order, tagCategories.id).all();
  const rank = new Map(categories.map((c, i) => [c.id, i]));
  return db.select().from(tags).orderBy(tags.created_at, tags.id).all().map(tag => ({ ...tag, color: categories.find(c => c.id === tag.category_id)?.color ?? tag.color })).sort((a, b) => (rank.get(a.category_id) ?? 999) - (rank.get(b.category_id) ?? 999));
}
