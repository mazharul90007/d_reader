import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BookCoverColors, OnColor } from '@/constants/colors';
import { Fonts } from '@/constants/theme';
import { useCover } from '@/hooks/use-cover';
import type { DocumentItem } from '@/types/document';

const { palettes } = BookCoverColors;

function paletteFor(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) | 0;
  return palettes[Math.abs(hash) % palettes.length];
}

/**
 * The book's own cover image when it has one. Otherwise a generated cover, whose color
 * is derived from the id so a book always looks the same.
 */
export function BookCover({ document, width }: { document: DocumentItem; width: number }) {
  const small = width < 80;
  const uri = useCover(document);
  const [failedUri, setFailedUri] = useState<string | null>(null);

  if (uri && uri !== failedUri) {
    return (
      <View style={[styles.shadow, { width, height: width * 1.45 }]}>
        <Image
          source={{ uri }}
          contentFit="cover"
          transition={200}
          recyclingKey={document.id}
          onError={() => setFailedUri(uri)}
          style={styles.cover}
        />
      </View>
    );
  }

  return (
    <View style={[styles.shadow, { width, height: width * 1.45 }]}>
      <LinearGradient
        colors={paletteFor(document.id)}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.cover, { padding: small ? 6 : 12, paddingLeft: small ? 10 : 18 }]}>
        <View style={[styles.spine, { width: small ? 4 : 7 }]} />
        {small ? (
          <View />
        ) : (
          <Text
            numberOfLines={4}
            allowFontScaling={false}
            style={[styles.title, { fontSize: width * 0.115, lineHeight: width * 0.145 }]}>
            {document.title}
          </Text>
        )}
        <Text allowFontScaling={false} style={[styles.format, { fontSize: small ? 9 : 10 }]}>
          {document.format.toUpperCase()}
        </Text>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    borderTopLeftRadius: 5,
    borderBottomLeftRadius: 5,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    boxShadow: `0px 8px 18px ${BookCoverColors.shadow}`,
  },
  cover: {
    flex: 1,
    justifyContent: 'space-between',
    overflow: 'hidden',
    borderTopLeftRadius: 5,
    borderBottomLeftRadius: 5,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
  },
  spine: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: BookCoverColors.spine,
    borderRightWidth: 1,
    borderRightColor: BookCoverColors.spineHighlight,
  },
  title: {
    color: OnColor.text,
    fontFamily: Fonts.serif,
    fontWeight: '700',
  },
  format: {
    color: OnColor.textMuted,
    fontWeight: '700',
    letterSpacing: 1,
  },
});
