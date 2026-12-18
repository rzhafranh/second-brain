'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';
import { Command } from 'cmdk';
import { LayoutDashboard, CalendarDays, ChartNoAxesCombined, CircleCheck, BookOpen, Wallet, ListTodo, Library, Layers, Settings, PanelLeftClose, PanelLeftOpen, Search, X, Sun, Moon, Monitor } from 'lucide-react';
import { Menu } from './ui/controls';
import { PageHeader } from './ui/layout';
import { TimerControl as BaseTimerControl } from './calendar/timer-control';
import { PageHelp } from './page-help';
import { CustomizeFooter } from './customize-footer';
import { Button } from './ui/button';
import { pages, pageHref, type Page } from '@/lib/navigation';
const icons = { dashboard: LayoutDashboard, calendar: CalendarDays, insights: ChartNoAxesCombined, habits: CircleCheck, journal: BookOpen, expenses: Wallet, tasks: ListTodo, resources: Library, para: Layers, settings: Settings, trash: Library };
const subscribe = (callback: () => void) => { window.addEventListener('storage', callback); return () => window.removeEventListener('storage', callback); };
function TimerControl() { const pathname = usePathname(); const current = pages.find(page => pageHref(page) === pathname || (page !== 'dashboard' && pathname.startsWith(`${pageHref(page)}/`))) ?? 'dashboard'; return <><PageHelp key={current} page={current} /><BaseTimerControl /></>; }
export function Shell({ children }: { children: React.ReactNode }) {
  const t = useTranslations();
  const pathname = usePathname();
   const nextRouter = useRouter();
   const router = { push: (href: string) => { if (window.dispatchEvent(new Event('journal:navigate', { cancelable: true }))) nextRouter.push(href); } };
  useEffect(() => { const tick = () => { void fetch('/api/activity-log', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).catch(() => undefined); }; tick(); const timer = setInterval(tick, 60000); window.addEventListener('focus', tick); return () => { clearInterval(timer); window.removeEventListener('focus', tick); }; }, []);
  const [open, setOpen] = useState(false);
  const collapsed = useSyncExternalStore(subscribe, () => localStorage.getItem('sidebar-collapsed') === 'true', () => false);
  const { theme, setTheme } = useTheme();
   const current = pages.find(page => pageHref(page) === pathname || (page !== 'dashboard' && pathname.startsWith(`${pageHref(page)}/`))) ?? 'dashboard';
  useEffect(() => {
    const handler = (event: KeyboardEvent) => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setOpen(value => !value); } };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);
  function navItem(page: Page) {
    const Icon = icons[page];
    return <Link key={page} href={pageHref(page)} title={t(`nav.${page}`)} aria-label={t(`nav.${page}`)} aria-current={pathname === pageHref(page) ? 'page' : undefined} className="nav-link"><Icon size={16} aria-hidden="true" /><span>{t(`nav.${page}`)}</span></Link>;
  }
  return <div className={collapsed ? 'app-shell collapsed' : 'app-shell'}>
    <aside className="sidebar">
      <div className="brand"><Layers size={20} /><span>{t('app')}</span></div>
      <nav aria-label={t('shell.navigation')}>{pages.slice(0, 9).map(navItem)}</nav>
      <div className="sidebar-bottom">{navItem('settings')}</div>
    </aside>
    <div className="workspace"><header className="app-header"><div className="header-actions"><Button variant="icon" aria-label={t(collapsed ? 'shell.expand' : 'shell.collapse')} onClick={() => { localStorage.setItem('sidebar-collapsed', String(!collapsed)); window.dispatchEvent(new Event('storage')); }}>{collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}</Button><PageHeader title={t(`nav.${current}`)} /></div><div className="header-actions"><TimerControl /><Button variant="ghost" onClick={() => setOpen(true)} aria-label={t('shell.search')}><Search size={16} /><kbd>Ctrl+K</kbd></Button><Menu label={t('shell.theme')}><span className="muted">{t('shell.theme')}</span>{[{ value: 'system', Icon: Monitor }, { value: 'light', Icon: Sun }, { value: 'dark', Icon: Moon }].map(({ value, Icon }) => <Button key={value} variant="ghost" aria-pressed={theme === value} onClick={() => setTheme(value)}><Icon size={16} />{t(`shell.${value}`)}</Button>)}</Menu><CustomizeFooter /></div></header><main id="main-content">{children}</main></div>
    <Command.Dialog open={open} onOpenChange={setOpen} label={t('shell.palette')}><div className="command-top"><Command.Input placeholder={t('shell.query')} aria-label={t('shell.query')} /><Button variant="ghost" aria-label={t('shell.close')} onClick={() => setOpen(false)}><X size={18} /></Button></div><Command.List><Command.Empty>{t('shell.noResults')}</Command.Empty><Command.Group heading={t('shell.palette')}>{pages.map(page => <Command.Item key={page} value={t(`nav.${page}`)} onSelect={() => { router.push(pageHref(page)); setOpen(false); }}>{t(`nav.${page}`)}</Command.Item>)}</Command.Group></Command.List></Command.Dialog>
  </div>;
}
