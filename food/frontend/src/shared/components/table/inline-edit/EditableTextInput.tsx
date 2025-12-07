import React from 'react';

import { Input } from '../../ui/input';

interface EditableTextInputProps {
  id: string;
  value: string;
  errorMessage: string | null;
  errorId: string;
  isSaving: boolean;
  onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur: () => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
  type?: React.HTMLInputTypeAttribute;
  inputProps?: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'onBlur' | 'onKeyDown'>;
}

export const EditableTextInput: React.FC<EditableTextInputProps> = ({
  id,
  value,
  errorMessage,
  errorId,
  isSaving,
  onKeyDown,
  onChange,
  onBlur,
  inputRef,
  type = 'text',
  inputProps,
}) => {
  return (
    <Input
      id={id}
      ref={inputRef}
      value={value}
      onChange={onChange}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
      aria-describedby={errorMessage ? errorId : undefined}
      aria-invalid={Boolean(errorMessage)}
      disabled={isSaving}
      type={type}
      {...inputProps}
    />
  );
};
