/**
 * Gets the display name for a product category with fallback handling.
 * If categoryId is present, returns the categoryName or fallback text.
 * If categoryId is absent, returns the fallback text.
 *
 * @param categoryId - The category ID (may be undefined or null)
 * @param categoryName - The category name (may be undefined or null)
 * @param fallback - The fallback text to display when category name is unavailable
 * @returns The display name for the category
 */
export const getCategoryDisplayName = (
  categoryId: string | null | undefined,
  categoryName: string | null | undefined,
  fallback: string
): string => {
  return categoryId ? (categoryName ?? fallback) : fallback;
};
