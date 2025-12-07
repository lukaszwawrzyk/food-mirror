import { searchRecipeTemplatesApiEatingPlanRecipeTemplatesGet } from '../../../../api/gen/sdk.gen';
import type { EatingPlanRecipeTemplateSearchResult } from '../../../../api/gen/types.gen';
import type { SearchRecipeTemplatesParams } from '../../../recipes/templates/services/templates.api';

export const searchEatingPlanRecipeTemplates = async (
  params: SearchRecipeTemplatesParams,
): Promise<EatingPlanRecipeTemplateSearchResult> => {
  const sanitizedText = params.text?.trim();
  const nameQuery = sanitizedText && sanitizedText.length > 0 ? sanitizedText.slice(0, 200) : undefined;
  const slotId = params.slotIds && params.slotIds.length > 0 ? params.slotIds[0] : undefined;
  const ingredientIds = params.ingredientProductIds?.filter((id) => id && id.length > 0) ?? [];
  const sortField = params.sort === 'name' ? 'name' : 'last_eaten';

  const result = await searchRecipeTemplatesApiEatingPlanRecipeTemplatesGet({
    query: {
      page: params.page,
      page_size: params.pageSize,
      name: nameQuery,
      allowed_slot_id: slotId,
      ingredient_product_ids: ingredientIds.length > 0 ? ingredientIds : undefined,
      sort_field: sortField,
      sort_order: 'asc',
    },
    throwOnError: true,
  });

  return result.data;
};
