import { Image, StyleSheet, type ImageSourcePropType } from 'react-native';

/** What is drawn on a page over its color. */
export type Paper = {
  /** Fills the page. Stretched, so it should have the page's proportions. */
  image?: ImageSourcePropType;
};

/**
 * The picture of a page. Never takes touches. For a strip cut from a larger
 * page, give the whole page's `area` and the strip's `top` within it, so the picture
 * lines up with the one drawn behind.
 */
export function PaperLayers({
  paper,
  area,
  top = 0,
}: {
  paper: Paper;
  area?: { width: number; height: number };
  top?: number;
}) {
  return (
    <>
      {paper.image && (
        <Image
          source={paper.image}
          resizeMode="stretch"
          style={area ? { ...styles.base, top: -top, ...area } : styles.fill}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  base: {
    position: 'absolute',
    left: 0,
    pointerEvents: 'none',
  },
  fill: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
  },
});
