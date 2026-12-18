import { useEffect } from 'react';
import { Alert } from 'react-native';

import { getFileAccess, requestFileAccess } from '@/services/device-files/file-access';
import { getSetting, setSetting } from '@/services/settings/settings-store';

const ASKED_KEY = 'askedFileAccess';

/** Asks for file access the first time the app is opened. */
export function useFileAccessPrompt() {
  useEffect(() => {
    if (getFileAccess() !== 'denied' || getSetting(ASKED_KEY) === true) return;
    setSetting(ASKED_KEY, true);
    Alert.alert(
      'Allow file access',
      'DReader needs access to your files to show the PDF, EPUB, Word and text files on your phone.',
      [
        { text: 'Not now', style: 'cancel' },
        {
          text: 'Allow',
          onPress: () => {
            requestFileAccess().catch((error: unknown) => console.warn(error));
          },
        },
      ],
    );
  }, []);
}
