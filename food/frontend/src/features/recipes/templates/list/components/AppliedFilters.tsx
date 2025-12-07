import React from 'react';

import { ChipGroup } from '../../../../../shared/components/layout';
import { DismissableBadge } from '../../../../../shared/components/ui';

interface AppliedFiltersProps {
  chipLabel?: string;
  onClear: () => void;
  clearLabel: string;
}

export const AppliedFilters: React.FC<AppliedFiltersProps> = ({
  chipLabel,
  onClear,
  clearLabel,
}) => {
  if (!chipLabel) {
    return null;
  }

  return (
    <ChipGroup>
      <DismissableBadge onDismiss={onClear} dismissLabel={clearLabel}>
        {chipLabel}
      </DismissableBadge>
    </ChipGroup>
  );
};
