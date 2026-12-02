import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';
import { getPortfolioManifest } from '@/lib/portfolio';

export const metadata: Metadata = {
  title: '소개',
  description: '김정식의 백엔드 개발 경력 소개',
  alternates: { canonical: '/about/' }
};

export default function AboutPage() {
  const { site } = getPortfolioManifest();

  return (
    <>
      <SiteHeader current="about" />
      <main id="main" className="frame page-intro" tabIndex={-1}>
        <h1>소개</h1>
        <p className="role">김정식 · {site.role}</p>
        <ul className="prose content-list">
          {site.about.map((item, index) => <li key={index}>{item}</li>)}
        </ul>
        <p className="return-link"><Link href="/">홈에서 사례 보기</Link></p>
      </main>
    </>
  );
}
