import * as DocumentPicker from 'expo-document-picker';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform } from 'react-native';

import { documentsRepository } from '@/services/documents/documents-repository';
import type { DocumentItem } from '@/types/document';

export function useLibrary() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  // On focus rather than on mount, so progress is up to date when coming back from a book.
  useFocusEffect(useCallback(() => {
    let active = true;
    documentsRepository
      .getAll()
      .then((items) => {
        if (active) setDocuments(items);
      })
      .catch(() => {
        if (active) setError('Could not load your library.');
      });
    return () => {
      active = false;
    };
  }, []));

  const importDocument = useCallback(async () => {
    setError(null);
    setImporting(true);
    try {
      // No MIME filter: providers report .epub and .md inconsistently. The extension is validated.
      const result = await DocumentPicker.getDocumentAsync({
        base64: false,
        // On Android the picker's cache copy lands outside the directories expo-file-system
        // may read in Expo Go. The repository copies straight from the content:// uri instead.
        copyToCacheDirectory: Platform.OS !== 'android',
      });
      if (result.canceled) return;
      await documentsRepository.add(result.assets[0]);
      setDocuments(await documentsRepository.getAll());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not import the file.');
    } finally {
      setImporting(false);
    }
  }, []);

  const removeDocument = useCallback(async (id: string) => {
    setError(null);
    try {
      await documentsRepository.remove(id);
      setDocuments(await documentsRepository.getAll());
    } catch {
      setError('Could not remove the book.');
    }
  }, []);

  const renameDocument = useCallback(async (id: string, title: string) => {
    try {
      await documentsRepository.rename(id, title.trim());
      setDocuments(await documentsRepository.getAll());
      return true;
    } catch {
      setError('Could not rename the book.');
      return false;
    }
  }, []);

  const refresh = useCallback(async () => {
    setDocuments(await documentsRepository.getAll());
  }, []);

  return { documents, error, importing, importDocument, removeDocument, renameDocument, refresh };
}
