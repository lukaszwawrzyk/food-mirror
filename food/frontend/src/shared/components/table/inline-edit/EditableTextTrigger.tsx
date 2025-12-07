import React from 'react';
import { PencilIcon } from 'lucide-react';

import { Spinner } from '../../ui/spinner';
import { buttonVariants } from '../../ui/button-variants';
import { cn } from '../../../utils/cn.utils';

interface EditableTextTriggerProps {
  label: string;
  isSaving: boolean;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  onStartEditing: () => void;
  ariaLabel?: string;
}

export const EditableTextTrigger: React.FC<EditableTextTriggerProps> = ({
  label,
  isSaving,
  triggerRef,
  onStartEditing,
  ariaLabel,
}) => {
  return (
    <button
      ref={triggerRef}
      type="button"
      onClick={onStartEditing}
      disabled={isSaving}
      className={cn(
        buttonVariants({ variant: 'ghost', size: 'sm' }),
        'h-auto w-full justify-start gap-2 px-2 py-1.5 text-foreground hover:bg-accent hover:text-primary',
      )}
      aria-label={ariaLabel}
    >
      <span className="flex-1 truncate text-left" title={label}>
        {label}
      </span>
      {isSaving ? <Spinner className="h-4 w-4" /> : <PencilIcon aria-hidden="true" className="h-4 w-4" />}
    </button>
  );
};
