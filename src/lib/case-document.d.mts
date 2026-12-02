export type CaseFact = {
  label: string;
  value: string;
};

export type CaseDocument = {
  title: string;
  facts: CaseFact[];
  sections: Array<{ heading: string; items: string[] }>;
};

export function parseCaseDocument(markdown: string, file: string): CaseDocument;
export function parseEvidenceItem(item: string): { text: string; anchor: string };
