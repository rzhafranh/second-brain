import { notFound } from 'next/navigation';
import { pages } from '@/lib/navigation';
import { Placeholder } from '@/components/placeholder';
export function generateStaticParams() { return pages.filter(page => !['dashboard', 'calendar', 'settings', 'tasks', 'para', 'trash', 'resources', 'habits', 'journal', 'expenses', 'insights'].includes(page)).map(page => ({ page })); }
export default async function Page({ params }: { params: Promise<{ page: string }> }) {
  const { page } = await params;
  const found = pages.find(item => item === page && item !== 'dashboard');
  if (!found) notFound();
  return <Placeholder page={found} />;
}
