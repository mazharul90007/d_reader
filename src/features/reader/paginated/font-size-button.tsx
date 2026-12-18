import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FontSizeControl } from '@/components/ui/font-size-control';
import { Overlays } from '@/constants/colors';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function FontSizeButton({ onPress }: { onPress: () => void }) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Font size"
      hitSlop={10}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: theme.backgroundElement },
        pressed && styles.pressed,
      ]}>
      <Text style={[styles.label, { color: theme.text }]}>Aa</Text>
    </Pressable>
  );
}

/** The font size control, floating over the top of the page. A tap outside closes it. */
export function FontSizePanel({ top, onClose }: { top: number; onClose: () => void }) {
  const theme = useTheme();

  return (
    <View style={[StyleSheet.absoluteFill, styles.overlay]}>
      <Pressable
        accessibilityLabel="Close font size"
        onPress={onClose}
        style={[StyleSheet.absoluteFill, styles.backdrop]}
      />
      <View style={[
          styles.panel,
          { marginTop: top + 12, backgroundColor: theme.surface, borderColor: theme.border },
        ]}>
        <FontSizeControl />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  label: {
    fontFamily: Fonts.serif,
    fontSize: 17,
    fontWeight: '700',
  },
  overlay: {
    zIndex: 100000,
  },
  backdrop: {
    backgroundColor: Overlays.backdrop,
  },
  panel: {
    margin: 12,
    width: 320,
    maxWidth: '94%',
    alignSelf: 'flex-end',
    padding: 18,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    boxShadow: `0px 10px 30px ${Overlays.panelShadow}`,
  },
});
