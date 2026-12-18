import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { PaperLayers, type Paper } from './paper-layers';

type Props = {
  pageCount: number;
  /** Height of one page in the scrolling column. */
  heightOf: (index: number) => number;
  initialPage: number;
  renderPage: (index: number) => ReactNode;
  /** Called when scrolling comes to rest on a different page. */
  onPageChange: (index: number) => void;
  onTap: () => void;
  onScrollStart: () => void;
  /** False holds the pages still, while text on them is selected. */
  scrollEnabled?: boolean;
  insets: { top: number; bottom: number };
  paperColor: string;
  paper?: Paper;
  textColor: string;
  label: (index: number) => string;
};

/** Pages stacked in one vertical scroll: the alternative to the page-turn view. */
export function ScrollPages({
  pageCount,
  heightOf,
  initialPage,
  renderPage,
  onPageChange,
  onTap,
  onScrollStart,
  scrollEnabled = true,
  insets,
  paperColor,
  paper,
  textColor,
  label,
}: Props) {
  const offsets = useMemo(() => {
    const result = [0];
    for (let i = 0; i < pageCount; i++) result.push(result[i] + heightOf(i));
    return result;
  }, [pageCount, heightOf]);

  const [page, setPage] = useState(initialPage);
  const [first] = useState(initialPage);
  const reported = useRef(initialPage);

  const settle = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
      let index = pageCount - 1;
      if (contentOffset.y + layoutMeasurement.height < contentSize.height - 4) {
        // The first page that still reaches below the top of the reading area.
        let low = 0;
        while (low < index) {
          const middle = (low + index) >> 1;
          if (offsets[middle + 1] > contentOffset.y + 8) index = middle;
          else low = middle + 1;
        }
      }
      setPage(index);
      if (index === reported.current) return;
      reported.current = index;
      onPageChange(index);
    },
    [offsets, pageCount, onPageChange],
  );

  // The strips over the list hide text that scrolls under them. They draw the same
  // picture, shifted to line up with the one behind the list.
  const [area, setArea] = useState({ width: 0, height: 0 });
  const [bottomTop, setBottomTop] = useState(0);

  const data = useMemo(() => Array.from({ length: pageCount }, (_, i) => i), [pageCount]);

  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: paperColor }]}
      onLayout={(event) => setArea(event.nativeEvent.layout)}>
      {paper && <PaperLayers paper={paper} />}
      <FlatList
        data={data}
        scrollEnabled={scrollEnabled}
        keyExtractor={String}
        initialScrollIndex={first}
        getItemLayout={(_, index) => ({
          length: heightOf(index),
          offset: offsets[index],
          index,
        })}
        initialNumToRender={3}
        windowSize={7}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom + 48 }}
        onScrollBeginDrag={onScrollStart}
        onScrollEndDrag={settle}
        onMomentumScrollEnd={settle}
        renderItem={({ index }) => (
          <Pressable accessible={false} onPress={onTap} style={{ height: heightOf(index) }}>
            {renderPage(index)}
          </Pressable>
        )}
      />
      {/* Keeps text from running under the camera cutout. */}
      <View
        style={[styles.top, styles.clipped, { height: insets.top, backgroundColor: paperColor }]}>
        {paper && <PaperLayers paper={paper} area={area} />}
      </View>
      <View
        onLayout={(event) => setBottomTop(event.nativeEvent.layout.y)}
        style={[
          styles.bottom,
          styles.clipped,
          { paddingBottom: insets.bottom, backgroundColor: paperColor },
        ]}>
        {paper && <PaperLayers paper={paper} area={area} top={bottomTop} />}
        <Text allowFontScaling={false} style={[styles.label, { color: textColor }]}>
          {label(page)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  clipped: {
    overflow: 'hidden',
  },
  top: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  bottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    pointerEvents: 'none',
  },
  label: {
    paddingVertical: 8,
    textAlign: 'center',
    fontSize: 12,
    opacity: 0.6,
  },
});
