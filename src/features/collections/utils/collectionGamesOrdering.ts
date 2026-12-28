/** Sort orders of the games in a normal collection. `rank_position` is a rank: 1 is the best, so ascending is best first. */
export const COLLECTION_GAMES_ORDERING_VALUES = [
  "order",
  "-created_at",
  "title",
  "-title",
  "-my_score",
  "my_score",
  "rank_position",
  "-rank_position",
  "-release_date",
  "release_date",
] as const;

export type CollectionGamesOrdering = (typeof COLLECTION_GAMES_ORDERING_VALUES)[number];

export const DEFAULT_COLLECTION_GAMES_ORDERING: CollectionGamesOrdering = "order";

/** Sorting from the table's headers, by column id; the first click applies the first value. */
export const COLLECTION_GAMES_COLUMN_ORDERINGS: Readonly<
  Record<string, readonly [CollectionGamesOrdering, CollectionGamesOrdering]>
> = {
  title: ["title", "-title"],
  releaseDate: ["-release_date", "release_date"],
  myScore: ["-my_score", "my_score"],
};

/** The sort orders offered to the viewer; a guest has no scores of their own to sort by. */
export function getCollectionGamesOrderings(isSignedIn: boolean): readonly CollectionGamesOrdering[] {
  return isSignedIn
    ? COLLECTION_GAMES_ORDERING_VALUES
    : COLLECTION_GAMES_ORDERING_VALUES.filter(value => !value.endsWith("my_score"));
}

/** The sort order named in the URL, or the default one when it is missing or not offered to the viewer. */
export function resolveCollectionGamesOrdering(value: unknown, isSignedIn: boolean): CollectionGamesOrdering {
  return (
    getCollectionGamesOrderings(isSignedIn).find(ordering => ordering === value) ?? DEFAULT_COLLECTION_GAMES_ORDERING
  );
}
