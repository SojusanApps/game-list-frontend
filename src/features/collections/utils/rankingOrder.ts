interface RankedItem {
  id: number;
  /** 1-based place in the whole ranking. */
  rank: number | null;
}

/**
 * The items after one of them moves to another rank, sorted by rank. The items may be only a part of the ranking (a
 * search, or the pages loaded so far): everything between the old and the new place moves by one.
 */
export function moveToRank<T extends RankedItem>(items: readonly T[], itemId: number, toRank: number): T[] {
  const fromRank = items.find(item => item.id === itemId)?.rank;
  if (!fromRank || fromRank === toRank) return [...items];

  const newRank = ({ id, rank }: T): number | null => {
    if (id === itemId) return toRank;
    if (rank === null) return null;
    if (rank > fromRank && rank <= toRank) return rank - 1;
    if (rank < fromRank && rank >= toRank) return rank + 1;
    return rank;
  };

  return items
    .map(item => {
      const rank = newRank(item);
      return rank === item.rank ? item : Object.assign({}, item, { rank });
    })
    .toSorted((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity));
}

/** Splits items into pages as long as the given ones, e.g. to put them back into the cache of an infinite query. */
export function splitLike<T>(items: readonly T[], pages: readonly { results: readonly unknown[] }[]): T[][] {
  let start = 0;
  return pages.map(page => {
    const end = start + page.results.length;
    const results = items.slice(start, end);
    start = end;
    return results;
  });
}
