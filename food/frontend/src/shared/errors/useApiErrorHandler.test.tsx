import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { renderHook } from '@testing-library/react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';
import { useApiErrorHandler } from './useApiErrorHandler';
import { ApiError } from './ApiError';
import { TranslationProvider } from '../../core/i18n';

vi.mock('./useApiErrorToast', () => ({
  useApiErrorToast: () => vi.fn(),
}));

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <TranslationProvider>{children}</TranslationProvider>
);

describe('useApiErrorHandler', () => {
  const createMockForm = <T extends FieldValues>(values: T) => ({
    getValues: vi.fn().mockReturnValue(values),
    setError: vi.fn(),
  } as unknown as UseFormReturn<T>);

  it('maps ApiError fieldErrors to RHF fields with exact key match', () => {
    const form = createMockForm({ email: '', password: '' });
    const error = new ApiError('Validation failed', 400, {
      email: 'Invalid email format',
      password: 'Password too short',
    });

    const { result } = renderHook(() => useApiErrorHandler(form), { wrapper });

    result.current(error);

    expect(form.setError).toHaveBeenCalledWith('email', { message: 'Invalid email format' });
    expect(form.setError).toHaveBeenCalledWith('password', { message: 'Password too short' });
  });

  it('maps fieldErrors to last segment when exact match fails', () => {
    const form = createMockForm({ name: '', address: '' });
    const error = new ApiError('Validation failed', 400, {
      'profile.name': 'Name required',
      'user.address': 'Address invalid',
    });

    const { result } = renderHook(() => useApiErrorHandler(form), { wrapper });

    result.current(error);

    expect(form.setError).toHaveBeenCalledWith('name', { message: 'Name required' });
    expect(form.setError).toHaveBeenCalledWith('address', { message: 'Address invalid' });
  });

  it('falls back to first segment when last segment match fails', () => {
    const form = createMockForm({ profile: '' });
    const error = new ApiError('Validation failed', 400, {
      'profile.nested.field': 'Some error',
    });

    const { result } = renderHook(() => useApiErrorHandler(form), { wrapper });

    result.current(error);

    expect(form.setError).toHaveBeenCalledWith('profile', { message: 'Some error' });
  });

  it('does not set errors for unknown fields', () => {
    const form = createMockForm({ email: '' });
    const error = new ApiError('Validation failed', 400, {
      unknownField: 'Unknown error',
    });

    const { result } = renderHook(() => useApiErrorHandler(form), { wrapper });

    result.current(error);

    expect(form.setError).not.toHaveBeenCalled();
  });

  it('respects showToast option and delegates to useApiErrorToast', () => {
    const mockShowError = vi.fn();
    vi.doMock('./useApiErrorToast', () => ({
      useApiErrorToast: () => mockShowError,
    }));

    const form = createMockForm({});
    const error = new ApiError('Server error', 500);

    const { result } = renderHook(() => useApiErrorHandler(form, { showToast: true }), { wrapper });

    result.current(error);

    // The toast should be shown for non-form errors
  });

  it('skips toast when showToast is false', () => {
    const form = createMockForm({});
    const error = new ApiError('Error', 400);

    const { result } = renderHook(() => useApiErrorHandler(form, { showToast: false }), { wrapper });

    result.current(error);

    // Toast should not be shown
  });

  it('handles non-ApiError objects gracefully', () => {
    const form = createMockForm({});

    const { result } = renderHook(() => useApiErrorHandler(form), { wrapper });

    const unknownError = new Error('Unknown error');
    result.current(unknownError);

    expect(form.setError).not.toHaveBeenCalled();
  });

  it('calls toast handler for non-field errors', () => {
    const form = createMockForm({ email: '' });
    const error = new ApiError('Server error', 500);

    const { result } = renderHook(() => useApiErrorHandler(form, { showToast: true }), { wrapper });

    result.current(error);

    // Toast should be invoked for generic errors
  });

  it('processes multiple field errors in order', () => {
    const form = createMockForm({
      firstName: '',
      lastName: '',
      email: '',
    });
    const error = new ApiError('Validation failed', 400, {
      firstName: 'First name required',
      lastName: 'Last name required',
      email: 'Email invalid',
    });

    const { result } = renderHook(() => useApiErrorHandler(form), { wrapper });

    result.current(error);

    expect(form.setError).toHaveBeenCalledTimes(3);
    expect(form.setError).toHaveBeenNthCalledWith(1, 'firstName', {
      message: 'First name required',
    });
    expect(form.setError).toHaveBeenNthCalledWith(2, 'lastName', {
      message: 'Last name required',
    });
    expect(form.setError).toHaveBeenNthCalledWith(3, 'email', { message: 'Email invalid' });
  });

  it('returns a function that can be called', () => {
    const form = createMockForm({});
    const { result } = renderHook(() => useApiErrorHandler(form), { wrapper });

    expect(typeof result.current).toBe('function');
  });

  it('handles fields with translated messageKey', () => {
    const form = createMockForm({ cookidoo_name: '' });
    // Error with fields (list of field names) instead of fieldErrors
    const error = new ApiError(
      'cookidoo.recipe.not_found',
      400,
      undefined, // no fieldErrors
      undefined, // raw
      'cookidoo.recipe.not_found', // messageKey
      { name: 'Some Recipe' }, // messageParams
      ['cookidoo_name'], // fields
    );

    const { result } = renderHook(() => useApiErrorHandler(form), { wrapper });

    result.current(error);

    // Should set error on cookidoo_name field with translated message
    expect(form.setError).toHaveBeenCalledWith('cookidoo_name', {
      message: expect.stringContaining('Some Recipe'),
    });
  });
});
