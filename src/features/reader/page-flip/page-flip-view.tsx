import { useState } from 'react';
import { View } from 'react-native';
import {
  GestureDetector,
  useExclusiveGestures,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { Easing, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { FlipPage } from './flip-page';
import type { Grip } from './fold';
import type { PageFlipProps } from './types';
import { useZoom } from './use-zoom';

const FULL_TURN_MS = 650;
/** Touches in the top or bottom part of the page grab that corner. */
const CORNER_ZONE = 0.3;

function gripAt(y: number, height: number): Grip {
  'worklet';
  if (y < height * CORNER_ZONE) return { anchorY: 0, lift: 1, dragY: 0 };
  if (y > height * (1 - CORNER_ZONE)) return { anchorY: height, lift: -1, dragY: 0 };
  return { anchorY: y, lift: 0, dragY: 0 };
}

export function PageFlipView({
  width,
  height,
  paperColor,
  pageCount,
  initialPage = 0,
  renderPage,
  onPageChange,
  zoomable = false,
  onZoomChange,
}: PageFlipProps) {
  const zoom = useZoom(width, height, onZoomChange);
  // True from the start of a pinch until the next touch, so a finger left on the
  // screen after pinching cannot turn the page.
  const pinched = useSharedValue(false);
  const panning = useSharedValue(false);
  const [page, setPage] = useState(initialPage);
  const position = useSharedValue(initialPage);
  const settled = useSharedValue(initialPage);
  const animating = useSharedValue(false);
  const dragging = useSharedValue(false);
  const grip = useSharedValue<Grip>({ anchorY: height / 2, lift: 0, dragY: 0 });

  const commit = (next: number) => {
    setPage(next);
    onPageChange?.(next);
  };

  const turnTo = (target: number) => {
    'worklet';
    animating.set(true);
    const distance = Math.abs(target - position.get());
    const timing = {
      duration: Math.max(180, FULL_TURN_MS * distance),
      easing: Easing.out(Easing.cubic),
    };
    // Let go of the finger's vertical offset as the sheet settles.
    grip.set(withTiming({ ...grip.get(), dragY: 0 }, timing));
    position.set(
      withTiming(
        target,
        timing,
        (finished) => {
          animating.set(false);
          if (finished && target !== settled.get()) {
            settled.set(target);
            scheduleOnRN(commit, target);
          }
        },
      ),
    );
  };

  const pan = usePanGesture({
    // Any direction: a corner is often pulled diagonally.
    minDistance: 10,
    maxPointers: 1,
    onBegin: () => {
      'worklet';
      pinched.set(false);
    },
    onActivate: (event) => {
      'worklet';
      panning.set(zoom.zoomed.get());
      if (animating.get() || zoom.zoomed.get() || pinched.get()) return;
      dragging.set(true);
      grip.set(gripAt(event.y - event.translationY, height));
    },
    onUpdate: (event) => {
      'worklet';
      if (panning.get()) {
        if (!pinched.get()) zoom.panBy(event.changeX, event.changeY);
        return;
      }
      if (!dragging.get()) return;
      const from = settled.get();
      const min = Math.max(0, from - 1);
      const max = Math.min(pageCount - 1, from + 1);
      position.set(Math.min(max, Math.max(min, from - event.translationX / width)));
      const current = grip.get();
      // A corner follows the finger fully. A hold on the side of the page only tilts a little.
      grip.set({ ...current, dragY: event.translationY * (current.lift ? 1 : 0.35) });
    },
    onDeactivate: (event) => {
      'worklet';
      if (!dragging.get()) return;
      dragging.set(false);
      const from = settled.get();
      const moved = position.get() - from;
      const direction = Math.sign(moved);
      // A quick flick decides by its direction; a slow drag by how far it went.
      const flick = Math.abs(event.velocityX) > 500;
      const completes = flick ? -Math.sign(event.velocityX) === direction : Math.abs(moved) > 0.35;
      turnTo(!event.canceled && direction !== 0 && completes ? from + direction : from);
    },
  });

  const tap = useTapGesture({
    onDeactivate: (event) => {
      'worklet';
      if (event.canceled || animating.get() || pinched.get()) return;
      if (zoom.zoomed.get()) {
        zoom.tap();
        return;
      }
      const target = settled.get() + (event.x < width * 0.3 ? -1 : 1);
      if (target < 0 || target >= pageCount) return;
      grip.set(gripAt(event.y, height));
      turnTo(target);
    },
  });

  const pinch = usePinchGesture({
    enabled: zoomable,
    onActivate: (event) => {
      'worklet';
      pinched.set(true);
      // The first finger may already have started lifting the page. Put it back.
      if (dragging.get()) {
        dragging.set(false);
        turnTo(settled.get());
      }
      zoom.pinchStart(event.focalX, event.focalY);
    },
    onUpdate: (event) => {
      'worklet';
      zoom.pinchUpdate(event.scale, event.focalX, event.focalY);
    },
    onDeactivate: () => {
      'worklet';
      zoom.pinchEnd();
    },
  });

  // Simultaneous, because the first finger of a pinch often activates the pan.
  const gesture = useSimultaneousGestures(pinch, useExclusiveGestures(pan, tap));

  // Only the sheets that can be seen during a turn in either direction are mounted.
  const visible: number[] = [];
  for (let i = Math.max(0, page - 1); i <= Math.min(pageCount - 1, page + 2); i++) visible.push(i);

  return (
    <GestureDetector gesture={gesture}>
      <View collapsable={false} style={{ width, height, overflow: 'hidden' }}>
        {/* The background matters: on Android a view without one is not a touch target. */}
        <Animated.View style={[{ width, height, backgroundColor: paperColor }, zoom.style]}>
        {visible.map((index) => (
          <FlipPage
            key={index}
            index={index}
            position={position}
            grip={grip}
            width={width}
            height={height}
            paperColor={paperColor}
            zIndex={pageCount - index}>
            {renderPage(index)}
          </FlipPage>
        ))}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}
