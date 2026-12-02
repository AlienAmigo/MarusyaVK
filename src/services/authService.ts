import { isAxiosError } from 'axios';
import { AUTH_LOGIN_URL, AUTH_LOGOUT_URL, PROFILE_URL, USER_CREATE_URL } from '@config';
import axiosInstance from './axiosInstance';

export interface LoginData {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  name: string;
  surname: string;
  password: string;
  passwordCheck: string;
}

export interface User {
  id: number;
  email: string;
  name: string;
  surname: string;
  favorites: number[];
}

export const authService = {
  async login(loginData: LoginData, signal?: AbortSignal): Promise<User> {
    const response = await axiosInstance.post<User>(AUTH_LOGIN_URL, loginData, {
      signal,
      headers: {
        'Content-Type': 'application/json',
      },
    });
    return response.data;
  },

  async register(registerData: RegisterData, signal?: AbortSignal): Promise<User> {
    const response = await axiosInstance.post<User>(USER_CREATE_URL, registerData, {
      signal,
      headers: {
        'Content-Type': 'application/json',
      },
    });
    return response.data;
  },

  async logout(signal?: AbortSignal): Promise<void> {
    await axiosInstance.get(AUTH_LOGOUT_URL, { signal });
  },

  async checkAuth(signal?: AbortSignal): Promise<User | null> {
    try {
      const response = await axiosInstance.get<User>(PROFILE_URL, { signal });
      return response.data;
    } catch (error: unknown) {
      if (isAxiosError(error) && error.response?.status === 401) {
        return null;
      }

      throw error;
    }
  },
};
