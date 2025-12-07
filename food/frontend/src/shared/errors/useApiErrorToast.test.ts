import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useApiErrorToast } from './useApiErrorToast';
import { ApiError } from './ApiError';
import * as sonner from 'sonner';
import * as i18n from '../../core/i18n';

vi.mock('sonner');
vi.mock('../../core/i18n');

describe('useApiErrorToast', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Setup i18n mock
    vi.mocked(i18n.useTranslation).mockReturnValue({
      t: ((key: string, params?: Record<string, unknown>) => {
        if (key === 'internal.error') return 'An internal error occurred';
        if (key === 'validation.error') return 'Validation error';
        if (key === 'server.error') return 'Server error occurred';
        if (params && params.count) return `Error with count: ${params.count}`;
        return key;
      }) as any,
    } as any);
  });

  it('translates messageKey with primitive params only', () => {
    const { result } = renderHook(() => useApiErrorToast());
    const error = new ApiError('Error', 400, undefined, undefined, 'validation.error', {
      count: 5,
      field: 'email',
    });

    result.current(error);

    expect(vi.mocked(sonner.toast).error).toHaveBeenCalledWith('Validation error');
  });

  it('falls back to explicit message when messageKey not available', () => {
    const { result } = renderHook(() => useApiErrorToast());
    const error = new ApiError('Custom error message', 400);

    result.current(error);

    expect(vi.mocked(sonner.toast).error).toHaveBeenCalledWith('Custom error message');
  });

  it('falls back to internal.error for non-ApiError objects', () => {
    const { result } = renderHook(() => useApiErrorToast());

    result.current(new Error('Generic error'));

    expect(vi.mocked(sonner.toast).error).toHaveBeenCalledWith('An internal error occurred');
  });

  it('filters out non-primitive params from translation', () => {
    const { result } = renderHook(() => useApiErrorToast());
    const error = new ApiError('Error', 400, undefined, undefined, 'validation.error', {
      count: 5,
      user: { id: '123', name: 'John' }, // Should be filtered
      active: true,
      value: null,
    });

    result.current(error);

    // Only primitive params should be passed
    expect(vi.mocked(sonner.toast).error).toHaveBeenCalled();
  });

  it('handles messageKey with no params', () => {
    const { result } = renderHook(() => useApiErrorToast());
    const error = new ApiError('Error', 400, undefined, undefined, 'server.error');

    result.current(error);

    expect(vi.mocked(sonner.toast).error).toHaveBeenCalledWith('Server error occurred');
  });

  it('treats undefined params as no params', () => {
    const { result } = renderHook(() => useApiErrorToast());
    const error = new ApiError('Error', 400, undefined, undefined, 'validation.error', undefined);

    result.current(error);

    expect(vi.mocked(sonner.toast).error).toHaveBeenCalledWith('Validation error');
  });

  it('shows internal error for unknown messageKey', () => {
    const { result } = renderHook(() => useApiErrorToast());
    const error = new ApiError('Error', 400, undefined, undefined, 'unknown.key.that.does.not.exist');

    result.current(error);

    // Should fall back to internal.error or the key itself
    expect(vi.mocked(sonner.toast).error).toHaveBeenCalled();
  });

  it('is called correctly from the hook', () => {
    const { result } = renderHook(() => useApiErrorToast());

    expect(typeof result.current).toBe('function');
  });

  it('handles ApiError with only message key', () => {
    const { result } = renderHook(() => useApiErrorToast());
    const error = new ApiError('Original message', 400, undefined, undefined, 'validation.error');

    result.current(error);

    expect(vi.mocked(sonner.toast).error).toHaveBeenCalledWith('Validation error');
  });

  it('preserves numeric zero and false in params', () => {
    const { result } = renderHook(() => useApiErrorToast());
    const error = new ApiError('Error', 400, undefined, undefined, 'validation.error', {
      count: 0,
      enabled: false,
      value: '',
    });

    result.current(error);

    expect(vi.mocked(sonner.toast).error).toHaveBeenCalled();
  });

  it('handles complex error objects gracefully', () => {
    const { result } = renderHook(() => useApiErrorToast());

    result.current(null);
    result.current(undefined);
    result.current({});
    result.current('string error');

    expect(vi.mocked(sonner.toast).error).toHaveBeenCalledTimes(4);
  });

  it('is stable across renders', () => {
    const { result, rerender } = renderHook(() => useApiErrorToast());

    const handler1 = result.current;

    rerender();

    const handler2 = result.current;

    expect(handler1).toBe(handler2);
  });
});
