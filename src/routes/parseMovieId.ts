export const parseMovieId = (value?: string): number | undefined => {
  if (!value || !/^\d+$/.test(value)) {
    return undefined;
  }

  const movieId = Number(value);
  return Number.isSafeInteger(movieId) && movieId > 0 ? movieId : undefined;
};
