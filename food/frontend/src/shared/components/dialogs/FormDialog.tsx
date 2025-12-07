import React from 'react';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { VStack } from '../layout';

export interface FormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  cancelText: string;
  submitText: string;
  submitPendingText?: string;
  onSubmit: (e: React.FormEvent) => void | Promise<void>;
  isPending?: boolean;
  isSubmitDisabled?: boolean;
  children: React.ReactNode;
  contentClassName?: string;
}

export const FormDialog: React.FC<FormDialogProps> = ({
  open,
  onOpenChange,
  title,
  description,
  cancelText,
  submitText,
  submitPendingText,
  onSubmit,
  isPending = false,
  isSubmitDisabled = false,
  children,
  contentClassName,
}) => {
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(e);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={contentClassName}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate>
          <VStack>
            {children}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isPending}
              >
                {cancelText}
              </Button>
              <Button type="submit" disabled={isPending || isSubmitDisabled}>
                {isPending && submitPendingText ? submitPendingText : submitText}
              </Button>
            </DialogFooter>
          </VStack>
        </form>
      </DialogContent>
    </Dialog>
  );
};
