import Link from 'next/link';

type SiteHeaderProps = {
  current?: 'home' | 'cases' | 'about';
};

export function SiteHeader({ current }: SiteHeaderProps) {
  return (
    <header className="site-header">
      <div className="frame header-inner">
        <Link className="site-name" href="/" aria-current={current === 'home' ? 'page' : undefined}>김정식</Link>
        <nav aria-label="주 메뉴">
          <Link href="/#cases" aria-current={current === 'cases' ? 'location' : undefined}>업무 사례</Link>
          <Link href="/about/" aria-current={current === 'about' ? 'page' : undefined}>소개</Link>
          <a href="/resume.pdf">이력서</a>
        </nav>
      </div>
    </header>
  );
}
