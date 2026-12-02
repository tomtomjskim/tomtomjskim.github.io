import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/SiteHeader';
import { parseCaseDocument, parseEvidenceItem } from '@/lib/case-document.mjs';
import { getAllCases, getCaseBySlug, getCaseMarkdown, getSourceRepositoryUrl } from '@/lib/portfolio';

type CasePageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllCases().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: CasePageProps): Promise<Metadata> {
  const { slug } = await params;
  const portfolioCase = getCaseBySlug(slug);
  if (!portfolioCase) return {};

  const { title } = portfolioCase;
  const description = `김정식 포트폴리오의 ${title} 사례`;
  const url = `/cases/${slug}/`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url },
    twitter: { card: 'summary', title, description }
  };
}

function EvidenceItem({ item, first }: { item: string; first: boolean }) {
  const { text, anchor } = parseEvidenceItem(item);
  const evidenceUrl = `${getSourceRepositoryUrl()}/blob/main/EVIDENCE.md`;

  return (
    <li>
      <a href={`${evidenceUrl}#${anchor}`}>{text}</a>
      <span id={first ? 'evidence-source' : undefined} className="link-source">GitHub</span>
    </li>
  );
}

export default async function CasePage({ params }: CasePageProps) {
  const { slug } = await params;
  const portfolioCase = getCaseBySlug(slug);
  if (!portfolioCase) notFound();

  const { title, facts, sections } = parseCaseDocument(getCaseMarkdown(portfolioCase), portfolioCase.file);
  const isAiCase = facts.some(({ label, value }) => label === '분류' && value === 'AI 적용 사례');

  return (
    <>
      <SiteHeader current={isAiCase ? undefined : 'cases'} />
      <main id="main" className="frame detail" tabIndex={-1}>
        <article>
          <header className="detail-header">
            <p className="detail-path">
              <Link href={isAiCase ? '/#ai-case' : '/#cases'}>{isAiCase ? 'AI 적용 사례' : '업무 사례'}</Link>
            </p>
            <h1>{title}</h1>
            <dl className="case-facts">
              {facts.map(({ label, value }) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </header>

          {sections.map(({ heading, items }) => (
            <section className="detail-section" key={heading}>
              <h2>{heading}</h2>
              <ul className="detail-list">
                {items.map((item, index) => (
                  heading === '근거'
                    ? <EvidenceItem key={index} item={item} first={index === 0} />
                    : <li key={index}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
          <p className="return-link"><Link href="/">홈으로</Link></p>
        </article>
      </main>
    </>
  );
}
