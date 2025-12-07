import React from 'react';
import { ArchiveIcon, ArchiveRestoreIcon, Trash2Icon } from 'lucide-react';
import { Badge } from '../../../../shared/components/ui/badge';
import { Spinner } from '../../../../shared/components/ui/spinner';
import { useTranslation } from '../../../../core/i18n';
import { PageHeader } from '../../../../shared/components/layout/PageHeader';

export interface ProductDetailsHeaderProps {
  isArchived: boolean;
  onArchive: () => void;
  onUnarchive: () => void;
  onDelete: () => void;
  onSave: () => void;
  onBackClick?: () => void;
  isArchivePending: boolean;
  isUnarchivePending: boolean;
  isDeletePending: boolean;
  isUpdatePending: boolean;
}

/**
 * Header component for product details page with action buttons
 */
export const ProductDetailsHeader: React.FC<ProductDetailsHeaderProps> = ({
  isArchived,
  onArchive,
  onUnarchive,
  onDelete,
  onSave,
  onBackClick,
  isArchivePending,
  isUnarchivePending,
  isDeletePending,
  isUpdatePending,
}) => {
  const { t } = useTranslation();

  const actions = [
    {
      label: t('products.form.update'),
      onClick: onSave,
      variant: 'default' as const,
      disabled: isUpdatePending,
    },
    {
      label: isArchived ? t('products.details.unarchive') : t('products.details.archive'),
      onClick: isArchived ? onUnarchive : onArchive,
      variant: 'secondary' as const,
      disabled: isArchived ? isUnarchivePending || isUpdatePending : isArchivePending || isUpdatePending,
      icon: isArchived ? <ArchiveRestoreIcon className="h-4 w-4" /> : <ArchiveIcon className="h-4 w-4" />,
    },
    {
      label: t('products.details.delete'),
      onClick: onDelete,
      variant: 'destructive' as const,
      disabled: isDeletePending || isUpdatePending,
      icon: isDeletePending ? <Spinner className="h-4 w-4" /> : <Trash2Icon className="h-4 w-4" />,
    },
  ];

  return (
    <PageHeader
      title={t('products.details.title')}
      description={t('products.details.subtitle')}
      onBackClick={onBackClick}
      badge={isArchived ? <Badge variant="secondary">{t('products.details.archivedBadge')}</Badge> : undefined}
      actions={actions}
    />
  );
};
