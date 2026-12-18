import { createContext, useCallback, useContext, useEffect, useRef, useSyncExternalStore } from 'react';
import type { ComponentRef } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  GestureDetector,
  useExclusiveGestures,
  usePanGesture,
  useTapGesture,
} from 'react-native-gesture-handler';

import { HighlightColors, SelectionColors } from '@/constants/colors';

import { useAnnotations, useSelectionContext } from './selection-context';
import type { Token } from './tokens';

/** True inside the faint copy of a page that shows through its back while it turns. */
export const PageCopyContext = createContext(false);

export type Rect = { left: number; top: number; width: number; height: number };
type Point = { x: number; y: number };
type Edge = 'start' | 'end';

/** How long a finger rests on a word before it is selected. */
const LONG_PRESS_MS = 280;

function tokenAt(rects: Rect[], point: Point) {
  let best = -1;
  let bestDistance = Infinity;
  rects.forEach((rect, index) => {
    const dx = Math.max(rect.left - point.x, 0, point.x - rect.left - rect.width);
    const dy = Math.max(rect.top - point.y, 0, point.y - rect.top - rect.height);
    // Being on the right line matters much more than being near in x.
    const distance = dy * 1000 + dx;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  });
  return best;
}

/** One rectangle per line for a run of words, so the gaps between them are covered too. */
function joinLines(tokens: Token[], rects: Rect[], start: number, end: number) {
  const lines: Rect[] = [];
  let line = -1;
  tokens.forEach((token, index) => {
    const rect = rects[index];
    if (!rect || token.start >= end || token.end <= start) return;
    const last = lines[lines.length - 1];
    if (last && token.line === line) {
      const right = Math.max(last.left + last.width, rect.left + rect.width);
      last.left = Math.min(last.left, rect.left);
      last.width = right - last.left;
    } else {
      lines.push({ ...rect });
      line = token.line;
    }
  });
  return lines;
}

/**
 * Selection for one page: draws the highlights and the selection over the page, and turns
 * a long press or a drag of the handles into a range of words. Fills the page's text area;
 * `rects` holds the box of each token in that area, or null until they are known.
 */
export function SelectionOverlay({
  scope,
  tokens,
  rects,
  onNeedRects,
}: {
  scope: string;
  tokens: Token[];
  rects: Rect[] | null;
  onNeedRects?: () => void;
}) {
  const { documentId, store, enabled } = useSelectionContext();
  const copy = useContext(PageCopyContext);
  const annotations = useAnnotations(documentId);
  const state = useSyncExternalStore(store.subscribe, store.get, store.get);
  const selection = state.selection?.scope === scope ? state.selection : null;

  const view = useRef<ComponentRef<typeof View>>(null);
  const layoutWidth = useRef(0);
  const rectsRef = useRef(rects);
  /** A long press that arrived before the word boxes were measured. */
  const pending = useRef<Point | null>(null);
  /** The word a long press started on. Dragging on extends from it. */
  const origin = useRef<Token | null>(null);
  const handle = useRef<{
    fixed: { start: number; end: number };
    grab: Point;
    frame: { x: number; y: number; scale: number } | null;
  } | null>(null);

  const marks = annotations.filter((item) => item.scope === scope);
  const needRects = marks.length > 0 || selection !== null;
  useEffect(() => {
    if (needRects) onNeedRects?.();
  }, [needRects, onNeedRects]);

  const selectWord = useCallback(
    (point: Point) => {
      const current = rectsRef.current;
      if (!current) {
        pending.current = point;
        return;
      }
      const token = tokens[tokenAt(current, point)];
      if (!token) return;
      origin.current = token;
      // Pressing a highlight selects all of it, which is how it is edited or removed.
      const hit = annotations.find(
        (item) => item.scope === scope && item.start < token.end && item.end > token.start,
      );
      const range = hit ?? token;
      store.select({ scope, tokens, start: range.start, end: range.end });
    },
    [annotations, scope, store, tokens],
  );

  useEffect(() => {
    rectsRef.current = rects;
    if (rects && pending.current) {
      const point = pending.current;
      pending.current = null;
      selectWord(point);
    }
  }, [rects, selectWord]);

  const extendTo = useCallback(
    (point: Point, from: { start: number; end: number }) => {
      const current = rectsRef.current;
      const token = current && tokens[tokenAt(current, point)];
      if (!token) return;
      store.select({
        scope,
        tokens,
        start: Math.min(from.start, token.start),
        end: Math.max(from.end, token.end),
      });
    },
    [scope, store, tokens],
  );

  // Where the selection is on screen, for placing the menu above it.
  const first = selection ? tokens.findIndex((token) => token.end > selection.start) : -1;
  const owns = !copy && selection !== null && selection.tokens === tokens;
  const lines = selection && rects ? joinLines(tokens, rects, selection.start, selection.end) : [];
  const box = lines.length
    ? {
        left: Math.min(...lines.map((line) => line.left)),
        top: lines[0].top,
        right: Math.max(...lines.map((line) => line.left + line.width)),
        bottom: lines[lines.length - 1].top + lines[lines.length - 1].height,
      }
    : null;
  const boxKey = owns && box && !state.dragging ? `${box.left}:${box.top}:${box.right}:${box.bottom}` : null;
  useEffect(() => {
    if (!boxKey) return;
    const [left, top, right, bottom] = boxKey.split(':').map(Number);
    view.current?.measureInWindow((x, y, width) => {
      const scale = layoutWidth.current ? width / layoutWidth.current : 1;
      store.setAnchor({
        left: x + left * scale,
        top: y + top * scale,
        right: x + right * scale,
        bottom: y + bottom * scale,
      });
    });
  }, [boxKey, store]);

  const press = usePanGesture({
    enabled: enabled && !copy,
    runOnJS: true,
    activateAfterLongPress: LONG_PRESS_MS,
    maxPointers: 1,
    onActivate: (event) => {
      origin.current = null;
      store.setDragging(true);
      selectWord({ x: event.x, y: event.y });
    },
    onUpdate: (event) => {
      // A finger resting on the word is not a drag.
      if (!origin.current || Math.hypot(event.translationX, event.translationY) < 12) return;
      extendTo({ x: event.x, y: event.y }, origin.current);
    },
    onFinalize: () => {
      origin.current = null;
      store.setDragging(false);
    },
  });
  const tap = useTapGesture({
    enabled: state.selection !== null && !copy,
    runOnJS: true,
    onDeactivate: (event) => {
      if (!event.canceled) store.clear();
    },
  });
  const gesture = useExclusiveGestures(press, tap);

  const beginHandle = useCallback(
    (edge: Edge, absoluteX: number, absoluteY: number) => {
      const current = store.get().selection;
      const boxes = rectsRef.current;
      if (!current || !boxes) return;
      const inside = tokens.filter((token) => token.start < current.end && token.end > current.start);
      const fixed = edge === 'start' ? inside[inside.length - 1] : inside[0];
      const all = joinLines(tokens, boxes, current.start, current.end);
      const line = edge === 'start' ? all[0] : all[all.length - 1];
      if (!fixed || !line) return;
      const drag = {
        fixed: { start: fixed.start, end: fixed.end },
        grab: { x: absoluteX, y: absoluteY },
        frame: null as { x: number; y: number; scale: number } | null,
      };
      handle.current = drag;
      store.setDragging(true);
      // The point in the text the handle stands for. The finger is usually below it.
      const at = {
        x: edge === 'start' ? line.left + 2 : line.left + line.width - 2,
        y: line.top + line.height / 2,
      };
      view.current?.measureInWindow((x, y, width) => {
        const scale = layoutWidth.current ? width / layoutWidth.current : 1;
        drag.frame = { x, y, scale };
        drag.grab = { x: absoluteX - (x + at.x * scale), y: absoluteY - (y + at.y * scale) };
      });
    },
    [store, tokens],
  );
  const moveHandle = useCallback(
    (absoluteX: number, absoluteY: number) => {
      const drag = handle.current;
      if (!drag?.frame) return;
      extendTo(
        {
          x: (absoluteX - drag.grab.x - drag.frame.x) / drag.frame.scale,
          y: (absoluteY - drag.grab.y - drag.frame.y) / drag.frame.scale,
        },
        drag.fixed,
      );
    },
    [extendTo],
  );
  const endHandle = useCallback(() => {
    handle.current = null;
    store.setDragging(false);
  }, [store]);

  return (
    <View
      style={[StyleSheet.absoluteFill, styles.layer]}
      onLayout={(event) => {
        layoutWidth.current = event.nativeEvent.layout.width;
      }}>
      <GestureDetector gesture={gesture}>
        <View
          ref={view}
          collapsable={false}
          onTouchStart={onNeedRects}
          style={[StyleSheet.absoluteFill, styles.touch]}
        />
      </GestureDetector>
      {rects &&
        marks.map((item) =>
          joinLines(tokens, rects, item.start, item.end).map((line, index) => (
            <View
              key={`${item.id}:${index}`}
              style={[
                styles.mark,
                line,
                item.color ? { backgroundColor: HighlightColors[item.color] } : null,
                item.note ? styles.noted : null,
              ]}
            />
          )),
        )}
      {lines.map((line, index) => (
        <View
          key={index}
          style={[styles.mark, line, { backgroundColor: SelectionColors.fill }]}
        />
      ))}
      {owns && first >= 0 && lines.length > 0 && (
        <>
          <Handle edge="start" line={lines[0]} begin={beginHandle} move={moveHandle} end={endHandle} />
          <Handle
            edge="end"
            line={lines[lines.length - 1]}
            begin={beginHandle}
            move={moveHandle}
            end={endHandle}
          />
        </>
      )}
    </View>
  );
}

const TOUCH = 44;
const KNOB = 18;

function Handle({
  edge,
  line,
  begin,
  move,
  end,
}: {
  edge: Edge;
  line: Rect;
  begin: (edge: Edge, x: number, y: number) => void;
  move: (x: number, y: number) => void;
  end: () => void;
}) {
  const pan = usePanGesture({
    runOnJS: true,
    minDistance: 1,
    maxPointers: 1,
    onActivate: (event) => begin(edge, event.absoluteX, event.absoluteY),
    onUpdate: (event) => move(event.absoluteX, event.absoluteY),
    onFinalize: end,
  });
  const x = edge === 'start' ? line.left : line.left + line.width;

  return (
    <GestureDetector gesture={pan}>
      <View
        collapsable={false}
        accessibilityLabel={edge === 'start' ? 'Selection start' : 'Selection end'}
        style={[
          styles.handle,
          { left: x - TOUCH / 2, top: line.top, height: line.height + TOUCH * 0.75 },
        ]}>
        <View style={[styles.stem, { height: line.height }]} />
        <View style={styles.knob} />
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  layer: {
    pointerEvents: 'box-none',
  },
  // A view without a background is not a touch target on Android.
  touch: {
    backgroundColor: SelectionColors.touchTarget,
  },
  mark: {
    position: 'absolute',
    borderRadius: 3,
    pointerEvents: 'none',
  },
  noted: {
    borderBottomWidth: 1.5,
    borderBottomColor: SelectionColors.noteLine,
  },
  handle: {
    position: 'absolute',
    width: TOUCH,
    alignItems: 'center',
    backgroundColor: SelectionColors.touchTarget,
  },
  stem: {
    width: 2,
    backgroundColor: SelectionColors.handle,
  },
  knob: {
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
    backgroundColor: SelectionColors.handle,
  },
});
