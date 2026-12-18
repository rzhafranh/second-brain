import { getTranslations } from 'next-intl/server';
import type { Page } from '@/lib/navigation';
import { SectionCard, EmptyState } from './ui/layout';
export async function Placeholder({ page }: { page: Page }) {
  const t = await getTranslations();
  const empty = <EmptyState title={t('shell.placeholder')} description={t('shell.description')} />;
  return page === 'dashboard' ? <div className="dashboard-grid">{['para', 'habits', 'calendar', 'journal', 'expenses', 'tasks', 'resources'].map(key => <SectionCard key={key} title={t(`nav.${key}`)}>{empty}</SectionCard>)}</div> : <div className="ui-card">{empty}</div>;
}
