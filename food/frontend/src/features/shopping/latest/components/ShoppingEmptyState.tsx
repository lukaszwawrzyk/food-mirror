import React from 'react';

import { EmptyStateCard } from '../../../../shared/components/cards';
import { HStack, VStack } from '../../../../shared/components/layout';
import { Button } from '../../../../shared/components/ui/button';
import { useTranslation } from '../../../../core/i18n';

interface ShoppingEmptyStateProps {
  suggestedRangeLabel?: string | null;
  onCreateList: () => void;
  onGoToPlanner: () => void;
  isCreatePending?: boolean;
  isCreateDisabled?: boolean;
  isPlannerDisabled?: boolean;
}

export const ShoppingEmptyState: React.FC<ShoppingEmptyStateProps> = ({
  suggestedRangeLabel,
  onCreateList,
  onGoToPlanner,
  isCreatePending = false,
  isCreateDisabled = false,
  isPlannerDisabled = false,
}) => {
  const { t } = useTranslation();

  return (
    <EmptyStateCard padding="spacious" className="w-full">
      <VStack align="center">
        <VStack gap={2} align="center">
          <h2 className="text-lg font-semibold text-foreground">
            {t('shopping.latest.empty.title')}
          </h2>
          <p className="max-w-md text-center text-sm text-muted-foreground">
            {suggestedRangeLabel
              ? t('shopping.latest.empty.descriptionWithRange', { range: suggestedRangeLabel })
              : t('shopping.latest.empty.description')}
          </p>
        </VStack>

        <HStack className="flex-wrap justify-center">
          <Button
            type="button"
            onClick={onCreateList}
            disabled={isCreatePending || isCreateDisabled}
          >
            {isCreatePending
              ? t('shopping.latest.empty.createPending')
              : t('shopping.latest.empty.createCta')}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onGoToPlanner}
            disabled={isPlannerDisabled}
          >
            {t('shopping.latest.empty.openPlanner')}
          </Button>
        </HStack>
        {isCreateDisabled ? (
          <p className="text-xs text-muted-foreground text-center">
            {t('shopping.latest.offline.createDisabled')}
          </p>
        ) : null}
      </VStack>
    </EmptyStateCard>
  );
};
