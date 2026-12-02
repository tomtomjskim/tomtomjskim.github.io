import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.cwd(), 'out');
const required = [
  'index.html',
  'about/index.html',
  '404.html',
  'sitemap.xml',
  'robots.txt',
  'cases/commerce-change-impact/index.html',
  'cases/mes-requirement-modeling/index.html',
  'cases/practical-ai-automation/index.html',
  'resume.pdf',
  'fonts/PyeojinGothic-Regular.woff2',
  'fonts/PyeojinGothic-Bold.woff2'
];

for (const relative of required) {
  const target = path.join(root, relative);
  if (!fs.statSync(target, { throwIfNoEntry: false })?.isFile()) {
    throw new Error(`정적 빌드 결과 없음: ${relative}`);
  }
}

const approvedResumeSha256 = '0ec19ebac33145e788e69aaf3e86349de9e6a591c92c07a99cdd8e510ca3c1c8';
const resumeSha256 = createHash('sha256')
  .update(fs.readFileSync(path.join(root, 'resume.pdf')))
  .digest('hex');
if (resumeSha256 !== approvedResumeSha256) {
  throw new Error('out/resume.pdf의 SHA-256이 소유자 검토본과 일치하지 않습니다.');
}

const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const namedArrow = /&(?:rarr|rightarrow|RightArrow|srarr|ShortRightArrow|nearr|nearrow|UpperRightArrow|searr|searrow|LowerRightArrow|rsaquo|raquo|xrarr|longrightarrow|LongRightArrow);/;
const arrowCharacters = '→↗↘➔➜›»⟶';
const arrowCodePoints = new Set(Array.from(arrowCharacters, (character) => character.codePointAt(0)));
const literalArrow = new RegExp(`[${arrowCharacters}]`, 'u');
const leftBorder = /\bborder-left(?:-(?:width|style|color))?\s*:/i;

function removeScriptsAndComments(html) {
  return html.replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '');
}

function getHtmlText(html) {
  return html
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, '')
    .replace(/<(?:[^"'<>]|"[^"]*"|'[^']*')*>/g, '');
}

function hasArrow(text) {
  return literalArrow.test(text) || namedArrow.test(text) ||
    [...text.matchAll(/&#(?:x([0-9a-f]+)|(\d+));?/gi)].some(([, hex, decimal]) =>
      arrowCodePoints.has(hex ? Number.parseInt(hex, 16) : Number(decimal))
    );
}

const notFound = removeScriptsAndComments(fs.readFileSync(path.join(root, '404.html'), 'utf8'));
const notFoundHeadings = [...notFound.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1\s*>/gi)];
if (notFoundHeadings.length !== 1 ||
    getHtmlText(notFoundHeadings[0][1]).trim() !== '페이지를 찾을 수 없습니다') {
  throw new Error('404.html에 승인된 h1 문구가 없습니다: 페이지를 찾을 수 없습니다');
}

const homeText = getHtmlText(removeScriptsAndComments(home));
for (const text of [
  '언어팩 번역 초안과 파일 변환을 나누기',
  '커머스·물류 상태 변경 경로를 따라가기',
  'MES 작업 순서를 입력·상태 조건으로 정리하기',
  'AI 적용 사례',
  '업무 사례',
  '공개 개발 자료',
  '연락·이력',
  '010-2660-9976'
]) {
  if (!homeText.includes(text)) throw new Error(`홈 화면 필수 문구 없음: ${text}`);
}
for (const href of ['mailto:js525er@gmail.com', 'tel:+821026609976']) {
  if (!home.includes(`href="${href}"`)) throw new Error(`홈 화면 필수 연락 링크 없음: ${href}`);
}

for (const text of ['대표 사례', '작업 방식', '작업 기준', '소개와 작업 기준']) {
  if (home.includes(text)) throw new Error(`홈 화면에 불필요한 내부·연출 문구가 남아 있음: ${text}`);
}

// idea-bank 사례는 2026-11-30 운영 종료로 내렸다.
if (fs.existsSync(path.join(root, 'cases/idea-workflow-automation/index.html'))) {
  throw new Error('내린 사례가 다시 빌드됨: idea-workflow-automation');
}
if (home.includes('아이디어 발굴·검토·기획 자동화')) {
  throw new Error('홈 화면에 내린 사례가 남아 있음');
}

const privateOnlyTerms = [
  '면접 예상 질문',
  '인터뷰 예상 질문',
  'Interview Hooks',
  '면접 대응',
  '리허설 기록',
  'Role Adapter'
];

function* findExportFiles(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      yield* findExportFiles(file);
    } else if (entry.isFile() && /\.(?:html|css)$/i.test(entry.name)) {
      yield file;
    }
  }
}

for (const file of findExportFiles(root)) {
  const relative = path.relative(root, file);
  const content = fs.readFileSync(file, 'utf8');

  if (content.includes('업무용')) {
    throw new Error(`정적 출력에 업무용 문구가 남아 있음: ${relative}`);
  }
  if (file.endsWith('.css')) {
    if (leftBorder.test(content)) throw new Error(`border-left 강조 발견: ${relative}`);
    continue;
  }

  if (/jsnetworkcorp-portfolio|dna_project|jsnetworkcorp\.com/.test(content)) {
    throw new Error(`공개 금지 문자열 발견: ${relative}`);
  }
  for (const term of privateOnlyTerms) {
    if (content.includes(term)) {
      throw new Error(`내부 전용 자료가 공개 화면에 포함됨: ${relative} / ${term}`);
    }
  }

  const markup = removeScriptsAndComments(content);
  if (relative === 'index.html' || relative.startsWith(`cases${path.sep}`)) {
    const labels = markup.matchAll(/<(h[1-6]|dt)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi);
    for (const [, , label] of labels) {
      const text = getHtmlText(label).trim();
      if (/^(?:한계|설명\s+방식)(?:\s*[:：]\s*.*)?$/.test(text)) {
        throw new Error(`내부 전용 절 또는 메타가 공개 화면에 포함됨: ${relative} / ${text}`);
      }
    }
  }
  if (hasArrow(getHtmlText(markup))) {
    throw new Error(`출력 HTML 텍스트에 화살표 기호가 남아 있음: ${relative}`);
  }

  const inlineStyles = markup.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>|<[^>]+\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/gi);
  for (const [, styleBlock, doubleQuoted, singleQuoted] of inlineStyles) {
    if (leftBorder.test(styleBlock ?? doubleQuoted ?? singleQuoted ?? '')) {
      throw new Error(`출력 HTML 스타일에 border-left 강조가 남아 있음: ${relative}`);
    }
  }
}

console.log(`확인 완료: 필수 산출물 ${required.length}개, 404 제목, 이력서 해시, 공개 범위, 출력 HTML 텍스트와 스타일이 정상입니다.`);
