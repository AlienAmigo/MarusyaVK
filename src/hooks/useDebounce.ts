import { useEffect, useState } from 'react';

interface IUseDebounceOptions<T> {
  /** Значение сброса, которое применяется без задержки. */
  resetValue: T;
}

export const useDebounce = <T>(value: T, delay: number, options?: IUseDebounceOptions<T>): T => {
  const [debouncedValue, setDebouncedValue] = useState(value);
  const hasResetValue = options !== undefined;
  const resetValue = options?.resetValue;

  useEffect(() => {
    if (hasResetValue && Object.is(value, resetValue)) {
      setDebouncedValue(value);
      return;
    }

    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(handler);
  }, [value, delay, hasResetValue, resetValue]);

  return debouncedValue;
};

export const useDebounceState = <T>(delay: number): [T | undefined, (value: T) => void] => {
  const [debouncedValue, setDebouncedValue] = useState<T | undefined>(undefined);
  const [debouncedState, setDebouncedState] = useState<T | undefined>(undefined);

  useEffect(() => {
    if (debouncedValue === undefined) {
      setDebouncedState(undefined);
      return;
    }

    const handler = setTimeout(() => {
      setDebouncedState(debouncedValue);
    }, delay);

    return () => clearTimeout(handler);
  }, [debouncedValue, delay]);

  return [debouncedState, setDebouncedValue];
};
