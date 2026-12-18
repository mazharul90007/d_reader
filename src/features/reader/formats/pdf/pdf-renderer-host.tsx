import { useState } from 'react';
import { LogBox, StyleSheet, View } from 'react-native';

import PdfRenderer from './pdf-renderer';
import {
  getChunk,
  reportDetail,
  reportError,
  reportLoaded,
  reportPage,
  usePdfSession,
} from './pdf-session';

const idle: number[] = [];

// Expo's DOM webview sends its first props before Android has created the native view, and
// that one call rejects. It is harmless: Expo sends the props again once the page is ready.
// This hides the development toast for that exact message and nothing else.
LogBox.ignoreLogs([/'DomWebView\.injectJavaScript' has been rejected[\s\S]*Unable to find the class/]);

/**
 * Hosts the hidden webview that draws PDF pages. Mounted once at the root of the app and,
 * after the first PDF is opened, never unmounted: Expo's DOM webview throws if a message
 * reaches it while it is being torn down, which closing a reader mid-render would cause.
 */
export function PdfRendererHost() {
  const session = usePdfSession();
  const [needed, setNeeded] = useState(false);
  if (session && !needed) setNeeded(true);
  if (!needed) return null;

  return (
    <View style={styles.host}>
      <PdfRenderer
        dom={{ scrollEnabled: false }}
        session={session?.id ?? null}
        wanted={session?.wanted ?? idle}
        width={session?.width ?? 0}
        tint={session?.tint ?? null}
        detail={session?.detail ?? null}
        onDetail={reportDetail}
        getChunk={getChunk}
        onLoaded={reportLoaded}
        onError={reportError}
        onPage={reportPage}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    ...StyleSheet.absoluteFill,
    opacity: 0,
    pointerEvents: 'none',
  },
});
