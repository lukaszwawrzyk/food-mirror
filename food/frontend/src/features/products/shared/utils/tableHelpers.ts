/**
 * Table column styling and layout helpers
 */

/**
 * Get Tailwind width class for a table column by ID
 */
export const getColumnWidthClass = (id: string): string | undefined => {
  if (id === 'kcal' || id === 'protein' || id === 'fat' || id === 'carbs') return 'w-32';
  if (id === 'actions') return 'w-12';
  return undefined;
};

/**
 * Get Tailwind alignment class for a table cell by column ID
 */
export const getCellAlignClass = (id: string): string | undefined => {
  if (id === 'kcal' || id === 'protein' || id === 'fat' || id === 'carbs') return 'text-right';
  if (id === 'actions') return 'text-right';
  return undefined;
};
