import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { BookCoverColors, OnColor } from "@/constants/colors";
import { Fonts } from "@/constants/theme";
import { useCover } from "@/hooks/use-cover";
import { useTheme } from "@/hooks/use-theme";
import type { DocumentItem } from "@/types/document";

function paletteFor(id: string, monochrome: boolean) {
  const palettes = monochrome
    ? BookCoverColors.monochromePalettes
    : BookCoverColors.palettes;
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) | 0;
  return palettes[Math.abs(hash) % palettes.length];
}

/**
 * The book's own cover image when it has one. Otherwise a generated cover, whose color
 * is derived from the id so a book always looks the same.
 */
export function BookCover({
  document,
  width,
  generated = false,
}: {
  document: Pick<DocumentItem, "id" | "format" | "uri" | "title">;
  width: number;
  /** Always draw the generated cover, without reading the file for its own image. */
  generated?: boolean;
}) {
  const small = width < 80;
  const { monochrome } = useTheme();
  // Only EPUB and PDF files have a cover to find, so asking as text skips the lookup.
  const uri = useCover(generated ? { ...document, format: "text" } : document);
  const [failedUri, setFailedUri] = useState<string | null>(null);

  if (uri && uri !== failedUri) {
    return (
      <View style={[styles.shadow, { width, height: width * 1.45 }]}>
        <Image
          source={{ uri }}
          // The image fills the full width and height of the cover.
          contentFit="fill"
          transition={200}
          recyclingKey={document.id}
          onError={() => setFailedUri(uri)}
          style={[styles.cover, monochrome && styles.gray]}
        />
      </View>
    );
  }

  return (
    <View style={[styles.shadow, { width, height: width * 1.45 }]}>
      <LinearGradient
        colors={paletteFor(document.id, monochrome)}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.cover,
          { padding: small ? 6 : 12, paddingLeft: small ? 10 : 18 },
        ]}
      >
        <View style={[styles.spine, { width: small ? 4 : 7 }]} />
        {small ? (
          <View />
        ) : (
          <Text
            numberOfLines={4}
            allowFontScaling={false}
            style={[
              styles.title,
              { fontSize: width * 0.115, lineHeight: width * 0.145 },
            ]}
          >
            {document.title}
          </Text>
        )}
        <Text
          allowFontScaling={false}
          style={[styles.format, { fontSize: small ? 9 : 10 }]}
        >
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
    justifyContent: "space-between",
    overflow: "hidden",
    borderTopLeftRadius: 5,
    borderBottomLeftRadius: 5,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
  },
  gray: {
    filter: [{ grayscale: 1 }],
  },
  spine: {
    position: "absolute",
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
    fontWeight: "700",
  },
  format: {
    color: OnColor.textMuted,
    fontWeight: "700",
    letterSpacing: 1,
  },
});
