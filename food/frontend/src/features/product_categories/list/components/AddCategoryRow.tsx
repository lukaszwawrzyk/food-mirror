import React from 'react';
import { PlusIcon } from 'lucide-react';

import { Button } from '../../../../shared/components/ui/button';
import { Input } from '../../../../shared/components/ui/input';
import { Card } from '../../../../shared/components/ui/card';
import { VStack, HStack } from '../../../../shared/components/layout';
import { useTranslation } from '../../../../core/i18n';
import { useApiErrorToast } from '../../../../shared/errors/useApiErrorToast';
import { ApiError } from '../../../../shared/errors/ApiError';
import { validateNewName, type CategoryNameErrorCode } from '../utils/validateCategoryName';

interface AddCategoryRowProps {
  nameIndex: Map<string, string>;
  isCreating: boolean;
  onCreate: (name: string) => Promise<void>;
}

const getErrorMessage = (
  errorCode: CategoryNameErrorCode | undefined,
  t: ReturnType<typeof useTranslation>['t'],
): string | null => {
  if (!errorCode) return null;

  const messageMap: Record<CategoryNameErrorCode, string> = {
    required: t('productCategories.add.validation.required'),
    duplicate: t('productCategories.add.validation.duplicate'),
    noChanges: '', // Not used in add mode
  };

  return messageMap[errorCode] ?? null;
};

export const AddCategoryRow: React.FC<AddCategoryRowProps> = ({
  nameIndex,
  isCreating,
  onCreate,
}) => {
  const { t } = useTranslation();
  const showApiError = useApiErrorToast();
  const inputId = React.useId();
  const errorId = `${inputId}-error`;
  const [value, setValue] = React.useState('');
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const errorRegionRef = React.useRef<HTMLParagraphElement>(null);

  const reset = () => {
    setValue('');
    setErrorMessage(null);
    window.setTimeout(() => inputRef.current?.focus());
  };

  const focusErrorRegion = () => {
    window.setTimeout(() => {
      if (errorRegionRef.current) {
        errorRegionRef.current.focus();
      }
    });
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isCreating) {
      return;
    }

    const validation = validateNewName(value, nameIndex);

    if (!validation.isValid) {
      const message = getErrorMessage(validation.error, t);
      setErrorMessage(message);
      focusErrorRegion();
      return;
    }

    try {
      await onCreate(validation.collapsed!);
      reset();
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setErrorMessage(t('productCategories.add.validation.duplicate'));
        focusErrorRegion();
        return;
      }

      showApiError(error);
    }
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setValue(event.target.value);
    if (errorMessage) {
      setErrorMessage(null);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      reset();
    }
  };

  return (
    <Card asChild>
      <form
        className="p-4"
        onSubmit={handleSubmit}
      >
        <VStack gap={2}>
          <HStack align="end" className="flex-col sm:flex-row">
            <VStack className="w-full" gap={2}>
              <label htmlFor={inputId} className="text-sm font-medium text-foreground">
                {t('productCategories.add.label')}
              </label>
              <Input
                id={inputId}
                ref={inputRef}
                value={value}
                placeholder={t('productCategories.add.placeholder')}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                aria-describedby={errorMessage ? errorId : undefined}
                aria-invalid={Boolean(errorMessage)}
              />
            </VStack>
            <Button type="submit" disabled={isCreating} className="sm:w-auto">
              <PlusIcon className="mr-2 h-4 w-4" aria-hidden="true" />
              {isCreating
                ? t('productCategories.add.submitPending')
                : t('productCategories.add.submit')}
            </Button>
          </HStack>
          {errorMessage && (
            <p
              id={errorId}
              ref={errorRegionRef}
              aria-live="polite"
              tabIndex={-1}
              className="text-sm text-destructive"
            >
              {errorMessage}
            </p>
          )}
        </VStack>
      </form>
    </Card>
  );
};
