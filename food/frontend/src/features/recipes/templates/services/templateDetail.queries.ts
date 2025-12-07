import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type {
  CreateRecipeTemplateRequest,
  RecipeTemplateDetailView,
  UpdateRecipeTemplateRequest,
} from '../../../../api/gen/types.gen';
import {
  createRecipeTemplate,
  deleteRecipeTemplate,
  getRecipeTemplate,
  updateRecipeTemplate,
} from './templateDetail.api';

export const useRecipeTemplateQuery = (templateId: string, enabled = true) =>
  useQuery<RecipeTemplateDetailView>({
    queryKey: ['template', templateId],
    queryFn: () => getRecipeTemplate(templateId),
    enabled,
    staleTime: 5 * 60 * 1000,
  });

export const useCreateTemplateMutation = () => {
  const queryClient = useQueryClient();
  return useMutation<RecipeTemplateDetailView, unknown, CreateRecipeTemplateRequest>({
    mutationFn: (body) => createRecipeTemplate(body),
    onSuccess: (template) => {
      queryClient.setQueryData(['template', template.templateId], template);
      queryClient.invalidateQueries({ queryKey: ['templates'] });
    },
  });
};

export const useUpdateTemplateMutation = (templateId: string) => {
  const queryClient = useQueryClient();
  return useMutation<RecipeTemplateDetailView, unknown, UpdateRecipeTemplateRequest>({
    mutationFn: (body) => updateRecipeTemplate(templateId, body),
    onSuccess: (template) => {
      queryClient.setQueryData(['template', templateId], template);
      queryClient.invalidateQueries({ queryKey: ['templates'] });
    },
  });
};

export const useDeleteTemplateMutation = () => {
  const queryClient = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: (templateId) => deleteRecipeTemplate(templateId),
    onSuccess: (_, templateId) => {
      queryClient.removeQueries({ queryKey: ['template', templateId], exact: true });
      queryClient.invalidateQueries({ queryKey: ['templates'] });
    },
  });
};
