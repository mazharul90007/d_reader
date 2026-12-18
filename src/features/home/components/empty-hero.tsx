import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { OnColor } from '@/constants/colors';
import { useTheme } from '@/hooks/use-theme';

export function EmptyHero({ onImport, disabled }: { onImport: () => void; disabled: boolean }) {
  const theme = useTheme();

  return (
    <LinearGradient
      colors={theme.heroGradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.card}>
      <View style={styles.icon}>
        <SymbolView
          name={{ ios: 'book.fill', android: 'auto_stories', web: 'auto_stories' }}
          size={40}
          tintColor={OnColor.text}
        />
      </View>
      <Text style={styles.title}>Start your first book</Text>
      <Text style={styles.text}>Import an EPUB, Word or text file and read it like a real book.</Text>
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={onImport}
        style={({ pressed }) => [styles.button, (pressed || disabled) && styles.dimmed]}>
        <Text style={[styles.buttonText, { color: theme.onHeroButton }]}>{disabled ? 'Importing…' : 'Import a book'}</Text>
      </Pressable>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 28,
    paddingVertical: 36,
    borderRadius: 28,
  },
  icon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: OnColor.iconBackground,
  },
  title: {
    color: OnColor.text,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  text: {
    color: OnColor.textMuted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  button: {
    marginTop: 6,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: OnColor.button,
  },
  dimmed: {
    opacity: 0.7,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
