import { describe, expect, it } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useDebouncedValue } from './useDebouncedValue';

describe('useDebouncedValue', () => {
  it('returns initial value immediately', () => {
    const { result } = renderHook(() => useDebouncedValue('test'));
    expect(result.current).toBe('test');
  });

  it('returns initial state for string values', () => {
    const { result } = renderHook(() => useDebouncedValue('hello'));
    expect(result.current).toBe('hello');
  });

  it('returns initial state for numeric values', () => {
    const { result } = renderHook(() => useDebouncedValue(42));
    expect(result.current).toBe(42);
  });

  it('returns initial state for object values', () => {
    const obj = { name: 'test', id: 1 };
    const { result } = renderHook(() => useDebouncedValue(obj));
    expect(result.current).toBe(obj);
  });

  it('returns initial state for array values', () => {
    const arr = [1, 2, 3];
    const { result } = renderHook(() => useDebouncedValue(arr));
    expect(result.current).toBe(arr);
  });

  it('returns initial state for null', () => {
    const { result } = renderHook(() => useDebouncedValue(null));
    expect(result.current).toBeNull();
  });

  it('returns initial state for undefined', () => {
    const { result } = renderHook(() => useDebouncedValue(undefined));
    expect(result.current).toBeUndefined();
  });

  it('returns initial state for zero', () => {
    const { result } = renderHook(() => useDebouncedValue(0));
    expect(result.current).toBe(0);
  });

  it('returns initial state for false', () => {
    const { result } = renderHook(() => useDebouncedValue(false));
    expect(result.current).toBe(false);
  });

  it('returns initial state for empty string', () => {
    const { result } = renderHook(() => useDebouncedValue(''));
    expect(result.current).toBe('');
  });

  it('accepts delay option parameter', () => {
    const { result } = renderHook(() =>
      useDebouncedValue('test', { delay: 500 })
    );
    expect(result.current).toBe('test');
  });

  it('works with default delay', () => {
    const { result } = renderHook(() => useDebouncedValue('test'));
    expect(result.current).toBe('test');
  });

  it('maintains value across renders without prop change', () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebouncedValue(value),
      { initialProps: { value: 'initial' } }
    );

    expect(result.current).toBe('initial');

    rerender({ value: 'initial' });
    expect(result.current).toBe('initial');
  });

  it('handles object identity preservation', () => {
    const obj1 = { id: 1 };
    const obj2 = { id: 1 };

    const { result: result1 } = renderHook(() => useDebouncedValue(obj1));
    expect(result1.current).toBe(obj1);

    const { result: result2 } = renderHook(() => useDebouncedValue(obj2));
    expect(result2.current).toBe(obj2);
    expect(result1.current).not.toBe(result2.current);
  });

  it('handles complex nested objects', () => {
    const complex = {
      level1: {
        level2: {
          array: [1, 2, 3],
          string: 'deep value',
        },
      },
    };

    const { result } = renderHook(() => useDebouncedValue(complex));
    expect(result.current).toBe(complex);
    expect(result.current.level1.level2.string).toBe('deep value');
  });

  it('preserves array reference', () => {
    const arr = [1, 2, 3, 4, 5];
    const { result } = renderHook(() => useDebouncedValue(arr));

    expect(result.current).toBe(arr);
    expect(result.current.length).toBe(5);
  });

  it('returns different values when props differ', () => {
    const { result: result1 } = renderHook(() => useDebouncedValue('value1'));
    const { result: result2 } = renderHook(() => useDebouncedValue('value2'));

    expect(result1.current).toBe('value1');
    expect(result2.current).toBe('value2');
    expect(result1.current).not.toBe(result2.current);
  });

  it('handles boolean values correctly', () => {
    const { result: trueResult } = renderHook(() => useDebouncedValue(true));
    const { result: falseResult } = renderHook(() => useDebouncedValue(false));

    expect(trueResult.current).toBe(true);
    expect(falseResult.current).toBe(false);
  });

  it('hook creates new state for each call', () => {
    const { result: result1 } = renderHook(() => useDebouncedValue('shared'));
    const { result: result2 } = renderHook(() => useDebouncedValue('shared'));

    expect(result1.current).toBe('shared');
    expect(result2.current).toBe('shared');
    // Different hook instances even with same initial value
    expect(result1).not.toBe(result2);
  });

  it('handles very long strings', () => {
    const longString = 'a'.repeat(10000);
    const { result } = renderHook(() => useDebouncedValue(longString));

    expect(result.current).toBe(longString);
    expect(result.current.length).toBe(10000);
  });

  it('handles special characters', () => {
    const special = '!@#$%^&*()_+-=[]{}|;:\'",.<>?/~`';
    const { result } = renderHook(() => useDebouncedValue(special));

    expect(result.current).toBe(special);
  });

  it('handles unicode characters', () => {
    const unicode = '你好世界 🌍 مرحبا العالم';
    const { result } = renderHook(() => useDebouncedValue(unicode));

    expect(result.current).toBe(unicode);
  });

  it('handles NaN value', () => {
    const { result } = renderHook(() => useDebouncedValue(NaN));
    expect(Number.isNaN(result.current)).toBe(true);
  });

  it('handles Infinity', () => {
    const { result: posInf } = renderHook(() => useDebouncedValue(Infinity));
    const { result: negInf } = renderHook(() =>
      useDebouncedValue(-Infinity)
    );

    expect(posInf.current).toBe(Infinity);
    expect(negInf.current).toBe(-Infinity);
  });

  it('handles symbol values', () => {
    const sym = Symbol('test');
    const { result } = renderHook(() => useDebouncedValue(sym));

    expect(result.current).toBe(sym);
  });

  it('handles mixed-type arrays', () => {
    const mixed: Array<string | number | null | { four: number } | number[]> = [
      1,
      'two',
      null,
      { four: 4 },
      [5],
    ];
    const { result } = renderHook(() => useDebouncedValue(mixed));

    expect(result.current).toBe(mixed);
    expect((result.current[3] as { four: number }).four).toBe(4);
  });

  it('accepts delay option with different values', () => {
    const delays = [0, 100, 500, 1000, 5000];

    delays.forEach((delay) => {
      const { result } = renderHook(() =>
        useDebouncedValue('test', { delay })
      );
      expect(result.current).toBe('test');
    });
  });

  it('preserves value type through debounce', () => {
    const values: Array<[string, any]> = [
      ['string', 'hello'],
      ['number', 123],
      ['boolean', true],
      ['null', null],
      ['undefined', undefined],
      ['object', { key: 'value' }],
      ['array', [1, 2, 3]],
    ];

    values.forEach(([_typeLabel, value]) => {
      const { result } = renderHook(() => useDebouncedValue(value));
      expect(result.current).toBe(value);
    });
  });
});
