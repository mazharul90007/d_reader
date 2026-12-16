import { extractEpubCover } from '@/features/reader/formats/epub/parse-epub';
import { documentsRepository } from '@/services/documents/documents-repository';
import type { DocumentItem } from '@/types/document';

type Source = Pick<DocumentItem, 'id' | 'format' | 'uri'>;

// Like the web library itself, covers live in memory for the session.
const requests = new Map<string, Promise<string | null>>();

export function getCoverUri(source: Source): Promise<string | null> {
  if (source.format !== 'epub') return Promise.resolve(null);

  let request = requests.get(source.id);
  if (!request) {
    request = documentsRepository
      .readBytes({ ...source, title: '', progress: 0 })
      .then((bytes) => {
        const cover = extractEpubCover(bytes);
        if (!cover) return null;
        const subtype = { jpg: 'jpeg', svg: 'svg+xml' }[cover.extension] ?? cover.extension;
        return URL.createObjectURL(new Blob([cover.data.slice()], { type: `image/${subtype}` }));
      })
      .catch((error: unknown) => {
        console.warn(error);
        requests.delete(source.id);
        return null;
      });
    requests.set(source.id, request);
  }
  return request;
}
