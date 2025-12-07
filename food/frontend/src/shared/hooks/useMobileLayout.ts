import { useMemo } from 'react';

import { useMediaQuery } from './useMediaQuery';

export const useMobileLayout = (): boolean => {
  const prefersCoarsePointer = useMediaQuery('(pointer: coarse)');
  const isSmallViewport = useMediaQuery('(max-width: 768px)');

  return useMemo(() => prefersCoarsePointer || isSmallViewport, [prefersCoarsePointer, isSmallViewport]);
};
