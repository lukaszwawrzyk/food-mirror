import React from 'react';
import { Trash2Icon, WarehouseIcon } from 'lucide-react';
import { toast } from 'sonner';

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '../../../../shared/components/ui/table';
import { Button } from '../../../../shared/components/ui/button';
import { Skeleton } from '../../../../shared/components/ui/skeleton';
import { useTranslation } from '../../../../core/i18n';
import { DataCard, DataCardContent, DataCardHeader } from '../../../../shared/components/cards';
import { EmptyState } from '../../../../shared/components/feedback/EmptyState';
import { EditableTextCell, type InlineEditValidator } from '../../../../shared/components/table';
import { HStack } from '../../../../shared/components/layout';
import type { StorageLocation } from '../../../../api/gen/types.gen';
import { validateLocationName, type LocationValidationError } from '../utils/validateLocationName';
import { useUpdateStorageLocation } from '../services/locations.queries';

interface LocationsTableProps {
    locations: StorageLocation[];
    isLoading: boolean;
    isFetching: boolean;
    nameIndex: Map<string, string>;
    pendingUpdateId: string | null;
    setPendingUpdateId: (id: string | null) => void;
    onDelete: (location: StorageLocation) => void;
}

const SKELETON_ROWS = [0, 1, 2];

const getValidationMessage = (
    error: LocationValidationError | undefined,
    t: ReturnType<typeof useTranslation>['t'],
) => {
    if (!error) return null;

    const map: Record<LocationValidationError, string> = {
        required: t('storageLocations.edit.validation.required'),
        duplicate: t('storageLocations.edit.validation.duplicate'),
        noChanges: t('storageLocations.edit.validation.noChanges'),
    };

    return map[error] ?? null;
};

export const LocationsTable: React.FC<LocationsTableProps> = ({
    locations,
    isLoading,
    isFetching,
    nameIndex,
    pendingUpdateId,
    setPendingUpdateId,
    onDelete,
}) => {
    const { t } = useTranslation();
    const updateMutation = useUpdateStorageLocation();

    const buildNameValidator = React.useCallback(
        (locationId: string): InlineEditValidator =>
            (value, initialValue) => {
                const validation = validateLocationName(value, nameIndex, { currentId: locationId, initialValue });
                return {
                    isValid: validation.isValid,
                    normalizedValue: validation.normalizedValue ?? value.trim(),
                    errorMessage: getValidationMessage(validation.error, t),
                };
            },
        [nameIndex, t],
    );

    const handleRename = React.useCallback(
        async (id: string, name: string) => {
            setPendingUpdateId(id);
            try {
                await updateMutation.mutateAsync({ id, body: { name } });
                toast.success(t('storageLocations.toasts.renamed', { name }));
            } finally {
                setPendingUpdateId(null);
            }
        },
        [updateMutation, t, setPendingUpdateId],
    );

    const showEmptyState = !isLoading && locations.length === 0;

    return (
        <DataCard>
            <DataCardHeader
                title={
                    <HStack gap={2} className="text-foreground">
                        <WarehouseIcon className="h-5 w-5" />
                        <span>{t('storageLocations.table.caption')}</span>
                    </HStack>
                }
                loading={isFetching}
            />
            <DataCardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-3/4">{t('storageLocations.table.columns.name')}</TableHead>
                            <TableHead className="w-16 text-right">
                                <span className="sr-only">{t('storageLocations.table.columns.actions')}</span>
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading
                            ? SKELETON_ROWS.map((key) => (
                                <TableRow key={key}>
                                    <TableCell>
                                        <Skeleton className="h-5 w-2/3" />
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Skeleton className="ml-auto h-5 w-8" />
                                    </TableCell>
                                </TableRow>
                            ))
                            : null}

                        {showEmptyState ? (
                            <TableRow>
                                <TableCell colSpan={2} className="p-0">
                                    <EmptyState
                                        title={t('storageLocations.table.emptyState.title')}
                                        description={t('storageLocations.table.emptyState.description')}
                                        maxWidth="md"
                                    />
                                </TableCell>
                            </TableRow>
                        ) : null}

                        {!isLoading && !showEmptyState
                            ? locations.map((location) => (
                                <TableRow key={location.id}>
                                    <TableCell>
                                        <EditableTextCell
                                            id={location.id}
                                            value={location.name}
                                            isSaving={pendingUpdateId === location.id}
                                            onSave={handleRename}
                                            validate={buildNameValidator(location.id)}
                                            duplicateErrorMessage={t('storageLocations.edit.validation.duplicate')}
                                        />
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <HStack justify="end">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon-sm"
                                                onClick={() => onDelete(location)}
                                                aria-label={t('storageLocations.table.actions.deleteAria', { name: location.name })}
                                            >
                                                <Trash2Icon className="h-4 w-4" aria-hidden="true" />
                                            </Button>
                                        </HStack>
                                    </TableCell>
                                </TableRow>
                            ))
                            : null}
                    </TableBody>
                </Table>
            </DataCardContent>
        </DataCard>
    );
};
