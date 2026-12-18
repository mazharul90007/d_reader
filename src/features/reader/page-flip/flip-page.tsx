import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useDerivedValue } from 'react-native-reanimated';

import { PageTurnColors } from '@/constants/colors';

import { PaperLayers, type Paper } from '../core/paper-layers';
import { PageCopyContext } from '../selection/selection-overlay';
import { computeFold, type Grip } from './fold';

type Props = {
  index: number;
  /** Continuous reading position: 3.4 means page 3 is 40% turned. */
  position: SharedValue<number>;
  grip: SharedValue<Grip>;
  width: number;
  height: number;
  paperColor: string;
  paper?: Paper;
  zIndex: number;
  /** Lets touches reach the content, for the page that is lying open. */
  interactive: boolean;
  children: ReactNode;
};

const SHADOW_WIDTH = 28;
const CURL_WIDTH = 90;

/**
 * One sheet of paper. The front is clipped to one side of the fold line, and the part
 * beyond the line is drawn again, mirrored across it, as the back of the sheet.
 *
 * Clipping uses a large square whose right edge lies on the fold line. All transforms
 * below have their origin at the top left corner.
 */
export function FlipPage({
  index,
  position,
  grip,
  width,
  height,
  paperColor,
  paper,
  zIndex,
  interactive,
  children,
}: Props) {
  const size = Math.ceil(Math.hypot(width, height)) + 4;
  const progress = useDerivedValue(() => Math.min(1, Math.max(0, position.get() - index)));
  const fold = useDerivedValue(() => computeFold(progress.get(), grip.get(), width, height));

  // Places the clipping square: local (size, size / 2) lands on the fold point.
  const clipStyle = useAnimatedStyle(() => {
    const { x, y, angle } = fold.get();
    return {
      opacity: progress.get() < 1 ? 1 : 0,
      transform: [
        { translateX: x },
        { translateY: y },
        { rotate: `${angle}rad` },
        { translateX: -size },
        { translateY: -size / 2 },
      ],
    };
  });
  // Inverse of the clip transform, so the front content stays still.
  const frontStyle = useAnimatedStyle(() => {
    const { x, y, angle } = fold.get();
    return {
      transform: [
        { translateX: size },
        { translateY: size / 2 },
        { rotate: `${-angle}rad` },
        { translateX: -x },
        { translateY: -y },
      ],
    };
  });
  // Same, with a mirror across the fold line.
  const backStyle = useAnimatedStyle(() => {
    const { x, y, angle } = fold.get();
    return {
      opacity: progress.get() > 0 ? 1 : 0,
      transform: [
        { translateX: size },
        { translateY: size / 2 },
        { scaleX: -1 },
        { rotate: `${-angle}rad` },
        { translateX: -x },
        { translateY: -y },
      ],
    };
  });
  // A strip that starts on the fold line and extends over the lifted side.
  const alongFoldStyle = useAnimatedStyle(() => {
    const { x, y, angle } = fold.get();
    return {
      transform: [
        { translateX: x },
        { translateY: y },
        { rotate: `${angle}rad` },
        { translateY: -size / 2 },
      ],
    };
  });
  const castShadowStyle = useAnimatedStyle(() => ({ opacity: Math.sin(progress.get() * Math.PI) }));

  const page = [styles.origin, { width, height }];

  return (
    <View
      style={[StyleSheet.absoluteFill, { zIndex, pointerEvents: interactive ? 'box-none' : 'none' }]}>
      {/* Shadow the lifted sheet casts on the page underneath. */}
      <Animated.View style={[StyleSheet.absoluteFill, styles.untouchable, castShadowStyle]}>
        <Animated.View style={[styles.origin, { width: SHADOW_WIDTH, height: size }, alongFoldStyle]}>
          <LinearGradient
            colors={PageTurnColors.castShadow}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </Animated.View>

      <Animated.View
        style={[styles.origin, styles.clip, styles.passThrough, { width: size, height: size }, clipStyle]}>
        <Animated.View style={[page, { backgroundColor: paperColor }, frontStyle]}>
          {paper && <PaperLayers paper={paper} />}
          {children}
        </Animated.View>

        <Animated.View style={[page, styles.clip, styles.back, { backgroundColor: paperColor }, backStyle]}>
          {paper && <PaperLayers paper={paper} />}
          {/* Ink showing faintly through the paper. */}
          <View style={[StyleSheet.absoluteFill, styles.ink]}>
            <PageCopyContext value>{children}</PageCopyContext>
          </View>
          <Animated.View style={[styles.origin, { width: CURL_WIDTH, height: size }, alongFoldStyle]}>
            <LinearGradient
              colors={PageTurnColors.curl}
              locations={[0, 0.28, 1]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  untouchable: {
    pointerEvents: 'none',
  },
  passThrough: {
    pointerEvents: 'box-none',
  },
  origin: {
    position: 'absolute',
    left: 0,
    top: 0,
    transformOrigin: 'top left',
  },
  clip: {
    overflow: 'hidden',
  },
  back: {
    pointerEvents: 'none',
    boxShadow: `0px 0px 18px ${PageTurnColors.edgeShadow}`,
  },
  ink: {
    opacity: 0.1,
  },
});
