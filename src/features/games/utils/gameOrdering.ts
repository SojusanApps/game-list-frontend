/** Sort orders of the games endpoint. `rank_position` and `popularity` are ranks: 1 is the best, so ascending is best first. */
export const GAME_ORDERING_VALUES = [
  "rank_position",
  "-rank_position",
  "popularity",
  "-popularity",
  "-created_at",
  "created_at",
] as const;

export type GameOrdering = (typeof GAME_ORDERING_VALUES)[number];

export const GAME_ORDERING_LABEL_KEYS = {
  rank_position: "filter.rankPosition",
  "-rank_position": "filter.rankPositionDesc",
  popularity: "filter.popularity",
  "-popularity": "filter.popularityDesc",
  "-created_at": "filter.createdAtDesc",
  created_at: "filter.createdAt",
} as const satisfies Record<GameOrdering, string>;

/** The order of a title search while no other is chosen. The API has no name for it: it applies when `ordering` is left out. */
export const RELEVANCE = "relevance";

type SortChoice = GameOrdering | typeof RELEVANCE;

/** What the search page sorts by when the address names no order. Only a title search has a relevance to sort by. */
export function getDefaultSort(hasRelevance: boolean): SortChoice {
  return hasRelevance ? RELEVANCE : "rank_position";
}

/** The `ordering` param for a picked sort; the default one stays out of the address. */
export function toOrderingParam(choice: string | null, hasRelevance: boolean): GameOrdering | undefined {
  if (choice === getDefaultSort(hasRelevance)) {
    return undefined;
  }
  return GAME_ORDERING_VALUES.find(value => value === choice);
}
