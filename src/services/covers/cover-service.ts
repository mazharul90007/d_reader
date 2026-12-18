import { Directory, File, Paths } from 'expo-file-system';

import { extractEpubCover } from '@/features/reader/formats/epub/parse-epub';
import { renderPdfCover } from '@/services/device-files/file-access';
import type { DocumentItem } from '@/types/document';

type Source = Pick<DocumentItem, 'id' | 'format' | 'uri'>;

const EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'];

const coversDir = () => new Directory(Paths.document, 'covers');

const requests = new Map<string, Promise<string | null>>();
// Extraction loads a whole book into memory, so only one runs at a time.
let queue: Promise<unknown> = Promise.resolve();

async function findOrExtract({ id, format, uri }: Source): Promise<string | null> {
  for (const extension of EXTENSIONS) {
    const file = new File(coversDir(), `${id}.${extension}`);
    if (file.exists) return file.uri;
  }

  if (format === 'pdf') {
    // No "none" marker here: a failure may only mean this build lacks the native code.
    coversDir().create({ idempotent: true, intermediates: true });
    const page = new File(coversDir(), `${id}.jpg`);
    return (await renderPdfCover(uri, page.uri, 400)) ? page.uri : null;
  }

  // Remembers that this book has no cover (`.nocover`: the older `.none` marks were made by a
  // finder that missed covers without a declaration), so it isn't unzipped again on every launch.
  const none = new File(coversDir(), `${id}.nocover`);
  if (none.exists) return null;

  const cover = extractEpubCover(await new File(uri).bytes());
  coversDir().create({ idempotent: true, intermediates: true });
  if (!cover) {
    none.create();
    return null;
  }
  const file = new File(coversDir(), `${id}.${cover.extension}`);
  await file.write(cover.data);
  return file.uri;
}

/**
 * Uri of the document's cover image, or null. The image is extracted the first time it is
 * asked for and kept on disk, which also covers books imported before this existed.
 */
export function getCoverUri(source: Source): Promise<string | null> {
  if (source.format !== 'epub' && source.format !== 'pdf') return Promise.resolve(null);

  let request = requests.get(source.id);
  if (!request) {
    request = queue
      .then(() => findOrExtract(source))
      .catch((error: unknown) => {
        console.warn(error);
        requests.delete(source.id);
        return null;
      });
    queue = request;
    requests.set(source.id, request);
  }
  return request;
}
