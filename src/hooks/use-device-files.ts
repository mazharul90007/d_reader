import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Alert, AppState } from 'react-native';

import * as deviceFiles from '@/services/device-files/device-files';
import { getFileAccess, requestFileAccess } from '@/services/device-files/file-access';
import type { DeviceFile } from '@/services/device-files/types';

export function useDeviceFiles(onLibraryChange?: () => Promise<void>) {
  const [files, setFiles] = useState<DeviceFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [access, setAccess] = useState(getFileAccess);
  const [busyId, setBusyId] = useState<string | null>(null);
  const request = useRef(0);
  const busy = useRef(false);

  const reload = useCallback(async () => {
    const current = ++request.current;
    setAccess(getFileAccess());
    try {
      const found = await deviceFiles.listDeviceFiles();
      if (current === request.current) setFiles(found);
    } catch (error) {
      console.warn(error);
    } finally {
      if (current === request.current) setLoading(false);
    }
  }, []);

  // On focus, so files added meanwhile show up, and when the app becomes active again,
  // which is how the user comes back from granting access in the system settings.
  useFocusEffect(
    useCallback(() => {
      void reload();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') void reload();
      });
      return () => subscription.remove();
    }, [reload]),
  );

  const allowAccess = useCallback(async () => {
    if (getFileAccess() === 'unavailable') {
      Alert.alert(
        'Not available in Expo Go',
        'Expo Go cannot ask for file access. Install the DReader app to see all your files here.',
      );
      return;
    }
    try {
      await requestFileAccess();
      // Below Android 11 the answer is known here, without leaving the app.
      setLoading(true);
      await reload();
    } catch (error) {
      console.warn(error);
      Alert.alert('Could not ask for access', 'You can allow file access in your phone settings.');
    }
  }, [reload]);

  const open = useCallback(async (file: DeviceFile) => {
    if (busy.current) return;
    busy.current = true;
    setBusyId(file.id);
    try {
      const id = await deviceFiles.prepareToRead(file);
      router.push({ pathname: '/reader/[id]', params: { id } });
    } catch (error) {
      console.warn(error);
      Alert.alert('Could not open the file', 'It may have been moved or deleted.');
    } finally {
      busy.current = false;
      setBusyId(null);
    }
  }, []);

  const add = useCallback(
    async (file: DeviceFile) => {
      if (busy.current) return;
      busy.current = true;
      setBusyId(file.id);
      try {
        await deviceFiles.addToLibrary(file);
        await Promise.all([reload(), onLibraryChange?.()]);
      } catch (error) {
        console.warn(error);
        Alert.alert('Could not add the file', 'It may have been moved or deleted.');
      } finally {
        busy.current = false;
        setBusyId(null);
      }
    },
    [reload, onLibraryChange],
  );

  const share = useCallback(async (file: DeviceFile) => {
    try {
      await deviceFiles.shareFile({ uri: file.uri, name: file.name, title: file.title });
    } catch (error) {
      console.warn(error);
      Alert.alert('Could not share the file', 'It may have been moved or deleted.');
    }
  }, []);

  /** Resolves to true when the file was renamed. */
  const rename = useCallback(
    async (file: DeviceFile, title: string) => {
      try {
        await deviceFiles.renameDeviceFile(file, title);
        await Promise.all([reload(), onLibraryChange?.()]);
        return true;
      } catch (error) {
        console.warn(error);
        const message = error instanceof Error ? error.message : '';
        Alert.alert(
          'Could not rename the file',
          message.includes('already exists')
            ? 'A file with this name already exists in that folder.'
            : 'Use a different name, or check that the file still exists.',
        );
        return false;
      }
    },
    [reload, onLibraryChange],
  );

  return { files, loading, access, busyId, allowAccess, open, add, reload, share, rename };
}
