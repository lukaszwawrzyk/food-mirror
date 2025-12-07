import { describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import type { UseMutationOptions } from '@tanstack/react-query';
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';
import React from 'react';
import { useApiMutation } from './useApiMutation';

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);
};

describe('useApiMutation', () => {
  it('maps variables through mutationFn', async () => {
    const mutationFn = vi.fn().mockResolvedValue('success');
    const factory = (): UseMutationOptions => ({
      mutationFn,
    });
    const mapVariables = vi.fn((vars: { value: string }) => ({ mapped: vars.value }));

    const { result } = renderHook(() => useApiMutation(factory, mapVariables), {
      wrapper: createWrapper(),
    });

    result.current.mutate({ value: 'test' });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(mapVariables).toHaveBeenCalledWith({ value: 'test' });
    expect(mutationFn).toHaveBeenCalledWith({ mapped: 'test' }, expect.anything());
  });

  it('composes onMutate handlers with user precedence', async () => {
    const baseOnMutate = vi.fn().mockResolvedValue('base-context');
    const userOnMutate = vi.fn().mockResolvedValue('user-context');
    const factory = (): UseMutationOptions => ({
      mutationFn: vi.fn().mockResolvedValue('success'),
      onMutate: baseOnMutate,
    });
    const mapVariables = (vars: unknown) => vars;

    const { result } = renderHook(
      () => useApiMutation(factory, mapVariables, { onMutate: userOnMutate }),
      { wrapper: createWrapper() },
    );

    result.current.mutate('test');

    await waitFor(() => {
      expect(result.current.data).toBe('success');
    });

    expect(baseOnMutate).toHaveBeenCalled();
    expect(userOnMutate).toHaveBeenCalled();
  });

  it('composes onSuccess handlers correctly', async () => {
    const baseOnSuccess = vi.fn().mockResolvedValue(undefined);
    const userOnSuccess = vi.fn().mockResolvedValue(undefined);
    const factory = (): UseMutationOptions => ({
      mutationFn: vi.fn().mockResolvedValue('data'),
      onSuccess: baseOnSuccess,
    });
    const mapVariables = (vars: unknown) => vars;

    const { result } = renderHook(
      () => useApiMutation(factory, mapVariables, { onSuccess: userOnSuccess }),
      { wrapper: createWrapper() },
    );

    result.current.mutate('test');

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(baseOnSuccess).toHaveBeenCalled();
    expect(userOnSuccess).toHaveBeenCalled();
    expect(baseOnSuccess.mock.calls[0][0]).toBe('data');
    expect(baseOnSuccess.mock.calls[0][1]).toBe('test');
    expect(userOnSuccess.mock.calls[0][0]).toBe('data');
    expect(userOnSuccess.mock.calls[0][1]).toBe('test');
  });

  it('composes onError handlers correctly', async () => {
    const error = new Error('test error');
    const baseOnError = vi.fn().mockResolvedValue(undefined);
    const userOnError = vi.fn().mockResolvedValue(undefined);
    const factory = (): UseMutationOptions => ({
      mutationFn: vi.fn().mockRejectedValue(error),
      onError: baseOnError,
    });
    const mapVariables = (vars: unknown) => vars;

    const { result } = renderHook(
      () => useApiMutation(factory, mapVariables, { onError: userOnError }),
      { wrapper: createWrapper() },
    );

    result.current.mutate('test');

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(baseOnError).toHaveBeenCalled();
    expect(userOnError).toHaveBeenCalled();
    expect(baseOnError.mock.calls[0][0]).toBe(error);
    expect(baseOnError.mock.calls[0][1]).toBe('test');
    expect(userOnError.mock.calls[0][0]).toBe(error);
    expect(userOnError.mock.calls[0][1]).toBe('test');
  });

  it('composes onSettled handlers correctly', async () => {
    const baseOnSettled = vi.fn().mockResolvedValue(undefined);
    const userOnSettled = vi.fn().mockResolvedValue(undefined);
    const factory = (): UseMutationOptions => ({
      mutationFn: vi.fn().mockResolvedValue('data'),
      onSettled: baseOnSettled,
    });
    const mapVariables = (vars: unknown) => vars;

    const { result } = renderHook(
      () => useApiMutation(factory, mapVariables, { onSettled: userOnSettled }),
      { wrapper: createWrapper() },
    );

    result.current.mutate('test');

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(baseOnSettled).toHaveBeenCalled();
    expect(userOnSettled).toHaveBeenCalled();
    expect(baseOnSettled.mock.calls[0][0]).toBe('data');
    expect(baseOnSettled.mock.calls[0][1]).toBeNull();
    expect(baseOnSettled.mock.calls[0][2]).toBe('test');
    expect(userOnSettled.mock.calls[0][0]).toBe('data');
    expect(userOnSettled.mock.calls[0][1]).toBeNull();
    expect(userOnSettled.mock.calls[0][2]).toBe('test');
  });

  it('throws when factory lacks mutationFn', () => {
    const factory = (): UseMutationOptions => ({});
    const mapVariables = (vars: unknown) => vars;

    expect(() => {
      renderHook(() => useApiMutation(factory, mapVariables), { wrapper: createWrapper() });
    }).toThrow('Mutation factory must provide a mutationFn.');
  });

  it('respects context precedence: user context takes priority', async () => {
    const factory = (): UseMutationOptions => ({
      mutationFn: vi.fn().mockResolvedValue('success'),
      onMutate: vi.fn().mockResolvedValue('base-context'),
    });
    const mapVariables = (vars: unknown) => vars;
    let capturedContext: unknown;

    const { result } = renderHook(
      () =>
        useApiMutation(factory, mapVariables, {
          onMutate: vi.fn().mockResolvedValue('user-context'),
          onSuccess: (_, __, context) => {
            capturedContext = context;
          },
        }),
      { wrapper: createWrapper() },
    );

    result.current.mutate('test');

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(capturedContext).toBe('user-context');
  });
});
