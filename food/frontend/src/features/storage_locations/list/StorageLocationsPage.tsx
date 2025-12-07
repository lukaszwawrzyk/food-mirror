import React from 'react';
import { WarehouseIcon } from 'lucide-react';

import { Page, VStack } from '../../../shared/components/layout';
import { PageHeader } from '../../../shared/components/layout/PageHeader';
import { Alert, AlertDescription, AlertTitle } from '../../../shared/components/ui/alert';
import { useTranslation } from '../../../core/i18n';
import { useDeleteStorageLocation, useStorageLocations } from './services/locations.queries';
import { AddLocationRow } from './components/AddLocationRow';
import { LocationsTable } from './components/LocationsTable';
import type { StorageLocation } from '../../../api/gen/types.gen';
import { ConfirmDialog } from '../../../shared/components/dialogs';

export const StorageLocationsPage: React.FC = () => {
    const { t } = useTranslation();
    const locationsQuery = useStorageLocations();
    const deleteLocation = useDeleteStorageLocation();

    const locations = React.useMemo(() => locationsQuery.data ?? [], [locationsQuery.data]);

    const nameIndex = React.useMemo(() => {
        const index = new Map<string, string>();
        locations.forEach((loc) => {
            const normalized = loc.name.trim().replace(/\s+/g, ' ').toLowerCase();
            index.set(normalized, loc.id);
        });
        return index;
    }, [locations]);

    const [pendingUpdateId, setPendingUpdateId] = React.useState<string | null>(null);
    const [deleteTarget, setDeleteTarget] = React.useState<StorageLocation | null>(null);

    const handleDelete = React.useCallback(async () => {
        if (!deleteTarget) {
            return;
        }
        await deleteLocation.mutateAsync(deleteTarget.id);
        setDeleteTarget(null);
    }, [deleteLocation, deleteTarget]);

    return (
        <Page>
            <PageHeader
                title={t('storageLocations.page.title')}
                description={t('storageLocations.page.subtitle')}
                icon={<WarehouseIcon className="h-6 w-6" />}
            />

            {locationsQuery.isError ? (
                <Alert variant="destructive">
                    <AlertTitle>{t('storageLocations.listError.title')}</AlertTitle>
                    <AlertDescription>{t('storageLocations.listError.description')}</AlertDescription>
                </Alert>
            ) : null}

            <VStack gap={4}>
                <AddLocationRow nameIndex={nameIndex} />

                <LocationsTable
                    locations={locations}
                    isLoading={locationsQuery.isLoading}
                    isFetching={locationsQuery.isFetching}
                    nameIndex={nameIndex}
                    pendingUpdateId={pendingUpdateId}
                    setPendingUpdateId={setPendingUpdateId}
                    onDelete={setDeleteTarget}
                />
            </VStack>

            <ConfirmDialog
                open={Boolean(deleteTarget)}
                onOpenChange={(open) => {
                    if (!open) {
                        setDeleteTarget(null);
                    }
                }}
                title={t('storageLocations.delete.title')}
                description={t('storageLocations.delete.description', { name: deleteTarget?.name ?? '' })}
                cancelText={t('storageLocations.delete.cancel')}
                confirmText={t('storageLocations.delete.confirm')}
                confirmPendingText={t('storageLocations.delete.pending')}
                onConfirm={handleDelete}
                isPending={deleteLocation.isPending}
                variant="destructive"
            />
        </Page>
    );
};
