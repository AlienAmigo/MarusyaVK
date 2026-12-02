import { describe, expect, it } from 'vitest';
import { parseMovieId } from './parseMovieId';

describe('parseMovieId', () => {
  it.each([
    ['1', 1],
    ['42', 42],
    ['00042', 42],
  ])('parses a valid movie ID %s', (value, expected) => {
    expect(parseMovieId(value)).toBe(expected);
  });

  it.each([undefined, '', 'foo', '0', '-1', '1.5', '1e3', ' 1', '9007199254740992'])(
    'rejects an invalid movie ID %s',
    value => {
      expect(parseMovieId(value)).toBeUndefined();
    }
  );
});
