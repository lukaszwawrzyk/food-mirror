import { toast } from 'sonner';

import {
  MutationQueue,
  type MutationQueueOperation,
  useMutationQueueState,
  MutationQueueNonRetryableError,
} from '../../../core/offline/mutationQueue';
import {
  getIsOnline,
  subscribeOnlineStatus,
  subscribeVisibilityChange,
  isDocumentVisible,
  setOnlineStatus,
} from '../../../core/offline/onlineManager';
import { queryClient } from '../../../core/query/queryClient';
import { ApiError } from '../../../shared/errors/ApiError';
import { getStoredLanguage } from '../../../core/i18n/languageStorage';
import en from '../../../core/i18n/locales/en';
import pl from '../../../core/i18n/locales/pl';
import { isNetworkError } from '../../../core/offline/networkError';
import {
  changeItemBoughtStatus,
  changeLatestItemAmount,
  changeUncataloguedItemName,
  removeLatestItem,
  resetLatestItemAmount,
  type ChangeItemAmountPayload,
  type ChangeItemBoughtStatusPayload,
  type ChangeUncataloguedItemNamePayload,
  type RemoveItemPayload,
  type ResetItemAmountPayload,
} from './shopping.api';
import { addShoppingItem } from '../add/services/shopping.add.api';
import type { AddItemSubmitPayload } from '../add/shared/types';
import { serializeShoppingItemId } from '../shared';
import { shoppingLatestListQueryKey } from './shopping.queries';

type OfflineTranslations = typeof en | typeof pl;

const translations: Record<'en' | 'pl', OfflineTranslations> = {
  en,
  pl,
};

const resolveTranslation = (key: string): string => {
  const language = getStoredLanguage() ?? 'en';
  const resource = translations[language] ?? translations.en;
  const segments = key.split('.');
  let current: unknown = resource;

  for (const segment of segments) {
    if (typeof current !== 'object' || current === null || !(segment in current)) {
      return key;
    }
    current = (current as Record<string, unknown>)[segment];
  }

  return typeof current === 'string' ? current : key;
};

type ShoppingMutationType =
  | 'addItem'
  | 'changeBought'
  | 'changeAmount'
  | 'resetAmount'
  | 'removeItem'
  | 'renameItem';

interface ShoppingMutationOperationBase extends MutationQueueOperation {
  feature: 'shopping';
  type: ShoppingMutationType;
  itemKeys: string[];
}

interface ShoppingAddItemOperation extends ShoppingMutationOperationBase {
  type: 'addItem';
  payload: AddItemSubmitPayload;
}

interface ShoppingChangeBoughtOperation extends ShoppingMutationOperationBase {
  type: 'changeBought';
  payload: ChangeItemBoughtStatusPayload;
}

interface ShoppingChangeAmountOperation extends ShoppingMutationOperationBase {
  type: 'changeAmount';
  payload: ChangeItemAmountPayload;
}

interface ShoppingResetAmountOperation extends ShoppingMutationOperationBase {
  type: 'resetAmount';
  payload: ResetItemAmountPayload;
}

interface ShoppingRemoveItemOperation extends ShoppingMutationOperationBase {
  type: 'removeItem';
  payload: RemoveItemPayload;
}

interface ShoppingRenameItemOperation extends ShoppingMutationOperationBase {
  type: 'renameItem';
  payload: ChangeUncataloguedItemNamePayload;
}

export type ShoppingMutationOperation =
  | ShoppingAddItemOperation
  | ShoppingChangeBoughtOperation
  | ShoppingChangeAmountOperation
  | ShoppingResetAmountOperation
  | ShoppingRemoveItemOperation
  | ShoppingRenameItemOperation;

const createItemKeyFromId = (
  id: ChangeItemBoughtStatusPayload['id'] | RemoveItemPayload['id'] | ChangeItemAmountPayload['id'] | ResetItemAmountPayload['id'],
) => serializeShoppingItemId(id);

const createItemKeyFromTarget = (target: AddItemSubmitPayload['target']) => {
  if (target.type === 'product') {
    return serializeShoppingItemId({ type: 'product', productId: target.productId });
  }

  return serializeShoppingItemId({ type: 'uncatalogued', rawText: target.rawText });
};

const createItemKeyFromName = (name: string) =>
  serializeShoppingItemId({ type: 'uncatalogued', rawText: name });

const collectRelatedKeys = (
  operations: readonly ShoppingMutationOperation[],
  initialKeys: Iterable<string>,
) => {
  const related = new Set(initialKeys);
  let changed = true;

  while (changed) {
    changed = false;
    for (const operation of operations) {
      if (operation.type !== 'renameItem') {
        continue;
      }
      const [fromKey, toKey] = operation.itemKeys;
      if (!fromKey || !toKey) {
        continue;
      }

      if (related.has(fromKey) && !related.has(toKey)) {
        related.add(toKey);
        changed = true;
      } else if (related.has(toKey) && !related.has(fromKey)) {
        related.add(fromKey);
        changed = true;
      }
    }
  }

  return related;
};

const coalesceShoppingOperations = (
  operations: readonly ShoppingMutationOperation[],
): ShoppingMutationOperation[] => {
  const result: ShoppingMutationOperation[] = [];

  for (const operation of operations) {
    switch (operation.type) {
      case 'changeBought': {
        const key = operation.itemKeys[0];
        result.splice(
          0,
          result.length,
          ...result.filter(
            (candidate) => !(candidate.type === 'changeBought' && candidate.itemKeys.includes(key ?? '')),
          ),
        );
        result.push(operation);
        break;
      }
      case 'changeAmount': {
        const key = operation.itemKeys[0];
        result.splice(
          0,
          result.length,
          ...result.filter((candidate) => {
            if (!key) {
              return true;
            }
            if (candidate.itemKeys.includes(key)) {
              return candidate.type !== 'changeAmount' && candidate.type !== 'resetAmount';
            }
            return true;
          }),
        );
        result.push(operation);
        break;
      }
      case 'resetAmount': {
        const key = operation.itemKeys[0];
        result.splice(
          0,
          result.length,
          ...result.filter((candidate) => {
            if (!key) {
              return true;
            }
            if (candidate.itemKeys.includes(key)) {
              return candidate.type !== 'changeAmount' && candidate.type !== 'resetAmount';
            }
            return true;
          }),
        );
        result.push(operation);
        break;
      }
      case 'removeItem': {
        const relatedKeys = collectRelatedKeys(result, operation.itemKeys);
        result.splice(
          0,
          result.length,
          ...result.filter((candidate) => !candidate.itemKeys.some((key) => relatedKeys.has(key))),
        );
        result.push(operation);
        break;
      }
      case 'renameItem': {
        const [fromKey, toKey] = operation.itemKeys;
        const existingIndex = result.findIndex(
          (candidate): candidate is ShoppingRenameItemOperation =>
            candidate.type === 'renameItem' && candidate.itemKeys[1] === fromKey,
        );

        if (existingIndex >= 0) {
          const existing = result[existingIndex] as ShoppingRenameItemOperation;
          result[existingIndex] = {
            ...existing,
            payload: {
              oldName: existing.payload.oldName,
              newName: operation.payload.newName,
            },
            itemKeys: [existing.itemKeys[0], toKey ?? existing.itemKeys[1]],
          };
          break;
        }

        // Replace any prior rename that targets the same initial key
        result.splice(
          0,
          result.length,
          ...result.filter((candidate) => {
            if (candidate.type !== 'renameItem') {
              return true;
            }
            const [candidateFrom] = candidate.itemKeys;
            return candidateFrom !== fromKey;
          }),
        );

        result.push(operation);
        break;
      }
      default: {
        result.push(operation);
        break;
      }
    }
  }

  return result;
};

const shoppingMutationQueue = new MutationQueue<ShoppingMutationOperation>({
  storageKey: 'food:shopping-mutations',
  execute: async (operation) => {
    try {
      switch (operation.type) {
        case 'addItem':
          await addShoppingItem(operation.payload);
          break;
        case 'changeBought':
          await changeItemBoughtStatus(operation.payload);
          break;
        case 'changeAmount':
          await changeLatestItemAmount(operation.payload);
          break;
        case 'resetAmount':
          await resetLatestItemAmount(operation.payload);
          break;
        case 'removeItem':
          await removeLatestItem(operation.payload);
          break;
        case 'renameItem':
          await changeUncataloguedItemName(operation.payload);
          break;
        default:
          break;
      }
    } catch (error) {
      if (error instanceof ApiError && (error.status === 404 || error.status === 409 || error.status === 422)) {
        throw new MutationQueueNonRetryableError(error);
      }
      throw error;
    }
  },
  coalesce: coalesceShoppingOperations,
  onOperationSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: shoppingLatestListQueryKey });
  },
  onOperationError: async (error) => {
    if (isNetworkError(error)) {
      setOnlineStatus(false, false);
      return;
    }

    if (error instanceof ApiError) {
      if (error.status === 409 || error.status === 422) {
        toast.error(resolveTranslation('shopping.latest.offline.conflict'));
      } else if (error.status >= 500) {
        toast.error(resolveTranslation('shopping.latest.offline.retry')); 
      }
    } else {
      toast.error(resolveTranslation('shopping.latest.offline.retry'));
    }

    await queryClient.invalidateQueries({ queryKey: shoppingLatestListQueryKey });
  },
});

void (async () => {
  await shoppingMutationQueue.waitUntilLoaded();
  if (getIsOnline()) {
    await shoppingMutationQueue.flush();
  }
})();

type ShoppingQueueEnqueueInput = Omit<
  ShoppingMutationOperation,
  'id' | 'feature' | 'attempts' | 'enqueuedAt' | 'nextRunAt' | 'lastError'
>;

const enqueueOperation = (operation: ShoppingQueueEnqueueInput) => {
  const queued = shoppingMutationQueue.enqueue({
    ...operation,
    feature: 'shopping',
  });

  if (getIsOnline() && isDocumentVisible()) {
    void shoppingMutationQueue.flush();
  }

  return queued;
};

export const useShoppingMutationQueue = () => useMutationQueueState(shoppingMutationQueue);

export const enqueueAddItem = (payload: AddItemSubmitPayload) =>
  enqueueOperation({
    type: 'addItem',
    payload,
    itemKeys: [createItemKeyFromTarget(payload.target)],
  });

export const enqueueChangeBought = (payload: ChangeItemBoughtStatusPayload) =>
  enqueueOperation({
    type: 'changeBought',
    payload,
    itemKeys: [createItemKeyFromId(payload.id)],
  });

export const enqueueChangeAmount = (payload: ChangeItemAmountPayload) =>
  enqueueOperation({
    type: 'changeAmount',
    payload,
    itemKeys: [createItemKeyFromId(payload.id)],
  });

export const enqueueResetAmount = (payload: ResetItemAmountPayload) =>
  enqueueOperation({
    type: 'resetAmount',
    payload,
    itemKeys: [createItemKeyFromId(payload.id)],
  });

export const enqueueRemoveItem = (payload: RemoveItemPayload) =>
  enqueueOperation({
    type: 'removeItem',
    payload,
    itemKeys: [createItemKeyFromId(payload.id)],
  });

export const enqueueRenameItem = (payload: ChangeUncataloguedItemNamePayload) =>
  enqueueOperation({
    type: 'renameItem',
    payload,
    itemKeys: [createItemKeyFromName(payload.oldName), createItemKeyFromName(payload.newName)],
  });

export const executeOrQueue = async <T extends ShoppingMutationType>(
  type: T,
  payload: Extract<ShoppingMutationOperation, { type: T }>['payload'],
): Promise<'executed' | 'queued'> => {
  if (getIsOnline()) {
    try {
      switch (type) {
        case 'addItem':
          await addShoppingItem(payload as AddItemSubmitPayload);
          break;
        case 'changeBought':
          await changeItemBoughtStatus(payload as ChangeItemBoughtStatusPayload);
          break;
        case 'changeAmount':
          await changeLatestItemAmount(payload as ChangeItemAmountPayload);
          break;
        case 'resetAmount':
          await resetLatestItemAmount(payload as ResetItemAmountPayload);
          break;
        case 'removeItem':
          await removeLatestItem(payload as RemoveItemPayload);
          break;
        case 'renameItem':
          await changeUncataloguedItemName(payload as ChangeUncataloguedItemNamePayload);
          break;
        default:
          break;
      }
      return 'executed';
    } catch (error) {
      if (isNetworkError(error)) {
        setOnlineStatus(false, false);
      } else {
        throw error;
      }
    }
  }

  const hadPending = shoppingMutationQueue.getOperations().length > 0;

  // Enqueue operations are now synchronous - no await needed
  switch (type) {
    case 'addItem':
      enqueueAddItem(payload as AddItemSubmitPayload);
      break;
    case 'changeBought':
      enqueueChangeBought(payload as ChangeItemBoughtStatusPayload);
      break;
    case 'changeAmount':
      enqueueChangeAmount(payload as ChangeItemAmountPayload);
      break;
    case 'resetAmount':
      enqueueResetAmount(payload as ResetItemAmountPayload);
      break;
    case 'removeItem':
      enqueueRemoveItem(payload as RemoveItemPayload);
      break;
    case 'renameItem':
      enqueueRenameItem(payload as ChangeUncataloguedItemNamePayload);
      break;
    default:
      break;
  }

  if (!hadPending) {
    toast.info(resolveTranslation('shopping.latest.offline.queued'));
  }
  return 'queued';
};

export const flushShoppingQueue = () => shoppingMutationQueue.flush();

if (typeof window !== 'undefined') {
  subscribeOnlineStatus(() => {
    if (getIsOnline()) {
      void shoppingMutationQueue.flush();
    }
  });

  subscribeVisibilityChange(() => {
    if (getIsOnline()) {
      void shoppingMutationQueue.flush();
    }
  });
}

export { coalesceShoppingOperations };
