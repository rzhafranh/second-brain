'use client';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
export function TrashLink() { const t = useTranslations('tasks'); return <p><Link href="/trash">{t('trash')}</Link></p>; }
