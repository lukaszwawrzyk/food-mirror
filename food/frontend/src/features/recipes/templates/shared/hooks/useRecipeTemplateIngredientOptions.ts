import { useQuery } from '@tanstack/react-query';

import { listProducts } from '../../../../products/services/products.api';
import type { RecipeTemplateIngredientOption } from '../types';

export const useRecipeTemplateIngredientOptions = () =>
  useQuery<RecipeTemplateIngredientOption[]>({
    queryKey: ['recipeTemplateIngredientOptions'],
    queryFn: async () => {
      const result = await listProducts({
        page: 1,
        pageSize: 100,
        sortBy: 'name',
        sortOrder: 'asc',
        includeArchived: false,
      });
      return result.items.map((item) => ({ id: item.id, name: item.name }));
    },
    staleTime: 30 * 60 * 1000,
  });
