const blankLine = /^[ \t]*$/;
const caseTitle = /^# ([^ \t](?:.*[^ \t])?)$/;
const caseSection = /^## ([^ \t](?:.*[^ \t])?)$/;
const closingHeading = /[ \t]+#+$/;
const metaLine = /^- ([^: \t](?:[^:]*[^: \t])?): ([^ \t](?:.*[^ \t])?)$/;
const inlineMarkup = /[*`\[\]<>\\|]|(?<![A-Za-z0-9])_|_(?![A-Za-z0-9])|~~|&(?:#[0-9]+|#[xX][0-9A-Fa-f]+|[A-Za-z][A-Za-z0-9]*);|[\x00-\x1f\x7f\u0085\u2028\u2029]/;
const blockMarkup = /^(?: {4}| {0,3}(?:#{1,6}(?:[ \t]|$)|(?:[-+*]|[0-9]{1,9}[.)])(?:[ \t]|$)|[-=]+[ \t]*$))/;
const evidenceLink = /^\[([^\]\r\n]+)\]\(\.\.\/EVIDENCE\.md#(ev-[a-z0-9]+(?:-[a-z0-9]+)*)\)$/;
const finalPeriod = /[.\u3002\uff0e\uff61]$/;
const allowedMetaLabels = new Set(['분류', '범위', '참여', '사용자']);
const expectedHeadings = ['문제', '제약', '역할', '판단', '수행', '확인', '근거'];

function isPlainText(text) {
  return !!text && text.trim().length > 0 && !inlineMarkup.test(text);
}

function matchEvidenceLink(item) {
  const match = evidenceLink.exec(item);
  return match?.[0] === item && isPlainText(match[1]) && !finalPeriod.test(match[1].trimEnd())
    ? match
    : null;
}

export function parseCaseDocument(markdown, file) {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const titleIndex = lines.findIndex((line) => !blankLine.test(line));
  const titleLine = lines[titleIndex] ?? '';
  const title = caseTitle.exec(titleLine)?.[1];
  if (!isPlainText(title) || closingHeading.test(title)) {
    throw new Error(`${file}: 문서 첫 내용은 '# 제목' 형식의 일반 텍스트여야 합니다.`);
  }
  if (finalPeriod.test(title.trimEnd())) {
    throw new Error(`${file}: 제목 끝에 마침표를 사용할 수 없습니다.`);
  }

  const facts = [];
  const labels = new Set();
  const sections = [];
  let current;

  for (let index = titleIndex + 1; index < lines.length; index += 1) {
    const line = lines[index];
    const location = `${file}:${index + 1}`;
    if (blankLine.test(line)) continue;

    const heading = caseSection.exec(line)?.[1];
    if (isPlainText(heading) && !closingHeading.test(heading)) {
      current = { heading, items: [] };
      sections.push(current);
      continue;
    }

    if (!current) {
      const fact = metaLine.exec(line);
      if (!fact || !isPlainText(fact[1]) || !isPlainText(fact[2])) {
        throw new Error(`${location}: 메타 항목은 일반 텍스트로 '- 라벨: 값' 형식이어야 합니다.`);
      }
      const [, label, value] = fact;
      if (!allowedMetaLabels.has(label)) throw new Error(`${location}: 허용되지 않는 메타 라벨: ${label}`);
      if (labels.has(label)) throw new Error(`${location}: 메타 라벨 중복: ${label}`);
      if (finalPeriod.test(value.trimEnd())) {
        throw new Error(`${location}: 메타 값 끝에 마침표를 사용할 수 없습니다.`);
      }
      labels.add(label);
      facts.push({ label, value });
      continue;
    }

    if (!line.startsWith('- ')) {
      throw new Error(`${location}: 사례 본문은 '- '로 시작하는 목록이어야 합니다.`);
    }
    const item = line.slice(2);

    if (current.heading === '근거') {
      if (!matchEvidenceLink(item)) {
        throw new Error(`${location}: 근거 절에는 문구 끝에 마침표가 없는 EVIDENCE.md 앵커 링크만 허용합니다.`);
      }
    } else if (!isPlainText(item) || blockMarkup.test(item) || item.endsWith('  ') ||
        finalPeriod.test(item.trimEnd())) {
      throw new Error(`${location}: 사례 목록 항목은 비어 있지 않은 일반 텍스트여야 하며 끝에 마침표를 사용할 수 없습니다.`);
    }

    current.items.push(item.trim());
  }

  if (!labels.has('분류')) throw new Error(`${file}: 분류 메타 항목이 필요합니다.`);
  if (sections.length !== expectedHeadings.length ||
      sections.some(({ heading }, index) => heading !== expectedHeadings[index])) {
    throw new Error(`${file}: 필수 절 7개의 순서를 확인하세요: ${expectedHeadings.join(', ')}`);
  }

  for (const { heading, items } of sections) {
    if (items.length === 0) {
      throw new Error(`${file}: '${heading}' 절에 목록 항목이 필요합니다.`);
    }
  }

  return { title, facts, sections };
}

export function parseEvidenceItem(item) {
  const match = matchEvidenceLink(item);
  if (!match) throw new Error('근거 항목은 EVIDENCE.md 앵커 링크 하나여야 합니다.');
  const [, text, anchor] = match;
  return { text, anchor };
}
