import { describe, expect, it } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useDebouncedSearch } from './useDebouncedSearch';

describe('useDebouncedSearch', () => {
  it('initializes with empty search input and query', () => {
    const { result } = renderHook(() => useDebouncedSearch());

    expect(result.current.searchInput).toBe('');
    expect(result.current.debouncedQuery).toBe('');
  });

  it('updates searchInput immediately on handleSearchChange', () => {
    const { result } = renderHook(() => useDebouncedSearch());

    act(() => {
      result.current.handleSearchChange('test query');
    });

    expect(result.current.searchInput).toBe('test query');
    // debouncedQuery should still be empty (waiting for debounce)
    expect(result.current.debouncedQuery).toBe('');
  });

  it('updates debouncedQuery immediately on handleSearchSubmit', () => {
    const { result } = renderHook(() => useDebouncedSearch());

    act(() => {
      result.current.handleSearchChange('partial');
    });

    expect(result.current.searchInput).toBe('partial');
    expect(result.current.debouncedQuery).toBe('');

    act(() => {
      result.current.handleSearchSubmit('complete query');
    });

    expect(result.current.debouncedQuery).toBe('complete query');
    expect(result.current.searchInput).toBe('partial');
  });

  it('clears both searchInput and debouncedQuery on handleSearchClear', () => {
    const { result } = renderHook(() => useDebouncedSearch());

    act(() => {
      result.current.handleSearchChange('some text');
    });

    act(() => {
      result.current.handleSearchSubmit('some text');
    });

    expect(result.current.searchInput).toBe('some text');
    expect(result.current.debouncedQuery).toBe('some text');

    act(() => {
      result.current.handleSearchClear();
    });

    expect(result.current.searchInput).toBe('');
    expect(result.current.debouncedQuery).toBe('');
  });

  it('accepts custom delay parameter', () => {
    const { result } = renderHook(() => useDebouncedSearch(500));

    expect(result.current.searchInput).toBe('');
    expect(result.current.debouncedQuery).toBe('');
  });

  it('handles empty string input', () => {
    const { result } = renderHook(() => useDebouncedSearch());

    act(() => {
      result.current.handleSearchChange('');
    });

    expect(result.current.searchInput).toBe('');
    expect(result.current.debouncedQuery).toBe('');
  });

  it('handlers exist and are callable', () => {
    const { result } = renderHook(() => useDebouncedSearch());

    expect(typeof result.current.handleSearchChange).toBe('function');
    expect(typeof result.current.handleSearchSubmit).toBe('function');
    expect(typeof result.current.handleSearchClear).toBe('function');
  });

  it('handles special characters in search input', () => {
    const { result } = renderHook(() => useDebouncedSearch());

    const specialSearch = 'test@#$%^&*()';

    act(() => {
      result.current.handleSearchChange(specialSearch);
    });

    expect(result.current.searchInput).toBe(specialSearch);
  });

  it('handles very long search strings', () => {
    const { result } = renderHook(() => useDebouncedSearch());

    const longString = 'a'.repeat(1000);

    act(() => {
      result.current.handleSearchChange(longString);
    });

    expect(result.current.searchInput).toBe(longString);
  });

  it('transitions through typing and submit phases', () => {
    const { result } = renderHook(() => useDebouncedSearch(300));

    // Phase 1: User types
    act(() => {
      result.current.handleSearchChange('query');
    });

    expect(result.current.searchInput).toBe('query');
    expect(result.current.debouncedQuery).toBe('');

    // Phase 2: User submits before debounce
    act(() => {
      result.current.handleSearchSubmit('query');
    });

    expect(result.current.debouncedQuery).toBe('query');

    // Phase 3: User continues typing
    act(() => {
      result.current.handleSearchChange('query more');
    });

    expect(result.current.searchInput).toBe('query more');
    expect(result.current.debouncedQuery).toBe('query'); // Still old value from submit
  });

  it('allows submit to override pending debounce', () => {
    const { result } = renderHook(() => useDebouncedSearch(300));

    act(() => {
      result.current.handleSearchChange('typing...');
    });

    // User submits before debounce completes
    act(() => {
      result.current.handleSearchSubmit('typing...');
    });

    expect(result.current.debouncedQuery).toBe('typing...');
    expect(result.current.searchInput).toBe('typing...');
  });

  it('separates user input from query state', () => {
    const { result } = renderHook(() => useDebouncedSearch(300));

    // User types character by character
    act(() => {
      result.current.handleSearchChange('h');
    });

    expect(result.current.searchInput).toBe('h');
    expect(result.current.debouncedQuery).toBe('');

    act(() => {
      result.current.handleSearchChange('he');
    });

    expect(result.current.searchInput).toBe('he');
    expect(result.current.debouncedQuery).toBe('');

    act(() => {
      result.current.handleSearchChange('hel');
    });

    expect(result.current.searchInput).toBe('hel');
    expect(result.current.debouncedQuery).toBe('');
  });

  it('supports multiple handler calls in sequence', () => {
    const { result } = renderHook(() => useDebouncedSearch());

    act(() => {
      result.current.handleSearchChange('first');
      result.current.handleSearchSubmit('first');
      result.current.handleSearchClear();
    });

    expect(result.current.searchInput).toBe('');
    expect(result.current.debouncedQuery).toBe('');
  });

  it('maintains input and query state independently', () => {
    const { result } = renderHook(() => useDebouncedSearch());

    act(() => {
      result.current.handleSearchChange('user typing');
    });

    expect(result.current.searchInput).toBe('user typing');
    expect(result.current.debouncedQuery).toBe('');

    act(() => {
      result.current.handleSearchSubmit('confirmed');
    });

    expect(result.current.searchInput).toBe('user typing');
    expect(result.current.debouncedQuery).toBe('confirmed');
  });

  it('clears previous input when clear is called', () => {
    const { result } = renderHook(() => useDebouncedSearch());

    act(() => {
      result.current.handleSearchChange('search text');
    });

    act(() => {
      result.current.handleSearchSubmit('search text');
    });

    expect(result.current.searchInput).toBe('search text');
    expect(result.current.debouncedQuery).toBe('search text');

    act(() => {
      result.current.handleSearchClear();
    });

    expect(result.current.searchInput).toBe('');
    expect(result.current.debouncedQuery).toBe('');
  });

  it('handles undefined in submit', () => {
    const { result } = renderHook(() => useDebouncedSearch());

    act(() => {
      result.current.handleSearchChange('test');
    });

    // Submit empty should work
    act(() => {
      result.current.handleSearchSubmit('');
    });

    expect(result.current.debouncedQuery).toBe('');
  });

  it('preserves search input during submit', () => {
    const { result } = renderHook(() => useDebouncedSearch());

    act(() => {
      result.current.handleSearchChange('typing in progress');
    });

    act(() => {
      result.current.handleSearchSubmit('submitted value');
    });

    // Original typing should be preserved
    expect(result.current.searchInput).toBe('typing in progress');
    // Submit value should be in debouncedQuery
    expect(result.current.debouncedQuery).toBe('submitted value');
  });

  it('returns all required properties', () => {
    const { result } = renderHook(() => useDebouncedSearch());

    expect(result.current).toHaveProperty('searchInput');
    expect(result.current).toHaveProperty('debouncedQuery');
    expect(result.current).toHaveProperty('handleSearchChange');
    expect(result.current).toHaveProperty('handleSearchSubmit');
    expect(result.current).toHaveProperty('handleSearchClear');
  });
});
