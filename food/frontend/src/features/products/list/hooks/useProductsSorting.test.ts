import { describe, expect, it, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useProductsSorting } from './useProductsSorting';
import { DEFAULT_PRODUCTS_SEARCH, type ProductsListSearchState } from '../../shared/utils/listState.url';

describe('useProductsSorting', () => {
  it('initializes sortingState from search params', () => {
    const search: ProductsListSearchState = {
      ...DEFAULT_PRODUCTS_SEARCH,
      sortBy: 'name',
      sortOrder: 'asc',
    };

    const updateSearchState = vi.fn();

    const { result } = renderHook(() =>
      useProductsSorting({ search, updateSearchState })
    );

    expect(result.current.sortingState).toEqual([
      { id: 'name', desc: false },
    ]);
  });

  it('maps sortBy to correct column id', () => {
    const updateSearchState = vi.fn();

    // Test each sort field
    const sortFields = ['name', 'kcal', 'protein', 'fat', 'carbs'] as const;

    sortFields.forEach((sortBy) => {
      const search: ProductsListSearchState = {
        ...DEFAULT_PRODUCTS_SEARCH,
        sortBy,
        sortOrder: 'asc',
      };

      const { result } = renderHook(() =>
        useProductsSorting({ search, updateSearchState })
      );

      expect(result.current.sortingState[0].id).toBe(sortBy);
    });
  });

  it('sets desc to true when sortOrder is desc', () => {
    const search: ProductsListSearchState = {
      ...DEFAULT_PRODUCTS_SEARCH,
      sortBy: 'kcal',
      sortOrder: 'desc',
    };

    const updateSearchState = vi.fn();

    const { result } = renderHook(() =>
      useProductsSorting({ search, updateSearchState })
    );

    expect(result.current.sortingState).toEqual([
      { id: 'kcal', desc: true },
    ]);
  });

  it('handles sorting change with new column', () => {
    const search: ProductsListSearchState = {
      ...DEFAULT_PRODUCTS_SEARCH,
      sortBy: 'name',
      sortOrder: 'asc',
    };

    const updateSearchState = vi.fn();

    const { result } = renderHook(() =>
      useProductsSorting({ search, updateSearchState })
    );

    act(() => {
      result.current.handleSortingChange([{ id: 'kcal', desc: false }]);
    });

    expect(updateSearchState).toHaveBeenCalledWith(expect.any(Function));

    // Call the updater function to see what it would do
    const updaterFn = updateSearchState.mock.calls[0][0];
    const result_ = updaterFn({
      ...DEFAULT_PRODUCTS_SEARCH,
      sortBy: 'name',
      sortOrder: 'asc',
    });

    expect(result_.sortBy).toBe('kcal');
    expect(result_.sortOrder).toBe('asc');
    expect(result_.page).toBe(1);
  });

  it('toggles desc flag when sorting same column', () => {
    const search: ProductsListSearchState = {
      ...DEFAULT_PRODUCTS_SEARCH,
      sortBy: 'name',
      sortOrder: 'asc',
    };

    const updateSearchState = vi.fn();

    const { result } = renderHook(() =>
      useProductsSorting({ search, updateSearchState })
    );

    act(() => {
      result.current.handleSortingChange([{ id: 'name', desc: true }]);
    });

    const updaterFn = updateSearchState.mock.calls[0][0];
    const result_ = updaterFn({
      ...DEFAULT_PRODUCTS_SEARCH,
      sortBy: 'name',
      sortOrder: 'asc',
    });

    expect(result_.sortBy).toBe('name');
    expect(result_.sortOrder).toBe('desc');
  });

  it('resets to defaults when next state is empty', () => {
    const search: ProductsListSearchState = {
      ...DEFAULT_PRODUCTS_SEARCH,
      sortBy: 'kcal',
      sortOrder: 'desc',
    };

    const updateSearchState = vi.fn();

    const { result } = renderHook(() =>
      useProductsSorting({ search, updateSearchState })
    );

    act(() => {
      result.current.handleSortingChange([]);
    });

    const updaterFn = updateSearchState.mock.calls[0][0];
    const result_ = updaterFn({
      ...DEFAULT_PRODUCTS_SEARCH,
      sortBy: 'kcal',
      sortOrder: 'desc',
    });

    expect(result_.sortBy).toBe(DEFAULT_PRODUCTS_SEARCH.sortBy);
    expect(result_.sortOrder).toBe(DEFAULT_PRODUCTS_SEARCH.sortOrder);
    expect(result_.page).toBe(1);
  });

  it('resets page to 1 on sort change', () => {
    const search: ProductsListSearchState = {
      ...DEFAULT_PRODUCTS_SEARCH,
      sortBy: 'name',
      sortOrder: 'asc',
      page: 5,
    };

    const updateSearchState = vi.fn();

    const { result } = renderHook(() =>
      useProductsSorting({ search, updateSearchState })
    );

    act(() => {
      result.current.handleSortingChange([{ id: 'kcal', desc: false }]);
    });

    const updaterFn = updateSearchState.mock.calls[0][0];
    const result_ = updaterFn({
      ...DEFAULT_PRODUCTS_SEARCH,
      sortBy: 'name',
      sortOrder: 'asc',
      page: 5,
    });

    expect(result_.page).toBe(1);
  });

  it('ignores invalid sort state format', () => {
    const search: ProductsListSearchState = {
      ...DEFAULT_PRODUCTS_SEARCH,
      sortBy: 'name',
      sortOrder: 'asc',
    };

    const updateSearchState = vi.fn();

    const { result } = renderHook(() =>
      useProductsSorting({ search, updateSearchState })
    );

    act(() => {
      // @ts-expect-error - testing invalid input
      result.current.handleSortingChange([{ id: 123, desc: false }]);
    });

    expect(updateSearchState).not.toHaveBeenCalled();
  });

  it('handles updater function form of setState', () => {
    const search: ProductsListSearchState = {
      ...DEFAULT_PRODUCTS_SEARCH,
      sortBy: 'name',
      sortOrder: 'asc',
    };

    const updateSearchState = vi.fn();

    const { result } = renderHook(() =>
      useProductsSorting({ search, updateSearchState })
    );

    act(() => {
      result.current.handleSortingChange((currentState) => [
        { id: 'kcal', desc: !currentState[0].desc },
      ]);
    });

    expect(updateSearchState).toHaveBeenCalled();
  });

  it('maintains sorting state across component updates', () => {
    const search: ProductsListSearchState = {
      ...DEFAULT_PRODUCTS_SEARCH,
      sortBy: 'protein',
      sortOrder: 'desc',
    };

    const updateSearchState = vi.fn();

    const { result, rerender } = renderHook(
      ({ search, updateSearchState }) =>
        useProductsSorting({ search, updateSearchState }),
      { initialProps: { search, updateSearchState } }
    );

    const initialSorting = result.current.sortingState;

    rerender({ search, updateSearchState });

    expect(result.current.sortingState).toEqual(initialSorting);
  });

  it('recalculates sorting state when search props change', () => {
    let search: ProductsListSearchState = {
      ...DEFAULT_PRODUCTS_SEARCH,
      sortBy: 'name',
      sortOrder: 'asc',
    };

    const updateSearchState = vi.fn();

    const { result, rerender } = renderHook(
      ({ search }) => useProductsSorting({ search, updateSearchState }),
      { initialProps: { search } }
    );

    expect(result.current.sortingState).toEqual([{ id: 'name', desc: false }]);

    search = {
      ...DEFAULT_PRODUCTS_SEARCH,
      sortBy: 'fat',
      sortOrder: 'desc',
    };

    rerender({ search });

    expect(result.current.sortingState).toEqual([{ id: 'fat', desc: true }]);
  });

  it('calls updateSearchState with sanitized results', () => {
    const search: ProductsListSearchState = {
      ...DEFAULT_PRODUCTS_SEARCH,
      sortBy: 'name',
      sortOrder: 'asc',
      page: 3,
    };

    const updateSearchState = vi.fn();

    const { result } = renderHook(() =>
      useProductsSorting({ search, updateSearchState })
    );

    act(() => {
      result.current.handleSortingChange([{ id: 'carbs', desc: true }]);
    });

    expect(updateSearchState).toHaveBeenCalledWith(expect.any(Function));
  });

  it('maps all sort fields correctly', () => {
    const updateSearchState = vi.fn();

    const fieldMappings = [
      { sortBy: 'name' as const, expectedId: 'name' },
      { sortBy: 'kcal' as const, expectedId: 'kcal' },
      { sortBy: 'protein' as const, expectedId: 'protein' },
      { sortBy: 'fat' as const, expectedId: 'fat' },
      { sortBy: 'carbs' as const, expectedId: 'carbs' },
    ];

    fieldMappings.forEach(({ sortBy, expectedId }) => {
      const search: ProductsListSearchState = {
        ...DEFAULT_PRODUCTS_SEARCH,
        sortBy,
        sortOrder: 'asc',
      };

      const { result } = renderHook(() =>
        useProductsSorting({ search, updateSearchState })
      );

      expect(result.current.sortingState[0].id).toBe(expectedId);
    });
  });

  it('does not call updateSearchState for invalid state changes', () => {
    const search: ProductsListSearchState = {
      ...DEFAULT_PRODUCTS_SEARCH,
      sortBy: 'name',
      sortOrder: 'asc',
    };

    const updateSearchState = vi.fn();

    const { result } = renderHook(() =>
      useProductsSorting({ search, updateSearchState })
    );

    updateSearchState.mockClear();

    act(() => {
      // @ts-expect-error - testing with invalid first element
      result.current.handleSortingChange([null]);
    });

    expect(updateSearchState).not.toHaveBeenCalled();
  });

  it('handles asc to desc transition', () => {
    const search: ProductsListSearchState = {
      ...DEFAULT_PRODUCTS_SEARCH,
      sortBy: 'name',
      sortOrder: 'asc',
    };

    const updateSearchState = vi.fn();

    const { result } = renderHook(() =>
      useProductsSorting({ search, updateSearchState })
    );

    expect(result.current.sortingState[0].desc).toBe(false);

    act(() => {
      result.current.handleSortingChange([{ id: 'name', desc: true }]);
    });

    const updaterFn = updateSearchState.mock.calls[0][0];
    const result_ = updaterFn({
      ...DEFAULT_PRODUCTS_SEARCH,
      sortBy: 'name',
      sortOrder: 'asc',
    });

    expect(result_.sortOrder).toBe('desc');
  });

  it('preserves other search state during sorting changes', () => {
    const search: ProductsListSearchState = {
      ...DEFAULT_PRODUCTS_SEARCH,
      sortBy: 'name',
      sortOrder: 'asc',
      query: 'test search',
      categoryIds: ['cat-1', 'cat-2'],
      includeArchived: true,
    };

    const updateSearchState = vi.fn();

    const { result } = renderHook(() =>
      useProductsSorting({ search, updateSearchState })
    );

    act(() => {
      result.current.handleSortingChange([{ id: 'kcal', desc: true }]);
    });

    const updaterFn = updateSearchState.mock.calls[0][0];
    const result_ = updaterFn(search);

    expect(result_.query).toBe('test search');
    expect(result_.categoryIds).toEqual(['cat-1', 'cat-2']);
    expect(result_.includeArchived).toBe(true);
  });
});
