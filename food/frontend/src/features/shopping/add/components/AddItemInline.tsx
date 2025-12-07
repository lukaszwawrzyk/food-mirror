import React from 'react';
import { XIcon } from 'lucide-react';

import { Button } from '../../../../shared/components/ui/button';
import { useTranslation } from '../../../../core/i18n';
import type { AddItemFormValues } from '../shared/types';
import { AddItemForm } from './AddItemForm';

interface AddItemInlineProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pending: boolean;
  onSubmit: (values: AddItemFormValues) => Promise<void> | void;
  onCancel: () => void;
  disabled?: boolean;
}

export const AddItemInline: React.FC<AddItemInlineProps> = ({
  open,
  onOpenChange,
  pending,
  onSubmit,
  onCancel,
  disabled = false,
}) => {
  const { t } = useTranslation();

  if (!open) {
    return null;
  }

  const handleClose = () => {
    if (pending) {
      return;
    }
    onOpenChange(false);
  };

  return (
    <div className="rounded-lg border bg-background p-4 shadow-sm">
      <div className="mb-4 flex items-start justify-between">
        <div>
          <h2 className="text-sm font-semibold text-foreground">
            {t('shopping.latest.add.inlineTitle')}
          </h2>
          <p className="text-xs text-muted-foreground">
            {t('shopping.latest.add.inlineDescription')}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={handleClose}
          disabled={pending}
        >
          <XIcon className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only">{t('shopping.latest.add.close')}</span>
        </Button>
      </div>
      <AddItemForm pending={pending} onSubmit={onSubmit} onCancel={onCancel} disabled={disabled} />
    </div>
  );
};
