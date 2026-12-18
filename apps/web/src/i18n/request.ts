import { getRequestConfig } from 'next-intl/server';
import messages from './id.json';
import english from './en.json';
import { cookies } from 'next/headers';
export default getRequestConfig(async () => { const locale = (await cookies()).get('locale')?.value === 'en' ? 'en' : 'id'; return { locale, messages: locale === 'en' ? english : messages, timeZone: 'Asia/Jakarta' }; });
