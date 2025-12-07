import React from 'react';

import { useTranslation, type TranslationKey } from '../../../core/i18n';
import { Button } from '../ui/button';
import { Spinner } from '../ui/spinner';
import { HStack, VStack } from '../layout';

interface InfiniteLoaderProps {
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  onLoadMore: () => void;
  loadingKey?: TranslationKey;
  loadMoreKey?: TranslationKey;
}

export const InfiniteLoader: React.FC<InfiniteLoaderProps> = ({
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
  loadingKey = 'products.list.loader.loading',
  loadMoreKey = 'products.list.loader.loadMore',
}) => {
  const { t } = useTranslation();
  const sentinelRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!hasNextPage || isFetchingNextPage) {
      return;
    }

    const node = sentinelRef.current;
    if (!node) {
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      const [entry] = entries;
      if (entry?.isIntersecting) {
        onLoadMore();
      }
    },
    {
      rootMargin: '200px',
    });

    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, [hasNextPage, isFetchingNextPage, onLoadMore]);

  if (!hasNextPage) {
    return null;
  }

  return (
    <VStack align="center" className="py-6">
      {isFetchingNextPage ? (
        <HStack className="text-sm text-muted-foreground">
          <Spinner className="h-4 w-4" aria-hidden="true" />
          {t(loadingKey)}
        </HStack>
      ) : (
        <Button type="button" variant="outline" onClick={onLoadMore}>
          {t(loadMoreKey)}
        </Button>
      )}
      <div ref={sentinelRef} aria-hidden="true" />
    </VStack>
  );
};
