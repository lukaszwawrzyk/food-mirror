import React from 'react';
import { SearchIcon, XIcon } from 'lucide-react';

import { Input } from './input';
import { Button } from './button';
import { useSearchFocusShortcut } from '../../hooks/useSearchFocusShortcut';

export interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: (value: string) => void;
  onClear: () => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  inputRef?: React.Ref<HTMLInputElement>;
  id?: string;
  description?: string;
  clearLabel?: string;
  maxLength?: number;
}

export const SearchInput: React.FC<SearchInputProps> = ({
  value,
  onChange,
  onSubmit,
  onClear,
  placeholder,
  ariaLabel,
  className,
  inputRef,
  id,
  description,
  clearLabel,
  maxLength,
}) => {
  const localRef = React.useRef<HTMLInputElement | null>(null);
  const generatedId = React.useId();
  const inputId = id ?? generatedId;
  const descriptionId = description ? `${inputId}-description` : undefined;
  const resolvedClearLabel = clearLabel ?? 'Clear search';

  // Register global "/" keyboard shortcut to focus search
  useSearchFocusShortcut(localRef);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onChange(event.target.value);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && onSubmit) {
      event.preventDefault();
      onSubmit(event.currentTarget.value);
    }

    if (event.key === 'Escape' && event.currentTarget.value) {
      event.preventDefault();
      onClear();
    }
  };

  return (
    <div className={['relative w-full', className].filter(Boolean).join(' ')}>
      <SearchIcon
        aria-hidden="true"
        className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        ref={(node) => {
          // keep internal ref for focus management
          localRef.current = node;
          // support forwarded ref either as function or object
          if (typeof inputRef === 'function') {
            inputRef(node);
          } else if (inputRef && 'current' in (inputRef as any)) {
            (inputRef as React.MutableRefObject<HTMLInputElement | null>).current = node;
          }
        }}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        aria-label={ariaLabel}
        aria-describedby={descriptionId}
        id={inputId}
        maxLength={maxLength}
        className="pl-9"
      />
      {value ? (
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          className="absolute right-2 top-1/2 h-7 w-7 -translate-y-1/2"
          onClick={onClear}
          aria-label={resolvedClearLabel}
        >
          <XIcon className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only">{resolvedClearLabel}</span>
        </Button>
      ) : null}
      {description ? (
        <span id={descriptionId} className="sr-only">
          {description}
        </span>
      ) : null}
    </div>
  );
};

