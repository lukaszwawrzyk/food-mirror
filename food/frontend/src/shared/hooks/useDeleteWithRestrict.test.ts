import { describe, expect, it, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useDeleteWithRestrict } from './useDeleteWithRestrict';
import { ApiError } from '../errors/ApiError';
import type { UseMutationResult } from '@tanstack/react-query';

interface TestTarget {
  id: string;
  name: string;
}

describe('useDeleteWithRestrict', () => {
  let mockDeleteMutation: UseMutationResult<any, Error, string>;
  let mockArchiveMutation: UseMutationResult<any, Error, string>;

  beforeEach(() => {
    mockDeleteMutation = {
      mutateAsync: vi.fn(),
      isPending: false,
      variables: undefined,
    } as any;

    mockArchiveMutation = {
      mutateAsync: vi.fn(),
      isPending: false,
      variables: undefined,
    } as any;
  });

  it('initializes with null targets', () => {
    const { result } = renderHook(() =>
      useDeleteWithRestrict({
        deleteMutation: mockDeleteMutation,
        archiveMutation: mockArchiveMutation,
      })
    );

    expect(result.current.deleteTarget).toBeNull();
    expect(result.current.restrictTarget).toBeNull();
  });

  it('sets delete target', () => {
    const { result } = renderHook(() =>
      useDeleteWithRestrict({
        deleteMutation: mockDeleteMutation,
        archiveMutation: mockArchiveMutation,
      })
    );

    const target: TestTarget = { id: '123', name: 'Test Item' };

    act(() => {
      result.current.setDeleteTarget(target);
    });

    expect(result.current.deleteTarget).toEqual(target);
  });

  it('sets restrict target', () => {
    const { result } = renderHook(() =>
      useDeleteWithRestrict({
        deleteMutation: mockDeleteMutation,
        archiveMutation: mockArchiveMutation,
      })
    );

    const target: TestTarget = { id: '123', name: 'Test Item' };

    act(() => {
      result.current.setRestrictTarget(target);
    });

    expect(result.current.restrictTarget).toEqual(target);
  });

  it('clears targets by setting to null', () => {
    const { result } = renderHook(() =>
      useDeleteWithRestrict({
        deleteMutation: mockDeleteMutation,
        archiveMutation: mockArchiveMutation,
      })
    );

    const target: TestTarget = { id: '123', name: 'Test Item' };

    act(() => {
      result.current.setDeleteTarget(target);
    });

    expect(result.current.deleteTarget).toEqual(target);

    act(() => {
      result.current.setDeleteTarget(null);
    });

    expect(result.current.deleteTarget).toBeNull();
  });

  it('calls deleteMutation.mutateAsync when confirming delete', async () => {
    vi.mocked(mockDeleteMutation.mutateAsync).mockResolvedValue({});

    const { result } = renderHook(() =>
      useDeleteWithRestrict({
        deleteMutation: mockDeleteMutation,
        archiveMutation: mockArchiveMutation,
      })
    );

    const target: TestTarget = { id: '123', name: 'Test Item' };

    act(() => {
      result.current.setDeleteTarget(target);
    });

    await act(async () => {
      await result.current.handleConfirmDelete();
    });

    expect(vi.mocked(mockDeleteMutation.mutateAsync)).toHaveBeenCalledWith('123');
  });

  it('calls onDeleteSuccess callback on successful delete', async () => {
    vi.mocked(mockDeleteMutation.mutateAsync).mockResolvedValue({});
    const onDeleteSuccess = vi.fn();

    const { result } = renderHook(() =>
      useDeleteWithRestrict({
        deleteMutation: mockDeleteMutation,
        archiveMutation: mockArchiveMutation,
        onDeleteSuccess,
      })
    );

    const target: TestTarget = { id: '123', name: 'Test Item' };

    act(() => {
      result.current.setDeleteTarget(target);
    });

    await act(async () => {
      await result.current.handleConfirmDelete();
    });

    expect(onDeleteSuccess).toHaveBeenCalledWith(target);
  });

  it('clears deleteTarget after successful delete', async () => {
    vi.mocked(mockDeleteMutation.mutateAsync).mockResolvedValue({});

    const { result } = renderHook(() =>
      useDeleteWithRestrict({
        deleteMutation: mockDeleteMutation,
        archiveMutation: mockArchiveMutation,
      })
    );

    const target: TestTarget = { id: '123', name: 'Test Item' };

    act(() => {
      result.current.setDeleteTarget(target);
    });

    await act(async () => {
      await result.current.handleConfirmDelete();
    });

    expect(result.current.deleteTarget).toBeNull();
  });

  it('transitions to restrictTarget on 409 Conflict error', async () => {
    const conflictError = new ApiError('Cannot delete', 409);
    vi.mocked(mockDeleteMutation.mutateAsync).mockRejectedValue(conflictError);

    const { result } = renderHook(() =>
      useDeleteWithRestrict({
        deleteMutation: mockDeleteMutation,
        archiveMutation: mockArchiveMutation,
      })
    );

    const target: TestTarget = { id: '123', name: 'Test Item' };

    act(() => {
      result.current.setDeleteTarget(target);
    });

    await act(async () => {
      await result.current.handleConfirmDelete();
    });

    expect(result.current.deleteTarget).toBeNull();
    expect(result.current.restrictTarget).toEqual(target);
  });

  it('rethrows non-409 errors', async () => {
    const serverError = new ApiError('Server error', 500);
    vi.mocked(mockDeleteMutation.mutateAsync).mockRejectedValue(serverError);

    const { result } = renderHook(() =>
      useDeleteWithRestrict({
        deleteMutation: mockDeleteMutation,
        archiveMutation: mockArchiveMutation,
      })
    );

    const target: TestTarget = { id: '123', name: 'Test Item' };

    act(() => {
      result.current.setDeleteTarget(target);
    });

    await expect(
      act(async () => {
        await result.current.handleConfirmDelete();
      })
    ).rejects.toThrow();
  });

  it('does nothing if no deleteTarget is set', async () => {
    const { result } = renderHook(() =>
      useDeleteWithRestrict({
        deleteMutation: mockDeleteMutation,
        archiveMutation: mockArchiveMutation,
      })
    );

    await act(async () => {
      await result.current.handleConfirmDelete();
    });

    expect(vi.mocked(mockDeleteMutation.mutateAsync)).not.toHaveBeenCalled();
  });

  it('calls archiveMutation.mutateAsync when archiving from restrict', async () => {
    vi.mocked(mockArchiveMutation.mutateAsync).mockResolvedValue({});

    const { result } = renderHook(() =>
      useDeleteWithRestrict({
        deleteMutation: mockDeleteMutation,
        archiveMutation: mockArchiveMutation,
      })
    );

    const target: TestTarget = { id: '456', name: 'Archive Item' };

    act(() => {
      result.current.setRestrictTarget(target);
    });

    await act(async () => {
      await result.current.handleArchiveFromRestrict();
    });

    expect(vi.mocked(mockArchiveMutation.mutateAsync)).toHaveBeenCalledWith('456');
  });

  it('calls onArchiveSuccess callback on successful archive', async () => {
    vi.mocked(mockArchiveMutation.mutateAsync).mockResolvedValue({});
    const onArchiveSuccess = vi.fn();

    const { result } = renderHook(() =>
      useDeleteWithRestrict({
        deleteMutation: mockDeleteMutation,
        archiveMutation: mockArchiveMutation,
        onArchiveSuccess,
      })
    );

    const target: TestTarget = { id: '456', name: 'Archive Item' };

    act(() => {
      result.current.setRestrictTarget(target);
    });

    await act(async () => {
      await result.current.handleArchiveFromRestrict();
    });

    expect(onArchiveSuccess).toHaveBeenCalledWith(target);
  });

  it('clears restrictTarget after successful archive', async () => {
    vi.mocked(mockArchiveMutation.mutateAsync).mockResolvedValue({});

    const { result } = renderHook(() =>
      useDeleteWithRestrict({
        deleteMutation: mockDeleteMutation,
        archiveMutation: mockArchiveMutation,
      })
    );

    const target: TestTarget = { id: '456', name: 'Archive Item' };

    act(() => {
      result.current.setRestrictTarget(target);
    });

    await act(async () => {
      await result.current.handleArchiveFromRestrict();
    });

    expect(result.current.restrictTarget).toBeNull();
  });

  it('does nothing if archiveMutation is not provided', async () => {
    const { result } = renderHook(() =>
      useDeleteWithRestrict({
        deleteMutation: mockDeleteMutation,
      })
    );

    const target: TestTarget = { id: '456', name: 'Archive Item' };

    act(() => {
      result.current.setRestrictTarget(target);
    });

    await act(async () => {
      await result.current.handleArchiveFromRestrict();
    });

    // Should not throw, archiveMutation is undefined
    expect(result.current.restrictTarget).toEqual(target);
  });

  it('does nothing if no restrictTarget is set for archive', async () => {
    const { result } = renderHook(() =>
      useDeleteWithRestrict({
        deleteMutation: mockDeleteMutation,
        archiveMutation: mockArchiveMutation,
      })
    );

    await act(async () => {
      await result.current.handleArchiveFromRestrict();
    });

    expect(vi.mocked(mockArchiveMutation.mutateAsync)).not.toHaveBeenCalled();
  });

  it('tracks isDeleteProcessing state', () => {
    mockDeleteMutation.isPending = false;
    mockDeleteMutation.variables = undefined;

    const { result: result1 } = renderHook(() =>
      useDeleteWithRestrict({
        deleteMutation: mockDeleteMutation,
        archiveMutation: mockArchiveMutation,
      })
    );

    expect(result1.current.isDeleteProcessing).toBe(false);

    const target: TestTarget = { id: '123', name: 'Test Item' };

    // Simulate pending state
    mockDeleteMutation.isPending = true;
    mockDeleteMutation.variables = '123';

    const { result: result2 } = renderHook(() =>
      useDeleteWithRestrict({
        deleteMutation: mockDeleteMutation,
        archiveMutation: mockArchiveMutation,
      })
    );

    act(() => {
      result2.current.setDeleteTarget(target);
    });

    expect(result2.current.isDeleteProcessing).toBe(true);
  });

  it('tracks isRestrictArchiving state', () => {
    mockArchiveMutation.isPending = false;
    mockArchiveMutation.variables = undefined;

    const { result: result1 } = renderHook(() =>
      useDeleteWithRestrict({
        deleteMutation: mockDeleteMutation,
        archiveMutation: mockArchiveMutation,
      })
    );

    expect(result1.current.isRestrictArchiving).toBe(false);

    const target: TestTarget = { id: '456', name: 'Archive Item' };

    // Simulate pending state
    mockArchiveMutation.isPending = true;
    mockArchiveMutation.variables = '456';

    const { result: result2 } = renderHook(() =>
      useDeleteWithRestrict({
        deleteMutation: mockDeleteMutation,
        archiveMutation: mockArchiveMutation,
      })
    );

    act(() => {
      result2.current.setRestrictTarget(target);
    });

    expect(result2.current.isRestrictArchiving).toBe(true);
  });

  it('handles delete and archive in sequence', async () => {
    const conflictError = new ApiError('Cannot delete', 409);
    vi.mocked(mockDeleteMutation.mutateAsync).mockRejectedValueOnce(conflictError);
    vi.mocked(mockArchiveMutation.mutateAsync).mockResolvedValueOnce({});

    const onDeleteSuccess = vi.fn();
    const onArchiveSuccess = vi.fn();

    const { result } = renderHook(() =>
      useDeleteWithRestrict({
        deleteMutation: mockDeleteMutation,
        archiveMutation: mockArchiveMutation,
        onDeleteSuccess,
        onArchiveSuccess,
      })
    );

    const target: TestTarget = { id: '123', name: 'Test Item' };

    // Try to delete
    act(() => {
      result.current.setDeleteTarget(target);
    });

    await act(async () => {
      await result.current.handleConfirmDelete();
    });

    expect(result.current.deleteTarget).toBeNull();
    expect(result.current.restrictTarget).toEqual(target);
    expect(onDeleteSuccess).not.toHaveBeenCalled();

    // Then archive
    await act(async () => {
      await result.current.handleArchiveFromRestrict();
    });

    expect(result.current.restrictTarget).toBeNull();
    expect(onArchiveSuccess).toHaveBeenCalledWith(target);
  });

  it('does not call callbacks if they are not provided', async () => {
    vi.mocked(mockDeleteMutation.mutateAsync).mockResolvedValue({});

    const { result } = renderHook(() =>
      useDeleteWithRestrict({
        deleteMutation: mockDeleteMutation,
        archiveMutation: mockArchiveMutation,
        // No callbacks provided
      })
    );

    const target: TestTarget = { id: '123', name: 'Test Item' };

    act(() => {
      result.current.setDeleteTarget(target);
    });

    // Should not throw
    await act(async () => {
      await result.current.handleConfirmDelete();
    });

    expect(result.current.deleteTarget).toBeNull();
  });

  it('maintains separate state for delete and restrict targets', () => {
    const { result } = renderHook(() =>
      useDeleteWithRestrict({
        deleteMutation: mockDeleteMutation,
        archiveMutation: mockArchiveMutation,
      })
    );

    const deleteTarget: TestTarget = { id: '1', name: 'Delete Item' };
    const restrictTarget: TestTarget = { id: '2', name: 'Restrict Item' };

    act(() => {
      result.current.setDeleteTarget(deleteTarget);
      result.current.setRestrictTarget(restrictTarget);
    });

    expect(result.current.deleteTarget).toEqual(deleteTarget);
    expect(result.current.restrictTarget).toEqual(restrictTarget);
  });

  it('handles errors from archive mutation', async () => {
    const archiveError = new Error('Archive failed');
    vi.mocked(mockArchiveMutation.mutateAsync).mockRejectedValue(archiveError);

    const { result } = renderHook(() =>
      useDeleteWithRestrict({
        deleteMutation: mockDeleteMutation,
        archiveMutation: mockArchiveMutation,
      })
    );

    const target: TestTarget = { id: '456', name: 'Archive Item' };

    act(() => {
      result.current.setRestrictTarget(target);
    });

    await expect(
      act(async () => {
        await result.current.handleArchiveFromRestrict();
      })
    ).rejects.toThrow('Archive failed');
  });
});
