import { useSyncExternalStore } from 'react';
import { get, set, del } from 'idb-keyval';

import { withOfflineStore } from './indexedDb';

export class MutationQueueNonRetryableError extends Error {
  constructor(public readonly originalError: unknown) {
    super('Non-retryable mutation queue error');
    this.name = 'MutationQueueNonRetryableError';
  }
}

export interface MutationQueueOperation {
  id: string;
  feature: string;
  type: string;
  enqueuedAt: number;
  attempts: number;
  nextRunAt?: number;
  lastError?: string;
}

export interface MutationQueueOptions<T extends MutationQueueOperation> {
  storageKey: string;
  execute: (operation: T) => Promise<void>;
  coalesce?: (operations: readonly T[]) => readonly T[];
  retryDelays?: number[];
  onOperationError?: (error: unknown, operation: T) => void;
  onOperationSuccess?: (operation: T) => void;
}

export interface MutationQueueState<T extends MutationQueueOperation> {
  operations: readonly T[];
  isFlushing: boolean;
}

const DEFAULT_RETRY_DELAYS = [1_000, 5_000, 15_000, 30_000, 60_000];

export class MutationQueue<T extends MutationQueueOperation> {
  private operations: T[] = [];
  private isFlushing = false;
  private listeners = new Set<() => void>();
  private loaded = false;
  private snapshot: MutationQueueState<T> = { operations: this.operations, isFlushing: this.isFlushing };

  constructor(private readonly options: MutationQueueOptions<T>) {
    void this.ensureLoaded();
  }

  async waitUntilLoaded(): Promise<void> {
    await this.ensureLoaded();
  }

  private updateSnapshot() {
    if (this.snapshot.operations === this.operations && this.snapshot.isFlushing === this.isFlushing) {
      return;
    }

    this.snapshot = {
      operations: this.operations,
      isFlushing: this.isFlushing,
    };
  }

  private notify() {
    this.updateSnapshot();
    for (const listener of this.listeners) {
      listener();
    }
  }

  private async ensureLoaded() {
    if (this.loaded) {
      return;
    }

    await withOfflineStore('mutation-queue', async (store) => {
      if (!store) {
        return;
      }

      const stored = await get<T[]>(this.options.storageKey, store);
      if (Array.isArray(stored)) {
        this.operations = stored;
      }
    });

    this.loaded = true;
    this.notify();
  }

  private async persist() {
    if (!this.loaded) {
      return;
    }

    await withOfflineStore('mutation-queue', async (store) => {
      if (!store) {
        return;
      }

      if (this.operations.length === 0) {
        await del(this.options.storageKey, store);
      } else {
        await set(this.options.storageKey, this.operations, store);
      }
    });

    this.notify();
  }

  private applyCoalescing() {
    if (!this.options.coalesce) {
      return;
    }

    const result = this.options.coalesce(this.operations);
    this.operations = Array.isArray(result) ? [...result] : [...this.operations];
  }

  private getRetryDelay(attempt: number) {
    const delays = this.options.retryDelays ?? DEFAULT_RETRY_DELAYS;
    if (attempt <= 0) {
      return delays[0] ?? DEFAULT_RETRY_DELAYS[0];
    }

    return delays[Math.min(attempt - 1, delays.length - 1)] ?? delays[delays.length - 1];
  }

  private removeOperation(id: string) {
    this.operations = this.operations.filter((operation) => operation.id !== id);
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): MutationQueueState<T> => this.snapshot;

  getServerSnapshot = (): MutationQueueState<T> => ({ operations: [], isFlushing: false });

  getOperations(): readonly T[] {
    return this.operations;
  }

  enqueue(
    operation: Omit<T, 'id' | 'attempts' | 'enqueuedAt' | 'nextRunAt' | 'lastError'> &
      Partial<Pick<T, 'nextRunAt' | 'lastError'>>,
  ): T {
    if (!this.loaded) {
      // If not loaded yet, trigger load but don't block
      void this.ensureLoaded().then(() => {
        // After loading, re-enqueue if this operation wasn't already added
        if (!this.operations.some(op => op.id === nextOperation.id)) {
          this.operations = [...this.operations, nextOperation];
          this.applyCoalescing();
          this.notify();
          void this.persist();
        }
      });
    }

    const id =
      typeof globalThis.crypto !== 'undefined' && 'randomUUID' in globalThis.crypto
        ? globalThis.crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`;

    const nextOperation: T = {
      ...operation,
      id,
      attempts: 0,
      enqueuedAt: Date.now(),
    } as T;

    // Add to memory queue immediately
    this.operations = [...this.operations, nextOperation];
    this.applyCoalescing();

    // Notify UI immediately for instant feedback
    this.notify();

    // Persist to IndexedDB asynchronously (don't block!)
    void this.persist();

    return nextOperation;
  }

  async flush(): Promise<void> {
    await this.ensureLoaded();

    if (this.isFlushing) {
      return;
    }

    if (this.operations.length === 0) {
      return;
    }

    this.isFlushing = true;
    this.notify();

    try {
      // Execute all operations in parallel using Promise.allSettled
      // This ensures that one failing operation doesn't block others
      const now = Date.now();
      const executableOperations = this.operations.filter(
        (op) => !op.nextRunAt || op.nextRunAt <= now
      );

      if (executableOperations.length === 0) {
        return;
      }

      const results = await Promise.allSettled(
        executableOperations.map(async (operation) => {
          try {
            await this.options.execute(operation);
            return { operation, success: true as const };
          } catch (error) {
            return { operation, success: false as const, error };
          }
        })
      );

      // Process results and update operations
      let hasChanges = false;
      for (const result of results) {
        if (result.status === 'fulfilled') {
          const { operation, success, error } = result.value;

          if (success) {
            // Operation succeeded - remove from queue
            this.removeOperation(operation.id);
            this.options.onOperationSuccess?.(operation);
            hasChanges = true;
          } else {
            // Operation failed - handle retry or removal
            if (error instanceof MutationQueueNonRetryableError) {
              const originalError = error.originalError ?? error;
              this.removeOperation(operation.id);
              this.options.onOperationError?.(originalError, operation);
              hasChanges = true;
            } else {
              // Schedule retry
              const attempts = operation.attempts + 1;
              const delay = this.getRetryDelay(attempts);
              operation.attempts = attempts;
              operation.nextRunAt = Date.now() + delay;
              operation.lastError = error instanceof Error ? error.message : String(error);
              this.operations = [...this.operations];
              this.options.onOperationError?.(error, operation);
              hasChanges = true;
            }
          }
        }
      }

      if (hasChanges) {
        await this.persist();
      }
    } finally {
      this.isFlushing = false;
      await this.persist();
    }
  }

  async clear(): Promise<void> {
    await this.ensureLoaded();
    this.operations = [];
    await this.persist();
  }
}

export const useMutationQueueState = <T extends MutationQueueOperation>(queue: MutationQueue<T>) =>
  useSyncExternalStore(queue.subscribe, queue.getSnapshot, queue.getServerSnapshot);
