import { AxiosError, isAxiosError } from 'axios';

interface ApiErrorResponse {
  message?: string;
}

export const getApiErrorMessage = (error: unknown, fallback: string): string => {
  if (!isAxiosError<ApiErrorResponse>(error)) {
    return fallback;
  }

  if (error.code === AxiosError.ECONNABORTED || error.code === AxiosError.ETIMEDOUT) {
    return 'Превышено время ожидания ответа сервера. Повторите попытку.';
  }

  const responseMessage = error.response?.data?.message;
  if (responseMessage) {
    return responseMessage;
  }

  if (error.response && error.response.status >= 500) {
    return 'Сервер временно недоступен. Повторите попытку позже.';
  }

  if (!error.response) {
    return 'Ошибка сети. Проверьте подключение и повторите попытку.';
  }

  return fallback;
};
