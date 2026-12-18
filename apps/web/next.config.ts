import createNextIntlPlugin from 'next-intl/plugin';
export default createNextIntlPlugin('./src/i18n/request.ts')({
  devIndicators: false,
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
});
