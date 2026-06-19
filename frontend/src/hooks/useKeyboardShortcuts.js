import { useEffect } from 'react';

export function useKeyboardShortcuts(shortcuts) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      const activeEl = document.activeElement;
      const isInput = activeEl && (
        activeEl.tagName === 'INPUT' || 
        activeEl.tagName === 'TEXTAREA' || 
        activeEl.tagName === 'SELECT' ||
        activeEl.isContentEditable
      );

      const isAltEnter = e.key === 'Enter' && e.altKey;

      // Ignore keys typed in input/form fields, unless it is Alt+Enter combo
      if (isInput && !isAltEnter) {
        return;
      }

      const keys = [];
      if (e.ctrlKey) keys.push('ctrl');
      if (e.altKey) keys.push('alt');
      // Shift modifier is only used for non-character keys to avoid conflict like 'shift+?'
      if (e.shiftKey && e.key.length > 1) keys.push('shift');
      if (e.metaKey) keys.push('meta');

      let mainKey = e.key.toLowerCase();
      if (e.key === ' ') {
        mainKey = 'space';
      }
      keys.push(mainKey);

      const shortcutStr = keys.join('+');

      if (shortcuts[shortcutStr]) {
        e.preventDefault();
        shortcuts[shortcutStr](e);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [shortcuts]);
}
