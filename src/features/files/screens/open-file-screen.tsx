import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { prepareIncoming } from '@/services/device-files/device-files';
import { UnsupportedFormatError } from '@/services/documents/types';
import { takeIncomingFile } from '@/services/incoming-file/incoming-file';

function leave() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/** Shown for a moment while a file from "Open with" is prepared, then becomes the reader. */
export function OpenFileScreen() {
  const theme = useTheme();
  const { t } = useLocalSearchParams<{ t?: string }>();

  useEffect(() => {
    const uri = takeIncomingFile();
    if (!uri) return;
    prepareIncoming(uri)
      .then((id) => router.replace({ pathname: '/reader/[id]', params: { id } }))
      .catch((error: unknown) => {
        console.warn(error);
        Alert.alert(
          'Could not open the file',
          error instanceof UnsupportedFormatError
            ? 'DReader can open PDF, EPUB, DOCX, DOC, TXT and MD files.'
            : 'The file could not be read.',
        );
        leave();
      });
  }, [t]);

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ActivityIndicator color={theme.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
