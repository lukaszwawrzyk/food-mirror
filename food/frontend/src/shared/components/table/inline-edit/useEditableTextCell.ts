import React from 'react';

import { useApiErrorToast } from '../../../errors/useApiErrorToast';
import { ApiError } from '../../../errors/ApiError';

export interface InlineEditValidationResult {
  isValid: boolean;
  normalizedValue?: string;
  errorMessage?: string | null;
}

export type InlineEditValidator = (value: string, initialValue: string) => InlineEditValidationResult;

interface UseEditableTextCellOptions {
  id: string;
  initialValue: string;
  isSaving: boolean;
  onSave: (id: string, value: string) => Promise<void>;
  validate?: InlineEditValidator;
  duplicateErrorMessage?: string;
}

export const useEditableTextCell = ({
  id,
  initialValue,
  isSaving,
  onSave,
  validate,
  duplicateErrorMessage,
}: UseEditableTextCellOptions) => {
  const showApiError = useApiErrorToast();

  const inputId = React.useId();
  const errorId = `${inputId}-error`;

  const [isEditing, setIsEditing] = React.useState(false);
  const [value, setValue] = React.useState(initialValue);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const inputRef = React.useRef<HTMLInputElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const errorRegionRef = React.useRef<HTMLParagraphElement>(null);

  React.useEffect(() => {
    if (!isEditing) {
      setValue(initialValue);
      setErrorMessage(null);
    }
  }, [initialValue, isEditing]);

  React.useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isEditing]);

  const focusErrorRegion = () => {
    window.setTimeout(() => {
      if (errorRegionRef.current) {
        errorRegionRef.current.focus();
      }
    });
  };

  const exitEditMode = () => {
    setIsEditing(false);
    setErrorMessage(null);
    window.setTimeout(() => {
      triggerRef.current?.focus();
    });
  };

  const handleSave = async () => {
    if (isSaving) {
      return;
    }

    const validation = validate?.(value, initialValue) ?? { isValid: true, normalizedValue: value.trim() };
    const normalizedValue = validation.normalizedValue ?? value.trim();

    if (!validation.isValid) {
      setErrorMessage(validation.errorMessage ?? null);
      focusErrorRegion();
      return;
    }

    try {
      await onSave(id, normalizedValue);
      exitEditMode();
    } catch (error) {
      if (error instanceof ApiError && error.status === 409 && duplicateErrorMessage) {
        setErrorMessage(duplicateErrorMessage);
        focusErrorRegion();
        return;
      }

      showApiError(error);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void handleSave();
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      setValue(initialValue);
      exitEditMode();
    }
  };

  const handleBlur = () => {
    if (!isEditing) {
      return;
    }

    if (value.trim() === initialValue.trim()) {
      exitEditMode();
      return;
    }

    void handleSave();
  };

  const handleStartEditing = () => {
    if (isSaving) {
      return;
    }

    setIsEditing(true);
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setValue(event.target.value);
    if (errorMessage) {
      setErrorMessage(null);
    }
  };

  return {
    isEditing,
    value,
    errorMessage,
    inputId,
    errorId,
    inputRef,
    triggerRef,
    errorRegionRef,
    handleChange,
    handleKeyDown,
    handleBlur,
    handleStartEditing,
  };
};
