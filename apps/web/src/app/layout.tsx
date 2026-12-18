import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getTranslations, getLocale } from 'next-intl/server';
import { Providers } from '@/components/providers';
import { Shell } from '@/components/shell';
import localFont from 'next/font/local';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import './globals.css';
const inter = localFont({ src: [{ path: '../../../../node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2', weight: '400' }, { path: '../../../../node_modules/@fontsource/inter/files/inter-latin-500-normal.woff2', weight: '500' }, { path: '../../../../node_modules/@fontsource/inter/files/inter-latin-600-normal.woff2', weight: '600' }], display: 'optional', variable: '--font-inter' });
export async function generateMetadata(): Promise<Metadata> { const t = await getTranslations(); return { title: t('app') }; }
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang={await getLocale()} className={inter.variable} suppressHydrationWarning><body><NextIntlClientProvider><Providers><Shell>{children}</Shell></Providers></NextIntlClientProvider></body></html>;
}
