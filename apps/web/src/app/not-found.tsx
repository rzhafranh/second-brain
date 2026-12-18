import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
export default async function NotFound() { const t = await getTranslations(); return <section className="page"><h2>{t('shell.notFound')}</h2><Link href="/">{t('shell.home')}</Link></section>; }
