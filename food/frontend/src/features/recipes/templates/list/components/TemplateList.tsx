import React from 'react';

import type { TemplateListItemVM } from '../../shared/types';
import { TemplateCard } from './TemplateCard';
import { InfiniteLoader } from '../../../../../shared/components/feedback/InfiniteLoader';
import type { TranslationKey } from '../../../../../core/i18n';
import { VStack } from '../../../../../shared/components/layout';

interface TemplateListProps {
  items: TemplateListItemVM[];
  detailAriaLabel: string;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  onLoadMore: () => void;
  loadingKey: TranslationKey;
  loadMoreKey: TranslationKey;
}

export const TemplateList: React.FC<TemplateListProps> = ({
  items,
  detailAriaLabel,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
  loadingKey,
  loadMoreKey,
}) => {
  const itemRefs = React.useRef<(HTMLDivElement | null)[]>([]);

  const focusItem = React.useCallback((index: number) => {
    const node = itemRefs.current[index];
    if (node) {
      node.focus();
    }
  }, []);

  const handleKeyDown = React.useCallback(
    (index: number) =>
      (event: React.KeyboardEvent<HTMLDivElement>) => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
          event.preventDefault();
          const nextIndex = Math.min(items.length - 1, index + 1);
          focusItem(nextIndex);
          return;
        }

        if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
          event.preventDefault();
          const prevIndex = Math.max(0, index - 1);
          focusItem(prevIndex);
          return;
        }

        if (event.key === 'Home') {
          event.preventDefault();
          focusItem(0);
          return;
        }

        if (event.key === 'End') {
          event.preventDefault();
          focusItem(items.length - 1);
          return;
        }

        if (event.key === 'Enter') {
          event.preventDefault();
          const link = itemRefs.current[index]?.querySelector<HTMLAnchorElement>('a[href]');
          link?.click();
          return;
        }
      },
    [focusItem, items.length],
  );

  return (
    <VStack gap={2} role="list">
      {items.map((item, index) => (
        <TemplateCard
          key={item.id}
          ref={(node) => {
            itemRefs.current[index] = node;
          }}
          template={item}
          detailLabel={detailAriaLabel}
          onKeyDown={handleKeyDown(index)}
        />
      ))}
      <InfiniteLoader
        hasNextPage={hasNextPage}
        isFetchingNextPage={isFetchingNextPage}
        onLoadMore={onLoadMore}
        loadingKey={loadingKey}
        loadMoreKey={loadMoreKey}
      />
    </VStack>
  );
};
