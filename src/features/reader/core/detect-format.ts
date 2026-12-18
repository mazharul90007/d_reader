import type { DocumentFormat } from '@/types/document';

const extensions: Record<string, DocumentFormat> = {
  pdf: 'pdf',
  epub: 'epub',
  docx: 'docx',
  doc: 'doc',
  txt: 'text',
  md: 'markdown',
  markdown: 'markdown',
};

export function detectFormat(fileName: string): DocumentFormat | null {
  const extension = fileName.split('.').pop()?.toLowerCase() ?? '';
  return Object.hasOwn(extensions, extension) ? extensions[extension] : null;
}
