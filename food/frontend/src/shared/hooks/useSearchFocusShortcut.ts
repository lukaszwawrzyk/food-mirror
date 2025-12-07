import React from 'react';

/**
 * Custom hook that registers a global "/" keyboard shortcut to focus a search input.
 * Only one instance should be registered at a time to avoid duplicate handlers.
 * 
 * @param inputRef - Reference to the input element to focus
 */
export const useSearchFocusShortcut = (inputRef: React.RefObject<HTMLInputElement | null>) => {
  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.defaultPrevented) {
        return;
      }

      const target = event.target as HTMLElement | null;
      if (!target) {
        return;
      }

      const tagName = target.tagName.toLowerCase();
      if (tagName === 'input' || tagName === 'textarea' || target.isContentEditable) {
        return;
      }

      event.preventDefault();
      inputRef.current?.focus();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [inputRef]);
};
