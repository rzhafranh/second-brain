'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from './ui/button';
import { useTranslations } from 'next-intl';
export function CustomizeFooter() {
  const t = useTranslations('taskCards');
  const path = usePathname().split('/')[1];
  const tabs: Record<string, string> = { '': 'dashboard', calendar: 'catalog', insights: 'correlations', habits: 'habit', journal: 'journal', expenses: 'budget', tasks: 'tasks', resources: 'resourceTypes', para: 'general', trash: 'trash' };
  if (!(path in tabs)) return null;
  return <div className="customize-header"><Button asChild className="ui-save"><Link href={`/settings?tab=${tabs[path]}`}>{t('customize')}</Link></Button></div>;
}
