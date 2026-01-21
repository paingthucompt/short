import { useEffect, useCallback } from 'react';

interface KeyboardShortcutsOptions {
  onSearch?: () => void;
  onNewLink?: () => void;
  enabled?: boolean;
}

export const useKeyboardShortcuts = ({
  onSearch,
  onNewLink,
  enabled = true,
}: KeyboardShortcutsOptions) => {
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!enabled) return;

      // Don't trigger shortcuts when typing in inputs, textareas, or contenteditable
      const target = event.target as HTMLElement;
      const isInputFocused =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable;

      // "/" to focus search (only when not in an input)
      if (event.key === '/' && !isInputFocused) {
        event.preventDefault();
        onSearch?.();
      }

      // "n" to create new link (only when not in an input)
      if (event.key === 'n' && !isInputFocused && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        onNewLink?.();
      }
    },
    [enabled, onSearch, onNewLink]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
};
