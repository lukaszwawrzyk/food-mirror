import { useMemo } from 'react';
import { normalizeUnitOptions, type UnitOption } from '../../../units';

/**
 * Hook that normalizes and memoizes unit options for shopping item forms.
 */
export const useShoppingUnitSelection = (
  units: { unitTypeId?: string | null; gramsPerUnit?: number | string | null }[] | undefined,
  currentSelection?: string,
): UnitOption[] => {
  return useMemo(
    () => normalizeUnitOptions(units, currentSelection),
    [currentSelection, units],
  );
};
