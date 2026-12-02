export type CaseFact = {
  label: string;
  value: string;
};

export type CaseDocument = {
  title: string;
  facts: CaseFact[];
  sections: Array<{ heading: string; paragraphs: string[] }>;
};

export type EvidencePart =
  | { type: 'text'; text: string }
  | { type: 'link'; text: string; anchor: string };

export function parseCaseDocument(markdown: string, file: string): CaseDocument;
export function parseEvidenceParagraph(paragraph: string): EvidencePart[];
