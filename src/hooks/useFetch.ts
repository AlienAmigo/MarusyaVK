import { useCallback, useState } from 'react';
import type { AxiosRequestConfig } from 'axios';
import axiosInstance from '@services/axiosInstance';

export const useFetch = <T = unknown>(url = '', props: AxiosRequestConfig = {}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [data, setData] = useState<T | null>(null);
  const serializedProps = JSON.stringify(props);

  const fetch = useCallback(async () => {
    if (!url) return;

    setIsLoading(true);
    setError(null);

    try {
      const requestConfig = JSON.parse(serializedProps) as AxiosRequestConfig;
      const response = await axiosInstance(url, {
        method: 'get',
        ...requestConfig,
      });
      setData(response.data);
    } catch (err) {
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, [url, serializedProps]);

  const refetch = useCallback(() => {
    return fetch();
  }, [fetch]);

  return { state: { isLoading, error, data }, fetch, refetch, setData };
};
