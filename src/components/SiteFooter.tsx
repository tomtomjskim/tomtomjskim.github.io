export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="frame index-row">
        <h2>연락·이력</h2>
        <ul className="contact-list" role="list">
          <li><span className="contact-label">이메일</span> <a href="mailto:js525er@gmail.com">js525er@gmail.com</a></li>
          <li><span className="contact-label">전화</span> <a href="tel:+821026609976">010-2660-9976(업무용)</a></li>
          <li><a href="/resume.pdf" download>이력서 PDF 내려받기</a></li>
        </ul>
      </div>
    </footer>
  );
}
