import { useCallback, useEffect, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { AxiosRequestConfig } from 'axios';
import axiosInstance from '@services/axiosInstance';

const EMPTY_REQUEST_CONFIG: AxiosRequestConfig = {};

interface IActiveRequest {
  id: number;
  controller: AbortController;
  url: string;
  config: AxiosRequestConfig;
  promise: Promise<void>;
}

export const useFetch = <T = unknown>(
  url = '',
  props: AxiosRequestConfig = EMPTY_REQUEST_CONFIG
) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [data, setDataState] = useState<T | null>(null);

  const latestRequest = useRef({ url, config: props });
  const activeRequest = useRef<IActiveRequest | null>(null);
  const requestId = useRef(0);
  const isMounted = useRef(false);

  latestRequest.current = { url, config: props };

  const cancel = useCallback(() => {
    requestId.current += 1;

    const request = activeRequest.current;
    activeRequest.current = null;
    request?.controller.abort();

    if (request && isMounted.current) {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    isMounted.current = true;

    return () => {
      isMounted.current = false;

      // StrictMode сразу монтирует эффект повторно; в этом случае запрос переиспользуется.
      queueMicrotask(() => {
        if (!isMounted.current) {
          cancel();
        }
      });
    };
  }, [cancel]);

  const fetch = useCallback((): Promise<void> => {
    const { url: currentUrl, config: currentConfig } = latestRequest.current;

    if (!currentUrl) {
      cancel();

      if (isMounted.current) {
        setError(null);
        setDataState(null);
      }

      return Promise.resolve();
    }

    const previousRequest = activeRequest.current;

    if (
      previousRequest &&
      previousRequest.url === currentUrl &&
      previousRequest.config === currentConfig
    ) {
      return previousRequest.promise;
    }

    previousRequest?.controller.abort();

    const controller = new AbortController();
    const currentRequestId = requestId.current + 1;
    requestId.current = currentRequestId;

    if (isMounted.current) {
      setIsLoading(true);
      setError(null);
      setDataState(null);
    }

    const promise = axiosInstance(currentUrl, {
      method: 'get',
      ...currentConfig,
      signal: controller.signal,
    })
      .then(response => {
        if (!isMounted.current || requestId.current !== currentRequestId) {
          return;
        }

        setDataState(response.data);
      })
      .catch((requestError: unknown) => {
        if (
          !isMounted.current ||
          requestId.current !== currentRequestId ||
          controller.signal.aborted
        ) {
          return;
        }

        setError(
          requestError instanceof Error ? requestError : new Error('Не удалось выполнить запрос')
        );
      })
      .finally(() => {
        if (activeRequest.current?.id !== currentRequestId) {
          return;
        }

        activeRequest.current = null;

        if (isMounted.current) {
          setIsLoading(false);
        }
      });

    activeRequest.current = {
      id: currentRequestId,
      controller,
      url: currentUrl,
      config: currentConfig,
      promise,
    };

    return promise;
  }, [cancel]);

  const setData = useCallback<Dispatch<SetStateAction<T | null>>>(
    value => {
      cancel();

      if (isMounted.current) {
        setDataState(value);
      }
    },
    [cancel]
  );

  return { state: { isLoading, error, data }, fetch, refetch: fetch, cancel, setData };
};
