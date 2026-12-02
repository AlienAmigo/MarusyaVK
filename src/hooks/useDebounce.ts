import { useEffect, useState } from 'react';

export const useDebounce = <T>(value: T, delay: number): T => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(handler);
  }, [value, delay]);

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
