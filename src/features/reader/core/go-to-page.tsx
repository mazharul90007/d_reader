import { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type GestureResponderEvent,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Overlays } from '@/constants/colors';
import { useTheme } from '@/hooks/use-theme';

const THUMB = 28;

type Props = {
  /** Zero-based index of the page being read. */
  current: number;
  count: number;
  /** True while the book is still being split into pages, so `count` will grow. */
  counting?: boolean;
  onClose: () => void;
  /** Called with a zero-based page index. */
  onGo: (index: number) => void;
};

/** A dialog for jumping to a page, by typing its number or dragging a slider. */
export function GoToPage({ current, count, counting, onClose, onGo }: Props) {
  const theme = useTheme();
  const [text, setText] = useState(String(current + 1));
  const [trackWidth, setTrackWidth] = useState(0);

  const typed = parseInt(text, 10);
  const valid = typed >= 1 && typed <= count;
  const shown = Number.isNaN(typed) ? current + 1 : Math.min(count, Math.max(1, typed));
  const fraction = count > 1 ? (shown - 1) / (count - 1) : 0;

  const drag = (event: GestureResponderEvent) => {
    const travel = trackWidth - THUMB;
    if (travel <= 0) return;
    const x = Math.min(1, Math.max(0, (event.nativeEvent.locationX - THUMB / 2) / travel));
    setText(String(Math.round(x * (count - 1)) + 1));
  };

  const go = () => {
    if (!valid) return;
    onClose();
    onGo(typed - 1);
  };

  return (
    <Modal
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={onClose}>
      <View style={styles.container}>
        <Pressable
          accessibilityLabel="Close go to page"
          onPress={onClose}
          style={[StyleSheet.absoluteFill, { backgroundColor: Overlays.backdrop }]}
        />
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <ThemedText accessibilityRole="header" style={styles.title}>
            Go to page
          </ThemedText>
          <View style={styles.field}>
            <TextInput
              accessibilityLabel="Page number"
              value={text}
              onChangeText={(value) => setText(value.replace(/\D/g, ''))}
              onSubmitEditing={go}
              keyboardType="number-pad"
              returnKeyType="go"
              selectTextOnFocus
              maxLength={String(count).length}
              selectionColor={theme.primary}
              style={[
                styles.input,
                {
                  color: theme.text,
                  backgroundColor: theme.backgroundElement,
                  borderColor: valid ? theme.primary : theme.border,
                },
              ]}
            />
            <ThemedText themeColor="textSecondary">of {count}</ThemedText>
          </View>
          <View
            accessibilityRole="adjustable"
            accessibilityLabel="Page slider"
            accessibilityValue={{ min: 1, max: count, now: shown }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={(event) =>
              setText(
                String(
                  Math.min(count, Math.max(1, shown + (event.nativeEvent.actionName === 'increment' ? 1 : -1))),
                ),
              )
            }
            onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
            onStartShouldSetResponder={() => true}
            onResponderTerminationRequest={() => false}
            onResponderGrant={drag}
            onResponderMove={drag}
            style={styles.slider}>
            {/* No touches on the parts, so locationX is always relative to the slider. */}
            <View style={styles.parts}>
              <View style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
                <View
                  style={[styles.fill, { width: `${fraction * 100}%`, backgroundColor: theme.primary }]}
                />
              </View>
              <View
                style={[
                  styles.thumb,
                  {
                    left: fraction * Math.max(0, trackWidth - THUMB),
                    backgroundColor: theme.primary,
                    borderColor: theme.surface,
                  },
                ]}
              />
            </View>
          </View>
          {counting && (
            <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
              Still counting pages. More will be available in a moment.
            </ThemedText>
          )}
          <View style={styles.buttons}>
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              style={({ pressed }) => [
                styles.button,
                { backgroundColor: theme.backgroundElement },
                pressed && styles.dimmed,
              ]}>
              <ThemedText type="smallBold" style={styles.buttonText}>
                Cancel
              </ThemedText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={!valid}
              onPress={go}
              style={({ pressed }) => [
                styles.button,
                { backgroundColor: theme.primary },
                (pressed || !valid) && styles.dimmed,
              ]}>
              <ThemedText type="smallBold" themeColor="onPrimary" style={styles.buttonText}>
                Go
              </ThemedText>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
    // High on the screen, so the keyboard does not cover it.
    paddingTop: '28%',
  },
  card: {
    width: '100%',
    maxWidth: 360,
    padding: 20,
    gap: 16,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  input: {
    width: 110,
    height: 52,
    padding: 0,
    borderRadius: 14,
    borderWidth: 1.5,
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '700',
  },
  slider: {
    height: 44,
  },
  parts: {
    flex: 1,
    justifyContent: 'center',
    pointerEvents: 'none',
  },
  track: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginHorizontal: THUMB / 2,
  },
  fill: {
    height: '100%',
  },
  thumb: {
    position: 'absolute',
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    borderWidth: 3,
  },
  note: {
    textAlign: 'center',
  },
  buttons: {
    flexDirection: 'row',
    gap: 10,
  },
  button: {
    flex: 1,
    height: 46,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    // Room for system fonts that draw wider than Android measures.
    alignSelf: 'stretch',
    textAlign: 'center',
  },
  dimmed: {
    opacity: 0.5,
  },
});
