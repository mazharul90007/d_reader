import * as Clipboard from 'expo-clipboard';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { ComponentRef } from 'react';
import {
  Alert,
  BackHandler,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeIn, ReduceMotion, ZoomIn } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { HighlightColors, Overlays, type HighlightColor } from '@/constants/colors';
import { useTheme } from '@/hooks/use-theme';
import { annotate, removeHighlights } from '@/services/annotations/annotations-store';

import { useAnnotations, useSelectionContext } from './selection-context';

const MENU_MAX_WIDTH = 288;
/** Space between the menu and the selection. The lower one also clears the handles. */
const GAP_ABOVE = 10;
const GAP_BELOW = 36;

async function browse(url: string) {
  try {
    // In the same task as the app, so that going back returns to the page being read.
    await WebBrowser.openBrowserAsync(url, { createTask: false });
  } catch (error) {
    console.warn(error);
    Alert.alert('Could not open the browser', 'Check that a web browser is installed.');
  }
}

/** Actions for the selected text, floating just above it. Fills the reader. */
export function SelectionMenu({ topInset, bottomInset }: { topInset: number; bottomInset: number }) {
  const theme = useTheme();
  const { documentId, store } = useSelectionContext();
  const annotations = useAnnotations(documentId);
  const { selection, anchor, dragging } = useSyncExternalStore(store.subscribe, store.get, store.get);
  const clear = store.clear;
  const root = useRef<ComponentRef<typeof View>>(null);
  const [frame, setFrame] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const [menuHeight, setMenuHeight] = useState(0);
  const [colorsOpen, setColorsOpen] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  if (!selection && (colorsOpen || draft !== null)) {
    setColorsOpen(false);
    setDraft(null);
  }

  const selecting = selection !== null;
  useEffect(() => {
    if (!selecting) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      clear();
      return true;
    });
    return () => subscription.remove();
  }, [selecting, clear]);

  const measureRoot = () =>
    root.current?.measureInWindow((x, y, width, height) => setFrame({ x, y, width, height }));

  if (!selection) return null;

  const { scope, start, end } = selection;
  const text = selection.tokens
    .filter((token) => token.start < end && token.end > start)
    .map((token) => token.text)
    .join(' ');
  // Without the punctuation around it, which gets in the way of a lookup.
  const query = text.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '') || text;
  const found = annotations.filter(
    (item) => item.scope === scope && item.start < end && item.end > start,
  );
  const note = found.flatMap((item) => (item.note ? [item.note] : [])).join('\n\n');

  const save = (change: { color?: HighlightColor; note?: string }) => {
    try {
      annotate(documentId, { scope, start, end }, change);
      clear();
    } catch (error) {
      console.warn(error);
      Alert.alert('Could not save', 'Please try again.');
    }
  };

  const actions: { label: string; icon: SymbolViewProps['name']; onPress: () => void }[] = [
    {
      label: 'Copy',
      icon: { ios: 'doc.on.doc', android: 'content_copy', web: 'content_copy' },
      onPress: () => {
        Clipboard.setStringAsync(text).then(clear, (error: unknown) => {
          console.warn(error);
          Alert.alert('Could not copy', 'Please try again.');
        });
      },
    },
    {
      label: 'Dictionary',
      icon: { ios: 'character.book.closed', android: 'menu_book', web: 'menu_book' },
      onPress: () =>
        void browse(`https://www.google.com/search?q=${encodeURIComponent(`define:${query}`)}`),
    },
    {
      label: 'Translate',
      icon: { ios: 'globe', android: 'translate', web: 'translate' },
      onPress: () =>
        void browse(
          `https://translate.google.com/?sl=auto&op=translate&text=${encodeURIComponent(text)}`,
        ),
    },
    {
      label: 'Highlight',
      icon: { ios: 'highlighter', android: 'ink_highlighter', web: 'ink_highlighter' },
      onPress: () => setColorsOpen((open) => !open),
    },
    {
      label: 'Note',
      icon: { ios: 'note.text', android: 'edit_note', web: 'edit_note' },
      onPress: () => setDraft(note),
    },
  ];

  // Taking the highlight away leaves a note in place, underlined. A note is removed by
  // saving it empty.
  const highlighted = found.some((item) => item.color);
  const remove = () => {
    try {
      removeHighlights(documentId, found.map((item) => item.id));
      clear();
    } catch (error) {
      console.warn(error);
      Alert.alert('Could not remove', 'Please try again.');
    }
  };

  // Only the note goes. A highlight under it stays.
  const deleteNote = () => save({ note: '' });

  const card = {
    backgroundColor: theme.surface,
    borderColor: theme.border,
    boxShadow: `0px 8px 24px ${theme.barShadow}`,
  };

  const width = Math.min(MENU_MAX_WIDTH, frame.width - 16);
  let position = null;
  if (anchor && frame.width) {
    const above = anchor.top - frame.y - GAP_ABOVE - menuHeight;
    const below = anchor.bottom - frame.y + GAP_BELOW;
    const lowest = frame.height - bottomInset - menuHeight - 8;
    const top = above >= topInset + 4 ? above : below <= lowest ? below : (frame.height - menuHeight) / 2;
    const center = (anchor.left + anchor.right) / 2 - frame.x;
    position = { top, left: Math.min(frame.width - width - 8, Math.max(8, center - width / 2)), width };
  }
  const motion = ReduceMotion.System;

  return (
    <View ref={root} collapsable={false} onLayout={measureRoot} style={styles.layer}>
      {position && !dragging && draft === null && (
        // Claims its own touches, so a tap between the buttons does not clear the selection.
        <View
          onStartShouldSetResponder={() => true}
          onLayout={(event) => setMenuHeight(event.nativeEvent.layout.height)}
          style={[styles.menu, position, { opacity: menuHeight ? 1 : 0 }]}>
          {note ? (
            <Animated.View
              entering={FadeIn.duration(160).reduceMotion(motion)}
              style={[styles.note, styles.bubble, card]}>
              <ThemedText type="small" numberOfLines={3} style={styles.noteText}>
                {note}
              </ThemedText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Delete note"
                hitSlop={8}
                onPress={deleteNote}
                style={({ pressed }) => [styles.deleteNote, pressed && styles.pressed]}>
                <SymbolView
                  name={{ ios: 'trash', android: 'delete', web: 'delete' }}
                  size={20}
                  tintColor={theme.textSecondary}
                />
              </Pressable>
            </Animated.View>
          ) : null}

          {colorsOpen && (
            <View style={styles.colors}>
              {(Object.keys(HighlightColors) as HighlightColor[]).map((color, index) => (
                <Animated.View
                  key={color}
                  entering={ZoomIn.delay(index * 30).duration(180).reduceMotion(motion)}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Highlight ${color}`}
                    hitSlop={4}
                    onPress={() => save({ color })}
                    style={[styles.dot, card]}>
                    <View style={[styles.swatch, { backgroundColor: HighlightColors[color] }]} />
                  </Pressable>
                </Animated.View>
              ))}
              {highlighted && (
                <Animated.View
                  entering={ZoomIn.delay(120).duration(180).reduceMotion(motion)}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Remove highlight"
                    hitSlop={4}
                    onPress={remove}
                    style={[styles.dot, card]}>
                    <SymbolView
                      name={{ ios: 'circle.slash', android: 'block', web: 'block' }}
                      size={28}
                      tintColor={theme.textSecondary}
                    />
                  </Pressable>
                </Animated.View>
              )}
            </View>
          )}

          <View style={styles.actions}>
            {actions.map((action, index) => (
              <Animated.View
                key={action.label}
                entering={ZoomIn.delay(index * 35).duration(180).reduceMotion(motion)}
                style={styles.slot}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={action.label}
                  onPress={action.onPress}
                  style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
                  <View style={[styles.icon, card]}>
                    <SymbolView name={action.icon} size={22} tintColor={theme.primary} />
                  </View>
                </Pressable>
              </Animated.View>
            ))}
          </View>
        </View>
      )}

      {draft !== null && (
        <Modal
          transparent
          statusBarTranslucent
          navigationBarTranslucent
          animationType="fade"
          onRequestClose={() => setDraft(null)}>
          <KeyboardAvoidingView behavior="padding" style={styles.modal}>
            <Pressable
              accessibilityLabel="Close note"
              onPress={() => setDraft(null)}
              style={[StyleSheet.absoluteFill, { backgroundColor: Overlays.backdrop }]}
            />
            <View style={[styles.sheet, card]}>
              <ThemedText accessibilityRole="header" style={styles.title}>
                Note
              </ThemedText>
              <View style={[styles.note, { backgroundColor: theme.backgroundElement }]}>
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={3}>
                  {text}
                </ThemedText>
              </View>
              <TextInput
                accessibilityLabel="Note text"
                value={draft}
                onChangeText={setDraft}
                placeholder="Write your note"
                placeholderTextColor={theme.textSecondary}
                selectionColor={theme.primary}
                multiline
                autoFocus
                style={[styles.input, { color: theme.text, borderColor: theme.primary }]}
              />
              <View style={styles.buttons}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setDraft(null)}
                  style={({ pressed }) => [
                    styles.button,
                    { backgroundColor: theme.backgroundElement },
                    pressed && styles.pressed,
                  ]}>
                  <ThemedText type="smallBold" style={styles.buttonLabel}>
                    Cancel
                  </ThemedText>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  disabled={!draft.trim() && !note}
                  onPress={() => save({ note: draft })}
                  style={({ pressed }) => [
                    styles.button,
                    { backgroundColor: theme.primary },
                    (pressed || (!draft.trim() && !note)) && styles.pressed,
                  ]}>
                  <ThemedText type="smallBold" themeColor="onPrimary" style={styles.buttonLabel}>
                    Save
                  </ThemedText>
                </Pressable>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
    zIndex: 100000,
    pointerEvents: 'box-none',
  },
  menu: {
    position: 'absolute',
    gap: 8,
  },
  bubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  noteText: {
    flex: 1,
  },
  deleteNote: {
    padding: 2,
  },
  actions: {
    flexDirection: 'row',
  },
  slot: {
    flex: 1,
  },
  action: {
    alignItems: 'center',
  },
  icon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colors: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
  },
  dot: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatch: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  note: {
    padding: 10,
    borderRadius: 14,
  },
  pressed: {
    opacity: 0.6,
  },
  modal: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  sheet: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    padding: 18,
    gap: 12,
    borderRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  input: {
    minHeight: 110,
    maxHeight: 200,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    fontSize: 16,
    textAlignVertical: 'top',
  },
  buttons: {
    flexDirection: 'row',
    gap: 10,
  },
  button: {
    flex: 1,
    height: 46,
    borderRadius: 999,
    justifyContent: 'center',
  },
  buttonLabel: {
    textAlign: 'center',
  },
});
