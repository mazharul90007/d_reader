import { useEffect, useState } from 'react';

import { getCoverUri } from '@/services/covers/cover-service';
import type { DocumentItem } from '@/types/document';

/** Uri of the document's cover image. Null while it loads, or if there is none. */
export function useCover(document: Pick<DocumentItem, 'id' | 'format' | 'uri'>) {
  const { id, format, uri } = document;
  const [cover, setCover] = useState<{ id: string; uri: string | null } | null>(null);

  useEffect(() => {
    let active = true;
    getCoverUri({ id, format, uri }).then((value) => {
      if (active) setCover({ id, uri: value });
    });
    return () => {
      active = false;
    };
  }, [id, format, uri]);

  return cover?.id === id ? cover.uri : null;
}
