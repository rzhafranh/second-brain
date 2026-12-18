import { mkdir, readFile, writeFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import { and, eq } from 'drizzle-orm';
import { ulid } from 'ulid';
import { z } from 'zod';
import { attachments } from '@/db/schema';
import { databasePath } from '@/db/paths';
import { handle } from '@/lib/api/handlers';
import { expenseService } from '@/lib/expenses/handlers';
import { proofMime, safeProofName } from '@/lib/expenses/proof';
import { DomainError } from '@/lib/time/errors';
export const runtime = 'nodejs';
const folder = () => path.join(path.dirname(databasePath), 'uploads');
export function POST(request: Request) { return handle(async () => {
  const { transaction_id } = z.object({ transaction_id: z.ulid() }).strict().parse(Object.fromEntries(new URL(request.url).searchParams)); const s = expenseService(); s.get(transaction_id);
  const file = (await request.formData()).get('file'); if (!(file instanceof File) || !file.size || file.size > 10 * 1024 * 1024) throw new DomainError('INVALID_INPUT');
  const bytes = Buffer.from(await file.arrayBuffer()); const mime = proofMime(bytes); if (!mime || mime !== file.type) throw new DomainError('INVALID_INPUT');
  const id = ulid(), filename = `${id}.${mime === 'application/pdf' ? 'pdf' : mime === 'image/png' ? 'png' : mime === 'image/jpeg' ? 'jpg' : 'webp'}`; const location = path.join(folder(), filename); await mkdir(folder(), { recursive: true }); await writeFile(location, bytes, { flag: 'wx' });
  try { const stamp = s.now().toISOString(); s.db.insert(attachments).values({ id, entityType: 'transaction', entityId: transaction_id, filePath: filename, originalName: safeProofName(file.name), mime, sizeBytes: bytes.length, createdAt: stamp, updatedAt: stamp }).run(); } catch (error) { await unlink(location); throw error; }
  return { id, url: `/api/transactions/upload?id=${id}` };
}); }
export async function GET(request: Request) {
  try {
    const q = z.object({ id: z.ulid().optional(), transaction_id: z.ulid().optional() }).strict().refine(v => Boolean(v.id) !== Boolean(v.transaction_id)).parse(Object.fromEntries(new URL(request.url).searchParams)); const s = expenseService();
    if (q.transaction_id) { s.get(q.transaction_id); return Response.json(s.db.select().from(attachments).where(and(eq(attachments.entityType, 'transaction'), eq(attachments.entityId, q.transaction_id))).all().map(a => ({ id: a.id, name: a.originalName, mime: a.mime, url: `/api/transactions/upload?id=${a.id}` }))); }
    const row = s.db.select().from(attachments).where(eq(attachments.id, q.id!)).get(); if (!row || row.entityType !== 'transaction' || !/^[0-9A-HJKMNP-TV-Z]{26}\.(png|jpg|webp|pdf)$/.test(row.filePath)) throw new DomainError('NOT_FOUND', undefined, 404);
    s.get(row.entityId); const bytes = await readFile(path.join(folder(), row.filePath));
    return new Response(bytes, { headers: { 'Content-Type': row.mime, 'Content-Disposition': `inline; filename="${row.id}.${row.filePath.split('.').pop()}"`, 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "sandbox; default-src 'none'", 'Cache-Control': 'private, no-store' } });
  } catch (error) { return handle(() => { throw error; }); }
}
