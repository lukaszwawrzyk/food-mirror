import { QueryClient, type Query } from '@tanstack/react-query';
import { persistQueryClient } from '@tanstack/react-query-persist-client';
import type { PersistedClient } from '@tanstack/react-query-persist-client';
import { del, get, set } from 'idb-keyval';

import { getIsOnline, subscribeOnlineStatus, subscribeVisibilityChange } from '../offline/onlineManager';
import { withOfflineStore } from '../offline/indexedDb';

const DEFAULT_QUERY_STALE_TIME = 60_000;
const DEFAULT_QUERY_GC_TIME = 5 * 60_000;
const PERSISTENCE_MAX_AGE = 24 * 60 * 60 * 1000;
const PERSISTENCE_STORAGE_KEY = 'food:react-query-cache';

const shouldPersistQuery = (query: Query) => {
  const key = query.queryKey;
  const isShoppingQuery = Array.isArray(key) && key[0] === 'shopping';
  // Only persist queries that are successfully loaded AND not currently fetching
  // This prevents dehydrating pending/error queries that could fail on rehydration
  return (
    isShoppingQuery &&
    query.state.status === 'success' &&
    query.state.fetchStatus === 'idle' &&
    query.state.data !== undefined
  );
};

const createPersister = () => {
  return {
    persistClient: (client: PersistedClient) =>
      withOfflineStore('query-cache', async (store) => {
        if (!store) {
          return;
        }

        const serialized = JSON.stringify(client);
        await set(PERSISTENCE_STORAGE_KEY, serialized, store);
      }),
    restoreClient: () =>
      withOfflineStore('query-cache', async (store) => {
        if (!store) {
          return undefined;
        }

        const stored = await get<string | undefined>(PERSISTENCE_STORAGE_KEY, store);
        if (!stored) {
          return undefined;
        }

        try {
          return JSON.parse(stored) as PersistedClient;
        } catch {
          await del(PERSISTENCE_STORAGE_KEY, store);
          return undefined;
        }
      }),
    removeClient: () =>
      withOfflineStore('query-cache', async (store) => {
        if (!store) {
          return;
        }

        await del(PERSISTENCE_STORAGE_KEY, store);
      }),
  };
};

export const createQueryClient = () => {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: DEFAULT_QUERY_STALE_TIME,
        gcTime: DEFAULT_QUERY_GC_TIME,
        refetchOnWindowFocus: false,
        retry: (failureCount) => {
          // Don't retry if offline
          if (!getIsOnline()) {
            return false;
          }
          // Retry once for other errors
          return failureCount < 1;
        },
        networkMode: 'online',
      },
      mutations: {
        retry: 0,
        // Allow mutations offline - they're handled by executeOrQueue
        networkMode: 'always',
      },
    },
  });

  if (typeof window !== 'undefined') {
    const persister = createPersister();
    if (persister) {
      persistQueryClient({
        queryClient: client,
        persister,
        maxAge: PERSISTENCE_MAX_AGE,
        dehydrateOptions: {
          shouldDehydrateQuery: shouldPersistQuery,
        },
      });
    }

    subscribeOnlineStatus(() => {
      if (getIsOnline()) {
        void client.resumePausedMutations();
      }
    });

    subscribeVisibilityChange(() => {
      if (getIsOnline()) {
        void client.resumePausedMutations();
      }
    });
  }

  return client;
};

export const queryClient = createQueryClient();
