import type { DocumentFormat } from '@/types/document';

// Legacy binary .doc is intentionally absent: it needs a different parser than .docx.
const extensions: Record<string, DocumentFormat> = {
  pdf: 'pdf',
  epub: 'epub',
  docx: 'docx',
  txt: 'text',
  md: 'text',
};

export function detectFormat(fileName: string): DocumentFormat | null {
  const extension = fileName.split('.').pop()?.toLowerCase() ?? '';
  return Object.hasOwn(extensions, extension) ? extensions[extension] : null;
}
