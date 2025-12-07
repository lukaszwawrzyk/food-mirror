import type { DateRange } from '../../../../api/gen/types.gen';

export type ShoppingButtonState = 'hidden' | 'plan' | 'navigate';

/**
 * Determines which shopping button to show based on the relationship between
 * the current planner date range and the shopping list's date range.
 *
 * Returns:
 * - 'hidden': Planner is viewing an older date range than the shopping list
 * - 'plan': No shopping list exists, or planner is viewing a newer/different range
 * - 'navigate': Planner is viewing the exact same date range as the shopping list
 *
 * @param plannerFrom - Planner's start date (ISO format YYYY-MM-DD)
 * @param plannerTo - Planner's end date (ISO format YYYY-MM-DD)
 * @param shoppingDateRange - Current shopping list's date range (if exists)
 * @returns The state indicating which button (if any) should be shown
 */
export const getShoppingButtonState = (
  plannerFrom: string,
  plannerTo: string,
  shoppingDateRange?: DateRange | null,
): ShoppingButtonState => {
  // If no shopping list exists, show plan button
  if (!shoppingDateRange) {
    return 'plan';
  }

  const shoppingStart = shoppingDateRange.startDate;
  const shoppingEnd = shoppingDateRange.endDate;

  // If planner dates match shopping list exactly, show navigate button
  if (plannerFrom === shoppingStart && plannerTo === shoppingEnd) {
    return 'navigate';
  }

  // If planner is viewing dates before the shopping list (older range), hide button
  if (plannerTo < shoppingStart) {
    return 'hidden';
  }

  // For all other cases (newer or overlapping ranges), show plan button
  return 'plan';
};

