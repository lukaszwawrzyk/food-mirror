import React from 'react';
import { ArchiveIcon, ArchiveRestoreIcon, MoreVerticalIcon, PencilIcon, Trash2Icon } from 'lucide-react';

import { useTranslation } from '../../../../core/i18n';
import { Button } from '../../../../shared/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../../../shared/components/ui/dropdown-menu';
import type { ProductOutput } from '../../../../api/gen/types.gen';

export interface RowActionsMenuProps {
  product: ProductOutput;
  onEdit: (product: ProductOutput) => void;
  onArchive: (product: ProductOutput) => void;
  onUnarchive: (product: ProductOutput) => void;
  onDelete: (product: ProductOutput) => void;
  disableActions?: boolean;
}

export const RowActionsMenu: React.FC<RowActionsMenuProps> = ({
  product,
  onEdit,
  onArchive,
  onUnarchive,
  onDelete,
  disableActions = false,
}) => {
  const { t } = useTranslation();

  const handleEdit = React.useCallback(() => {
    onEdit(product);
  }, [onEdit, product]);

  const handleArchiveToggle = React.useCallback(() => {
    if (product.isArchived) {
      onUnarchive(product);
      return;
    }
    onArchive(product);
  }, [onArchive, onUnarchive, product]);

  const handleDelete = React.useCallback(() => {
    onDelete(product);
  }, [onDelete, product]);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t('products.list.actions.menuAria', { name: product.name })}
          disabled={disableActions}
        >
          <MoreVerticalIcon className="h-4 w-4" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onSelect={handleEdit} disabled={disableActions}>
          <PencilIcon className="mr-2 h-4 w-4" aria-hidden="true" />
          {t('products.list.actions.edit')}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={handleArchiveToggle} disabled={disableActions}>
          {product.isArchived ? (
            <ArchiveRestoreIcon className="mr-2 h-4 w-4" aria-hidden="true" />
          ) : (
            <ArchiveIcon className="mr-2 h-4 w-4" aria-hidden="true" />
          )}
          {product.isArchived
            ? t('products.list.actions.unarchive')
            : t('products.list.actions.archive')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={handleDelete} disabled={disableActions} variant="destructive">
          <Trash2Icon className="mr-2 h-4 w-4" aria-hidden="true" />
          {t('products.list.actions.delete')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
