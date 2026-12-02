import fs from 'node:fs';
import path from 'node:path';
import { parseCaseDocument, parseEvidenceParagraph } from '../src/lib/case-document.mjs';

const cwd = process.cwd();
const configured = process.env.PORTFOLIO_SOURCE_DIR;
const candidates = configured
  ? [path.resolve(cwd, configured)]
  : [path.resolve(cwd, 'portfolio-source'), path.resolve(cwd, '../portfolio')];

const source = candidates.find((candidate) => fs.existsSync(path.join(candidate, 'portfolio-manifest.json')));
if (!source) throw new Error(`포트폴리오 원문을 찾지 못했습니다: ${candidates.join(', ')}`);

const manifest = JSON.parse(fs.readFileSync(path.join(source, 'portfolio-manifest.json'), 'utf8'));
const expectedSlugs = ['practical-ai-automation', 'commerce-change-impact', 'mes-requirement-modeling'];
const expectedHeadings = ['문제', '제약', '본인 역할', '판단과 이유', '수행', '확인 방법과 결과', '한계', '근거'];
const isText = (value) => typeof value === 'string' && value.trim().length > 0;
const isTextList = (value) => Array.isArray(value) && value.length > 0 && value.every(isText);
const finalPeriod = /[.\u3002\uff0e\uff61]$/;
const evidenceId = /^EV-[A-Z0-9]+(?:-[A-Z0-9]+)*$/;
const publicRepository = /^https:\/\/github\.com\/tomtomjskim\/(?!(?:\.{1,2})(?:\/|$))[A-Za-z0-9_.-]+\/?$/;

function validateRemovedFields(value, location) {
  if (Array.isArray(value)) {
    for (const [index, child] of value.entries()) {
      validateRemovedFields(child, `${location}[${index}]`);
    }
  } else if (value && typeof value === 'object') {
    for (const [field, child] of Object.entries(value)) {
      const childLocation = `${location}.${field}`;
      if (field === 'question' || field === 'card') {
        throw new Error(`${childLocation}는 v2에서 허용되지 않습니다.`);
      }
      validateRemovedFields(child, childLocation);
    }
  }
}

function loadEvidenceAnchors(markdown) {
  const anchors = new Set();
  const publicWorkAnchors = new Set();
  const visible = markdown.replace(/\r\n?/g, '\n').replace(
    /<!--[\s\S]*?(?:-->|$)/g,
    (comment) => comment.replace(/[^\n]/g, '')
  );
  let fence = '';
  let section = '';

  for (const line of visible.split('\n')) {
    const fenceMatch = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence) {
      if (fenceMatch && fenceMatch[1][0] === fence[0] &&
          fenceMatch[1].length >= fence.length && !fenceMatch[2].trim()) {
        fence = '';
      }
      continue;
    }
    if (fenceMatch) {
      fence = fenceMatch[1];
      continue;
    }

    const heading = /^ {0,3}(#{1,6})(?:[ \t]+(.*)|$)/.exec(line);
    if (heading && heading[1].length <= 2) {
      section = heading[1].length === 2
        ? (heading[2] ?? '').replace(/[ \t]+#+[ \t]*$/, '').trim()
        : '';
    }

    const anchor = /^ {0,3}<a[ \t]+id[ \t]*=[ \t]*(["'])(ev-[a-z0-9]+(?:-[a-z0-9]+)*)\1[ \t]*>[ \t]*(?:<\/a>)?[ \t]*$/.exec(line);
    if (anchor) {
      anchors.add(anchor[2]);
      if (section === '공개 개발 자료') publicWorkAnchors.add(anchor[2]);
    }
  }

  return { anchors, publicWorkAnchors };
}

if (manifest?.schema_version !== '2.0') {
  throw new Error('portfolio-manifest.json의 schema_version은 2.0이어야 합니다.');
}
validateRemovedFields(manifest, 'portfolio-manifest.json');
if (!Array.isArray(manifest.cases) || manifest.cases.length !== expectedSlugs.length) {
  throw new Error('portfolio-manifest.json에는 3개 사례가 있어야 합니다.');
}

const { site } = manifest;
if (!isText(site?.role) || !isTextList(site.intro) || !isTextList(site.about)) {
  throw new Error('site.role, site.intro, site.about을 확인하세요.');
}
if (!Array.isArray(site.public_work) || site.public_work.length === 0) {
  throw new Error('site.public_work에 공개 개발 자료가 필요합니다.');
}

const { anchors, publicWorkAnchors } = loadEvidenceAnchors(
  fs.readFileSync(path.join(source, 'EVIDENCE.md'), 'utf8')
);
const workReferences = new Set();
for (const item of site.public_work) {
  if (!isText(item?.title) || !isText(item.summary) || !isText(item.evidence_ref) ||
      !evidenceId.test(item.evidence_ref) || !isText(item.repository) ||
      !publicRepository.test(item.repository)) {
    throw new Error('site.public_work 항목의 title, summary, evidence_ref, GitHub repository를 확인하세요.');
  }
  if (finalPeriod.test(item.title.trimEnd())) {
    throw new Error(`site.public_work 제목 끝에 마침표를 사용할 수 없습니다: ${item.evidence_ref}`);
  }
  if (workReferences.has(item.evidence_ref)) {
    throw new Error(`site.public_work의 evidence_ref 중복: ${item.evidence_ref}`);
  }
  if (!publicWorkAnchors.has(item.evidence_ref.toLowerCase())) {
    throw new Error(`EVIDENCE.md의 공개 개발 자료 절에 근거 앵커가 없습니다: ${item.evidence_ref}`);
  }
  workReferences.add(item.evidence_ref);
}

for (const [index, slug] of expectedSlugs.entries()) {
  const item = manifest.cases.find((entry) => entry?.slug === slug);
  const expectedFile = `cases/${slug}.md`;
  if (!item || item.id !== slug || item.order !== index + 1 || item.file !== expectedFile ||
      item.classification !== 'sanitized-actual-work' || !isText(item.title) ||
      !isText(item.summary) || !isTextList(item.tracks) || !isTextList(item.evidence_refs)) {
    throw new Error(`사례 manifest 항목의 id, slug, order, file, classification 및 콘텐츠 필드를 확인하세요: ${slug}`);
  }

  const file = path.join(source, item.file);
  if (!fs.existsSync(file)) throw new Error(`사례 원문 파일 없음: ${item.file}`);
  const { title, facts, sections } = parseCaseDocument(fs.readFileSync(file, 'utf8'), item.file);
  if (title !== item.title) throw new Error(`${item.file}: 원문 h1과 manifest 제목이 다릅니다.`);
  if (finalPeriod.test(title.trimEnd()) || facts.some(({ value }) => finalPeriod.test(value.trimEnd()))) {
    throw new Error(`${item.file}: 제목과 메타 값 끝에 마침표를 사용할 수 없습니다.`);
  }

  const labels = new Set(facts.map(({ label }) => label));
  const classification = facts.find(({ label }) => label === '분류')?.value;
  const expectedClassification = index === 0 ? 'AI 적용 사례' : '업무 사례';
  if (classification !== expectedClassification || !labels.has('설명 방식') ||
      !Array.isArray(item.meta) || facts.length !== item.meta.length ||
      !facts.every((fact, factIndex) => (
        fact.label === item.meta[factIndex]?.label && fact.value === item.meta[factIndex]?.value
      ))) {
    throw new Error(`${item.file}: 메타 목록의 라벨, 값, 순서를 확인하세요.`);
  }

  if (sections.length !== expectedHeadings.length ||
      sections.some((section, sectionIndex) => section.heading !== expectedHeadings[sectionIndex])) {
    throw new Error(`${item.file}: 필수 절 8개의 순서를 확인하세요: ${expectedHeadings.join(', ')}`);
  }

  const manifestAnchors = item.evidence_refs.map((ref) => {
    if (!evidenceId.test(ref)) throw new Error(`${item.file}: 잘못된 근거 ID: ${ref}`);
    return ref.toLowerCase();
  });
  const evidence = sections.find(({ heading }) => heading === '근거');
  const linkedAnchors = evidence.paragraphs
    .flatMap(parseEvidenceParagraph)
    .map(({ anchor }) => anchor);

  for (const anchor of [...manifestAnchors, ...linkedAnchors]) {
    if (!anchors.has(anchor)) throw new Error(`${item.file}: EVIDENCE.md에 없는 앵커: ${anchor}`);
  }

  manifestAnchors.sort();
  linkedAnchors.sort();
  if (manifestAnchors.length !== linkedAnchors.length ||
      manifestAnchors.some((anchor, index) => anchor !== linkedAnchors[index])) {
    throw new Error(`${item.file}: 근거 절 링크가 manifest evidence_refs와 일치하지 않습니다.`);
  }
}

console.log('확인 완료: v2 manifest와 사례 3개의 제목·메타·본문·근거를 검증했습니다.');
