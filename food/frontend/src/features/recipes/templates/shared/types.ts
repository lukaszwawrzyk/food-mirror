import type { ImageView } from "../../../../api/gen/types.gen";

export type RecipeTemplateSort = 'name' | 'lastEaten' | 'mostFrequent' | 'recentlyAdded';

export interface RecipeTemplateQuery {
  text?: string | null;
  slotIds?: string[];
  ingredientIds?: string[];
  sort?: RecipeTemplateSort;
}

export interface RecipeTemplateIngredientOption {
  id: string;
  name: string;
}

export interface TemplateListItemVM {
  id: string;
  name: string;
  notesExcerpt?: string;
  averageCookDurationSec?: number | null;
  nutrients: {
    kcal: number;
    protein: number;
    fat: number;
    carbs: number;
  };
  thumbnail?: ImageView | null;
  cookidooName?: string | null;
  overnightCook?: boolean;
}

export interface InfiniteTemplatesPage {
  items: TemplateListItemVM[];
  page: number;
  pageSize: number;
  total: number;
}
