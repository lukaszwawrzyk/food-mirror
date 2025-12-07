import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import React from 'react';

import { AddCategoryRow } from './AddCategoryRow';
import { TranslationProvider } from '../../../../core/i18n';
import { ApiError } from '../../../../shared/errors/ApiError';

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
  },
}));

const renderWithProviders = (ui: React.ReactElement) => {
  return render(<TranslationProvider>{ui}</TranslationProvider>);
};

describe('AddCategoryRow', () => {
  beforeEach(() => {
    window.localStorage.setItem('food-assistant:language', 'en');
  });

  it('calls onCreate with trimmed value', async () => {
    const onCreate = vi.fn().mockResolvedValue(undefined);

    renderWithProviders(
      <AddCategoryRow nameIndex={new Map()} isCreating={false} onCreate={onCreate} />,
    );

    const input = screen.getByLabelText('Add a category');
    fireEvent.change(input, { target: { value: '   Pantry  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add category' }));

    await waitFor(() => {
      expect(onCreate).toHaveBeenCalledWith('Pantry');
    });

    await waitFor(() => {
      expect((input as HTMLInputElement).value).toBe('');
    });

  });

  it('shows duplicate error when name exists locally', async () => {
    const onCreate = vi.fn();
    const nameIndex = new Map<string, string>([['pantry essentials', 'cat-1']]);

    renderWithProviders(
      <AddCategoryRow nameIndex={nameIndex} isCreating={false} onCreate={onCreate} />,
    );

    const input = screen.getByLabelText('Add a category');
    fireEvent.change(input, { target: { value: 'Pantry Essentials' } });
    fireEvent.submit(input.closest('form')!);

    await waitFor(() => {
      expect(screen.getByText(/already exists/i)).toBeInTheDocument();
    });
    expect(onCreate).not.toHaveBeenCalled();
  });

  it('shows duplicate error when API returns conflict', async () => {
    const duplicateError = new ApiError('Duplicate', 409);
    const onCreate = vi.fn().mockRejectedValue(duplicateError);

    renderWithProviders(
      <AddCategoryRow nameIndex={new Map()} isCreating={false} onCreate={onCreate} />,
    );

    const input = screen.getByLabelText('Add a category');
    fireEvent.change(input, { target: { value: 'Snacks' } });
    fireEvent.submit(input.closest('form')!);

    await waitFor(() => {
      expect(screen.getByText(/already exists/i)).toBeInTheDocument();
    });
  });
});
