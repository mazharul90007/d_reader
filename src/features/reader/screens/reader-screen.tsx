import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useReadingTimer } from '@/hooks/use-reading-timer';
import { documentsRepository } from '@/services/documents/documents-repository';
import type { DocumentItem } from '@/types/document';

import { readerRegistry } from '../core/registry';

type Result = { id: string; document: DocumentItem | null };

export function ReaderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [result, setResult] = useState<Result | null>(null);
  useReadingTimer();

  useEffect(() => {
    let active = true;
    documentsRepository
      .getById(id)
      .catch(() => null)
      .then((document) => {
        if (active) setResult({ id, document });
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (result?.id !== id) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }

  const { document } = result;
  if (!document) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ headerShown: true }} />
        <ThemedText>Document not found.</ThemedText>
      </View>
    );
  }

  const { Reader, fullScreen } = readerRegistry[document.format];
  return (
    <>
      <Stack.Screen options={{ title: document.title, headerShown: !fullScreen }} />
      <Reader document={document} />
    </>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
