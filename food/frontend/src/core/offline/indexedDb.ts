import { createStore } from 'idb-keyval';

const DB_NAME = 'food-offline';

type Store = ReturnType<typeof createStore>;

type StoreName = 'query-cache' | 'mutation-queue';

const hasIndexedDb = typeof indexedDB !== 'undefined';

const storeCache = new Map<StoreName, Store>();

let resetPromise: Promise<void> | null = null;

const isMissingStoreError = (error: unknown) =>
  error instanceof DOMException && error.name === 'NotFoundError';

const deleteDatabase = (): Promise<void> =>
  new Promise((resolve) => {
    const request = indexedDB.deleteDatabase(DB_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => resolve();
    request.onblocked = () => resolve();
  });

const resetDatabase = async () => {
  if (!hasIndexedDb) {
    return;
  }

  if (!resetPromise) {
    resetPromise = deleteDatabase().finally(() => {
      resetPromise = null;
      storeCache.clear();
    });
  }

  await resetPromise;
};

const getStore = (name: StoreName): Store | undefined => {
  if (!hasIndexedDb) {
    return undefined;
  }

  const existing = storeCache.get(name);
  if (existing) {
    return existing;
  }

  const store = createStore(DB_NAME, name);
  storeCache.set(name, store);
  return store;
};

export const withOfflineStore = async <T>(
  name: StoreName,
  operation: (store: Store | undefined) => Promise<T>,
): Promise<T> => {
  if (!hasIndexedDb) {
    return operation(undefined);
  }

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const store = getStore(name);
    try {
      return await operation(store);
    } catch (error) {
      if (!isMissingStoreError(error)) {
        throw error;
      }

      await resetDatabase();
    }
  }

  const store = getStore(name);
  return operation(store);
};

export const OFFLINE_DB_AVAILABLE = hasIndexedDb;
