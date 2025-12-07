import React from 'react';
import { PlusIcon } from 'lucide-react';

import { Button } from '../../../../shared/components/ui/button';
import { Input } from '../../../../shared/components/ui/input';
import { Card } from '../../../../shared/components/ui/card';
import { VStack, HStack } from '../../../../shared/components/layout';
import { useTranslation } from '../../../../core/i18n';
import { useApiErrorToast } from '../../../../shared/errors/useApiErrorToast';
import { ApiError } from '../../../../shared/errors/ApiError';
import {
  validateMealSlotName,
  validateMealSlotTime,
  type MealSlotValidationError,
} from '../utils/mealSlotValidation';

interface AddMealSlotRowProps {
  nameIndex: Map<string, string>;
  timeIndex: Map<string, string>;
  isCreating: boolean;
  onCreate: (payload: { name: string; timeOfDay: string }) => Promise<void>;
}

const getErrorMessage = (
  errorCode: MealSlotValidationError | undefined,
  t: ReturnType<typeof useTranslation>['t'],
): string | null => {
  if (!errorCode) return null;

  const messageMap: Record<MealSlotValidationError, string> = {
    nameRequired: t('mealSlots.add.validation.nameRequired'),
    timeRequired: t('mealSlots.add.validation.timeRequired'),
    duplicateName: t('mealSlots.add.validation.duplicateName'),
    duplicateTime: t('mealSlots.add.validation.duplicateTime'),
    noChanges: '',
  };

  return messageMap[errorCode] ?? null;
};

export const AddMealSlotRow: React.FC<AddMealSlotRowProps> = ({
  nameIndex,
  timeIndex,
  isCreating,
  onCreate,
}) => {
  const { t } = useTranslation();
  const showApiError = useApiErrorToast();
  const nameInputId = React.useId();
  const timeInputId = React.useId();
  const errorId = `${nameInputId}-error`;

  const [name, setName] = React.useState('');
  const [time, setTime] = React.useState('');
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const nameInputRef = React.useRef<HTMLInputElement>(null);
  const timeInputRef = React.useRef<HTMLInputElement>(null);
  const errorRegionRef = React.useRef<HTMLParagraphElement>(null);

  const reset = () => {
    setName('');
    setTime('');
    setErrorMessage(null);
    window.setTimeout(() => nameInputRef.current?.focus());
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

    const nameValidation = validateMealSlotName(name, nameIndex);
    if (!nameValidation.isValid) {
      setErrorMessage(getErrorMessage(nameValidation.error, t));
      focusErrorRegion();
      return;
    }

    const timeValidation = validateMealSlotTime(time, timeIndex);
    if (!timeValidation.isValid) {
      setErrorMessage(getErrorMessage(timeValidation.error, t));
      focusErrorRegion();
      return;
    }

    try {
      await onCreate({
        name: nameValidation.normalizedValue!,
        timeOfDay: timeValidation.normalizedValue!,
      });
      reset();
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setErrorMessage(t('mealSlots.add.validation.duplicateName'));
        focusErrorRegion();
        return;
      }

      showApiError(error);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      reset();
    }
  };

  const handleNameChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setName(event.target.value);
    if (errorMessage) {
      setErrorMessage(null);
    }
  };

  const handleTimeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setTime(event.target.value);
    if (errorMessage) {
      setErrorMessage(null);
    }
  };

  return (
    <Card asChild>
      <form className="p-4" onSubmit={handleSubmit}>
        <VStack gap={2}>
          <HStack align="end" className="flex-col gap-3 sm:flex-row sm:items-end">
            <VStack className="w-full" gap={2}>
              <label htmlFor={nameInputId} className="text-sm font-medium text-foreground">
                {t('mealSlots.add.nameLabel')}
              </label>
              <Input
                id={nameInputId}
                ref={nameInputRef}
                value={name}
                placeholder={t('mealSlots.add.namePlaceholder')}
                onChange={handleNameChange}
                onKeyDown={handleKeyDown}
                aria-describedby={errorMessage ? errorId : undefined}
                aria-invalid={Boolean(errorMessage)}
                className="h-9"
              />
            </VStack>

            <VStack className="w-full" gap={2}>
              <label htmlFor={timeInputId} className="text-sm font-medium text-foreground">
                {t('mealSlots.add.timeLabel')}
              </label>
              <Input
                id={timeInputId}
                ref={timeInputRef}
                type="time"
                value={time}
                placeholder={t('mealSlots.add.timePlaceholder')}
                onChange={handleTimeChange}
                onKeyDown={handleKeyDown}
                aria-describedby={errorMessage ? errorId : undefined}
                aria-invalid={Boolean(errorMessage)}
                className="h-9"
                step={300}
              />
            </VStack>

            <Button type="submit" disabled={isCreating} className="sm:w-auto">
              <PlusIcon className="mr-2 h-4 w-4" aria-hidden="true" />
              {isCreating ? t('mealSlots.add.submitPending') : t('mealSlots.add.submit')}
            </Button>
          </HStack>

          {errorMessage ? (
            <p
              id={errorId}
              ref={errorRegionRef}
              aria-live="polite"
              tabIndex={-1}
              className="text-sm text-destructive"
            >
              {errorMessage}
            </p>
          ) : null}
        </VStack>
      </form>
    </Card>
  );
};
