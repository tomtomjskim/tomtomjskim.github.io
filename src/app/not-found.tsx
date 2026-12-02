import Link from 'next/link';

export default function NotFound() {
  return (
    <main id="main" className="frame page-intro" tabIndex={-1}>
      <h1>페이지를 찾을 수 없습니다</h1>
      <p className="return-link"><Link href="/">홈으로</Link></p>
    </main>
  );
}
