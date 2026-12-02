import type { Metadata } from 'next';
import { SiteFooter } from '@/components/SiteFooter';
import './globals.css';

const title = '김정식';
const description = '김정식의 백엔드 개발 포트폴리오';

export const metadata: Metadata = {
  metadataBase: new URL('https://tomtomjskim.github.io'),
  title: { default: title, template: '%s | 김정식' },
  description,
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    siteName: '김정식 개발 포트폴리오',
    title,
    description,
    images: [{ url: '/og-image.svg', width: 1200, height: 630, alt: description }]
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: ['/og-image.svg']
  },
  icons: { icon: '/favicon.svg' }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body>
        <a className="skip-link" href="#main">본문으로 건너뛰기</a>
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
