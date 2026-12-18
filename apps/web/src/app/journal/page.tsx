import { Journal } from '@/components/journal/journal';
import { habitDate } from '@/lib/habits/schemas';
export default async function Page({ searchParams }: { searchParams: Promise<{ date?: string }> }) { const q = await searchParams; return <Journal key={q.date} initialDate={habitDate.safeParse(q.date).success ? q.date : ''} />; }
