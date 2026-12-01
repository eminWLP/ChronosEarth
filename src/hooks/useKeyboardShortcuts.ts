import { useEffect, useRef, type RefObject } from 'react';

export interface KeyboardShortcutsState {
  clearSelections: () => void;
  feedOpen: boolean;
  helpOpen: boolean;
  handleResetView: () => void;
  hasSelection: boolean;
  sourcePanelOpen: boolean;
  zoomGlobeIn: () => void;
  zoomGlobeOut: () => void;
  searchInputRef: RefObject<HTMLInputElement>;
  setHelpOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setFeedOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setSourcePanelOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setAutoRotate: React.Dispatch<React.SetStateAction<boolean>>;
}

export function useKeyboardShortcuts(state: KeyboardShortcutsState): void {
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;
      const current = stateRef.current;

      if (e.key === '?' && !isInput) {
        e.preventDefault();
        current.setHelpOpen((prev) => !prev);
      } else if (e.key === '/' && !isInput) {
        e.preventDefault();
        current.searchInputRef.current?.focus();
      } else if ((e.key === 'a' || e.key === 'A') && !isInput && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        current.clearSelections();
        current.setFeedOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (current.helpOpen) {
          current.setHelpOpen(false);
          return;
        }
        if (isInput && target) {
          target.blur();
          return;
        }
        if (current.sourcePanelOpen) {
          current.setSourcePanelOpen(false);
          return;
        }
        if (current.hasSelection) {
          current.clearSelections();
          return;
        }
        if (current.feedOpen) {
          current.setFeedOpen(false);
          return;
        }
        current.handleResetView();
      } else if (e.code === 'Space' && !isInput) {
        e.preventDefault();
        current.setAutoRotate((prev) => !prev);
      } else if ((e.key === '+' || e.key === '=') && !isInput) {
        e.preventDefault();
        current.zoomGlobeIn();
      } else if (e.key === '-' && !isInput) {
        e.preventDefault();
        current.zoomGlobeOut();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
