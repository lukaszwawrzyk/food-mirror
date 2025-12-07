import React from 'react';
import { format, parseISO, type Locale } from 'date-fns';
import { PageHeader } from '../../../../shared/components/layout/PageHeader';
import { Badge } from '../../../../shared/components/ui/badge';
import { ConfirmDialog } from '../../../../shared/components/dialogs/ConfirmDialog';
import { PlusIcon, RotateCcwIcon, ShoppingCart, Trash2Icon } from 'lucide-react';
import type { DateRange } from '../../../../api/gen/types.gen';
import { useTranslation } from '../../../../core/i18n';

interface ShoppingHeaderProps {
  dateRange: DateRange | null;
  hasList: boolean;
  isResetPending: boolean;
  isDeletePending: boolean;
  onAdd: () => void;
  onReset: () => void;
  onDelete: () => void;
  isAddDisabled: boolean;
  isOffline?: boolean;
  leadingContent?: React.ReactNode;
}

const formatRangePart = (date: string | undefined, fallback: string, locale: Locale): string => {
  if (!date) {
    return fallback;
  }

  try {
    return format(parseISO(date), 'MMM d', { locale });
  } catch {
    return date;
  }
};

export const ShoppingHeader: React.FC<ShoppingHeaderProps> = ({
  dateRange,
  hasList,
  isResetPending,
  isDeletePending,
  isAddDisabled,
  onAdd,
  onReset,
  onDelete,
  isOffline = false,
  leadingContent,
}) => {
  const { t, dateFnsLocale } = useTranslation();
  const [dialogType, setDialogType] = React.useState<'reset' | 'delete' | null>(null);

  const title = t('shopping.latest.header.title');

  const description = hasList
    ? t('shopping.latest.header.description')
    : t('shopping.latest.header.emptyDescription');

  const rangeBadge = hasList && dateRange
    ? (
      <Badge variant="secondary" className="hidden sm:inline-flex font-medium">
        {formatRangePart(dateRange.startDate, t('shopping.latest.header.unknownDate'), dateFnsLocale)} → {formatRangePart(dateRange.endDate, t('shopping.latest.header.unknownDate'), dateFnsLocale)}
      </Badge>
    )
    : null;

  const resetDisabled = !hasList || isResetPending || isDeletePending || isOffline;
  const deleteDisabled = !hasList || isDeletePending || isOffline;
  const isResetDialogOpen = dialogType === 'reset';
  const isDeleteDialogOpen = dialogType === 'delete';

  const handleResetConfirm = React.useCallback(async () => {
    await Promise.resolve(onReset());
    setDialogType(null);
  }, [onReset]);

  const handleDeleteConfirm = React.useCallback(async () => {
    await Promise.resolve(onDelete());
    setDialogType(null);
  }, [onDelete]);

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        icon={<ShoppingCart className="h-6 w-6" />}
        badge={rangeBadge}
        leadingContent={leadingContent}
        actions={
          hasList
            ? [
              {
                label: t('shopping.latest.actions.addItem'),
                onClick: onAdd,
                variant: 'default' as const,
                disabled: isAddDisabled,
                icon: <PlusIcon className="mr-2 h-4 w-4" aria-hidden="true" />,
              },
              {
                label: t('shopping.latest.actions.reset'),
                onClick: () => setDialogType('reset'),
                variant: 'secondary' as const,
                disabled: resetDisabled,
                icon: <RotateCcwIcon className="mr-2 h-4 w-4" aria-hidden="true" />,
              },
              {
                label: t('shopping.latest.actions.delete'),
                onClick: () => setDialogType('delete'),
                variant: 'destructive' as const,
                disabled: deleteDisabled,
                icon: <Trash2Icon className="mr-2 h-4 w-4" aria-hidden="true" />,
              },
            ]
            : undefined
        }
      />

      <ConfirmDialog
        open={isResetDialogOpen}
        onOpenChange={(open) => setDialogType(open ? 'reset' : null)}
        title={t('shopping.latest.reset.title')}
        description={t('shopping.latest.reset.description')}
        cancelText={t('shopping.latest.reset.cancel')}
        confirmText={t('shopping.latest.reset.confirm')}
        confirmPendingText={t('shopping.latest.reset.pending')}
        onConfirm={handleResetConfirm}
        isPending={isResetPending}
        variant="destructive"
      />

      <ConfirmDialog
        open={isDeleteDialogOpen}
        onOpenChange={(open) => setDialogType(open ? 'delete' : null)}
        title={t('shopping.latest.delete.title')}
        description={t('shopping.latest.delete.description')}
        cancelText={t('shopping.latest.delete.cancel')}
        confirmText={t('shopping.latest.delete.confirm')}
        confirmPendingText={t('shopping.latest.delete.pending')}
        onConfirm={handleDeleteConfirm}
        isPending={isDeletePending}
        variant="destructive"
      />
    </>
  );
};
