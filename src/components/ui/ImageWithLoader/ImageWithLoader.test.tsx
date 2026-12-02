// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ImageWithLoader } from './ImageWithLoader';

afterEach(cleanup);

describe('ImageWithLoader', () => {
  it('forwards image props and keeps the loader visible until load', () => {
    const handleLoad = vi.fn();
    const { container } = render(
      <ImageWithLoader
        src="/poster.jpg"
        alt="Poster"
        className="custom-image"
        wrapperClassName="custom-wrapper"
        loading="lazy"
        decoding="async"
        width={320}
        height={180}
        srcSet="/poster.jpg 1x, /poster@2x.jpg 2x"
        sizes="100vw"
        onLoad={handleLoad}
      />
    );

    const image = screen.getByRole('img', { name: 'Poster' });

    expect(image.getAttribute('loading')).toBe('lazy');
    expect(image.getAttribute('decoding')).toBe('async');
    expect(image.getAttribute('width')).toBe('320');
    expect(image.getAttribute('height')).toBe('180');
    expect(image.getAttribute('srcset')).toBe('/poster.jpg 1x, /poster@2x.jpg 2x');
    expect(image.getAttribute('sizes')).toBe('100vw');
    expect(image.className).toContain('custom-image');
    expect(container.firstElementChild?.className).toContain('custom-wrapper');
    expect(container.querySelector('svg')).not.toBeNull();

    fireEvent.load(image);

    expect(handleLoad).toHaveBeenCalledTimes(1);
    expect(container.querySelector('svg')).toBeNull();
    expect(screen.getByRole('img', { name: 'Poster' })).toBe(image);
  });

  it('shows an error and resets loading when src changes', () => {
    const handleError = vi.fn();
    const { container, rerender } = render(
      <ImageWithLoader
        src="/broken.jpg"
        alt="Broken poster"
        errorMsg="Ошибка загрузки постера"
        onError={handleError}
      />
    );

    fireEvent.error(screen.getByRole('img', { name: 'Broken poster' }));

    expect(handleError).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Ошибка загрузки постера')).toBeTruthy();
    expect(screen.queryByRole('img')).toBeNull();
    expect(container.querySelector('svg')).toBeNull();

    rerender(
      <ImageWithLoader
        src="/working.jpg"
        alt="Working poster"
        errorMsg="Ошибка загрузки постера"
        onError={handleError}
      />
    );

    const image = screen.getByRole('img', { name: 'Working poster' });
    expect(image.getAttribute('src')).toBe('/working.jpg');
    expect(screen.queryByText('Ошибка загрузки постера')).toBeNull();
    expect(container.querySelector('svg')).not.toBeNull();

    fireEvent.load(image);

    expect(container.querySelector('svg')).toBeNull();
    expect(screen.getByRole('img', { name: 'Working poster' })).toBe(image);
  });

  it('starts a new attempt when the same src returns after an empty value', () => {
    const handleLoad = vi.fn();
    const { container, rerender } = render(
      <ImageWithLoader src="/poster.jpg" alt="Poster" onLoad={handleLoad} />
    );
    const firstImage = screen.getByRole('img', { name: 'Poster' });

    fireEvent.error(firstImage);
    expect(screen.queryByRole('img')).toBeNull();

    rerender(<ImageWithLoader src="" alt="Poster" onLoad={handleLoad} />);
    expect(screen.getByText('Изображение недоступно')).toBeTruthy();

    rerender(<ImageWithLoader src="/poster.jpg" alt="Poster" onLoad={handleLoad} />);

    const retriedImage = screen.getByRole('img', { name: 'Poster' });
    expect(retriedImage).not.toBe(firstImage);
    expect(container.querySelector('svg')).not.toBeNull();

    fireEvent.load(retriedImage);
    expect(handleLoad).toHaveBeenCalledTimes(1);
    expect(container.querySelector('svg')).toBeNull();
  });

  it('starts a new attempt when src returns before the next image has loaded', () => {
    const { container, rerender } = render(<ImageWithLoader src="/a.jpg" alt="Poster" />);
    const firstImage = screen.getByRole('img', { name: 'Poster' });

    fireEvent.error(firstImage);
    rerender(<ImageWithLoader src="/b.jpg" alt="Poster" />);
    const pendingImage = screen.getByRole('img', { name: 'Poster' });
    expect(pendingImage.getAttribute('src')).toBe('/b.jpg');

    rerender(<ImageWithLoader src="/a.jpg" alt="Poster" />);

    const retriedImage = screen.getByRole('img', { name: 'Poster' });
    expect(retriedImage).not.toBe(firstImage);
    expect(retriedImage).not.toBe(pendingImage);
    expect(retriedImage.getAttribute('src')).toBe('/a.jpg');
    expect(screen.queryByText('Не удалось загрузить изображение')).toBeNull();
    expect(container.querySelector('svg')).not.toBeNull();
  });

  it('renders a custom fallback without starting a loader when src is empty', () => {
    const { container } = render(
      <ImageWithLoader src="" fallback={<span>Постер отсутствует</span>} />
    );

    expect(screen.getByText('Постер отсутствует')).toBeTruthy();
    expect(screen.queryByRole('img')).toBeNull();
    expect(container.querySelector('svg')).toBeNull();
  });
});
