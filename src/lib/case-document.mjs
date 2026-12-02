const blankLine = /^[ \t]*$/;
const caseTitle = /^# ([^ \t](?:.*[^ \t])?)$/;
const caseSection = /^## ([^ \t](?:.*[^ \t])?)$/;
const closingHeading = /[ \t]+#+$/;
const metaLine = /^- ([^: \t](?:[^:]*[^: \t])?): ([^ \t](?:.*[^ \t])?)$/;
const inlineMarkup = /[*`\[\]<>\\|]|(?<![A-Za-z0-9])_|_(?![A-Za-z0-9])|~~|&(?:#[0-9]+|#[xX][0-9A-Fa-f]+|[A-Za-z][A-Za-z0-9]*);|[\x00-\x1f\x7f\u0085\u2028\u2029]/;
const blockMarkup = /^(?: {4}| {0,3}(?:#{1,6}(?:[ \t]|$)|(?:[-+*]|[0-9]{1,9}[.)])(?:[ \t]|$)|[-=]+[ \t]*$))/;
const evidenceLink = /^\[([^\]\r\n]+)\]\(\.\.\/EVIDENCE\.md#(ev-[a-z0-9]+(?:-[a-z0-9]+)*)\)$/;

function isPlainText(text) {
  return !!text && text.trim().length > 0 && !inlineMarkup.test(text);
}

function matchEvidenceLink(paragraph) {
  const match = evidenceLink.exec(paragraph);
  return match?.[0] === paragraph && isPlainText(match[1]) ? match : null;
}

export function parseCaseDocument(markdown, file) {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const titleIndex = lines.findIndex((line) => !blankLine.test(line));
  const titleLine = lines[titleIndex] ?? '';
  const title = caseTitle.exec(titleLine)?.[1];
  if (!isPlainText(title) || closingHeading.test(title)) {
    throw new Error(`${file}: 문서 첫 내용은 '# 제목' 형식의 일반 텍스트여야 합니다.`);
  }

  const facts = [];
  const labels = new Set();
  const sections = [];
  let current;

  for (let index = titleIndex + 1; index < lines.length; index += 1) {
    const line = lines[index];
    const location = `${file}:${index + 1}`;
    if (blankLine.test(line)) {
      if (current) current.lines.push('');
      continue;
    }

    const heading = caseSection.exec(line)?.[1];
    if (isPlainText(heading) && !closingHeading.test(heading)) {
      current = { heading, lines: [] };
      sections.push(current);
      continue;
    }

    if (!current) {
      const fact = metaLine.exec(line);
      if (!fact || !isPlainText(fact[1]) || !isPlainText(fact[2])) {
        throw new Error(`${location}: 메타 항목은 일반 텍스트로 '- 라벨: 값' 형식이어야 합니다.`);
      }
      const [, label, value] = fact;
      if (labels.has(label)) throw new Error(`${location}: 메타 라벨 중복: ${label}`);
      labels.add(label);
      facts.push({ label, value });
      continue;
    }

    if (current.heading === '근거') {
      const paragraph = line.slice(2);
      if (!line.startsWith('- ') || !matchEvidenceLink(paragraph)) {
        throw new Error(`${location}: 근거 절에는 EVIDENCE.md 앵커 링크 목록만 허용합니다.`);
      }
      current.lines.push(paragraph);
      continue;
    }

    if (!isPlainText(line) || blockMarkup.test(line) || line.endsWith('  ')) {
      throw new Error(`${location}: 사례 본문에는 일반 텍스트만 허용합니다.`);
    }
    current.lines.push(line.trim());
  }

  if (facts.length === 0) throw new Error(`${file}: 메타 항목이 하나 이상 있어야 합니다.`);

  return {
    title,
    facts,
    sections: sections.map(({ heading, lines: sectionLines }) => {
      const paragraphs = heading === '근거'
        ? sectionLines.filter(Boolean)
        : sectionLines.join('\n').split(/\n{2,}/)
          .map((paragraph) => paragraph.trim().replace(/\n/g, ' '))
          .filter(Boolean);

      if (paragraphs.length === 0) {
        throw new Error(`${file}: '${heading}' 절에 본문이 필요합니다.`);
      }
      return { heading, paragraphs };
    })
  };
}

export function parseEvidenceParagraph(paragraph) {
  const match = matchEvidenceLink(paragraph);
  if (!match) throw new Error('근거 문단은 EVIDENCE.md 앵커 링크 하나여야 합니다.');
  const [, text, anchor] = match;
  return [{ type: 'link', text, anchor }];
}
