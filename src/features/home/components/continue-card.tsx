import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BookCover } from '@/components/ui/book-cover';
import { OnColor } from '@/constants/colors';
import { useTheme } from '@/hooks/use-theme';
import type { DocumentItem } from '@/types/document';

export function ContinueCard({ document }: { document: DocumentItem }) {
  const theme = useTheme();
  const percent = Math.round(document.progress * 100);
  const action = document.location ? 'Continue reading' : 'Start reading';

  return (
    <Link href={{ pathname: '/reader/[id]', params: { id: document.id } }} asChild>
      <Pressable accessibilityLabel={`${action}: ${document.title}`} style={StyleSheet.flatten([styles.pressable, { boxShadow: `0px 14px 32px ${theme.heroShadow}` }])}>
        <LinearGradient
          colors={theme.heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.card}>
          <View style={[styles.orb, styles.orbTop]} />
          <View style={[styles.orb, styles.orbBottom]} />
          <View style={styles.cover}>
            <BookCover document={document} width={104} />
          </View>
          <View style={styles.info}>
            <Text style={styles.eyebrow}>{document.location ? 'PICK UP WHERE YOU LEFT' : 'UP NEXT'}</Text>
            <Text numberOfLines={3} style={styles.title}>
              {document.title}
            </Text>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${percent}%` }]} />
            </View>
            <Text style={styles.percent}>{percent}% completed</Text>
            <View style={styles.button}>
              <SymbolView
                name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }}
                size={14}
                tintColor={theme.onHeroButton}
              />
              <Text style={[styles.buttonText, { color: theme.onHeroButton }]}>{document.location ? 'Continue' : 'Read'}</Text>
            </View>
          </View>
        </LinearGradient>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  pressable: {
    borderRadius: 28,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    padding: 20,
    borderRadius: 28,
    overflow: 'hidden',
  },
  orb: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: OnColor.decoration,
  },
  orbTop: {
    width: 190,
    height: 190,
    top: -90,
    right: -60,
  },
  orbBottom: {
    width: 140,
    height: 140,
    bottom: -80,
    left: 40,
  },
  cover: {
    transform: [{ rotate: '-5deg' }],
  },
  info: {
    flex: 1,
    gap: 8,
  },
  eyebrow: {
    color: OnColor.textSubtle,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.3,
  },
  title: {
    color: OnColor.text,
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '700',
  },
  track: {
    height: 6,
    marginTop: 4,
    borderRadius: 3,
    overflow: 'hidden',
    backgroundColor: OnColor.progressTrack,
  },
  fill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: OnColor.button,
  },
  percent: {
    color: OnColor.textMuted,
    fontSize: 12,
    fontWeight: '500',
  },
  button: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: OnColor.button,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
