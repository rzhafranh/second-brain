'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { CircleHelp } from 'lucide-react';
import { Menu } from './ui/controls';
import { Button } from './ui/button';
import type { Page } from '@/lib/navigation';
export function PageHelp({ page }: { page: Page }) {
  const t = useTranslations('helpUI'), nav = useTranslations('nav');
  const [open, setOpen] = useState(false);
  return <Menu key={page} label={t('title')} open={open} onOpenChange={setOpen} trigger={<Button variant="icon" className="muted" aria-label={t('title')} title={t('title')}><CircleHelp size={16} /></Button>}><div className="ui-help"><h2>{nav(page)}</h2><p>{t(`${page}.intro`)}</p><ul>{[1, 2, 3].map(n => <li key={n}>{t(`${page}.step${n}`)}</li>)}</ul><Button variant="ghost" onClick={() => setOpen(false)}>{t('close')}</Button></div></Menu>;
}
