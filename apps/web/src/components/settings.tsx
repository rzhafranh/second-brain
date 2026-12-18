'use client';
import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Tabs } from './ui/controls';
import { EmptyState, SectionCard } from './ui/layout';
import { CalendarSettings } from './calendar/calendar-settings';
import { CatalogSettings } from './calendar/catalog-settings';
import { ResourceTypes } from './resources/resources';
import { Trash } from './tasks/trash';
import { Habits } from './habits/habits';
import { JournalSettings } from './journal/settings';
import { ExpenseSettings } from './expenses/settings';
import { DashboardSettings, StreakSettings } from './dashboard/settings';
import { CorrelationPairs } from './insights/pairs';
import { TaskColorSettings } from './tasks/color-settings';
import { LanguageSettings } from './language-settings';
export function SettingsPage() {
  const search = useSearchParams();
  const t = useTranslations('settingsUI'); const [selected, setTab] = useState<string | null>(null); const tab = selected ?? (['tasks', 'general', 'appearance', 'catalog', 'rules', 'habit', 'journal', 'budget', 'resourceTypes', 'trash', 'dashboard', 'streak', 'correlations'].includes(search.get('tab') ?? '') ? search.get('tab')! : 'appearance');
  const keys = ['tasks', 'general', 'appearance', 'catalog', 'rules', 'habit', 'streak', 'journal', 'budget', 'resourceTypes', 'dashboard', 'correlations', 'shortcuts', 'backup', 'trash', 'about'];
  if (tab === 'general') return <div className="settings-layout"><Tabs vertical value={tab} items={keys.map(value => ({ value, label: t(value) }))} onChange={setTab} /><div className="settings-content" role="tabpanel"><LanguageSettings /></div></div>;
  if (tab === 'correlations') return <div className="settings-layout"><Tabs vertical value={tab} items={keys.map(value => ({ value, label: t(value) }))} onChange={setTab} /><div className="settings-content" role="tabpanel"><CorrelationPairs /></div></div>;
  return <div className="settings-layout"><Tabs vertical value={tab} items={keys.map(value => ({ value, label: t(value) }))} onChange={setTab} /><div className="settings-content" role="tabpanel">{tab === 'tasks' ? <TaskColorSettings /> : tab === 'streak' ? <StreakSettings /> : tab === 'dashboard' ? <DashboardSettings /> : tab === 'budget' ? <ExpenseSettings /> : tab === 'journal' ? <JournalSettings /> : tab === 'habit' ? <Habits settings /> : tab === 'appearance' ? <CalendarSettings /> : tab === 'catalog' || tab === 'rules' ? <CatalogSettings section={tab} /> : tab === 'resourceTypes' ? <SectionCard title={t(tab)}><ResourceTypes /></SectionCard> : tab === 'trash' ? <Trash /> : <SectionCard title={t(tab)}><EmptyState title={t('pending')} description={t('pendingHint')} /></SectionCard>}</div></div>;
}
