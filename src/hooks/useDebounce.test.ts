// @vitest-environment jsdom

import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDebounce } from './useDebounce';

const DELAY = 500;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.clearAllTimers();
  vi.useRealTimers();
});

describe('useDebounce', () => {
  it('applies only the latest value after the delay', () => {
    const { result, rerender } = renderHook(({ value }) => useDebounce(value, DELAY), {
      initialProps: { value: 'initial' },
    });

    rerender({ value: 'first' });
    act(() => {
      vi.advanceTimersByTime(DELAY - 1);
    });
    expect(result.current).toBe('initial');

    rerender({ value: 'latest' });
    act(() => {
      vi.advanceTimersByTime(DELAY - 1);
    });
    expect(result.current).toBe('initial');

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe('latest');
  });

  it('applies the reset value immediately and can debounce the previous value again', () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebounce(value, DELAY, { resetValue: '' }),
      { initialProps: { value: 'movie' } }
    );

    rerender({ value: '' });
    expect(result.current).toBe('');

    rerender({ value: 'movie' });
    act(() => {
      vi.advanceTimersByTime(DELAY - 1);
    });
    expect(result.current).toBe('');

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe('movie');
  });
});
