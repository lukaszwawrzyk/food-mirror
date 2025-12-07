import { createFileRoute } from '@tanstack/react-router';

import { StorageLocationsPage } from '../../features/storage_locations';
import { requireAuth } from '../../core/auth/requireAuth';

export const Route = createFileRoute('/products/storage-locations')({
    beforeLoad: ({ location }) => {
        requireAuth({ location });
    },
    component: StorageLocationsPage,
});
