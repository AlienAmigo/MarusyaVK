// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import authReducer from '@store/slices/authSlice';
import favoritesReducer from '@store/slices/favoritesSlice';
import Film from './Film';

const { requestMock } = vi.hoisted(() => ({ requestMock: vi.fn() }));

vi.mock('@services/axiosInstance', () => ({ default: requestMock }));

const renderFilm = (path: string) => {
  const store = configureStore({ reducer: { auth: authReducer, favorites: favoritesReducer } });

  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/film/:id" element={<Film />} />
        </Routes>
      </MemoryRouter>
    </Provider>
  );
};

afterEach(() => {
  cleanup();
  requestMock.mockReset();
});

describe('Film direct route', () => {
  it('does not request the API for an invalid numeric ID', () => {
    renderFilm('/film/foo');

    expect(screen.getByText(/404/)).toBeTruthy();
    expect(requestMock).not.toHaveBeenCalled();
  });

  it('renders incomplete API data after opening a direct valid link', async () => {
    requestMock.mockResolvedValue({ data: { id: 7, title: 'Minimal movie' } });

    renderFilm('/film/7');

    await waitFor(() => {
      expect(screen.getAllByText('Minimal movie').length).toBeGreaterThan(0);
    });

    expect(requestMock).toHaveBeenCalledWith(
      '/movie/7',
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
  });

  it('retries a failed movie request', async () => {
    requestMock
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({ data: { id: 7, title: 'Recovered movie' } });

    renderFilm('/film/7');

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('Не удалось загрузить фильм');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));

    await waitFor(() => {
      expect(screen.getAllByText('Recovered movie').length).toBeGreaterThan(0);
    });
    expect(requestMock).toHaveBeenCalledTimes(2);
  });
});
