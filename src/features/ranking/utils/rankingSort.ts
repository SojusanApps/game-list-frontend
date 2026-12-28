import type { CollectionItem } from "@/client";

import type { RankedItem } from "../types";

const getPlace = ({ order }: CollectionItem): number => (order == null ? Infinity : Number(order));

/** Sort collection items by their place in the collection. The API nests them in a collection in no set order. */
export function sortByCollectionOrder(items: CollectionItem[]): CollectionItem[] {
  return items.toSorted((a, b) => {
    const [placeA, placeB] = [getPlace(a), getPlace(b)];
    return placeA === placeB ? a.id - b.id : placeA - placeB;
  });
}

/**
 * Sort ranked items by Elo rating descending.
 * Ties broken by: more wins → fewer losses → more matches played.
 */
export function sortByRating(items: RankedItem[]): RankedItem[] {
  return items.toSorted((a, b) => {
    if (b.rating !== a.rating) {
      return b.rating - a.rating;
    }
    if (b.wins !== a.wins) {
      return b.wins - a.wins;
    }
    if (a.losses !== b.losses) {
      return a.losses - b.losses;
    }
    return b.matchesPlayed - a.matchesPlayed;
  });
}

/**
 * Calculate a suggested minimum number of duels for a reasonable ranking.
 * Formula: n * ceil(log₂(n)) — analogous to the number of comparisons
 * needed by an efficient comparison sort.
 */
export function getSuggestedMinimumDuels(itemCount: number): number {
  if (itemCount <= 1) return 0;
  return itemCount * Math.ceil(Math.log2(itemCount));
}
