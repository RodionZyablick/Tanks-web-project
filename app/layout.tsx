import type { Metadata, Viewport } from 'next';
import { Onest, Unbounded } from 'next/font/google';
import type { ReactNode } from 'react';
import { DEFAULT_LOOK, LOOK_SCRIPT } from '@/lib/look';
import './globals.css';

const display = Unbounded({
  weight: '700',
  subsets: ['latin', 'cyrillic'],
  variable: '--display',
  display: 'swap',
});
const text = Onest({ subsets: ['latin', 'cyrillic'], variable: '--text', display: 'swap' });

const site = process.env.SITE_URL;

export const metadata: Metadata = {
  // Из этого адреса собираются полные ссылки на карточки. Без него Next возьмёт адрес Vercel или localhost
  ...(site && { metadataBase: new URL(site) }),
  openGraph: { type: 'website', siteName: 'Танковое досье', locale: 'ru_RU' },
  twitter: { card: 'summary_large_image' },
  title: { default: 'Танковое досье: статистика игроков World of Tanks', template: '%s | Танковое досье' },
  description:
    'Введите ник игрока World of Tanks и откройте досье: карьера, любимые машины, рекорды и сравнение классов.',
};
export const viewport: Viewport = { colorScheme: 'dark light', themeColor: '#0b0d1e' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // Скрипт темы меняет атрибуты <html> до гидратации, поэтому расхождение здесь ожидаемо
    <html
      lang="ru"
      data-scroll-behavior="smooth"
      data-skin={DEFAULT_LOOK.skin}
      className={`${display.variable} ${text.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: LOOK_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
