/** The API returns at most this many entries per page, so one request must not ask for more games. */
const MAX_GAMES_PER_REQUEST = 25;

/** Splits ids into request-sized groups. Ids only ever get appended while scrolling, so earlier groups stay cached. */
export function chunkGameIds(gameIds: readonly number[], size = MAX_GAMES_PER_REQUEST): number[][] {
  const chunks: number[][] = [];
  for (let start = 0; start < gameIds.length; start += size) {
    chunks.push(gameIds.slice(start, start + size));
  }
  return chunks;
}
