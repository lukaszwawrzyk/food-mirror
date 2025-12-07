import React from 'react';
import { PlusIcon } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '../../../../shared/components/ui/button';
import { Input } from '../../../../shared/components/ui/input';
import { Card } from '../../../../shared/components/ui/card';
import { VStack, HStack } from '../../../../shared/components/layout';
import { useTranslation } from '../../../../core/i18n';
import { useApiErrorToast } from '../../../../shared/errors/useApiErrorToast';
import { ApiError } from '../../../../shared/errors/ApiError';
import { validateNewLocationName, type LocationValidationError } from '../utils/validateLocationName';
import { useCreateStorageLocation } from '../services/locations.queries';

interface AddLocationRowProps {
    nameIndex: Map<string, string>;
}

const getErrorMessage = (
    errorCode: LocationValidationError | undefined,
    t: ReturnType<typeof useTranslation>['t'],
): string | null => {
    if (!errorCode) return null;

    const messageMap: Record<LocationValidationError, string> = {
        required: t('storageLocations.add.validation.required'),
        duplicate: t('storageLocations.add.validation.duplicate'),
        noChanges: '', // Not used in add mode
    };

    return messageMap[errorCode] ?? null;
};

export const AddLocationRow: React.FC<AddLocationRowProps> = ({ nameIndex }) => {
    const { t } = useTranslation();
    const showApiError = useApiErrorToast();
    const createMutation = useCreateStorageLocation();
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
        if (createMutation.isPending) {
            return;
        }

        const validation = validateNewLocationName(value, nameIndex);

        if (!validation.isValid) {
            const message = getErrorMessage(validation.error, t);
            setErrorMessage(message);
            focusErrorRegion();
            return;
        }

        try {
            await createMutation.mutateAsync({ name: validation.normalizedValue! });
            toast.success(t('storageLocations.toasts.created', { name: validation.normalizedValue }));
            reset();
        } catch (error) {
            if (error instanceof ApiError && error.status === 409) {
                setErrorMessage(t('storageLocations.add.validation.duplicate'));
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
            <form className="p-4" onSubmit={handleSubmit}>
                <VStack gap={2}>
                    <HStack align="end" className="flex-col sm:flex-row">
                        <VStack className="w-full" gap={2}>
                            <label htmlFor={inputId} className="text-sm font-medium text-foreground">
                                {t('storageLocations.add.label')}
                            </label>
                            <Input
                                id={inputId}
                                ref={inputRef}
                                value={value}
                                placeholder={t('storageLocations.add.placeholder')}
                                onChange={handleChange}
                                onKeyDown={handleKeyDown}
                                aria-describedby={errorMessage ? errorId : undefined}
                                aria-invalid={Boolean(errorMessage)}
                            />
                        </VStack>
                        <Button type="submit" disabled={createMutation.isPending} className="sm:w-auto">
                            <PlusIcon className="mr-2 h-4 w-4" aria-hidden="true" />
                            {createMutation.isPending
                                ? t('storageLocations.add.submitPending')
                                : t('storageLocations.add.submit')}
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
