import React from 'react';
import { ArrowUpAZIcon, Trash2Icon } from 'lucide-react';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../../shared/components/ui/table';
import { Button } from '../../../../shared/components/ui/button';
import { Skeleton } from '../../../../shared/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../../shared/components/ui/select';
import { useTranslation } from '../../../../core/i18n';
import type { ProductCategoryView, StorageLocation } from '../../../../api/gen/types.gen';
import { EditableTextCell, type InlineEditValidator } from '../../../../shared/components/table';
import { DataCard, DataCardHeader, DataCardContent } from '../../../../shared/components/cards';
import { EmptyState } from '../../../../shared/components/feedback/EmptyState';
import { HStack } from '../../../../shared/components/layout';
import { validateRename, type CategoryNameErrorCode } from '../utils/validateCategoryName';

const NONE_VALUE = '__none__';

const getErrorMessage = (
  errorCode: CategoryNameErrorCode | undefined,
  t: ReturnType<typeof useTranslation>['t'],
): string | null => {
  if (!errorCode) return null;

  const messageMap: Record<CategoryNameErrorCode, string> = {
    required: t('productCategories.edit.validation.required'),
    duplicate: t('productCategories.edit.validation.duplicate'),
    noChanges: t('productCategories.edit.validation.noChanges'),
  };

  return messageMap[errorCode] ?? null;
};

interface CategoriesTableProps {
  categories: ProductCategoryView[];
  storageLocations: StorageLocation[];
  isLoading?: boolean;
  isFetching?: boolean;
  nameIndex: Map<string, string>;
  pendingRenameIds: Set<string>;
  onRename: (category: ProductCategoryView, name: string) => Promise<void>;
  onUpdateStorageLocation: (category: ProductCategoryView, storageLocationId: string | null) => Promise<void>;
  onDelete: (category: { id: string; name: string }) => void;
}

const SKELETON_ROWS = [0, 1, 2, 3, 4];

export const CategoriesTable: React.FC<CategoriesTableProps> = ({
  categories,
  storageLocations,
  isLoading = false,
  isFetching = false,
  nameIndex,
  pendingRenameIds,
  onRename,
  onUpdateStorageLocation,
  onDelete,
}) => {
  const { t } = useTranslation();

  const showEmptyState = !isLoading && categories.length === 0;



  const validateName: InlineEditValidator = React.useCallback(
    (nextValue, initialValue) => {
      const validation = validateRename(nextValue, initialValue, nameIndex);
      return {
        isValid: validation.isValid,
        normalizedValue: validation.collapsed ?? nextValue.trim(),
        errorMessage: getErrorMessage(validation.error, t),
      };
    },
    [nameIndex, t],
  );

  const handleStorageLocationChange = React.useCallback(
    (category: ProductCategoryView, value: string) => {
      const storageLocationId = value === NONE_VALUE ? null : value;
      void onUpdateStorageLocation(category, storageLocationId);
    },
    [onUpdateStorageLocation],
  );

  return (
    <DataCard>
      <DataCardHeader
        title={t('productCategories.table.caption')}
        loading={isFetching}
      />
      <DataCardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-2/5">
                <HStack className="text-foreground">
                  {t('productCategories.table.columns.name')}
                  <ArrowUpAZIcon aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
                </HStack>
              </TableHead>
              <TableHead className="w-1/5">
                {t('productCategories.table.columns.storageLocation')}
              </TableHead>
              <TableHead className="w-1/5 text-right">
                {t('productCategories.table.columns.productCount')}
              </TableHead>
              <TableHead className="w-16 text-right">
                <span className="sr-only">{t('productCategories.table.columns.actions')}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading
              ? SKELETON_ROWS.map((key) => (
                <TableRow key={key}>
                  <TableCell>
                    <Skeleton className="h-5 w-3/5" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-5 w-24" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Skeleton className="ml-auto h-5 w-12" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Skeleton className="ml-auto h-5 w-8" />
                  </TableCell>
                </TableRow>
              ))
              : null}

            {showEmptyState ? (
              <TableRow>
                <TableCell colSpan={4} className="p-0">
                  <EmptyState
                    title={t('productCategories.table.emptyState.title')}
                    description={t('productCategories.table.emptyState.description')}
                    maxWidth="md"
                  />
                </TableCell>
              </TableRow>
            ) : null}

            {!isLoading && !showEmptyState
              ? categories.map((category) => (
                <TableRow key={category.id}>
                  <TableCell>
                    <EditableTextCell
                      id={category.id}
                      value={category.name}
                      isSaving={pendingRenameIds.has(category.id)}
                      onSave={(id, value) => onRename(category, value)}
                      validate={validateName}
                      duplicateErrorMessage={t('productCategories.edit.validation.duplicate')}
                    />
                  </TableCell>
                  <TableCell>
                    <Select
                      value={category.defaultStorageLocationId ?? NONE_VALUE}
                      onValueChange={(value) => handleStorageLocationChange(category, value)}
                    >
                      <SelectTrigger className="w-full h-8 text-sm">
                        <SelectValue placeholder="—" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE_VALUE}>—</SelectItem>
                        {storageLocations.map((loc) => (
                          <SelectItem key={loc.id} value={loc.id}>
                            {loc.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-right text-sm text-muted-foreground">
                    {typeof category.productCount === 'number'
                      ? t(
                        category.productCount === 1
                          ? 'productCategories.table.productCountSingular'
                          : category.productCount >= 2 &&
                            category.productCount <= 4
                            ? 'productCategories.table.productCountFew'
                            : 'productCategories.table.productCountPlural',
                        { count: category.productCount },
                      )
                      : t('productCategories.table.productCountUnknown')}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onDelete(category)}
                      aria-label={t('productCategories.table.actions.deleteAria', {
                        name: category.name,
                      })}
                    >
                      <Trash2Icon className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
              : null}
          </TableBody>
        </Table>
      </DataCardContent>
    </DataCard>
  );
};
