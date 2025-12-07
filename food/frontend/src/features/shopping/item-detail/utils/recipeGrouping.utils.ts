import type { ImageView } from "../../../../api/gen/types.gen";
import type { ItemDetailSourceVM } from "../shared/itemDetail.types";
import { groupContinuousDates } from "./dateRange.utils";
import { getGramsValue } from "../../../../shared/utils/amount.utils";

export interface RecipeSourceGroup {
  recipeName: string;
  dates: string[];
  totalServings: number;
  totalGrams: number;
  imageThumbnail?: ImageView | null;
}

/**
 * Groups sources by recipe name and continuous date ranges,
 * aggregating servings and quantities for each period
 */
export const groupSourcesByRecipe = (
  sources: ItemDetailSourceVM[]
): RecipeSourceGroup[] => {
  if (sources.length === 0) {
    return [];
  }

  // First, group by recipe name
  const byRecipe = new Map<string, ItemDetailSourceVM[]>();

  for (const source of sources) {
    const existing = byRecipe.get(source.recipeName) || [];
    existing.push(source);
    byRecipe.set(source.recipeName, existing);
  }

  // For each recipe, group by continuous date ranges
  const groups: RecipeSourceGroup[] = [];

  for (const [recipeName, recipeSources] of byRecipe.entries()) {
    // Sort sources by date
    const sortedSources = [...recipeSources].sort((a, b) =>
      a.plannedDate.localeCompare(b.plannedDate)
    );

    // Get unique dates
    const dates = [...new Set(sortedSources.map((s) => s.plannedDate))];

    // Group into continuous date ranges
    const dateRanges = groupContinuousDates(dates);

    // For each continuous range, aggregate servings and quantities
    for (const range of dateRanges) {
      // Convert UTC dates back to YYYY-MM-DD format for comparison with API strings
      const rangeStart = range.startDate.toISOString().split("T")[0];
      const rangeEnd = range.endDate.toISOString().split("T")[0];

      // Find all sources in this date range (comparing YYYY-MM-DD strings)
      const sourcesInRange = sortedSources.filter(
        (s) => s.plannedDate >= rangeStart && s.plannedDate <= rangeEnd
      );

      const datesInRange = [
        ...new Set(sourcesInRange.map((s) => s.plannedDate)),
      ];

      let totalServings = 0;
      let totalGrams = 0;

      for (const source of sourcesInRange) {
        const servings = Number(source.servings);
        if (!isNaN(servings) && isFinite(servings)) {
          totalServings += servings;
        }

        const grams = getGramsValue(source.raw.amount) ?? 0;
        if (!isNaN(grams) && isFinite(grams)) {
          totalGrams += grams;
        }
      }

      // Get image from first source (all sources for same recipe should have same image)
      const firstSource = sourcesInRange[0];

      groups.push({
        recipeName,
        dates: datesInRange,
        totalServings,
        totalGrams,
        imageThumbnail: firstSource?.imageThumbnail ?? null,
      });
    }
  }

  // Sort by first date in the range, then by recipe name
  groups.sort((a, b) => {
    const dateCompare = a.dates[0].localeCompare(b.dates[0]);
    if (dateCompare !== 0) {
      return dateCompare;
    }
    return a.recipeName.localeCompare(b.recipeName);
  });

  return groups;
};
