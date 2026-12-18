import { Calendar } from '@/components/calendar/calendar';
import { habitDate } from '@/lib/habits/schemas';
export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ date?: string; layer?: string }> }) { const q = await searchParams; return <Calendar key={`${q.date}:${q.layer}`} initialDate={habitDate.safeParse(q.date).success ? q.date : ''} initialLayer={q.layer === 'plan' ? 'plan' : 'actual'} />; }
