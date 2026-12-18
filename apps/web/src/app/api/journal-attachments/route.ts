import { mkdir, readFile, writeFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import { eq } from 'drizzle-orm';
import { ulid } from 'ulid';
import { z } from 'zod';
import { attachments } from '@/db/schema';
import { databasePath } from '@/db/paths';
import { handle } from '@/lib/api/handlers';
import { journalService } from '@/lib/journal/handlers';
import { DomainError } from '@/lib/time/errors';
import sharp from 'sharp';
import { safeProofName } from '@/lib/expenses/proof';
export const runtime = 'nodejs';
const folder = () => path.join(path.dirname(databasePath), 'uploads');
export async function POST(request: Request) {
  return handle(async () => {
    const q = z.object({ entry_id: z.ulid() }).strict().parse(Object.fromEntries(new URL(request.url).searchParams)); const service = journalService(); service.get(q.entry_id);
    const form = await request.formData(); const file = form.get('file');
    if (!(file instanceof File) || file.size === 0 || file.size > 10 * 1024 * 1024) throw new DomainError('INVALID_INPUT');
    const bytes = Buffer.from(await file.arrayBuffer());
    const mime = bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ? 'image/png' : bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 ? 'image/jpeg' : bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP' ? 'image/webp' : null;
    if (!mime || file.type !== mime) throw new DomainError('INVALID_INPUT');
    try { await sharp(bytes, { limitInputPixels: 40000000 }).toBuffer(); } catch { throw new DomainError('INVALID_INPUT'); }
    const id = ulid(); const filename = `${id}.${mime === 'image/png' ? 'png' : mime === 'image/jpeg' ? 'jpg' : 'webp'}`; const location = path.join(folder(), filename); await mkdir(folder(), { recursive: true }); await writeFile(location, bytes, { flag: 'wx' });
    try { const stamp = service.now().toISOString(); service.db.insert(attachments).values({ id, entityType: 'journal', entityId: q.entry_id, filePath: filename, originalName: safeProofName(file.name), mime, sizeBytes: bytes.length, createdAt: stamp, updatedAt: stamp }).run(); } catch (error) { await unlink(location); throw error; }
    return { id, url: `/api/journal-attachments?id=${id}` };
  });
}
export async function GET(request: Request) {
  try {
    const { id } = z.object({ id: z.ulid() }).strict().parse(Object.fromEntries(new URL(request.url).searchParams)); const service = journalService();
    const row = service.db.select().from(attachments).where(eq(attachments.id, id)).get(); if (!row || row.entityType !== 'journal' || !/^[0-9A-HJKMNP-TV-Z]{26}\.(png|jpg|webp)$/.test(row.filePath)) throw new DomainError('NOT_FOUND', undefined, 404);
    service.get(row.entityId); const bytes = await readFile(path.join(folder(), row.filePath));
    return new Response(bytes, { headers: { 'Content-Type': row.mime, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store' } });
  } catch (error) { return handle(() => { throw error; }); }
}
