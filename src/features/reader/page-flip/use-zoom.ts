import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const MAX_SCALE = 4;
const DOUBLE_TAP_MS = 300;

function clamp(value: number, min: number, max: number) {
  'worklet';
  return Math.min(max, Math.max(min, value));
}

/**
 * Zoom and pan state for the page. The page is scaled about its center and then
 * translated, and the translation is limited so no empty space can be dragged into view.
 */
export function useZoom(width: number, height: number, onZoomChange?: (zoomed: boolean) => void) {
  const scale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const zoomed = useSharedValue(false);
  // Scale, offset and focal point at the moment the pinch began.
  const start = useSharedValue({ scale: 1, x: 0, y: 0, focalX: 0, focalY: 0 });
  const lastTap = useSharedValue(0);

  const notify = (value: boolean) => onZoomChange?.(value);

  const setZoomed = (value: boolean) => {
    'worklet';
    if (zoomed.get() === value) return;
    zoomed.set(value);
    scheduleOnRN(notify, value);
  };

  const moveTo = (nextX: number, nextY: number, atScale: number) => {
    'worklet';
    const maxX = ((atScale - 1) * width) / 2;
    const maxY = ((atScale - 1) * height) / 2;
    x.set(clamp(nextX, -maxX, maxX));
    y.set(clamp(nextY, -maxY, maxY));
  };

  const reset = () => {
    'worklet';
    scale.set(withTiming(1));
    x.set(withTiming(0));
    y.set(withTiming(0));
    setZoomed(false);
  };

  return {
    zoomed,
    reset,
    pinchStart(focalX: number, focalY: number) {
      'worklet';
      start.set({ scale: scale.get(), x: x.get(), y: y.get(), focalX, focalY });
      setZoomed(true);
    },
    pinchUpdate(factor: number, focalX: number, focalY: number) {
      'worklet';
      const from = start.get();
      const next = clamp(from.scale * factor, 1, MAX_SCALE);
      const ratio = next / from.scale;
      // Keeps the point that was under the fingers under the fingers.
      scale.set(next);
      moveTo(
        focalX - width / 2 - ratio * (from.focalX - width / 2 - from.x),
        focalY - height / 2 - ratio * (from.focalY - height / 2 - from.y),
        next,
      );
    },
    pinchEnd() {
      'worklet';
      if (scale.get() < 1.05) reset();
    },
    panBy(dx: number, dy: number) {
      'worklet';
      moveTo(x.get() + dx, y.get() + dy, scale.get());
    },
    tap() {
      'worklet';
      const now = Date.now();
      if (now - lastTap.get() < DOUBLE_TAP_MS) {
        lastTap.set(0);
        reset();
      } else {
        lastTap.set(now);
      }
    },
    style: useAnimatedStyle(() => ({
      transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: scale.get() }],
    })),
  };
}
