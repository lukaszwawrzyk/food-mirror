import React from 'react';

import { VStack } from '../../../components/layout';
import { EditableTextInput } from './EditableTextInput';
import { EditableTextTrigger } from './EditableTextTrigger';
import { useEditableTextCell, type InlineEditValidator } from './useEditableTextCell';

interface EditableTextCellProps {
  id: string;
  value: string;
  isSaving: boolean;
  onSave: (id: string, value: string) => Promise<void>;
  validate?: InlineEditValidator;
  duplicateErrorMessage?: string;
  displayValue?: string;
  inputType?: React.HTMLInputTypeAttribute;
  inputProps?: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'onBlur' | 'onKeyDown'>;
  ariaLabel?: string;
}

export const EditableTextCell: React.FC<EditableTextCellProps> = ({
  id,
  value,
  isSaving,
  onSave,
  validate,
  duplicateErrorMessage,
  displayValue,
  inputType,
  inputProps,
  ariaLabel,
}) => {
  const {
    isEditing,
    value: inputValue,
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
  } = useEditableTextCell({
    id,
    initialValue: value,
    isSaving,
    onSave,
    validate,
    duplicateErrorMessage,
  });

  return (
    <VStack gap={0}>
      {isEditing ? (
        <EditableTextInput
          id={inputId}
          value={inputValue}
          errorMessage={errorMessage}
          errorId={errorId}
          isSaving={isSaving}
          onKeyDown={handleKeyDown}
          onChange={handleChange}
          onBlur={handleBlur}
          inputRef={inputRef}
          type={inputType}
          inputProps={inputProps}
        />
      ) : (
        <EditableTextTrigger
          label={displayValue ?? value}
          isSaving={isSaving}
          triggerRef={triggerRef}
          onStartEditing={handleStartEditing}
          ariaLabel={ariaLabel}
        />
      )}
      {errorMessage ? (
        <p
          id={errorId}
          ref={errorRegionRef}
          aria-live="polite"
          tabIndex={-1}
          className="mt-1 text-xs text-destructive"
        >
          {errorMessage}
        </p>
      ) : null}
    </VStack>
  );
};
