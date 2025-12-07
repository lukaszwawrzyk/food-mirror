import React from 'react';

/**
 * Reusable hook for managing dialog state with a typed target
 * Useful for managing delete/edit/view dialogs that operate on a specific item
 *
 * @example
 * const { target, setTarget, open, close } = useDialogState<Product>();
 *
 * // Open dialog with target
 * setTarget(product);
 *
 * // Check if dialog should be open
 * if (open) {
 *   return <Dialog open={open} onClose={close} />;
 * }
 */
export const useDialogState = <T>() => {
  const [target, setTarget] = React.useState<T | null>(null);

  const open = target !== null;

  const close = React.useCallback(() => {
    setTarget(null);
  }, []);

  return { target, setTarget, open, close };
};
