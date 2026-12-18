'use client';
import { useLocale, useTranslations } from 'next-intl';
import { Select } from './ui/controls';
import { SectionCard } from './ui/layout';
export function LanguageSettings() {
  const locale = useLocale(), t = useTranslations('languageUI');
  return <SectionCard title={t('title')} description={t('hint')}><label className="ui-form">{t('label')}<Select aria-label={t('label')} value={locale} onChange={e => {
    if (!window.dispatchEvent(new Event('journal:navigate', { cancelable: true }))) return;
    document.cookie = `locale=${e.target.value};path=/;max-age=31536000;SameSite=Lax`;
    window.location.reload();
  }}><option value="id">Bahasa Indonesia</option><option value="en">English</option></Select></label></SectionCard>;
}
