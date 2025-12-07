import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangleIcon } from 'lucide-react';

import { useTranslation } from '../../../../core/i18n';
import { Button } from '../../../../shared/components/ui/button';
import { Spinner } from '../../../../shared/components/ui/spinner';
import { HStack } from '../../../../shared/components/layout';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../../shared/components/ui/dialog';
import { getProduct } from '../../services/products.api';

interface DuplicateConflictDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conflictProductId: string;
  onRename: () => void;
  onGoToExisting: (productId: string) => void;
}

export const DuplicateConflictDialog: React.FC<DuplicateConflictDialogProps> = ({
  open,
  onOpenChange,
  conflictProductId,
  onRename,
  onGoToExisting,
}) => {
  const { t } = useTranslation();

  const productQuery = useQuery({
    queryKey: ['product', conflictProductId],
    queryFn: () => getProduct(conflictProductId),
    enabled: open && conflictProductId.length > 0,
  });

  const handleGoToExisting = React.useCallback(() => {
    onGoToExisting(conflictProductId);
  }, [conflictProductId, onGoToExisting]);

  const handleRename = React.useCallback(() => {
    onRename();
    onOpenChange(false);
  }, [onOpenChange, onRename]);

  const handleRetry = React.useCallback(() => {
    void productQuery.refetch();
  }, [productQuery]);

  const conflictName = productQuery.data?.name ?? '';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('products.dialogs.duplicate.title')}</DialogTitle>
          <DialogDescription>
            {productQuery.isLoading ? (
              <HStack>
                <Spinner className="h-4 w-4" />
                <span>{t('products.dialogs.duplicate.loading')}</span>
              </HStack>
            ) : productQuery.isError ? (
              <HStack>
                <AlertTriangleIcon className="h-4 w-4 text-destructive" aria-hidden="true" />
                <span>{t('products.dialogs.duplicate.error')}</span>
              </HStack>
            ) : (
              t('products.dialogs.duplicate.description', { name: conflictName })
            )}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button 
            type="button" 
            variant="outline" 
            onClick={handleRename}
            disabled={productQuery.isLoading}
          >
            {t('products.dialogs.duplicate.rename')}
          </Button>
          {productQuery.isError ? (
            <Button
              type="button"
              variant="outline"
              onClick={handleRetry}
              disabled={productQuery.isLoading}
            >
              {t('products.dialogs.duplicate.retry')}
            </Button>
          ) : null}
          <Button 
            type="button" 
            onClick={handleGoToExisting}
            disabled={productQuery.isLoading}
          >
            {t('products.dialogs.duplicate.goToExisting')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
