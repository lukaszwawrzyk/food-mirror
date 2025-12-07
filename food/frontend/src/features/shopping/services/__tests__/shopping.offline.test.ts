import { describe, expect, it } from 'vitest';

import type { AddItemSubmitPayload } from '../../add/shared/types';
import type {
  ChangeItemAmountPayload,
  ChangeItemBoughtStatusPayload,
  ChangeUncataloguedItemNamePayload,
  RemoveItemPayload,
  ResetItemAmountPayload,
} from '../shopping.api';
import type { ShoppingMutationOperation } from '../shopping.offline';
import { coalesceShoppingOperations } from '../shopping.offline';

type ShoppingMutationType = ShoppingMutationOperation['type'];

const defaultChangeBoughtPayload: ChangeItemBoughtStatusPayload = {
  id: { type: 'product', productId: '1' },
  isBought: false,
};

const defaultChangeAmountPayload: ChangeItemAmountPayload = {
  id: { type: 'product', productId: '1' },
  amount: { quantity: '100', unit: { gramsPerUnit: '1' } },
};

const defaultResetAmountPayload: ResetItemAmountPayload = {
  id: { type: 'product', productId: '1' },
};

const defaultRemoveItemPayload: RemoveItemPayload = {
  id: { type: 'product', productId: '1' },
};

const defaultRenamePayload: ChangeUncataloguedItemNamePayload = {
  oldName: 'stare',
  newName: 'nowe',
};

const defaultAddItemPayload: AddItemSubmitPayload = {
  target: { type: 'uncatalogued', rawText: 'Nowy produkt' },
};

const createDefaultPayload = (type: ShoppingMutationType): ShoppingMutationOperation['payload'] => {
  switch (type) {
    case 'addItem':
      return defaultAddItemPayload;
    case 'changeBought':
      return defaultChangeBoughtPayload;
    case 'changeAmount':
      return defaultChangeAmountPayload;
    case 'resetAmount':
      return defaultResetAmountPayload;
    case 'removeItem':
      return defaultRemoveItemPayload;
    case 'renameItem':
      return defaultRenamePayload;
    default:
      return defaultChangeBoughtPayload;
  }
};

const createOperation = (
  overrides: Partial<ShoppingMutationOperation>,
): ShoppingMutationOperation => {
  const type = overrides.type ?? 'changeBought';

  return {
    id: overrides.id ?? Math.random().toString(36).slice(2),
    feature: 'shopping',
    attempts: overrides.attempts ?? 0,
    enqueuedAt: overrides.enqueuedAt ?? Date.now(),
    nextRunAt: overrides.nextRunAt,
    lastError: overrides.lastError,
    type,
    itemKeys: overrides.itemKeys ?? ['product:1'],
    payload: overrides.payload ?? createDefaultPayload(type),
  } as ShoppingMutationOperation;
};

describe('coalesceShoppingOperations', () => {
  it('keeps only the latest amount change for the same item', () => {
    const operations = coalesceShoppingOperations([
      createOperation({
        type: 'changeAmount',
        itemKeys: ['product:1'],
        payload: {
          id: { type: 'product', productId: '1' },
          amount: { quantity: '100', unit: { gramsPerUnit: '1' } },
        },
      }),
      createOperation({
        type: 'changeAmount',
        itemKeys: ['product:1'],
        payload: {
          id: { type: 'product', productId: '1' },
          amount: { quantity: '200', unit: { gramsPerUnit: '1' } },
        },
      }),
    ]);

    expect(operations).toHaveLength(1);
    expect(operations[0].payload).toMatchObject({
      amount: { quantity: '200', unit: { gramsPerUnit: '1' } },
    });
  });

  it('drops reset amount when a later amount change exists for the same item', () => {
    const operations = coalesceShoppingOperations([
      createOperation({
        type: 'resetAmount',
        itemKeys: ['product:1'],
        payload: { id: { type: 'product', productId: '1' } },
      }),
      createOperation({
        type: 'changeAmount',
        itemKeys: ['product:1'],
        payload: {
          id: { type: 'product', productId: '1' },
          amount: { quantity: '50', unit: { gramsPerUnit: '1' } },
        },
      }),
    ]);

    expect(operations).toHaveLength(1);
    expect(operations[0].type).toBe('changeAmount');
  });

  it('keeps only the last bought status change', () => {
    const operations = coalesceShoppingOperations([
      createOperation({
        type: 'changeBought',
        itemKeys: ['product:1'],
        payload: { id: { type: 'product', productId: '1' }, isBought: true },
      }),
      createOperation({
        type: 'changeBought',
        itemKeys: ['product:1'],
        payload: { id: { type: 'product', productId: '1' }, isBought: false },
      }),
    ]);

    expect(operations).toHaveLength(1);
    expect(operations[0].payload).toMatchObject({ isBought: false });
  });

  it('removes prior operations when an item is removed', () => {
    const operations = coalesceShoppingOperations([
      createOperation({
        type: 'changeAmount',
        itemKeys: ['product:1'],
        payload: {
          id: { type: 'product', productId: '1' },
          amount: { quantity: '300', unit: { gramsPerUnit: '1' } },
        },
      }),
      createOperation({
        type: 'changeBought',
        itemKeys: ['product:1'],
        payload: { id: { type: 'product', productId: '1' }, isBought: true },
      }),
      createOperation({
        type: 'removeItem',
        itemKeys: ['product:1'],
        payload: { id: { type: 'product', productId: '1' } },
      }),
    ]);

    expect(operations).toHaveLength(1);
    expect(operations[0].type).toBe('removeItem');
  });

  it('merges rename chains into a single operation', () => {
    const operations = coalesceShoppingOperations([
      createOperation({
        type: 'renameItem',
        itemKeys: ['uncatalogued:stare', 'uncatalogued:nowe'],
        payload: { oldName: 'stare', newName: 'nowe' },
      }),
      createOperation({
        type: 'renameItem',
        itemKeys: ['uncatalogued:nowe', 'uncatalogued:najnowsze'],
        payload: { oldName: 'nowe', newName: 'najnowsze' },
      }),
    ]);

    expect(operations).toHaveLength(1);
    expect(operations[0].payload).toMatchObject({ oldName: 'stare', newName: 'najnowsze' });
  });
});
