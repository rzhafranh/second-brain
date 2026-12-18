import { ResourceNote } from '@/components/resources/resources';
import { z } from 'zod';
import { notFound } from 'next/navigation';
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; if (!z.ulid().safeParse(id).success) notFound(); return <ResourceNote id={id} />; }
