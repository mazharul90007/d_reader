import { useEffect, useState } from 'react';

import { documentsRepository } from '@/services/documents/documents-repository';
import type { DocumentItem } from '@/types/document';

export function useLibrary() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);

  useEffect(() => {
    let active = true;
    documentsRepository.getAll().then((items) => {
      if (active) setDocuments(items);
    });
    return () => {
      active = false;
    };
  }, []);

  return { documents };
}
