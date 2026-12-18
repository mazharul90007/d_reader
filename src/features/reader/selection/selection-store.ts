import type { Token } from './tokens';

export type Selection = {
  scope: string;
  start: number;
  end: number;
  /** All words of the page the selection is on. */
  tokens: Token[];
};

/** Where the selection is on screen, in window coordinates. */
export type Anchor = { left: number; top: number; right: number; bottom: number };

export type SelectionSnapshot = {
  selection: Selection | null;
  anchor: Anchor | null;
  /** A finger is on the selection, or the page is moving under it. */
  dragging: boolean;
};

/**
 * The selection of one open reader. It lives outside React state, so that only the few
 * components drawing it re-render while it changes, and never the text of the book.
 */
export function createSelectionStore() {
  let state: SelectionSnapshot = { selection: null, anchor: null, dragging: false };
  const listeners = new Set<() => void>();

  const update = (change: Partial<SelectionSnapshot>) => {
    state = { ...state, ...change };
    listeners.forEach((listener) => listener());
  };

  return {
    get: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    select(selection: Selection) {
      const current = state.selection;
      if (
        current?.scope === selection.scope &&
        current.start === selection.start &&
        current.end === selection.end
      ) {
        return;
      }
      update({ selection });
    },
    setAnchor(anchor: Anchor | null) {
      update({ anchor });
    },
    setDragging(dragging: boolean) {
      if (state.dragging !== dragging) update({ dragging });
    },
    clear() {
      if (state.selection) update({ selection: null, anchor: null, dragging: false });
    },
  };
}

export type SelectionStore = ReturnType<typeof createSelectionStore>;
