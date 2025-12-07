import React from 'react';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { AlertCircleIcon, Trash2Icon } from 'lucide-react';

import type { ProductOutput } from '../../../../api/gen/types.gen';
import { Page } from '../../../../shared/components/layout/Page';
import { HStack, VStack } from '../../../../shared/components/layout';
import { PageHeader, type PageHeaderAction } from '../../../../shared/components/layout/PageHeader';
import { Alert, AlertDescription, AlertTitle } from '../../../../shared/components/ui/alert';
import { Button } from '../../../../shared/components/ui/button';
import { Spinner } from '../../../../shared/components/ui/spinner';
import { Card, CardContent, CardHeader, CardTitle } from '../../../../shared/components/ui/card';
import { Skeleton } from '../../../../shared/components/ui/skeleton';
import { useTranslation } from '../../../../core/i18n';
import { ApiError } from '../../../../shared/errors/ApiError';
import { useApiErrorHandler } from '../../../../shared/errors/useApiErrorHandler';
import { DEFAULT_TEMPLATES_SEARCH_STATE } from '../list/utils/searchParams';
import { useMealSlotsQuery } from '../services/templates.queries';
import {
  useCreateTemplateMutation,
  useDeleteTemplateMutation,
  useRecipeTemplateQuery,
  useUpdateTemplateMutation,
} from '../services/templateDetail.queries';
import { TemplateDeleteDialog } from './components/TemplateDeleteDialog';
import {
  mapRecipeFormValuesToCreateTemplateRequest,
  mapRecipeFormValuesToUpdateTemplateRequest,
  mapRecipeTemplateToFormValues,
  type RecipeFormValues,
} from '../../shared/utils/recipeForm.utils';
import { useRecipeForm } from '../../shared/hooks/useRecipeForm';
import { RecipeForm } from '../../shared/components/RecipeForm';

interface TemplateEditorPageProps {
  mode: 'create' | 'edit';
  templateId?: string;
  onEditCancel?: () => void;
}

const TemplateFormSkeleton: React.FC = () => (
  <Page>
    <Skeleton className="h-10 w-2/3" />
    <VStack gap={6}>
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-72 w-full" />
      <Skeleton className="h-32 w-full" />
    </VStack>
  </Page>
);

export const TemplateEditorPage: React.FC<TemplateEditorPageProps> = ({
  mode,
  templateId,
  onEditCancel,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const mealSlotsQuery = useMealSlotsQuery();

  const templateQuery = useRecipeTemplateQuery(templateId ?? '', mode === 'edit' && Boolean(templateId));

  const [productsMap, setProductsMap] = React.useState<Map<string, ProductOutput>>(new Map());

  React.useEffect(() => {
    if (mode === 'create') {
      setProductsMap(new Map());
      return;
    }

    if (templateQuery.data) {
      const initialMap = new Map(
        templateQuery.data.ingredients.map(({ product }) => [product.id, product] as const),
      );
      setProductsMap(initialMap);
    }
  }, [mode, templateQuery.data]);

  const initialFormValues = React.useMemo(() => {
    if (mode !== 'edit') {
      return undefined;
    }

    if (!templateQuery.data) {
      return undefined;
    }

    return mapRecipeTemplateToFormValues(templateQuery.data);
  }, [mode, templateQuery.data]);

  const { form } = useRecipeForm({
    initialValues: initialFormValues,
  });

  const handleApiError = useApiErrorHandler<RecipeFormValues>(form);

  const createMutation = useCreateTemplateMutation();
  const updateMutation = useUpdateTemplateMutation(templateId ?? '');
  const deleteMutation = useDeleteTemplateMutation();

  const isSubmitting = mode === 'create' ? createMutation.isPending : updateMutation.isPending;
  const isDeleting = deleteMutation.isPending;

  const [isDeleteDialogOpen, setDeleteDialogOpen] = React.useState(false);

  const handleProductChange = React.useCallback(
    (index: number, product: ProductOutput | null, previousId: string | null) => {
      setProductsMap((current) => {
        const next = new Map(current);

        if (previousId && (!product || product.id !== previousId)) {
          const ingredients = form.getValues('ingredients');
          const isStillUsed = ingredients.some((ingredient, ingredientIndex) => {
            if (ingredientIndex === index) {
              return false;
            }
            return ingredient.productId === previousId;
          });

          if (!isStillUsed) {
            next.delete(previousId);
          }
        }

        if (product) {
          next.set(product.id, product);
        }

        return next;
      });
    },
    [form],
  );

  const handleSubmit = React.useCallback(
    (values: RecipeFormValues) => {
      if (mode === 'create') {
        const payload = mapRecipeFormValuesToCreateTemplateRequest(values);
        createMutation.mutate(payload, {
          onSuccess: (template) => {
            toast.success(
              t('recipes.templates.form.toasts.created', { name: template.name }),
            );
            void navigate({
              to: '/recipes/templates/$templateId',
              params: { templateId: template.templateId },
            });
          },
          onError: handleApiError,
        });
        return;
      }

      const payload = mapRecipeFormValuesToUpdateTemplateRequest(values);
      updateMutation.mutate(payload, {
        onSuccess: (template) => {
          toast.success(
            t('recipes.templates.form.toasts.saved', { name: template.name }),
          );
          if (onEditCancel) {
            onEditCancel();
          }
        },
        onError: handleApiError,
      });
    },
    [createMutation, handleApiError, mode, navigate, onEditCancel, t, updateMutation],
  );

  const handleCancel = React.useCallback(() => {
    if (mode === 'edit' && onEditCancel) {
      onEditCancel();
      return;
    }

    void navigate({
      to: '/recipes/templates',
      search: () => ({ ...DEFAULT_TEMPLATES_SEARCH_STATE }),
    });
  }, [mode, navigate, onEditCancel]);

  const handleDelete = React.useCallback(() => {
    if (!templateId) {
      return;
    }
    deleteMutation.mutate(templateId, {
      onSuccess: () => {
        toast.success(
          t('recipes.templates.detail.delete.success', {
            name: templateQuery.data?.name ?? '',
          }),
        );
        setDeleteDialogOpen(false);
        void navigate({
          to: '/recipes/templates',
          search: () => ({ ...DEFAULT_TEMPLATES_SEARCH_STATE }),
        });
      },
      onError: (error) => {
        handleApiError(error);
      },
    });
  }, [deleteMutation, handleApiError, navigate, t, templateId, templateQuery.data?.name]);

  const handleSave = React.useCallback(() => {
    form.handleSubmit(handleSubmit)();
  }, [form, handleSubmit]);

  const pageActions: PageHeaderAction[] = React.useMemo(() => {
    const actions: PageHeaderAction[] = [
      {
        label: isSubmitting
          ? t('recipes.templates.form.actions.savePending')
          : t('recipes.templates.form.actions.save'),
        onClick: handleSave,
        variant: 'default',
        disabled: isSubmitting,
      },
    ];

    if (mode === 'edit' && templateQuery.data) {
      actions.push({
        label: isDeleting
          ? t('recipes.templates.form.actions.deletePending')
          : t('recipes.templates.form.actions.delete'),
        onClick: () => setDeleteDialogOpen(true),
        variant: 'destructive',
        disabled: isSubmitting || isDeleting,
        icon: isDeleting ? <Spinner className="h-4 w-4" /> : <Trash2Icon className="h-4 w-4" />,
      });
    }

    return actions;
  }, [
    handleSave,
    isDeleting,
    isSubmitting,
    mode,
    t,
    templateQuery.data,
  ]);

  if (mode === 'edit') {
    if (templateQuery.isLoading) {
      return <TemplateFormSkeleton />;
    }

    if (templateQuery.isError) {
      if (templateQuery.error instanceof ApiError && templateQuery.error.status === 404) {
        return (
          <Page>
            <Card>
              <CardHeader>
                <CardTitle>{t('recipes.templates.detail.notFound.title')}</CardTitle>
              </CardHeader>
              <CardContent>
                <VStack>
                  <p className="text-sm text-muted-foreground">
                    {t('recipes.templates.detail.notFound.description')}
                  </p>
                  <Button type="button" onClick={handleCancel}>
                    {t('recipes.templates.detail.notFound.back')}
                  </Button>
                </VStack>
              </CardContent>
            </Card>
          </Page>
        );
      }

      return (
        <Page>
          <Alert variant="destructive">
            <AlertCircleIcon className="h-4 w-4" aria-hidden="true" />
            <AlertTitle>{t('recipes.templates.detail.error.title')}</AlertTitle>
            <AlertDescription>
              <HStack align="center" justify="between" className="flex-col sm:flex-row">
                <span>{t('recipes.templates.detail.error.description')}</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    void templateQuery.refetch();
                  }}
                >
                  {t('recipes.templates.detail.error.retry')}
                </Button>
              </HStack>
            </AlertDescription>
          </Alert>
        </Page>
      );
    }

  }

  return (
    <Page>
      <PageHeader
        title={
          mode === 'create'
            ? t('recipes.templates.new.title')
            : t('recipes.templates.detail.title')
        }
        onBackClick={handleCancel}
        actions={pageActions}
      />
      <form
        onSubmit={form.handleSubmit(handleSubmit)}
        noValidate
      >
        <VStack gap={6}>
          <RecipeForm
            form={form}
            mode={mode}
            productsMap={productsMap}
            onProductChange={handleProductChange}
            showAllowedSlots
            allowedSlots={mealSlotsQuery.data ?? []}
            allowedSlotsLoading={mealSlotsQuery.isLoading}
          />
        </VStack>
      </form>

      {mode === 'edit' && templateQuery.data ? (
        <TemplateDeleteDialog
          open={isDeleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          templateName={templateQuery.data.name}
          onConfirm={handleDelete}
          isDeleting={isDeleting}
        />
      ) : null}
    </Page>
  );
};
