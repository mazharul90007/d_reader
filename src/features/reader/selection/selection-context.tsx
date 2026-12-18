import { createContext, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  getAnnotations,
  subscribeToAnnotations,
  type Annotation,
} from '@/services/annotations/annotations-store';

import { createSelectionStore, type SelectionStore } from './selection-store';

type SelectionContext = {
  documentId: string;
  store: SelectionStore;
  enabled: boolean;
};

const Context = createContext<SelectionContext | null>(null);

export function useSelectionContext() {
  const value = useContext(Context);
  if (!value) throw new Error('useSelectionContext needs a SelectionProvider.');
  return value;
}

export function SelectionProvider({
  documentId,
  store,
  enabled,
  children,
}: SelectionContext & { children: ReactNode }) {
  const value = useMemo(() => ({ documentId, store, enabled }), [documentId, store, enabled]);
  return <Context value={value}>{children}</Context>;
}

/** The selection store of one reader, and whether something is selected in it. */
export function useSelectionStore() {
  const [store] = useState(createSelectionStore);
  const selecting = useSyncExternalStore(
    store.subscribe,
    () => store.get().selection !== null,
    () => false,
  );
  return [store, selecting] as const;
}

export function useAnnotations(documentId: string): Annotation[] {
  const get = () => getAnnotations(documentId);
  return useSyncExternalStore(subscribeToAnnotations, get, get);
}

/** Fills the reader. While something is selected, a tap nothing else handles clears it. */
export function DismissArea({ children }: { children: ReactNode }) {
  const { store } = useSelectionContext();
  return (
    <View
      style={[StyleSheet.absoluteFill, { justifyContent: 'center' }]}
      onStartShouldSetResponder={() => store.get().selection !== null}
      onResponderRelease={store.clear}>
      {children}
    </View>
  );
}
