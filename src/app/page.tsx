import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';
import { getPortfolioManifest } from '@/lib/portfolio';

export const metadata: Metadata = {
  alternates: { canonical: '/' }
};

const publicWorkSourceIds: Partial<Record<string, string>> = {
  'EV-HARNESS-KIT': 'harness-source',
  'EV-CODEX-WORKFLOW': 'skills-source'
};

function SummaryList({ items }: { items: string[] }) {
  return (
    <ul className="content-list">
      {items.map((item, index) => <li key={index}>{item}</li>)}
    </ul>
  );
}

export default function HomePage() {
  const { site, cases } = getPortfolioManifest();
  const primaryCase = cases.find((item) => item.order === 1);
  if (!primaryCase) throw new Error('order 1의 AI 적용 사례가 필요합니다.');
  const workCases = cases.filter((item) => item.order !== 1);

  return (
    <>
      <SiteHeader current="home" />
      <main id="main" tabIndex={-1}>
        <div className="frame page-intro">
          <h1>김정식</h1>
          <p className="role">{site.role}</p>
          <ul className="prose content-list">
            {site.intro.map((item, index) => <li key={index}>{item}</li>)}
          </ul>
        </div>

        <section className="frame index-row primary-case" aria-labelledby="ai-case">
          <h2 id="ai-case">AI 적용 사례</h2>
          <div className="prose">
            <h3><Link href={`/cases/${primaryCase.slug}/`}>{primaryCase.title}</Link></h3>
            <SummaryList items={primaryCase.summary} />
          </div>
        </section>

        <section id="cases" className="frame index-row" aria-labelledby="work-cases">
          <h2 id="work-cases">업무 사례</h2>
          <ul className="entry-list prose" role="list">
            {workCases.map((item) => (
              <li key={item.id}>
                <h3><Link href={`/cases/${item.slug}/`}>{item.title}</Link></h3>
                <SummaryList items={item.summary} />
              </li>
            ))}
          </ul>
        </section>

        <section className="frame index-row" aria-labelledby="public-work">
          <h2 id="public-work">공개 개발 자료</h2>
          <ul className="entry-list prose" role="list">
            {site.public_work.map((item) => (
              <li key={item.evidence_ref}>
                <h3>
                  <a href={item.repository}>{item.title}</a>
                  <span id={publicWorkSourceIds[item.evidence_ref]} className="link-source">GitHub</span>
                </h3>
                <p>{item.summary}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}
